// Delivery insights computed from past parcels (read-only, no schema change):
//   • deliveryStats()  — how long deliveries take, and which cities / délégations / addresses / hours succeed most;
//   • scoreOrders()    — chance that an active parcel gets delivered, from the history of its client, address,
//                         délégation, city and shop (smoothed rates combined on the logit scale);
//   • planOrders()     — groups and orders parcels to maximise the delivered rate (call first the risky ones).
// scoreOrders / planOrders are plain functions so other modules (assignment, driver app, partner API) can reuse them.
import { q, one } from './db.js';
import { Sql, TZ } from './util.js';
import { scopeWhere } from './scope.js';

/** Outcomes used as history: delivered vs. definitively failed (returned, refused, lost). Cancelled parcels are ignored. */
export const FAILED = ['retour', 'retour_agence', 'restitue', 'refuse', 'perdu'];
export const RESOLVED = ['livre', ...FAILED];
/** Failed doorstep attempts (events), used for the « best hours » view. */
const ATTEMPT_FAIL = ['absent', 'refuse', 'reporte', 'numero_incorrect', 'adresse_incorrecte'];
/** Parcels still to deliver: waiting for a driver, or already with one. */
export const TODO = ['attente', 'en_agence', 'arrive', 'reporte', 'absent'];
export const ONGOING = ['affecte', 'accepte', 'ramasse', 'livraison', 'sur_place'];

const lit = a => `'{${a.join(',')}}'::text[]`;
/** SQL: last 8 digits of a phone, normalised address (lower case, single spaces, no punctuation). */
const PHONE = col => `right(regexp_replace(coalesce(${col}, ''), '[^0-9]', '', 'g'), 8)`;
const ADDR = col => `btrim(regexp_replace(lower(coalesce(${col}, '')), '[^[:alnum:]]+', ' ', 'g'))`;
const DONE = `(SELECT min(e.created_at) FROM order_events e WHERE e.order_id = o.id AND e.status = 'livre')`;
const OUT = `(SELECT min(e.created_at) FROM order_events e WHERE e.order_id = o.id AND e.status = 'livraison')`;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const round1 = v => (v == null ? null : Math.round(Number(v) * 10) / 10);
const rate = (d, n) => (n ? Math.round(d / n * 1000) / 10 : null);

/** WHERE of the analysed parcels: perimeter + period (default 180 days) + optional city / shop filters. */
function periodWhere(user, query, s) {
  const w = [scopeWhere(user, 'orders', s, { agency: query.agency_id }), `o.kind = 'delivery'`];
  const custom = DATE_RE.test(query.from || '') && DATE_RE.test(query.to || '') && query.from <= query.to;
  if (custom) w.push(`(o.created_at AT TIME ZONE '${TZ}')::date BETWEEN ${s.p(query.from)}::date AND ${s.p(query.to)}::date`);
  else w.push(`o.created_at > now() - make_interval(days => ${s.p(Math.min(730, Math.max(7, Number(query.days) || 180)))})`);
  if (Number(query.city_id)) w.push(`o.dest_city_id = ${s.p(Math.trunc(Number(query.city_id)))}`);
  if (Number(query.shop_id)) w.push(`o.shop_id = ${s.p(Math.trunc(Number(query.shop_id)))}`);
  return { W: w.join(' AND '), custom };
}

