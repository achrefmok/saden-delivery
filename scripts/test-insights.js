// Delivery insights: /stats/delivery (time, best cities / délégations / addresses, hours) and /insights/priority
// (scores from the history, organisation by délégation), permissions and perimeter (npm run test:insights).
// LOCAL server on a freshly seeded DB only (creates a few parcels).
const B = (process.env.SADEN_URL || 'http://localhost:3000').replace(/\/$/, '') + '/api/';
if (!/\/\/(localhost|127\.0\.0\.1)[:/]/.test(B)) { console.error('Refusé : serveur local uniquement.'); process.exit(2); }
let pass = 0, failN = 0;
const ok = (c, msg, extra) => { if (c) { pass++; console.log('  ✓', msg); } else { failN++; console.log('  ✗', msg, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : ''); } };
async function login(id) {
  const r = await fetch(B + 'auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ login: id, password: 'saden123' }) });
  return (await r.json()).token;
}
const mk = T => async (method, p, body) => {
  const r = await fetch(B + p, { method, headers: { authorization: 'Bearer ' + T, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, ...(await r.json().catch(() => ({}))) };
};
const A = mk(await login('20000000')), G = mk(await login('20000001')), D = mk(await login('21000001')), S = mk(await login('22000001'));

console.log('1. Statistiques de livraison');
const st = await A('GET', 'stats/delivery');
ok(st.s === 200 && st.time && Array.isArray(st.time.buckets) && st.time.buckets.length === 5, 'délais : 5 tranches', st);
ok(st.time.buckets.reduce((t, b) => t + b.n, 0) === st.time.n, 'les tranches couvrent tous les colis livrés');
ok(st.kpis.rate == null || (st.kpis.rate >= 0 && st.kpis.rate <= 100), 'taux de livraison en %');
ok(st.cities.every(c => c.n >= st.min && c.rate >= 0 && c.rate <= 100), 'villes : au moins ' + st.min + ' colis par ligne');
ok(st.cities.every((c, i, a) => !i || a[i - 1].rate >= c.rate), 'villes triées par réussite');
ok(st.zones.every((c, i, a) => !i || a[i - 1].rate >= c.rate), 'délégations triées par réussite');
ok(st.riskyAddresses.every(r => r.delivered < r.n), 'adresses à risque : au moins un échec');
ok(st.hours.every(h => h.h >= 0 && h.h <= 23), 'heures 0–23');
ok((await A('GET', 'stats/delivery?days=30&min=1')).period.days === 30, 'période 30 jours');
ok((await A('GET', 'stats/delivery?from=2026-01-01&to=2026-12-31')).period.from === '2026-01-01', 'période personnalisée');
ok((await D('GET', 'stats/delivery')).s === 403, 'livreur : refusé');
ok((await S('GET', 'stats/delivery')).s === 403, 'boutique : refusé');
const sg = await G('GET', 'stats/delivery');
ok(sg.s === 200 && sg.kpis.resolved <= st.kpis.resolved, 'responsable : limité à son agence');

console.log('2. Priorité intelligente');
const geo = await G('GET', 'geo');
const ag = geo.agencies.find(a => a.name === 'Agence Gafsa'), city = geo.cities.find(c => c.id === ag.city_id), zone = geo.zones.find(z => z.city_id === city.id);
// a client who refused before: create, then look at its score
const mkO = n => G('POST', 'orders', { client_name: 'Prio ' + n, client_phone: '+216 55 70' + String(n).padStart(2, '0') + ' 000', address: 'Rue prio ' + n, dest_city_id: city.id, zone_id: zone.id, cod: 30 });
const o1 = (await mkO(1)).order;
ok(!!o1, 'colis créé');
const pr = await G('GET', 'insights/priority');
ok(pr.s === 200 && pr.summary && Array.isArray(pr.groups), 'liste organisée', pr);
const items = pr.groups.flatMap(g => g.items);
ok(items.length === pr.summary.total, 'tous les colis sont dans un groupe');
ok(items.every(i => i.score >= 0 && i.score <= 100 && ['high', 'mid', 'low'].includes(i.level)), 'score 0–100 et niveau');
ok(items.every(i => ['call', 'rdv', 'first', 'normal'].includes(i.action)), 'action conseillée');
ok(items.every(i => i.level !== 'low' || i.action === 'call'), 'colis à risque → appeler');
ok(items.some(i => i.id === o1.id), 'le nouveau colis est classé');
ok(pr.groups.every((g, i, a) => !i || a[i - 1].expected >= g.expected), 'groupes : les plus livrables d’abord');
ok(pr.summary.high + pr.summary.mid + pr.summary.low === pr.summary.total, 'résumé cohérent');
ok((await G('GET', 'insights/priority?scope=ongoing')).s === 200, 'colis chez les livreurs');
ok((await G('GET', 'insights/priority?scope=all')).summary.total >= pr.summary.total, 'tous les actifs ⊇ à affecter');
const sc = await G('GET', 'insights/score?ids=' + o1.id);
ok(sc.scores?.length === 1 && sc.scores[0].id === o1.id, 'score d’un colis précis', sc);
ok((await G('GET', 'insights/score')).s === 400, 'score sans ids : 400');
ok((await D('GET', 'insights/priority')).s === 403, 'livreur : refusé');
ok((await S('GET', 'insights/score?ids=' + o1.id)).s === 403, 'boutique : refusé');
// another agency's parcel is not scored for the Gafsa manager
const sousse = geo.agencies.find(a => a.name !== 'Agence Gafsa');
if (sousse) {
  const all = await A('GET', 'insights/priority?scope=all&agency_id=' + sousse.id);
  const foreign = all.groups.flatMap(g => g.items).find(i => !items.some(x => x.id === i.id));
  if (foreign) ok((await G('GET', 'insights/score?ids=' + foreign.id)).scores.length === 0, 'responsable : colis d’une autre agence ignoré');
  else ok(true, 'pas de colis d’une autre agence à tester');
}

console.log('3. Score pendant la création du colis');
const pv = await G('POST', 'insights/preview', { client_phone: '+216 55 700 100', address: 'Rue prio 1', dest_city_id: city.id, zone_id: zone.id });
ok(pv.s === 200 && pv.score >= 0 && pv.score <= 100 && Array.isArray(pv.reasons), 'aperçu du score (rien enregistré)', pv);
ok((await G('POST', 'insights/preview', { client_phone: '12' })).score === null, 'numéro incomplet : pas de score');
ok((await S('POST', 'insights/preview', { client_phone: '+216 55 700 100', dest_city_id: city.id })).s === 200, 'boutique : aperçu autorisé');
ok((await D('POST', 'insights/preview', { client_phone: '+216 55 700 100' })).s === 403, 'livreur : refusé');

console.log(`\n${pass} réussis, ${failN} échoués`);
process.exit(failN ? 1 : 0);
