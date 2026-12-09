/* SADEN — « Guide d'utilisation » : one page, open from every screen (« ? » in the top bar, and from the login page).
   Sections per role, table of contents, search, step lists, money rules, display preferences, frequent problems. */

Object.assign(K,{
  guideBtn:['Guide','الدليل'],guideTitle:['Guide d’utilisation','دليل الاستخدام'],guideLead:['Tout ce qu’il faut savoir pour utiliser SADEN, étape par étape.','كل ما تحتاجه لاستعمال سادن خطوة بخطوة.'],
  guideSearch:['Rechercher dans le guide (ex. bordereau, caisse, scan)…','ابحث في الدليل…'],guideClose:['Fermer le guide','إغلاق الدليل'],guideNone:['Aucune rubrique ne correspond.','لا توجد نتيجة.'],
  guideForYou:['Pour vous','لك'],guideAll:['Toutes les rubriques','كل الأقسام'],guideStepsK:['Étapes','الخطوات'],guideTipK:['Astuce','نصيحة'],guideWarnK:['Attention','تنبيه'],
  guideArNote:['Le guide détaillé est rédigé en français.','الدليل المفصل باللغة الفرنسية.'],
});

/* audience: a = admin, m = responsable, d = livreur, s = boutique, c = client (no login) */
const GUIDE=[
  {id:'start',icon:'sparkle',title:'Bien démarrer',who:'amdsc',body:[
    ['p','SADEN Delivery gère tout le parcours d’un colis : création par la boutique, réception à l’agence, livraison par le livreur, encaissement et règlement. Chaque personne a son propre espace.'],
    ['table',['Rôle','Se connecte avec','Ce qu’il fait'],[
      ['Administrateur','e-mail ou téléphone','tout, pour toutes les agences (tarifs, villes, comptes, journal)'],
      ['Responsable d’agence','téléphone','colis, stock, livreurs, bordereaux, caisse de son agence'],
      ['Livreur','téléphone (8 chiffres)','missions, scan, livraisons, encaissements'],
      ['Boutique (expéditeur)','téléphone','création des colis, suivi, paiements, réclamations'],
      ['Client','sans compte : n° de colis + téléphone','suivre son colis, noter la livraison']]],
    ['steps',['Ouvrez saden-delivery.vercel.app sur ordinateur ou téléphone.','Onglet « Espace pro » : saisissez votre téléphone (ou e-mail) et votre mot de passe, puis « Se connecter ».','Le menu à gauche (en haut sur téléphone) donne accès à toutes les pages de votre rôle.','Le bouton « Guide » en haut ouvre cette page à tout moment.']],
    ['tip','Sur téléphone, « Installer l’app » (en haut) ajoute SADEN à l’écran d’accueil : il s’ouvre alors comme une application.'],
  ]},
  {id:'refs',icon:'barcode',title:'Numéros de colis et codes-barres',who:'amdsc',body:[
    ['p','Chaque colis reçoit un numéro unique : les 3 lettres du gouvernorat de destination puis 5 chiffres. Exemples : GAF00001 (Gafsa), KAS00001 (Kasserine), SOU00012 (Sousse).'],
    ['list',['Le numéro est imprimé sur l’étiquette en code-barres et en QR code.','Les anciens colis gardent leur numéro « SD-… » : les deux formats se scannent de la même façon.','Un colis d’échange porte la lettre E devant le numéro du colis livré (EGAF00001).','Les bordereaux ont leur propre numéro : EXP (expédition), RET (retour), ECH (échange), TRF (inter-agences), ENV (enlèvement), SLD (solde)…']],
    ['tip','Administrateur : les 3 lettres d’un gouvernorat se changent dans Paramètres → Villes et zones (bouton à côté du gouvernorat). Laissez vide pour le calcul automatique.'],
  ]},
  {id:'scan',icon:'scan',title:'Scanner un colis',who:'amd',body:[
    ['p','Trois façons de scanner, partout où un champ « Code-barres / QR / référence » apparaît :'],
    ['list',['Douchette USB : cliquez dans le champ puis scannez, la validation est automatique.','Caméra du téléphone : bouton « Caméra » ou « Scanner », visez le code-barres ou le QR.','Saisie au clavier : tapez le numéro puis Entrée.']],
    ['steps',['Bouton « Scanner » en haut de chaque page : choisissez l’action (réception, ouverture de fiche, retour…).','Scannez les colis les uns après les autres : chaque résultat s’affiche en vert (accepté) ou en rouge (refusé, avec la raison).','Un code scanné deux fois est ignoré.']],
  ]},
  {id:'create',icon:'plus',title:'Créer un colis',who:'ams',body:[
    ['steps',['Bouton « Nouveau colis » (agence) ou « Créer » (boutique).','Client : nom, téléphone (8 chiffres), 2e téléphone si besoin, adresse.','Destination : ville puis zone. Le prix de livraison s’affiche tout de suite.','Paiement : « À la livraison » avec le montant à encaisser, ou « Payé d’avance » (le livreur n’encaisse rien).','Cochez « Colis d’échange » si un article doit être récupéré chez le client.','Validez : le numéro (ex. GAF00001) est créé et l’étiquette peut être imprimée.']],
    ['tip','Boutique : pour beaucoup de colis, utilisez l’import Excel (modèle téléchargeable dans la page de création).'],
    ['warn','Un montant négatif est refusé ; un champ obligatoire manquant est signalé par son nom.'],
  ]},
  {id:'stock',icon:'warehouse',title:'Réception en stock',who:'am',body:[
    ['p','Un colis n’est « en stock » qu’après avoir été scanné à son arrivée dans l’agence.'],
    ['steps',['Menu Stock → « Entrée en stock ».','Scannez chaque colis reçu (douchette, caméra ou saisie).','Le colis passe à « Reçu en agence » : il peut être affecté à un livreur ou mis sur un bordereau.']],
    ['list',['Inventaire : Bordereaux → Inventaire, scannez tout le stock ; les manquants et les colis en trop sont listés.','Anomalies (manquant, endommagé, code inconnu) : elles restent ouvertes jusqu’à validation par un responsable.']],
  ]},
  {id:'assign',icon:'route',title:'Affecter les colis aux livreurs',who:'am',body:[
    ['steps',['Menu Livreurs → onglet « Affectation ».','À gauche, les colis sans livreur : cherchez ou filtrez par zone, cochez les colis (ou « Tout sélectionner »).','À droite, choisissez le livreur (sa charge actuelle est affichée).','Bouton « Affecter … colis à … » : les colis apparaissent aussitôt dans l’application du livreur.']],
    ['list',['Onglet « Équipe » : statut en direct de chaque livreur, colis en main, livrés du jour, argent à reverser.','Onglet « Performance » : tableau triable (cliquez sur un titre de colonne) sur 7, 30 ou 90 jours.','Fiche livreur → Missions : un colis non commencé peut être retiré au livreur.','Bouton « Message » : le livreur reçoit une notification.']],
  ]},
  {id:'brd',icon:'file',title:'Bordereaux (expédition, retour, échange…)',who:'am',body:[
    ['p','Un bordereau est le document qui accompagne un mouvement de colis. Il se prépare, se valide, puis s’imprime ou s’exporte en PDF.'],
    ['steps',['Menu Bordereaux → choisissez le type en haut (Expédition, Retour, Échange, Inter-agences…).','« Nouveau bordereau » : choisissez le livreur (ou l’agence de destination).','Zone « Scanner les colis du bordereau » : scannez tous les colis à mettre dessus.','« Créer le bordereau » : les colis scannés sont ajoutés automatiquement.','Vérifiez la liste, puis « Valider ». Imprimez ou exportez le PDF pour signature.']],
    ['table',['Type','À quoi il sert'],[
      ['Expédition','remettre des colis à un livreur pour la tournée'],['Retour','colis que le livreur rapporte (échec, refus)'],['Échange','récupérer un article chez le client'],
      ['Inter-agences','envoyer des colis à une autre agence (réception scannée à l’arrivée)'],['Enlèvement','aller chercher les colis chez une boutique'],
      ['Retour expéditeur','rendre des colis à la boutique, avec décharge signée'],['Solde','régler l’argent d’un livreur ou d’une boutique sur une période']]],
    ['tip','Un brouillon peut encore être modifié ou supprimé ; un bordereau validé ne se supprime pas, il s’annule avec un motif.'],
  ]},
  {id:'driver',icon:'scooter',title:'Application livreur',who:'d',body:[
    ['steps',['Connectez-vous avec votre téléphone. Bouton « Commencer le service » : acceptez le partage de position (uniquement pendant le service).','Onglet Missions : la liste de vos colis du jour. Touchez un colis pour l’ouvrir.','« Itinéraire » ouvre Google Maps, « Waze » ouvre Waze. « Appeler », « SMS », « WhatsApp » contactent le client.','Après un appel, « Noter l’appel » : choisissez le résultat (joint, ne répond pas, rendez-vous…).','Suivez les étapes : Accepter → En route → Arrivé → Livré.','Preuve de livraison : code à 4 chiffres du client, photo ou signature.','En cas d’échec : « Client absent », « Refusé », « Reporté »… avec un motif. Le colis passe dans « À rapporter à l’agence ».']],
    ['list',['Onglet Enlèvements : chez la boutique, « Scanner les colis » (ou « Pris » sur chaque colis).','Bouton orange « Scanner » : ouvre directement la mission du colis scanné.','Onglet Caisse : l’argent que vous avez en main et vos versements.','Onglet Historique : vos livraisons et échecs, jour par jour.']],
    ['warn','Colis « Payé d’avance » : n’encaissez rien. Colis « À la livraison » : encaissez exactement le montant affiché.'],
  ]},
  {id:'money',icon:'wallet',title:'Argent : qui paie quoi',who:'amds',body:[
    ['table',['Cas','Le livreur encaisse','Il remet à l’agence','La boutique reçoit'],[
      ['Payé d’avance','rien','0 DT','elle doit les frais de livraison (ex. −7 DT)'],
      ['À la livraison (ex. 80 DT)','80 DT','80 DT','80 − frais − commission (ex. 73 DT)']]],
    ['list',['Frais de livraison : facturés à la boutique, retenus sur ce que Saden lui verse.','Gain du livreur (sa commission) : payé à part, il n’est jamais retiré de l’argent qu’il remet.','Solde d’un livreur = argent encaissé auprès des clients − ce qu’il a déjà versé.']],
    ['steps',['Caisse → « Remises livreurs » : « Encaisser » quand le livreur remet son argent ; « Payer » pour lui verser ses gains.','Caisse → « Règlements boutiques » : payer ce qui est dû à chaque boutique.','Bordereaux → Solde : document récapitulatif d’une période, une seule écriture de caisse à la validation.','Fin de journée : Caisse → « Clôture du jour » (un écart doit être justifié).']],
  ]},
  {id:'ops',icon:'zap',title:'Suivi des colis, problèmes et tâches',who:'am',body:[
    ['list',['Suivi colis : colis en échec, rendez-vous, colis signalés ou en souffrance.','Appeler le client depuis la fiche, noter le résultat, programmer un rendez-vous (une tâche est créée).','L’icône ✓ en haut compte les tâches ouvertes de l’agence.','Réclamations : chaque réclamation client ou boutique se traite et se clôt avec une réponse.']],
  ]},
  {id:'smart',icon:'sparkle',title:'Priorités et statistiques de livraison',who:'am',body:[
    ['list',['Statistiques → « Livraison & réussite » : en combien de temps les colis sont livrés (moyenne, médiane, 90 %), les villes, délégations et adresses qui réussissent le mieux, les adresses à risque, les meilleures heures et jours.','Menu → « Priorités » : chaque colis actif reçoit un score de 0 à 100 = sa chance d’être livré, calculée sur l’historique (client, adresse, délégation, ville, boutique, tentatives).','Vert = livraison probable, jaune = à surveiller, rouge = appelez le client avant de le faire sortir.']],
    ['steps',['Ouvrez « Priorités » le matin, onglet « À affecter ».','Appelez d’abord les colis rouges (bouton « Appeler avant la sortie ») pour confirmer l’adresse et la présence.','Affectez les délégations dans l’ordre proposé : rendez-vous, puis colis anciens ou déjà tentés, puis les plus sûrs.','Onglet « Chez les livreurs » : même classement pour les colis déjà partis.']],
    ['list',['Création d’un colis : écrivez la délégation dans l’adresse (ex. « Rue 5, La Marsa ») — la ville et la zone se choisissent toutes seules.','Dès que le téléphone est saisi, la chance de livraison s’affiche : rouge = appelez le client pour confirmer avant d’expédier.','La fiche d’un colis actif montre aussi sa chance de livraison.']],
    ['warn','Le score est une aide : il ne change aucun statut et ne bloque aucun colis.'],
  ]},
  {id:'shop',icon:'store',title:'Espace boutique',who:'s',body:[
    ['steps',['Accueil : colis livrés, en cours, montants chez Saden.','Créer : un colis à la fois, ou import Excel.','Colis en attente : imprimer les étiquettes, modifier ou annuler (tant que non enlevé), demander un enlèvement.','Historique : tous vos colis, filtres, export Excel ; fiche colis avec parcours et appels.','Paiements : les bordereaux de solde validés, le détail colis par colis.','Réclamations : en 3 étapes (colis, type, envoi).']],
  ]},
  {id:'client',icon:'search',title:'Suivre un colis (client)',who:'c',body:[
    ['steps',['Page de connexion → onglet « Suivre mon colis ».','Saisissez le numéro du colis (ex. GAF00001) et votre numéro de téléphone.','Vous voyez l’avancement, le livreur, l’heure estimée et le code de livraison à donner au livreur.','Après la livraison : notez le livreur ou faites une réclamation.']],
  ]},
  {id:'admin',icon:'settings',title:'Paramètres (administrateur / responsable)',who:'am',body:[
    ['list',['Comptes : créer un livreur, une boutique ou un responsable ; le mot de passe s’affiche une seule fois — notez-le.','Désactiver un compte au lieu de le supprimer (l’historique est conservé).','Tarifs : règles par agence, ville, zone, boutique, poids ; la plus précise s’applique.','Villes et zones : gouvernorats, villes, zones, code des numéros de colis.','Journal (administrateur) : qui a fait quoi, et quand.']],
  ]},
  {id:'display',icon:'eye',title:'Affichage et préférences',who:'amdsc',body:[
    ['display'],
  ]},
  {id:'faq',icon:'alert',title:'Problèmes fréquents',who:'amdsc',body:[
    ['table',['Problème','Solution'],[
      ['« Identifiant ou mot de passe incorrect »','Vérifiez les 8 chiffres du téléphone. Mot de passe oublié : demandez à votre responsable de le réinitialiser (Paramètres → Comptes → Mot de passe).'],
      ['L’écran n’a pas changé après une mise à jour','Actualisez avec Ctrl + F5 (ordinateur) ou fermez puis rouvrez l’application (téléphone).'],
      ['« Connexion à la base impossible »','La base Supabase est en pause (plan gratuit). Sur supabase.com, ouvrez le projet et cliquez « Restore » ; le site revient en 2 à 3 minutes.'],
      ['La caméra ne s’ouvre pas','Autorisez la caméra pour le site dans le navigateur, ou saisissez le numéro au clavier.'],
      ['Un colis scanné est refusé','Lisez le message rouge : colis d’une autre agence, déjà sur un bordereau, ou statut qui ne le permet pas.'],
      ['« Caisse du jour clôturée »','Un administrateur doit rouvrir la caisse du jour avant tout nouveau mouvement.']]],
  ]},
];