/** « Colis livrés : en combien de temps, villes / délégations / adresses qui réussissent le mieux, meilleures heures ». */
export async function deliveryStats(user, query = {}) {
  const s = new Sql();
  const { W, custom } = periodWhere(user, query, s);
  const V = s.v, minN = Math.max(1, Math.min(50, Number(query.min) || 3));
  const base = `SELECT o.id, o.status, o.dest_city_id, o.zone_id, o.address, o.created_at,
                       CASE WHEN o.status = 'livre' THEN ${DONE} END AS done
                FROM orders o WHERE ${W} AND o.status = ANY(${lit(RESOLVED)})`;
  const H = `extract(epoch FROM (b.done - b.created_at)) / 3600`;
  const grp = (key, name, joins, extraWhere = 'TRUE', limit = 12, min = minN) => q(
    `WITH b AS (${base})
     SELECT ${name} AS name, count(*)::int AS n, count(*) FILTER (WHERE b.status = 'livre')::int AS delivered,
            round(avg(${H}) FILTER (WHERE b.done IS NOT NULL)::numeric, 1)::float8 AS avg_h
     FROM b ${joins} WHERE ${extraWhere} GROUP BY ${key} HAVING count(*) >= ${min}
     ORDER BY (count(*) FILTER (WHERE b.status = 'livre'))::float8 / count(*) DESC, count(*) DESC LIMIT ${limit}`, V);
  const [time, cities, zones, govs, addrTop, addrRisk, hours, days] = await Promise.all([
    one(`WITH d AS (SELECT o.created_at, ${DONE} AS done, ${OUT} AS out_at FROM orders o WHERE ${W} AND o.status = 'livre')
         SELECT count(*)::int AS n,
                round(avg(extract(epoch FROM done - created_at)) / 3600, 1)::float8 AS avg_h,
                round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM done - created_at)) / 3600)::numeric, 1)::float8 AS median_h,
                round((percentile_cont(0.9) WITHIN GROUP (ORDER BY extract(epoch FROM done - created_at)) / 3600)::numeric, 1)::float8 AS p90_h,
                round(avg(extract(epoch FROM done - out_at)) FILTER (WHERE out_at IS NOT NULL AND out_at <= done) / 60)::int AS run_min,
                count(*) FILTER (WHERE done - created_at < interval '24 hours')::int AS b0,
                count(*) FILTER (WHERE done - created_at >= interval '24 hours' AND done - created_at < interval '48 hours')::int AS b1,
                count(*) FILTER (WHERE done - created_at >= interval '48 hours' AND done - created_at < interval '72 hours')::int AS b2,
                count(*) FILTER (WHERE done - created_at >= interval '72 hours' AND done - created_at < interval '120 hours')::int AS b3,
                count(*) FILTER (WHERE done - created_at >= interval '120 hours')::int AS b4
         FROM d WHERE done IS NOT NULL`, V),
    grp('c.id, c.name', 'c.name', 'JOIN cities c ON c.id = b.dest_city_id'),
    grp('z.id, z.name, c.name', `z.name || ' · ' || c.name`, 'JOIN zones z ON z.id = b.zone_id JOIN cities c ON c.id = z.city_id'),
    grp('g.id, g.name', 'g.name', 'JOIN cities c ON c.id = b.dest_city_id JOIN governorates g ON g.id = c.governorate_id', 'TRUE', 30, 1),
    grp(`${ADDR('b.address')}, c.name`, `min(b.address) || ' · ' || c.name`, 'JOIN cities c ON c.id = b.dest_city_id', `${ADDR('b.address')} <> ''`, 10, Math.max(2, Math.min(minN, 3))),
    q(`WITH b AS (${base})
       SELECT min(b.address) || ' · ' || c.name AS name, count(*)::int AS n, count(*) FILTER (WHERE b.status = 'livre')::int AS delivered
       FROM b JOIN cities c ON c.id = b.dest_city_id WHERE ${ADDR('b.address')} <> ''
       GROUP BY ${ADDR('b.address')}, c.name HAVING count(*) >= 2 AND count(*) FILTER (WHERE b.status <> 'livre') > 0
       ORDER BY (count(*) FILTER (WHERE b.status = 'livre'))::float8 / count(*), count(*) DESC LIMIT 10`, V),
    q(`SELECT extract(hour FROM e.created_at AT TIME ZONE '${TZ}')::int AS h,
              count(*) FILTER (WHERE e.status = 'livre')::int AS delivered,
              count(*) FILTER (WHERE e.status = ANY(${lit(ATTEMPT_FAIL)}))::int AS failed
       FROM order_events e JOIN orders o ON o.id = e.order_id
       WHERE ${W} AND e.status = ANY(${lit(['livre', ...ATTEMPT_FAIL])}) GROUP BY 1 ORDER BY 1`, V),
    q(`SELECT extract(isodow FROM e.created_at AT TIME ZONE '${TZ}')::int AS d,
              count(*) FILTER (WHERE e.status = 'livre')::int AS delivered,
              count(*) FILTER (WHERE e.status = ANY(${lit(ATTEMPT_FAIL)}))::int AS failed
       FROM order_events e JOIN orders o ON o.id = e.order_id
       WHERE ${W} AND e.status = ANY(${lit(['livre', ...ATTEMPT_FAIL])}) GROUP BY 1 ORDER BY 1`, V),
  ]);
  const withRate = r => ({ ...r, rate: rate(r.delivered, r.n) });
  const tot = await one(`SELECT count(*) FILTER (WHERE o.status = ANY(${lit(RESOLVED)}))::int AS resolved,
                                count(*) FILTER (WHERE o.status = 'livre')::int AS delivered,
                                count(*) FILTER (WHERE o.status = 'livre' AND o.attempts = 0)::int AS first_pass
                         FROM orders o WHERE ${W}`, V);
  return {
    period: custom ? { from: query.from, to: query.to } : { days: Math.min(730, Math.max(7, Number(query.days) || 180)) },
    min: minN,
    kpis: { ...tot, rate: rate(tot.delivered, tot.resolved), first_pass_rate: rate(tot.first_pass, tot.delivered) },
    time: {
      n: time.n, avg_h: round1(time.avg_h), median_h: round1(time.median_h), p90_h: round1(time.p90_h), run_min: time.run_min,
      buckets: [['lt24', time.b0], ['d1', time.b1], ['d2', time.b2], ['d3_4', time.b3], ['gt5', time.b4]].map(([k, n]) => ({ k, n })),
    },
    cities: cities.map(withRate), zones: zones.map(withRate), governorates: govs.map(withRate),
    addresses: addrTop.map(withRate), riskyAddresses: addrRisk.map(withRate),
    hours: hours.map(r => ({ ...r, rate: rate(r.delivered, r.delivered + r.failed) })),
    weekdays: days.map(r => ({ ...r, rate: rate(r.delivered, r.delivered + r.failed) })),
  };
}

