// Frais de livraison / de retour (npm run test:return-fees): default rules 4 TND local / 8 TND inter-villes, return fee
// 1 TND local / 3 TND inter-villes (or the rule's own value), frozen on the order, deducted from the shop settlement
// and the agency cash once the parcel is handed back. LOCAL server on a freshly seeded DB only.
const B = (process.env.SADEN_URL || 'http://localhost:3000').replace(/\/$/, '') + '/api/';
if (!/\/\/(localhost|127\.0\.0\.1)[:/]/.test(B)) { console.error('Refusé : ce test modifie les données, serveur local uniquement.'); process.exit(2); }
let pass = 0, failN = 0;
const ok = (c, msg, extra) => { if (c) { pass++; console.log('  ✓', msg); } else { failN++; console.log('  ✗', msg, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : ''); } };
async function login(id, pw = 'saden123') {
  const r = await fetch(B + 'auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ login: id, password: pw }) });
  return (await r.json()).token || null;
}
const mk = T => async (method, p, body) => {
  const r = await fetch(B + p, { method, headers: { authorization: 'Bearer ' + T, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, ...(await r.json().catch(() => ({}))) };
};
const A = mk(await login('20000000')), G = mk(await login('20000001'));
const near = (a, b) => Math.abs(a - b) < 0.001;

const geo = await G('GET', 'geo');
const me = (await G('GET', 'me')).agency;
const home = geo.cities.find(c => c.id === me.city_id);
const homeZone = geo.zones.find(z => z.city_id === home.id && !/périph/i.test(z.name || ''));
const far = geo.cities.find(c => c.id !== home.id && !/sousse/i.test(c.name));
const rules = (await A('GET', 'pricing')).rules;
const defLocal = rules.find(r => r.name === 'Tarif par défaut — local'), defInter = rules.find(r => r.name === 'Tarif par défaut — inter-villes');

console.log('1. Tarifs par défaut');
ok(defLocal?.price === 4, `local : 4 TND (${defLocal?.price})`);
ok(defInter?.price === 8, `inter-villes : 8 TND (${defInter?.price})`);

console.log('2. Devis à la création (contre-remboursement)');
const sim = body => G('POST', 'pricing/simulate', { payment_mode: 'cod', cod: 50, ...body });
let q = await sim({ dest_city_id: far.id });
ok(q.service === 'intercity' && q.rule.name === 'Tarif par défaut — inter-villes' && q.delivery_fee === 8, `inter-villes vers ${far.name} : livraison 8`, q);
ok(q.return_fee === 3, `inter-villes : retour 3 (${q.return_fee})`);
ok(near(q.amount_to_remit, 50 - 8), `à reverser 50 − 8 = ${q.amount_to_remit}`);
q = await sim({ dest_city_id: home.id, zone_id: homeZone?.id });
ok(q.service === 'local' && q.return_fee === 1, `local (${q.rule?.name}) : livraison ${q.delivery_fee}, retour 1 (${q.return_fee})`, q);

console.log('3. Frais de retour propres à une règle');
ok((await G('PATCH', `pricing/${defInter.id}`, { ...defInter, return_price: 5 })).s === 403, 'responsable : modification refusée');
ok((await A('PATCH', `pricing/${defInter.id}`, { ...defInter, return_price: 5 })).ok, 'administrateur : retour inter-villes 5');
ok((await sim({ dest_city_id: far.id })).return_fee === 5, 'devis : retour 5');
ok((await A('PATCH', `pricing/${defInter.id}`, { ...defInter, return_price: -1 })).s === 400, 'montant négatif refusé');
ok((await A('PATCH', `pricing/${defInter.id}`, { ...defInter, return_price: '' })).ok, 'champ vidé → valeur par défaut');
ok((await sim({ dest_city_id: far.id })).return_fee === 3, 'devis : retour 3 à nouveau');

console.log('4. Colis retourné → frais déduits du paiement de la boutique');
const shop = (await mk(await login('22000003'))('GET', 'shop/profile')).profile;
ok(!!shop, `boutique ${shop?.shop_name}`);
const before = (await G('GET', 'cash/summary')).shops.find(s => s.id === shop.id);
const cr = await G('POST', 'orders', { shop_id: shop.id, client_name: 'Client retour', client_phone: '+216 22 700 900', address: 'Rue du retour',
  dest_city_id: far.id, payment_mode: 'cod', cod: 60 });
const o = cr.order;
ok(o?.ref, `colis ${o?.ref} créé`, cr);
const det = await G('GET', `orders/${o.id}`);
const od = det.order || det;
ok(od.return_fee === 3 && od.delivery_fee === 8, `figé sur le colis : livraison ${od.delivery_fee}, retour ${od.return_fee}`, od);
for (const st of ['en_agence', 'retour', 'retour_agence', 'restitue']) {
  const r = await G('POST', 'parcels/bulk-status', { ids: [o.id], status: st, note: 'Client injoignable (test)' });
  if (r.errors?.length || r.s >= 400) { ok(false, `statut ${st}`, r); break; }
}
ok((await G('GET', `orders/${o.id}`)).order?.status === 'restitue', 'colis restitué à la boutique');
const after = (await G('GET', 'cash/summary')).shops.find(s => s.id === shop.id);
ok(near(after.return_fees - before.return_fees, 3), `caisse agence : frais de retour +3 (${before.return_fees} → ${after.return_fees})`);
ok(near(before.due - after.due, 3), `dû à la boutique −3 (${before.due} → ${after.due})`);
const today = new Date().toISOString().slice(0, 10);
const sld = (await G('POST', 'manifests', { type: 'settlement', shop_id: shop.id, period_from: today, period_to: today })).manifest;
const t = (await G('GET', `manifests/${sld.id}`)).manifest.totals;
ok(t.returned >= 1 && t.return_fees >= 3, `solde du jour : ${t.returned} retour(s), frais ${t.return_fees}`, t);
ok(near(t.honoraires, t.collected - t.due) && near(t.balance, t.due - t.rs - t.remitted_before), `net cohérent : dû ${t.due}, honoraires ${t.honoraires}, solde ${t.balance}`, t);

console.log(`\n${pass} réussis, ${failN} échoués`);
process.exit(failN ? 1 : 0);
