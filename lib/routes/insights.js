// Delivery insights (read-only): delivery time / best cities, délégations, addresses, hours; smart priority of parcels.
import { route } from '../http.js';
import { q } from '../db.js';
import { Sql, int } from '../util.js';
import { STAFF, scopeWhere } from '../scope.js';
import { fail, shopOf } from '../auth.js';
import { deliveryStats, priorityList, scoreOrders } from '../insights.js';

route('GET', '/stats/delivery', STAFF, ({ user, query }) => deliveryStats(user, query));

route('GET', '/insights/priority', STAFF, ({ user, query }) => priorityList(user, query));

/** Score of given parcels (?ids=1,2,3), for reuse by other screens. */
route('GET', '/insights/score', STAFF, async ({ user, query }) => {
  const ids = [...new Set(String(query.ids || '').split(',').map(int).filter(Boolean))].slice(0, 300);
  if (!ids.length) fail(400, 'ids requis.');
  const s = new Sql([ids]);
  const rows = await q(`SELECT o.id, o.client_phone, o.address, o.dest_city_id, o.zone_id, o.shop_id, o.attempts, o.created_at, o.rdv_at
                        FROM orders o WHERE o.id = ANY($1::int[]) AND ${scopeWhere(user, 'orders', s, { agency: query.agency_id })}`, s.v);
  const sc = await scoreOrders(rows);
  return { global: sc.global ?? null, scores: rows.map(r => ({ id: r.id, ...sc.get(r.id) })) };
});

/** Chance of delivery of a parcel being created (form preview, nothing is saved). Shops: client history limited to their parcels. */
route('POST', '/insights/preview', ['admin', 'manager', 'shop'], async ({ user, body = {} }) => {
  const phone = String(body.client_phone || '').replace(/\D/g, '');
  const cityId = int(body.dest_city_id);
  if (phone.length < 8 && !cityId) return { score: null };
  const shopId = user.role === 'shop' ? shopOf(user) : int(body.shop_id) || null;
  const o = { id: -1, client_phone: phone, address: String(body.address || '').slice(0, 300), dest_city_id: cityId, zone_id: int(body.zone_id),
    shop_id: shopId, attempts: 0, created_at: new Date(), rdv_at: null };
  const sc = await scoreOrders([o], { phoneShopId: user.role === 'shop' ? shopId : null });
  return { global: sc.global ?? null, history: sc.history ?? 0, ...sc.get(-1) };
});