const guideRole=()=>({admin:'a',manager:'m',driver:'d',shop:'s'}[role()]||'c');
const gSlug=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const openGuide=sec=>{state.guide={sec:sec||null,q:'',all:!role()};render();window.scrollTo(0,0);};

function tplGuideBlock(b){
  const [k,a,c]=b;
  if(k==='p')return `<p style="margin:0;line-height:1.65">${esc(a)}</p>`;
  if(k==='list')return `<ul style="margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:6px;line-height:1.55">${each(a,x=>`<li>${esc(x)}</li>`)}</ul>`;
  if(k==='steps')return `<ol class="g-steps" style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px">${each(a,(x,i)=>`<li style="display:flex;gap:12px;align-items:flex-start;line-height:1.55"><span style="flex-shrink:0;width:28px;height:28px;border-radius:50%;background:var(--orange);color:var(--onOrange);font-weight:800;display:inline-flex;align-items:center;justify-content:center;font-size:13px">${i+1}</span><span style="padding-top:3px">${esc(x)}</span></li>`)}</ol>`;
  if(k==='tip'||k==='warn')return `<div style="display:flex;gap:10px;padding:12px 14px;border-radius:12px;background:${k==='tip'?'var(--accentSoft)':'var(--rb)'};color:${k==='tip'?'var(--ink)':'var(--rf)'};line-height:1.55">${ico(k==='tip'?'sparkle':'alert',18)}<span><b>${esc(k==='tip'?L().guideTipK:L().guideWarnK)} : </b>${esc(a)}</span></div>`;
  if(k==='table')return `<div style="overflow-x:auto;border:1px solid var(--line);border-radius:12px"><table style="width:100%;border-collapse:collapse;font-size:13px;min-width:${a.length>2?520:360}px">
    <thead><tr>${each(a,h=>`<th style="text-align:start;padding:10px 12px;background:var(--surface2);font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--mute)">${esc(h)}</th>`)}</tr></thead>
    <tbody>${each(c,r=>`<tr>${each(r,(v,i)=>`<td style="padding:10px 12px;border-top:1px solid var(--line);vertical-align:top;${i?'':'font-weight:700'}">${esc(v)}</td>`)}</tr>`)}</tbody></table></div>`;
  if(k==='display'){const Lx=L(),r=role(),opt=(on_,label,go)=>`<button ${on(go)} style="${css({...chip(on_),borderRadius:12})}">${esc(label)}</button>`;
    return `<div style="display:flex;flex-direction:column;gap:14px">
      <div style="display:flex;flex-direction:column;gap:6px"><b>Langue</b><div style="display:flex;gap:6px;flex-wrap:wrap">${opt(lang()==='fr','Français',()=>setPref({lang:'fr'}))}${opt(lang()==='ar','العربية',()=>setPref({lang:'ar'}))}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px"><b>Thème</b><div style="display:flex;gap:6px;flex-wrap:wrap">${opt(state.prefs.theme==='light','Clair',()=>setPref({theme:'light'}))}${opt(state.prefs.theme==='dark','Sombre',()=>setPref({theme:'dark'}))}</div></div>
      ${when(r==='admin'||r==='manager',()=>`<div style="display:flex;flex-direction:column;gap:6px"><b>Disposition</b><div style="display:flex;gap:6px;flex-wrap:wrap" data-density>${opt(state.prefs.dir==='a','Bureau (menu à gauche)',()=>setPref({dir:'a'}))}${opt(state.prefs.dir==='b','Aéré (menu en haut)',()=>setPref({dir:'b'}))}${opt(state.prefs.dir==='c','Terrain (gros boutons)',()=>setPref({dir:'c'}))}</div>
        <span style="font-size:12.5px;color:var(--mute)">« Terrain » convient aux tablettes et au comptoir ; « Bureau » à un écran d’ordinateur.</span></div>`)}
    </div>`;}
  return '';
}

