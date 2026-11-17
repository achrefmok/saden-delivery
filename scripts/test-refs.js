// References « GAF00001 » (3 letters of the destination governorate + counter), scanning with the new references,
// parcels scanned in a bordereau, driver settlement for prepaid vs. cash-on-delivery parcels (npm run test:refs).
// LOCAL server on a freshly seeded DB only.
const B = (process.env.SADEN_URL || 'http://localhost:3000').replace(/\/$/, '') + '/api/';
if (!/\/\/(localhost|127\.0\.0\.1)[:/]/.test(B)) { console.error('Refusé : ce test modifie les données, serveur local uniquement.'); process.exit(2); }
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
const A = mk(await login('20000000')), G = mk(await login('20000001'));
const geo = await G('GET', 'geo');
const gafsaAg = geo.agencies.find(a => a.name === 'Agence Gafsa');
const gafsaCity = geo.cities.find(c => c.id === gafsaAg.city_id), gafsaGov = geo.governorates.find(g => g.id === gafsaCity.governorate_id);
const zone = geo.zones.find(z => z.city_id === gafsaCity.id);
const otherCity = geo.cities.find(c => c.governorate_id !== gafsaGov.id && c.active !== false);
const otherGov = otherCity && geo.governorates.find(g => g.id === otherCity.governorate_id);
const mkOrder = async (n, extra = {}) => G('POST', 'orders', { client_name: 'Réf ' + n, client_phone: '+216 22 83' + String(n).padStart(2, '0') + ' 000', address: 'Rue réf ' + n,
  dest_city_id: gafsaCity.id, zone_id: zone.id, cod: 40, ...extra });