/* ---------- scoring ---------- */
const logit = p => Math.log(p / (1 - p));
const sigmoid = x => 1 / (1 + Math.exp(-x));
const clampP = p => Math.min(0.985, Math.max(0.015, p));
/** Weight of each history source and the pseudo-count used to smooth small samples toward the global rate. */
export const WEIGHTS = { phone: 1.1, address: 0.8, zone: 0.55, city: 0.35, shop: 0.45, attempt: -0.5, waiting: -0.25, rdv: 0.35 };
const PRIOR = 4;

/**
 * Scores parcels (objects with id, client_phone, address, dest_city_id, zone_id, shop_id, attempts, created_at, rdv_at).
 * History = resolved parcels of the last 365 days (all agencies: a client's behaviour does not depend on the agency).
 * Returns a Map id → { score 0–100, level 'high' | 'mid' | 'low', action, reasons[] }.
 */
export async function scoreOrders(orders, { phoneShopId = null } = {}) {
  const out = new Map();
  if (!orders.length) return out;
  const ids = orders.map(o => o.id);
  const phones = [...new Set(orders.map(o => String(o.client_phone || '').replace(/\D/g, '').slice(-8)).filter(p => p.length === 8))];
  const zoneIds = [...new Set(orders.map(o => o.zone_id).filter(Boolean))];
  const cityIds = [...new Set(orders.map(o => o.dest_city_id).filter(Boolean))];
  const shopIds = [...new Set(orders.map(o => o.shop_id).filter(Boolean))];
  const HIST = `o.status = ANY(${lit(RESOLVED)}) AND o.kind = 'delivery' AND o.created_at > now() - interval '365 days' AND NOT (o.id = ANY($1::int[]))`;
  const agg = `count(*) FILTER (WHERE o.status = 'livre')::int AS d, count(*)::int AS n`;
  const [glob, byPhone, byAddr, byZone, byCity, byShop] = await Promise.all([
    one(`SELECT ${agg} FROM orders o WHERE ${HIST}`, [ids]),
    // a shop only sees the history of the client with its own parcels
    phones.length ? q(`SELECT ${PHONE('o.client_phone')} AS k, ${agg} FROM orders o WHERE ${HIST} AND ${PHONE('o.client_phone')} = ANY($2::text[])${phoneShopId ? ' AND o.shop_id = $3' : ''} GROUP BY 1`, phoneShopId ? [ids, phones, phoneShopId] : [ids, phones]) : [],
    cityIds.length ? q(`SELECT o.dest_city_id || '|' || ${ADDR('o.address')} AS k, ${agg} FROM orders o WHERE ${HIST} AND o.dest_city_id = ANY($2::int[]) AND ${ADDR('o.address')} <> '' GROUP BY 1`, [ids, cityIds]) : [],
    zoneIds.length ? q(`SELECT o.zone_id AS k, z.name, ${agg} FROM orders o JOIN zones z ON z.id = o.zone_id WHERE ${HIST} AND o.zone_id = ANY($2::int[]) GROUP BY 1, 2`, [ids, zoneIds]) : [],
    cityIds.length ? q(`SELECT o.dest_city_id AS k, c.name, ${agg} FROM orders o JOIN cities c ON c.id = o.dest_city_id WHERE ${HIST} AND o.dest_city_id = ANY($2::int[]) GROUP BY 1, 2`, [ids, cityIds]) : [],
    shopIds.length ? q(`SELECT o.shop_id AS k, coalesce(u.shop_name, u.name) AS name, ${agg} FROM orders o JOIN users u ON u.id = o.shop_id WHERE ${HIST} AND o.shop_id = ANY($2::int[]) GROUP BY 1, 2`, [ids, shopIds]) : [],
  ]);
  // Without history, start from a neutral 80 % (typical COD delivery rate) instead of 50 %.
  const g = clampP(glob.n >= 20 ? glob.d / glob.n : (glob.d + 0.8 * 20) / (glob.n + 20));
  const idx = rows => new Map(rows.map(r => [String(r.k), r]));
  const P = idx(byPhone), A = idx(byAddr), Z = idx(byZone), C = idx(byCity), S = idx(byShop);
  const normAddr = a => String(a || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const now = Date.now(), today = new Date().toDateString();
  for (const o of orders) {
    let x = logit(g);
    const reasons = [];
    const add = (kind, h, w, minN, extra = {}) => {
      if (!h || h.n < minN) return;
      const r = clampP((h.d + PRIOR * g) / (h.n + PRIOR));
      const c = w * (logit(r) - logit(g));
      x += c;
      reasons.push({ k: kind, d: h.d, n: h.n, rate: Math.round(h.d / h.n * 100), effect: Math.round(c * 100) / 100, ...extra });
    };
    const ph = String(o.client_phone || '').replace(/\D/g, '').slice(-8);
    add('phone', P.get(ph), WEIGHTS.phone, 1);
    add('address', A.get(o.dest_city_id + '|' + normAddr(o.address)), WEIGHTS.address, 2);
    add('zone', Z.get(String(o.zone_id)), WEIGHTS.zone, 3, { name: Z.get(String(o.zone_id))?.name });
    add('city', C.get(String(o.dest_city_id)), WEIGHTS.city, 3, { name: C.get(String(o.dest_city_id))?.name });
    add('shop', S.get(String(o.shop_id)), WEIGHTS.shop, 5, { name: S.get(String(o.shop_id))?.name });
    if (o.attempts > 0) { const c = WEIGHTS.attempt * Math.min(3, o.attempts); x += c; reasons.push({ k: 'attempts', n: o.attempts, effect: c }); }
    const waitDays = Math.floor((now - new Date(o.created_at)) / 864e5);
    if (waitDays >= 7) { x += WEIGHTS.waiting; reasons.push({ k: 'waiting', n: waitDays, effect: WEIGHTS.waiting }); }
    const rdvToday = o.rdv_at && new Date(o.rdv_at).toDateString() === today;
    if (rdvToday) { x += WEIGHTS.rdv; reasons.push({ k: 'rdv', at: o.rdv_at, effect: WEIGHTS.rdv }); }
    const score = Math.round(sigmoid(x) * 100);
    const level = score >= 75 ? 'high' : score >= 50 ? 'mid' : 'low';
    // what to do with it: confirm risky parcels by phone before they leave; deliver first the old / promised ones
    const action = level === 'low' ? 'call' : rdvToday ? 'rdv' : waitDays >= 3 || o.attempts > 0 ? 'first' : 'normal';
    reasons.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
    out.set(o.id, { score, level, action, wait_days: waitDays, reasons });
  }
  out.global = Math.round(g * 100);
  out.history = glob.n;
  return out;
}

const ACTION_RANK = { rdv: 0, first: 1, normal: 2, call: 3 };
/**
 * Organises scored parcels: one group per destination délégation (or city), groups with the most parcels likely
 * to succeed first; inside a group: appointments, then old / retried parcels, then by score; risky ones last
 * (they should be confirmed by phone before leaving the agency).
 */
export function planOrders(items) {
  const groups = new Map();
  for (const it of items) {
    const key = (it.zone_id ? 'z' + it.zone_id : 'c' + (it.dest_city_id || 0));
    if (!groups.has(key)) groups.set(key, { key, city: it.dest_city_name || '—', zone: it.zone_name || null, items: [] });
    groups.get(key).items.push(it);
  }
  const list = [...groups.values()].map(gr => {
    gr.items.sort((a, b) => ACTION_RANK[a.action] - ACTION_RANK[b.action] || b.score - a.score || new Date(a.created_at) - new Date(b.created_at));
    const n = gr.items.length, avg = Math.round(gr.items.reduce((t, i) => t + i.score, 0) / n);
    return { ...gr, n, avg, expected: Math.round(gr.items.reduce((t, i) => t + i.score, 0) / 100), to_call: gr.items.filter(i => i.action === 'call').length };
  });
  list.sort((a, b) => b.expected - a.expected || b.avg - a.avg);
  return list;
}

/** Active parcels of the perimeter, scored and organised. scope: 'todo' (to assign) | 'ongoing' (with drivers) | 'all'. */
export async function priorityList(user, query = {}) {
  const s = new Sql();
  const st = query.scope === 'ongoing' ? ONGOING : query.scope === 'all' ? [...TODO, ...ONGOING] : TODO;
  const w = [scopeWhere(user, 'orders', s, { agency: query.agency_id }), `o.kind = 'delivery'`, `o.status = ANY(${lit(st)})`];
  if (Number(query.driver_id)) w.push(`o.driver_id = ${s.p(Math.trunc(Number(query.driver_id)))}`);
  if (Number(query.city_id)) w.push(`o.dest_city_id = ${s.p(Math.trunc(Number(query.city_id)))}`);
  const rows = await q(`SELECT o.id, o.ref, o.status, o.client_name, o.client_phone, o.address, o.cod::float8 AS cod, o.attempts, o.created_at, o.rdv_at,
                               o.dest_city_id, o.zone_id, o.shop_id, o.driver_id, dc.name AS dest_city_name, coalesce(z.name, o.zone) AS zone_name,
                               coalesce(sh.shop_name, o.sender_name) AS shop_name, d.name AS driver_name
                        FROM orders o LEFT JOIN cities dc ON dc.id = o.dest_city_id LEFT JOIN zones z ON z.id = o.zone_id
                        LEFT JOIN users sh ON sh.id = o.shop_id LEFT JOIN users d ON d.id = o.driver_id
                        WHERE ${w.join(' AND ')} ORDER BY o.created_at LIMIT 400`, s.v);
  const sc = await scoreOrders(rows);
  const items = rows.map(r => ({ ...r, ...sc.get(r.id) }));
  const count = lv => items.filter(i => i.level === lv).length;
  return {
    model: { global: sc.global ?? null, history: sc.history ?? 0, weights: WEIGHTS },
    summary: { total: items.length, high: count('high'), mid: count('mid'), low: count('low'),
      expected: Math.round(items.reduce((t, i) => t + (i.score || 0), 0) / 100) },
    groups: planOrders(items),
  };
}