function tplGuide(){
  const Lx=L(),g=state.guide,me=guideRole(),q=gSlug(g.q||'').trim();
  const mine=GUIDE.filter(s=>g.all||s.who.includes(me));
  const text=s=>gSlug(s.title+' '+JSON.stringify(s.body));
  const list=q?GUIDE.filter(s=>text(s).includes(q)):mine;
  const close=()=>{state.guide=null;render();};
  const toc=`<nav aria-label="${esc(Lx.guideTitle)}" class="g-toc" style="display:flex;flex-direction:column;gap:2px">
    ${each(list,s=>`<button type="button" data-gtoc="${s.id}" ${on(()=>{document.getElementById('g-'+s.id)?.scrollIntoView({behavior:'smooth',block:'start'});})} style="display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;color:var(--ink);background:transparent;border:0;cursor:pointer;text-align:start;font:inherit;font-weight:600;font-size:13.5px">${ico(s.icon,17)}${esc(s.title)}</button>`)}</nav>`;
  return `<main data-guide style="flex:1;display:flex;justify-content:center;padding:20px 16px 48px">
  <div style="width:100%;max-width:1080px;display:flex;flex-direction:column;gap:18px">
    <section style="border-radius:20px;padding:24px;background:var(--chrome);color:#fff;display:flex;gap:20px;align-items:center;flex-wrap:wrap;position:relative;overflow:hidden">
      <div style="position:absolute;inset:auto -80px -120px auto;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(242,140,0,.35),transparent 70%)"></div>
      ${brandLogo(72,18)}
      <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:6px;position:relative"><b style="font-size:26px;letter-spacing:-.02em">${esc(Lx.guideTitle)}</b><span style="color:#d4d4d4">${esc(Lx.guideLead)}</span>${lang()==='ar'?`<span style="color:#d4d4d4;font-size:12.5px">${esc(Lx.guideArNote)}</span>`:''}</div>
      <button ${on(close)} data-guide-close style="${BTN_PRIMARY};position:relative">${ico('x',16)}${esc(Lx.guideClose)}</button>
    </section>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <input class="fld" data-guide-q style="flex:1;min-width:220px;min-height:46px" placeholder="${esc(Lx.guideSearch)}" value="${esc(g.q||'')}" ${onInput(e=>{g.q=e.target.value;clearTimeout(state._gT);state._gT=setTimeout(render,200);},'guide-q')}>
      ${when(role(),()=>`<button ${on(()=>{g.all=!g.all;render();})} style="${css(chip(!g.all))}">${esc(Lx.guideForYou)}</button><button ${on(()=>{g.all=!g.all;render();})} style="${css(chip(!!g.all))}">${esc(Lx.guideAll)}</button>`)}
    </div>
    <div class="split" style="display:grid;grid-template-columns:240px minmax(0,1fr);gap:18px;align-items:start">
      <aside class="hide-sm" style="${CARD};padding:8px;position:sticky;top:12px">${toc}</aside>
      <div style="display:flex;flex-direction:column;gap:14px">
        ${list.length?each(list,s=>`<section id="g-${s.id}" data-gsec="${s.id}" style="${CARD};padding:20px;display:flex;flex-direction:column;gap:14px;scroll-margin-top:12px">
          <h2 style="margin:0;display:flex;gap:12px;align-items:center;font-size:19px;letter-spacing:-.01em"><span style="width:40px;height:40px;border-radius:12px;background:var(--accentSoft);color:var(--of);display:inline-flex;align-items:center;justify-content:center">${ico(s.icon,20)}</span>${esc(s.title)}</h2>
          ${each(s.body,tplGuideBlock)}</section>`):`<div style="${CARD}">${emptyState(Lx.guideNone)}</div>`}
      </div>
    </div>
  </div></main>`;
}
