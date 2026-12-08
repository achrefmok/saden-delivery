// Reference geography of Tunisia: the 24 governorates, each with its chef-lieu (city) and its délégations (zones),
// following the model already used by SADEN (governorate → city → zones, zones are served by agencies).
// importTunisia() only ADDS what is missing (names compared without case / accents): existing governorates, cities,
// zones, codes, coordinates and agency links are never modified. Safe to run several times.
import { q, one } from './db.js';

/** [governorate, [lat, lng] of the chef-lieu, délégations] */
export const TUNISIA = [
  ['Tunis', [36.8065, 10.1815], ['Bab El Bhar', 'Bab Souika', 'Carthage', 'Cité El Khadra', 'Djebel Jelloud', 'El Kabaria', 'El Menzah', 'El Omrane', 'El Omrane Supérieur', 'El Ouardia', 'Ettahrir', 'Ezzouhour', 'Hraïria', 'La Goulette', 'La Marsa', 'Le Bardo', 'Le Kram', 'Médina', 'Séjoumi', 'Sidi El Béchir', 'Sidi Hassine']],
  ['Ariana', [36.8625, 10.1956], ['Ariana Ville', 'Ettadhamen', 'Kalâat el-Andalous', 'La Soukra', 'Mnihla', 'Raoued', 'Sidi Thabet']],
  ['Ben Arous', [36.7531, 10.2189], ['Ben Arous', 'Bou Mhel el-Bassatine', 'El Mourouj', 'Ezzahra', 'Fouchana', 'Hammam Chott', 'Hammam Lif', 'Médina Jedida', 'Mégrine', 'Mohamedia', 'Mornag', 'Radès']],
  ['Manouba', [36.8101, 10.0956], ['Borj El Amri', 'Djedeida', 'Douar Hicher', 'El Batan', 'La Manouba', 'Mornaguia', 'Oued Ellil', 'Tebourba']],
  ['Nabeul', [36.4561, 10.7376], ['Béni Khalled', 'Béni Khiar', 'Bou Argoub', 'Dar Chaâbane El Fehri', 'El Haouaria', 'El Mida', 'Grombalia', 'Hammam Ghezèze', 'Hammamet', 'Kélibia', 'Korba', 'Menzel Bouzelfa', 'Menzel Temime', 'Nabeul', 'Soliman', 'Takelsa']],
  ['Zaghouan', [36.4029, 10.1429], ['Bir Mcherga', 'El Fahs', 'Nadhour', 'Saouaf', 'Zaghouan', 'Zriba']],
  ['Bizerte', [37.2744, 9.8739], ['Bizerte Nord', 'Bizerte Sud', 'El Alia', 'Ghar El Melh', 'Ghezala', 'Joumine', 'Mateur', 'Menzel Bourguiba', 'Menzel Jemil', 'Ras Jebel', 'Sejnane', 'Tinja', 'Utique', 'Zarzouna']],
  ['Béja', [36.7256, 9.1817], ['Amdoun', 'Béja Nord', 'Béja Sud', 'Goubellat', 'Medjez El Bab', 'Nefza', 'Téboursouk', 'Testour', 'Thibar']],
  ['Jendouba', [36.5011, 8.7802], ['Aïn Draham', 'Balta-Bou Aouane', 'Bou Salem', 'Fernana', 'Ghardimaou', 'Jendouba', 'Jendouba Nord', 'Oued Meliz', 'Tabarka']],
  ['Le Kef', [36.1826, 8.7149], ['Dahmani', 'Djerissa', 'El Ksour', 'Kalâat Khasba', 'Kalâat Senan', 'Le Kef Est', 'Le Kef Ouest', 'Nebeur', 'Sakiet Sidi Youssef', 'Sers', 'Tajerouine', 'Touiref']],
  ['Siliana', [36.0849, 9.3708], ['Bargou', 'Bou Arada', 'El Aroussa', 'El Krib', 'Gaâfour', 'Kesra', 'Makthar', 'Rouhia', 'Sidi Bou Rouis', 'Siliana Nord', 'Siliana Sud']],
  ['Sousse', [35.8256, 10.6084], ['Akouda', 'Bouficha', 'Enfidha', 'Hammam Sousse', 'Hergla', 'Kalâa Kebira', 'Kalâa Seghira', 'Kondar', "M'saken", 'Sidi Bou Ali', 'Sidi El Hani', 'Sousse Jawhara', 'Sousse Médina', 'Sousse Riadh', 'Sousse Sidi Abdelhamid', 'Zaouiet Sousse']],
  ['Monastir', [35.7643, 10.8113], ['Bekalta', 'Bembla', 'Beni Hassen', 'Jemmal', 'Ksar Hellal', 'Ksibet El Médiouni', 'Moknine', 'Monastir', 'Ouerdanine', 'Sahline', 'Sayada-Lamta-Bou Hajar', 'Téboulba', 'Zéramdine']],
  ['Mahdia', [35.5047, 11.0622], ['Bou Merdes', 'Chebba', 'Chorbane', 'El Djem', 'Essouassi', 'Hebira', 'Ksour Essef', 'Mahdia', 'Melloulèche', 'Ouled Chamekh', 'Sidi Alouane']],
  ['Sfax', [34.7406, 10.7603], ['Agareb', 'Bir Ali Ben Khalifa', 'El Amra', 'El Hencha', 'Ghraïba', 'Jebiniana', 'Kerkennah', 'Mahrès', 'Menzel Chaker', 'Sakiet Eddaïer', 'Sakiet Ezzit', 'Sfax Ouest', 'Sfax Sud', 'Sfax Ville', 'Skhira', 'Thyna']],
  ['Kairouan', [35.6781, 10.0963], ['Bou Hajla', 'Chebika', 'Echrarda', 'El Alâa', 'Haffouz', 'Hajeb El Ayoun', 'Kairouan Nord', 'Kairouan Sud', 'Nasrallah', 'Oueslatia', 'Sbikha']],
  ['Kasserine', [35.1676, 8.8365], ['El Ayoun', 'Ezzouhour', 'Fériana', 'Foussana', 'Haïdra', 'Hassi El Ferid', 'Jedelienne', 'Kasserine Nord', 'Kasserine Sud', 'Majel Bel Abbès', 'Sbeïtla', 'Sbiba', 'Thala']],
  ['Sidi Bouzid', [35.0382, 9.4849], ['Bir El Hafey', 'Cebbala Ouled Asker', 'Jilma', 'Meknassy', 'Menzel Bouzaiane', 'Mezzouna', 'Ouled Haffouz', 'Regueb', 'Sidi Ali Ben Aoun', 'Sidi Bouzid Est', 'Sidi Bouzid Ouest', 'Souk Jedid']],
  ['Gabès', [33.8815, 10.0982], ['El Hamma', 'El Métouia', 'Gabès Médina', 'Gabès Ouest', 'Gabès Sud', 'Ghannouch', 'Mareth', 'Matmata', 'Menzel El Habib', 'Nouvelle Matmata']],
  ['Médenine', [33.3549, 10.5055], ['Ben Gardane', 'Beni Khedache', 'Djerba Ajim', 'Djerba Houmt Souk', 'Djerba Midoun', 'Médenine Nord', 'Médenine Sud', 'Sidi Makhlouf', 'Zarzis']],
  ['Tataouine', [32.9297, 10.4518], ['Bir Lahmar', 'Dehiba', 'Ghomrassen', 'Remada', 'Smâr', 'Tataouine Nord', 'Tataouine Sud']],
  ['Gafsa', [34.4250, 8.7842], ['Belkhir', 'El Guettar', 'El Ksar', 'Gafsa Nord', 'Gafsa Sud', 'Mdhilla', 'Métlaoui', 'Moularès', 'Redeyef', 'Sened', 'Sidi Aïch']],
  ['Tozeur', [33.9197, 8.1335], ['Degache', 'Hamet El Jerid', 'Hazoua', 'Nefta', 'Tameghza', 'Tozeur']],
  ['Kébili', [33.7044, 8.9690], ['Douz Nord', 'Douz Sud', 'Faouar', 'Kébili Nord', 'Kébili Sud', 'Souk Lahad']],
];

