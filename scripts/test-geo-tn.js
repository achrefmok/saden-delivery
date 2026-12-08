// Import of the reference geography of Tunisia (npm run test:geo-tn): only adds what is missing, no duplicates,
// existing rows (names, coordinates, codes, agency zones) untouched, admin only. LOCAL server only.
const B = (process.env.SADEN_URL || 'http://localhost:3000').replace(/\/$/, '') + '/api/';
if (!/\/\/(localhost|127\.0\.0\.1)[:/]/.test(B)) { console.error('Refusé : serveur local uniquement.'); process.exit(2); }
let pass = 0, failN = 0;
const ok = (c, msg, extra) => { if (c) { pass++; console.log('  ✓', msg); } else { failN++; console.log('  ✗', msg, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ''); } };
const login = async id => (await (await fetch(B + 'auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ login: id, password: 'saden123' }) })).json()).token;
const mk = T => async (method, p, body) => { const r = await fetch(B + p, { method, headers: { authorization: 'Bearer ' + T, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; };
const A = mk(await login('20000000')), G = mk(await login('20000001'));
const key = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const before = await A('GET', 'geo');
ok((await G('POST', 'geo/import-tunisia')).s === 403, 'responsable : import refusé');
const r1 = await A('POST', 'geo/import-tunisia');
ok(r1.s === 200 && r1.reference.governorates === 24 && r1.reference.delegations > 250, 'référence : 24 gouvernorats, ' + r1.reference?.delegations + ' délégations', r1);
const g = r1.geo;
ok(g.governorates.length >= 24, g.governorates.length + ' gouvernorats');
const govKeys = g.governorates.map(x => key(x.name));
ok(new Set(govKeys).size === govKeys.length, 'aucun gouvernorat en double');
ok(['tunis', 'sfax', 'sousse', 'gabes', 'kebili', 'lekef'].every(k => govKeys.includes(k)), 'Tunis, Sfax, Sousse, Gabès, Kébili, Le Kef présents');
ok(g.zones.length >= before.zones.length + r1.added.zones && r1.added.zones > 200, r1.added.zones + ' délégations ajoutées');
for (const c of g.cities) { const z = g.zones.filter(x => x.city_id === c.id).map(x => key(x.name)); if (new Set(z).size !== z.length) { ok(false, 'doublon de zone dans ' + c.name); break; } }
ok(true, 'aucune zone en double dans une ville');
const keep = before.cities.every(c => { const n = g.cities.find(x => x.id === c.id); return n && n.name === c.name && n.lat === c.lat && n.lng === c.lng; });
ok(keep, 'villes existantes inchangées (nom, coordonnées)');
ok(before.zones.every(z => g.zones.some(x => x.id === z.id && x.name === z.name)), 'zones existantes conservées');
ok(before.agencies.every(a => JSON.stringify(g.agencies.find(x => x.id === a.id)?.zone_ids) === JSON.stringify(a.zone_ids)), 'zones des agences inchangées');
const gafsa = g.cities.find(c => key(c.name) === 'gafsa');
ok(g.zones.some(z => z.city_id === gafsa.id && key(z.name) === 'metlaoui'), 'Métlaoui ajoutée à Gafsa');
ok(g.zones.filter(z => z.city_id === gafsa.id && key(z.name) === 'elksar').length === 1, 'El Ksar (déjà présente) non dupliquée');
const r2 = await A('POST', 'geo/import-tunisia');
ok(r2.added.governorates + r2.added.cities + r2.added.zones === 0, 'deuxième import : rien ajouté', r2.added);
const tunis = g.cities.find(c => key(c.name) === 'tunis'), zt = g.zones.find(z => z.city_id === tunis.id);
const o = await A('POST', 'orders', { client_name: 'Test Tunis', client_phone: '+216 22 444 555', address: 'Rue de Marseille', dest_city_id: tunis.id, zone_id: zt.id, cod: 20, origin_agency_id: g.agencies[0].id });
ok(o.order && /^TUN\d{5}$/.test(o.order.ref), 'colis vers Tunis : référence ' + o.order?.ref, o);
console.log(`\n${pass} réussis, ${failN} échoués`);
process.exit(failN ? 1 : 0);