console.log('1. Références par gouvernorat de destination');
const o1 = (await mkOrder(1)).order, o2 = (await mkOrder(2)).order;
const num = r => +r.slice(3);
ok(/^GAF\d{5}$/.test(o1.ref) && num(o2.ref) === num(o1.ref) + 1, `${o1.ref} puis ${o2.ref} (Gafsa)`);
if (otherGov) {
  const zo = geo.zones.find(z => z.city_id === otherCity.id);
  const r = await A('POST', 'orders', { client_name: 'Réf autre', client_phone: '+216 22 839 000', address: 'Rue X', dest_city_id: otherCity.id, zone_id: zo?.id, cod: 10, origin_agency_id: gafsaAg.id });
  const pre = otherGov.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(le|la|les|el|l')\s*/i, '').replace(/[^a-z]/gi, '').toUpperCase().slice(0, 3);
  ok(r.order && r.order.ref.startsWith(pre) && /\d{5}$/.test(r.order.ref), `${otherGov.name} → ${r.order?.ref}`, r);
} else ok(true, 'un seul gouvernorat dans la base de test');

console.log('2. Code du gouvernorat réglable par l’administrateur');
ok((await A('PATCH', `geo/governorates/${gafsaGov.id}`, { code: 'AB' })).s === 400, 'code de 2 lettres refusé');
ok((await G('PATCH', `geo/governorates/${gafsaGov.id}`, { code: 'GFS' })).s === 403, 'responsable : modification refusée');
ok((await A('PATCH', `geo/governorates/${gafsaGov.id}`, { code: 'gfs' })).governorate?.code === 'GFS', 'code « GFS » enregistré');
const o3 = (await mkOrder(3)).order;
ok(/^GFS\d{5}$/.test(o3.ref), 'nouvelle référence avec le code : ' + o3.ref);
await A('PATCH', `geo/governorates/${gafsaGov.id}`, { code: '' });
const o4 = (await mkOrder(4)).order;
ok(num(o4.ref) === num(o2.ref) + 1 && o4.ref.startsWith('GAF'), 'code vidé → retour au préfixe automatique, compteur continu : ' + o4.ref);
ok((await A('GET', 'geo')).governorates.find(g => g.id === gafsaGov.id).name === gafsaGov.name, 'nom du gouvernorat inchangé');

console.log('3. Scan et recherche avec la nouvelle référence');
let r = await G('POST', 'stock/receive', { code: o1.ref.toLowerCase() });
ok(r.s === 200, 'réception en stock par scan (minuscules acceptées)', r);
r = await G('POST', 'stock/receive', { code: `https://saden-delivery.vercel.app/?t=${o2.ref}` });
ok(r.s === 200, 'QR de suivi (URL ?t=…) reconnu', r);
await G('POST', 'stock/receive', { code: o4.ref });
ok((await G('GET', 'parcels?refs=' + encodeURIComponent(o1.ref + '\n' + o4.ref))).total === 2, 'liste de codes collée');

console.log('4. Bordereau d’expédition : colis scannés');
const drivers = (await G('GET', 'fleet/drivers')).drivers.filter(d => d.active);
const d = drivers[0];
const m = (await G('POST', 'manifests', { type: 'dispatch', agency_id: gafsaAg.id, driver_id: d.id })).manifest;
r = await G('POST', `manifests/${m.id}/scan`, { code: o1.ref });
ok(r.s === 200 && !r.extra, 'colis ajouté par scan : ' + r.message, r);
r = await G('POST', `manifests/${m.id}/scan`, { code: o2.ref });
const det = await G('GET', `manifests/${m.id}`);
ok(det.items.length === 2 && det.items.every(i => [o1.ref, o2.ref].includes(i.ref)), '2 colis sur le bordereau');
ok((await G('POST', `manifests/${m.id}/scan`, { code: 'GAF99999' })).s >= 400 || (await G('GET', `manifests/${m.id}`)).items.length === 2, 'code inconnu non ajouté');
await G('DELETE', `manifests/${m.id}`);

console.log('5. Solde du livreur : payé d’avance / paiement à la livraison');
const pre = (await mkOrder(5, { payment_mode: 'prepaid', cod: 0 })).order, cod = (await mkOrder(6, { cod: 80 })).order;
const full = async id => (await G('GET', `orders/${id}`)).order;
const fp = await full(pre.id), fc = await full(cod.id);
ok(fp.cod === 0 && fp.amount_to_remit === -fp.delivery_fee, `payé d’avance : rien à encaisser, la boutique doit les frais (${fp.amount_to_remit})`);
ok(fc.amount_to_remit === Math.round((80 - fc.delivery_fee - (fc.saden_revenue - fc.delivery_fee + fc.driver_share)) * 1000) / 1000, `à la livraison : la boutique reçoit COD − frais − commission (${fc.amount_to_remit})`);
for (const o of [pre, cod]) await G('POST', 'stock/receive', { code: o.ref });
await G('POST', 'fleet/assign', { order_ids: [pre.id, cod.id], driver_id: d.id });
const DR = mk(await login(d.phone.replace(/\D/g, '').slice(-8)));
await DR('POST', 'me/status', { status: 'dispo', gps_consent: true });
for (const o of [pre, cod]) {
  for (const st of ['accepte', 'livraison', 'sur_place']) await DR('POST', `orders/${o.id}/status`, { status: st });
  r = await DR('POST', `orders/${o.id}/status`, { status: 'livre', proof_type: 'otp', otp: (await full(o.id)).otp });
}
ok((await full(pre.id)).status === 'livre' && (await full(cod.id)).status === 'livre', 'les deux colis livrés');
const today = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
const sld = (await G('POST', 'manifests', { type: 'settlement', agency_id: gafsaAg.id, driver_id: d.id, period_from: today, period_to: today })).manifest;
const sd = await G('GET', `manifests/${sld.id}`), t = sd.manifest.totals;
const lp = sd.items.find(i => i.id === pre.id), lc = sd.items.find(i => i.id === cod.id);
ok(lp && lp.amount === 0 && lp.payment_mode === 'prepaid', 'ligne payée d’avance : 0 à remettre');
ok(lc && lc.amount === 80, 'ligne à la livraison : 80 à remettre');
const expectCollected = sd.items.reduce((a, i) => a + (i.payment_mode === 'prepaid' ? 0 : i.cod), 0);
ok(Math.abs(t.collected - expectCollected) < 0.001 && Math.abs(t.balance - (t.collected - t.remitted_before)) < 0.001, `solde = encaissé (${t.collected}) − déjà versé (${t.remitted_before}) = ${t.balance}`);
ok(t.fees > 0 && t.commissions > 0 && Math.abs(t.balance - (t.collected - t.remitted_before)) < 0.001, `frais (${t.fees}) et gains (${t.commissions}) affichés pour information, non déduits`);
await G('DELETE', `manifests/${sld.id}`);

console.log(`\n${pass} OK, ${failN} échec(s)`);
process.exit(failN ? 1 : 0);