/** Name key: lower case, no accents / punctuation / spaces (« Gabès » = « gabes », « M'saken » = « msaken »). */
export const nameKey = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Adds the missing governorates / cities / zones. Returns what was added. */
export async function importTunisia(txq = q, txone = one) {
  const added = { governorates: 0, cities: 0, zones: 0 };
  const govs = await txq(`SELECT id, name FROM governorates`);
  const cities = await txq(`SELECT id, governorate_id, name FROM cities`);
  const zones = await txq(`SELECT city_id, name FROM zones`);
  for (const [gName, [lat, lng], delegs] of TUNISIA) {
    let g = govs.find(x => nameKey(x.name) === nameKey(gName));
    if (!g) {
      g = await txone(`INSERT INTO governorates (name) VALUES ($1) RETURNING id, name`, [gName]);
      govs.push(g); added.governorates++;
    }
    let c = cities.find(x => x.governorate_id === g.id && nameKey(x.name) === nameKey(gName));
    if (!c) {
      c = await txone(`INSERT INTO cities (governorate_id, name, lat, lng) VALUES ($1, $2, $3, $4) RETURNING id, governorate_id, name`, [g.id, gName, lat, lng]);
      cities.push(c); added.cities++;
    }
    const have = new Set(zones.filter(z => z.city_id === c.id).map(z => nameKey(z.name)));
    const missing = delegs.filter(d => !have.has(nameKey(d)));
    if (missing.length) {
      const r = await txq(`INSERT INTO zones (city_id, name) SELECT $1, unnest($2::text[]) ON CONFLICT (city_id, name) DO NOTHING RETURNING id`, [c.id, missing]);
      added.zones += r.length;
    }
  }
  return added;
}
