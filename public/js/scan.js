/* SADEN — §9 QR codes, printable 10×15 label and camera scanner (BarcodeDetector, html5-qrcode fallback, manual entry).
   The scanner lives in its own layer outside #root so the camera survives the app's re-renders. */

const LIBS={
  qr:'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  html5qr:'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  jspdf:'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
};
const libLoads={};
function loadLib(k){
  return libLoads[k]||(libLoads[k]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=LIBS[k];s.async=true;s.onload=()=>res();s.onerror=()=>{delete libLoads[k];rej(new Error('Bibliothèque indisponible (hors connexion ?)'));};document.head.appendChild(s);}));
}

/** QR code as inline SVG (content = parcel reference). Loads the library on first use, then re-renders. */
function qrSvg(text,px=72){
  if(typeof qrcode==='undefined'){loadLib('qr').then(()=>render()).catch(()=>{});return `<div style="width:${px}px;height:${px}px;border:1px solid var(--line);border-radius:4px;background:repeating-linear-gradient(45deg,var(--stripe) 0 2px,transparent 2px 6px)"></div>`;}
  const q=qrcode(0,'M');q.addData(String(text));q.make();
  return `<div style="width:${px}px;height:${px}px;background:#fff;border-radius:4px;line-height:0">${q.createSvgTag({cellSize:4,margin:2,scalable:true})}</div>`;
}

/* ---------- printable label 10×15 cm ---------- */
/* 10×15 label: one label per page (A6 / thermal 100×150) or four per A4 sheet; same markup for both. */
const LABEL_CSS=`
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif}
  .inv{width:100%;border-collapse:collapse;font-size:7.5pt}.inv th{background:#e6e6e6;font-weight:700;text-align:start;padding:.5mm 1.2mm}.inv td{padding:.6mm 1.2mm;border-bottom:0.2mm solid #999}.inv th:not(:first-child),.inv td:not(:first-child){text-align:end;white-space:nowrap}.inv td:first-child{max-width:52mm;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tot{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:.6mm 1.4mm;font-size:7.5pt;align-items:center}.tot b{background:#e6e6e6;padding:.4mm 1.2mm;font-weight:700;margin-inline-end:1.2mm}
  .l{width:100mm;height:150mm;padding:3.5mm;display:flex;flex-direction:column;gap:1.4mm;overflow:hidden}.l>*{flex-shrink:0}.l>.rmk{flex:1 1 0;min-height:4.5mm}
  .row{display:flex;justify-content:space-between;align-items:center;gap:2.5mm}.box{border:0.4mm solid #000;border-radius:2mm;padding:2.2mm 2.5mm}
  .k{font-size:6.8pt;text-transform:uppercase;letter-spacing:.08em;color:#333;font-weight:700}.v{font-size:10pt;font-weight:700}.big{font-size:15pt;font-weight:800;line-height:1.1}
  .head{display:flex;align-items:stretch;gap:2mm}.band{flex:1;background:#000;color:#fff;border-radius:2mm;padding:1.8mm 2.5mm;display:flex;align-items:center;gap:2.2mm}
  .band img{width:12mm;height:12mm;object-fit:contain;background:#fff;border-radius:2mm;padding:.5mm}
  .tri{width:21mm;border:0.7mm solid #000;border-radius:2mm;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
  .tri b{font-size:20pt;letter-spacing:.02em}.tri span{font-size:5.5pt;letter-spacing:.1em;text-transform:uppercase;margin-top:.6mm}
  .qr{width:27mm;height:27mm;flex-shrink:0}.qr svg{width:100%;height:100%}
  .bc{display:flex;justify-content:center}.bc svg{width:74mm;height:auto;display:block}
  .dest{border-width:0.8mm;padding:0;overflow:hidden}.dest .in{padding:2.2mm 2.5mm}
  .zone{background:#000;color:#fff;padding:1.6mm 2.5mm;font-size:13pt;font-weight:800;text-transform:uppercase;letter-spacing:.02em;display:flex;justify-content:space-between;gap:2mm}
  .cod{background:#000;color:#fff;border-color:#000}.cod .k{color:#fff}
  @media screen{body{background:#ddd}.l{margin:10px auto;background:#fff;box-shadow:0 2px 10px #0003}}
  `;
/* Désignation + TVA block (amounts are TTC: HT = TTC / 1.19). Base: COD, else the declared goods value. */
const LABEL_VAT=19;
function labelInvoice(o){
  const ttc=o.payment_mode!=='prepaid'&&+o.cod>0?+o.cod:+o.goods_value>0?+o.goods_value:0;
  const notes=o.notes?`<div style="font-size:7.5pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>Note :</b> ${esc(o.notes)}</div>`:'';
  if(!ttc)return (o.description?`<div style="font-size:8pt"><b>Contenu :</b> ${esc(o.description)}</div>`:'')+notes;
  const n=Math.max(1,parseInt(o.pieces)||1),r3=v=>(Math.round(v*1000)/1000).toFixed(3),ht=ttc/(1+LABEL_VAT/100);
  return `<table class="inv"><thead><tr><th>Désignation</th><th>P.U</th><th>Qté</th><th>Total</th></tr></thead>
    <tbody><tr><td dir="auto">${esc(o.description||'Marchandise')}</td><td>${r3(ttc/n)}</td><td>${n}</td><td>${r3(ttc)}</td></tr></tbody></table>
  <div class="tot"><span>Total HT</span><b>${r3(ht)} DT</b><span>TVA</span><b>${LABEL_VAT} %</b><span>Total TTC</span><b>${r3(ttc)} DT</b></div>${notes}`;
}
function labelBody(o){
  const q=qrcode(0,'M');q.addData(o.ref);q.make();
  const qr=q.createSvgTag({cellSize:4,margin:0,scalable:true});
  const u=L().tnd,paid=o.payment_mode==='prepaid'||!(+o.cod);
  const code=/^[A-Z]{3}\d/.test(o.ref)?o.ref.slice(0,3):'SD';
  return `<div class="l">
  <div class="head"><div class="band"><img src="${BRAND.logoPrint}" alt=""><div style="display:flex;flex-direction:column;line-height:1.05"><b style="font-size:13pt;letter-spacing:.08em">${esc(BRAND.name)}</b><span style="font-size:7.5pt;letter-spacing:.32em;font-weight:700">DELIVERY</span></div>
    <div style="margin-inline-start:auto;text-align:end;font-size:6.5pt;line-height:1.3;opacity:.9">Livraison partout<br>en Tunisie</div></div>
    <div class="tri"><b>${esc(code)}</b><span>tri</span></div></div>
  <div class="row"><div style="display:flex;flex-direction:column;gap:1mm;min-width:0"><div style="font-family:monospace;font-size:20pt;font-weight:700;letter-spacing:.02em">${esc(o.ref)}</div>
    <div style="font-size:8pt">${esc(dm(o.created_at))} · ${esc(o.intercity?'INTER-VILLES':'LOCAL')}${o.external_ref?' · Réf. '+esc(o.external_ref):''}</div>
    <div class="bc" style="justify-content:flex-start">${code128Svg(o.ref,{h:32,module:2,font:11})}</div></div>
    <div class="qr">${qr}</div></div>
  <div class="box dest"><div class="in"><div class="k">Destinataire</div><div class="big">${esc(o.client_name)}</div><div class="v">${esc(fmtPhone(o.client_phone))}${o.client_phone2?' · '+esc(fmtPhone(o.client_phone2)):''}</div>
    <div style="font-size:9.5pt;margin-top:1mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(o.address)}</div></div>
    <div class="zone"><span>${esc(o.zone_name||o.dest_city_name||'')}</span><span>${o.zone_name?esc(o.dest_city_name||''):''}</span></div></div>
  <div class="box"><div class="k">Expéditeur</div><div class="v">${esc(o.sender_name||o.shop_name||'')}</div><div style="font-size:8.5pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(o.sender_phone?fmtPhone(o.sender_phone):'')} ${esc(o.sender_address||'')}</div></div>
  <div class="row" style="align-items:stretch"><div class="box${paid?'':' cod'}" style="flex:1;text-align:center"><div class="k">${paid?'Paiement':'À encaisser (COD)'}</div><div class="big" style="font-size:${paid?13:17}pt">${paid?'PAYÉ — rien à encaisser':esc(fmt(o.cod,u))}</div></div>
    <div class="box" style="text-align:center;min-width:24mm;display:flex;flex-direction:column;justify-content:center"><div class="k">Colis</div><div class="v">${o.pieces||1} pc${o.weight?' · '+o.weight+' kg':''}</div></div></div>
  ${labelInvoice(o)}
  <div class="rmk" style="border:0.3mm dashed #000;border-radius:2mm;padding:1mm 2.5mm;line-height:1;font-size:6.5pt;letter-spacing:.08em;text-transform:uppercase;color:#333;font-weight:700">Remarques livreur / signature</div>
  <div style="display:flex;justify-content:space-between;gap:2mm;font-size:7.5pt;border-top:0.3mm solid #000;padding-top:1.5mm"><span>${esc(o.origin_agency_name||'')} → ${esc(o.dest_agency_name||'')}</span><span>Suivi : ${esc(location.host)}/?t=${esc(o.ref)}</span></div>
  </div>`;
}
function labelsHtml(list,format='a6'){
  const a4=format==='a4';
  const page=a4?`@page{size:A4;margin:0}.sheet{width:210mm;height:296mm;display:grid;grid-template-columns:105mm 105mm;grid-template-rows:148mm 148mm;align-items:center;justify-items:center;overflow:hidden}.sheet:not(:last-child){break-after:page}.sheet .l{height:146mm}@media screen{.sheet{margin:10px auto;background:#fff;box-shadow:0 2px 10px #0003}.sheet .l{margin:0;box-shadow:none;outline:0.2mm dashed #bbb}}`
    :`@page{size:100mm 150mm;margin:0}.l{height:149.5mm}.l:not(:last-child){break-after:page}`;
  const labels=list.map(labelBody);
  const content=a4?Array.from({length:Math.ceil(labels.length/4)},(_,i)=>`<div class="sheet">${labels.slice(i*4,i*4+4).join('')}</div>`).join(''):labels.join('');
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Étiquettes (${list.length})</title><style>${page}${LABEL_CSS}</style></head><body>${content}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
}
function labelHtml(o){return labelsHtml([o],'a6');}
function printLabels(list,format){
  const w=window.open('','_blank','width=900,height=900');
  if(!w)return toast(L().popupBlocked,'err');
  w.document.write('<p style="font-family:sans-serif">…</p>');
  loadLib('qr').then(()=>{w.document.open();w.document.write(labelsHtml(list,format));w.document.close();}).catch(e=>{w.close();toast(e.message,'err');});
}
/* Zebra printers: ZPL II, 4×6 in (812×1218 dots at 203 dpi), Code 128 + QR. */
function labelsZpl(list){
  const f=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\^~\\]/g,' ').replace(/[^\x20-\x7E]/g,'').slice(0,60);
  return list.map(o=>{const cod=o.payment_mode==='prepaid'?'PAYE':(+o.cod).toFixed(3)+' TND';
    return ['^XA','^CI0','^PW812','^LL1218',
      `^FO40,30^A0N,34,34^FD${f(BRAND.full.toUpperCase())}^FS`,`^FO40,75^A0N,60,60^FD${f(o.ref)}^FS`,
      `^FO40,160^BY3^BCN,130,Y,N,N^FD${f(o.ref)}^FS`,`^FO560,20^BQN,2,5^FDQA,${f(location.host+'/?t='+o.ref)}^FS`,
      '^FO30,350^GB752,330,4^FS',`^FO50,370^A0N,26,26^FDDESTINATAIRE^FS`,`^FO50,405^A0N,46,46^FD${f(o.client_name)}^FS`,
      `^FO50,460^A0N,36,36^FD${f(fmtPhone(o.client_phone))}^FS`,`^FO50,510^FB700,3,0,L^A0N,28,28^FD${f(o.address)}^FS`,
      `^FO50,610^A0N,44,44^FD${f([o.dest_city_name,o.zone_name].filter(Boolean).join(' - '))}^FS`,
      `^FO40,710^A0N,26,26^FDEXPEDITEUR : ${f(o.sender_name||o.shop_name)}^FS`,`^FO40,750^A0N,26,26^FD${f(o.sender_phone?fmtPhone(o.sender_phone):'')}^FS`,
      '^FO30,800^GB752,120,4^FS',`^FO50,820^A0N,26,26^FDA ENCAISSER (COD)^FS`,`^FO50,855^A0N,52,52^FD${f(cod)}^FS`,
      `^FO520,855^A0N,36,36^FD${o.pieces||1} piece(s)^FS`,`^FO40,950^FB730,2,0,L^A0N,26,26^FD${f(o.description||'')}^FS`,
      `^FO40,1150^A0N,24,24^FD${f((o.origin_agency_name||'')+' -> '+(o.dest_agency_name||''))}^FS`,'^XZ'].join('\n');}).join('\n');
}
function downloadText(name,text,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
function printLabel(o){
  const w=window.open('','_blank','width=460,height=680');   // opened synchronously (popup blockers)
  if(!w)return toast(L().popupBlocked,'err');
  w.document.write('<p style="font-family:sans-serif">…</p>');
  loadLib('qr').then(()=>{w.document.open();w.document.write(labelHtml(o));w.document.close();}).catch(e=>{w.close();toast(e.message,'err');});
}

/* ---------- scanner ---------- */
const SCAN_ACTIONS={
  staff:[['reception',['Réception en agence','استلام في الوكالة']],['return',['Retour en agence','إرجاع إلى الوكالة']],['inventory',['Inventaire','الجرد']]],
  driver:[['delivery',['Ouvrir la mission','فتح المهمة']]],
};
let SC=null,camStream=null,camLoop=null,h5=null;

function openScanner(action,extra={}){
  const acts=role()==='driver'?SCAN_ACTIONS.driver:SCAN_ACTIONS.staff;
  SC={action:action||acts[0][0],agency_id:role()==='manager'?myAgency()?.id:(state.agencyFilter||''),results:[],manual:'',camera:'starting',last:{},expected:null,scanned:[],report:null,...extra};
  let layer=document.getElementById('scanlayer');
  if(!layer){
    layer=document.createElement('div');layer.id='scanlayer';
    layer.innerHTML='<div id="scanbox"><div id="scancam"></div><div id="scanui"></div></div>';
    document.body.appendChild(layer);
    layer.addEventListener('click',scanClick);layer.addEventListener('input',e=>{if(e.target.dataset.sin)SC[e.target.dataset.sin]=e.target.value;});
    layer.addEventListener('change',e=>{if(e.target.dataset.sch){SC[e.target.dataset.sch]=e.target.value;onScanSettings();}});
    layer.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.sin==='manual'){e.preventDefault();submitManual();}});
  }
  layer.dataset.sd='1';layer.dataset.theme=state.prefs.theme;layer.dataset.d=state.prefs.dir;layer.dir=lang()==='ar'?'rtl':'ltr';
  layer.style.display='flex';
  onScanSettings();startCamera();
}
function closeScanner(){
  stopCamera();SC=null;const l=document.getElementById('scanlayer');if(l)l.style.display='none';
  if(isStaff())refresh(true);
}
async function onScanSettings(){
  if(SC.action==='inventory'){
    SC.expected=null;SC.scanned=[];SC.report=null;renderScan();
    if(!SC.agency_id){renderScan();return;}
    try{SC.expected=(await api('inventory?agency_id='+encodeURIComponent(SC.agency_id))).expected;}catch(e){toast(e.message,'err');}
  }
  renderScan();
}
async function startCamera(){
  const box=document.getElementById('scancam');SC.camera='starting';renderScan();
  if('BarcodeDetector' in window&&navigator.mediaDevices?.getUserMedia){
    try{
      const supported=await BarcodeDetector.getSupportedFormats();
      const det=new BarcodeDetector({formats:['qr_code','code_128','code_39','ean_13'].filter(f=>supported.includes(f))});
      camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      const v=document.createElement('video');v.playsInline=true;v.muted=true;v.srcObject=camStream;box.replaceChildren(v);await v.play();
      camLoop=setInterval(async()=>{try{const c=await det.detect(v);if(c[0])onCode(c[0].rawValue);}catch{}},300);
      SC.camera='on';renderScan();return;
    }catch{stopCamera();}
  }
  try{
    await loadLib('html5qr');if(!SC)return;
    box.innerHTML='<div id="scancam-in"></div>';
    h5=new Html5Qrcode('scancam-in',{verbose:false});
    await h5.start({facingMode:'environment'},{fps:10,qrbox:{width:220,height:220}},txt=>onCode(txt),()=>{});
    if(SC)SC.camera='on';
  }catch{if(h5){try{h5.clear();}catch{}h5=null;}if(SC)SC.camera='error';}
  if(SC)renderScan();
}
function stopCamera(){
  clearInterval(camLoop);camLoop=null;
  if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null;}
  if(h5){const inst=h5;h5=null;try{Promise.resolve(inst.stop()).catch(()=>{}).finally(()=>{try{inst.clear();}catch{}});}catch{try{inst.clear();}catch{}}}
  const box=document.getElementById('scancam');if(box)box.replaceChildren();
}
function submitManual(){const v=(SC.manual||'').trim();if(v){SC.manual='';onCode(v,true);}}

async function onCode(raw,manual){
  if(!SC)return;
  const m=String(raw).match(/[?&]t=([^&#]+)/);let ref=m?m[1]:String(raw);try{ref=decodeURIComponent(ref);}catch{}ref=ref.trim().toUpperCase();
  if(!ref)return;
  const now=Date.now();if(!manual&&SC.last[ref]&&now-SC.last[ref]<2500)return;SC.last[ref]=now;
  navigator.vibrate?.(60);
  if(SC.handler){
    // screen-specific scan (stock entry, bordereau…): the screen decides what a code means
    try{const r=await SC.handler(ref)||{};SC.results.unshift({ref,ok:!r.extra&&!r.error,msg:r.message||'OK'});if(r.extra)navigator.vibrate?.([40,60,40]);}
    catch(e){SC.results.unshift({ref,ok:false,msg:e.message});navigator.vibrate?.([40,60,40]);}
    SC.results=SC.results.slice(0,30);renderScan();return;
  }
  if(SC.action==='inventory'&&!SC.scanned.includes(ref))SC.scanned.unshift(ref);
  const body={code:ref,action:SC.action,agency_id:SC.agency_id||undefined,manifest_id:SC.manifest_id||undefined,lat:state.myPos?.[0],lng:state.myPos?.[1]};
  try{
    const r=await api('scan',{method:'POST',body});
    SC.results.unshift({ref,ok:true,msg:r.message,client:r.order.client_name});
    if(SC.action==='delivery'){closeScanner();state.curId=r.order.id;state.lv='detail';await refresh(true);return;}
    if(SC.onScan)SC.onScan(r);
  }catch(e){SC.results.unshift({ref,ok:false,msg:e.message});navigator.vibrate?.([40,60,40]);}
  SC.results=SC.results.slice(0,30);renderScan();
}
async function finishInventory(){
  try{SC.report=await api('inventory/report',{method:'POST',body:{agency_id:SC.agency_id,scanned:SC.scanned}});}catch(e){toast(e.message,'err');}
  renderScan();
}
function scanClick(e){
  const el=e.target.closest('[data-sact]');if(!el)return;
  const a=el.dataset.sact;
  if(a==='close')closeScanner();
  else if(a==='manual')submitManual();
  else if(a==='retry')startCamera();
  else if(a==='finish')finishInventory();
}

function renderScan(){
  const ui=document.getElementById('scanui');if(!ui||!SC)return;
  const Lx=L(),li=lang()==='ar'?1:0,staff=isStaff();
  const acts=role()==='driver'?SCAN_ACTIONS.driver:SCAN_ACTIONS.staff;
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(l)}</option>`;
  const inv=SC.action==='inventory';
  const exp=SC.expected||[],expRefs=exp.map(o=>o.ref);
  const missing=exp.filter(o=>!SC.scanned.includes(o.ref)),unexpected=SC.scanned.filter(r=>!expRefs.includes(r));
  const needAgency=staff&&!SC.handler&&(inv||['reception','return'].includes(SC.action))&&role()==='admin';
  ui.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:17px">${ico('camera',16)} ${esc(Lx.scanner)}</b><button data-sact="close" class="sbtn">✕</button></div>
    ${SC.title?`<div style="font-weight:600">${esc(SC.title)}</div>`:''}
    ${staff&&!SC.handler?`<label class="slab">${esc(Lx.scanAction)}<select class="fld" data-sch="action">${acts.map(([k,l])=>opt(k,l[li],SC.action)).join('')}</select></label>`:''}
    ${SC.extraUi?SC.extraUi():''}
    ${needAgency?`<label class="slab">${esc(Lx.agencyLbl)}<select class="fld" data-sch="agency_id">${opt('',inv?Lx.choose:Lx.auto,SC.agency_id)}${G().agencies.filter(a=>a.active).map(a=>opt(a.id,a.name,SC.agency_id)).join('')}</select></label>`:''}
    <div style="font-size:12.5px;color:${SC.camera==='error'?'var(--rf)':'var(--mute)'}">${esc(SC.camera==='on'?Lx.camOn:SC.camera==='error'?Lx.camErr:Lx.camStarting)}${SC.camera==='error'?` <button data-sact="retry" class="sbtn">↻</button>`:''}</div>
    <div style="display:flex;gap:6px"><input class="fld" data-sin="manual" value="${esc(SC.manual)}" placeholder="${esc(Lx.manualRef)}" autocapitalize="characters" style="font-family:var(--mono)"><button data-sact="manual" class="sbtn" style="background:var(--orange);color:var(--onOrange);border:none">OK</button></div>
    ${inv?`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center">
        <div class="scell"><b>${SC.expected?exp.length:'…'}</b><span>${esc(Lx.invExpected)}</span></div><div class="scell"><b>${SC.scanned.length}</b><span>${esc(Lx.invScanned)}</span></div><div class="scell" style="color:${missing.length?'var(--rf)':'var(--gf)'}"><b>${SC.expected?missing.length:'…'}</b><span>${esc(Lx.invMissing)}</span></div></div>
      ${SC.report?`<div style="padding:10px;border-radius:var(--r);background:var(--gb);color:var(--gf);font-size:12.5px">${esc(Lx.invSaved)} · ${SC.report.missing.length} ${esc(Lx.invMissing)} · ${SC.report.unexpected.length} ${esc(Lx.invUnexpected)}</div>`
        :`<button data-sact="finish" class="sbtn" style="background:var(--navy);color:#fff;border:none" ${SC.agency_id?'':'disabled'}>${esc(Lx.invFinish)}</button>`}
      ${missing.length?`<details><summary style="cursor:pointer;font-size:12.5px">${esc(Lx.invMissing)} (${missing.length})</summary><div class="slist">${missing.map(o=>`<span>${esc(o.ref)} · ${esc(o.client_name)}</span>`).join('')}</div></details>`:''}
      ${unexpected.length?`<details open><summary style="cursor:pointer;font-size:12.5px;color:var(--wf)">${esc(Lx.invUnexpected)} (${unexpected.length})</summary><div class="slist">${unexpected.map(r=>`<span>${esc(r)}</span>`).join('')}</div></details>`:''}`:''}
    <div class="slist">${SC.results.map(r=>`<span style="color:${r.ok?'var(--gf)':'var(--rf)'}">${r.ok?'✓':'✕'} <b style="font-family:var(--mono)">${esc(r.ref)}</b> ${esc(r.client?'· '+r.client+' · ':'· ')}${esc(r.msg)}</span>`).join('')||`<span style="color:var(--mute)">${esc(Lx.scanHint)}</span>`}</div>`;
}

/* styles of the scanner layer (outside the themed root: reuse the theme tokens through data-sd) */
(function(){const st=document.createElement('style');st.textContent=`
#scanlayer{position:fixed;inset:0;z-index:3000;background:rgba(3,3,3,.7);display:none;align-items:flex-start;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 10px 12px;overflow:auto}
#scanbox{width:100%;max-width:440px;background:var(--surface,#fff);color:var(--ink,#111);border-radius:14px;overflow:hidden;font-family:var(--font,sans-serif);font-size:14px}
#scancam{background:#000;min-height:220px;display:flex;align-items:center;justify-content:center}#scancam video,#scancam-in{width:100%;max-height:46vh;object-fit:cover}
#scanui{padding:14px;display:flex;flex-direction:column;gap:10px}
.sbtn{padding:8px 12px;border-radius:8px;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:inherit;font-weight:700;cursor:pointer}
.slab{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mute,#666)}.slist{display:flex;flex-direction:column;gap:4px;font-size:12.5px;max-height:26vh;overflow:auto}
.scell{display:flex;flex-direction:column;padding:8px;border-radius:8px;background:var(--surface2,#eee)}.scell b{font-size:20px}.scell span{font-size:11px;color:var(--mute,#666)}`;document.head.appendChild(st);})();

Object.assign(K,{
  scanner:['Scanner','الماسح'],scanAction:['Action du scan','نوع العملية'],camOn:['Caméra active — visez le QR code du colis.','الكاميرا تعمل — وجّهها نحو رمز الطرد.'],camStarting:['Ouverture de la caméra…','تشغيل الكاميرا…'],
  camErr:['Caméra indisponible : saisissez la référence.','الكاميرا غير متاحة: أدخل المرجع.'],manualRef:['Saisie manuelle : SD-…','إدخال يدوي: SD-…'],scanHint:['Les colis scannés apparaissent ici.','تظهر الطرود الممسوحة هنا.'],
  invExpected:['attendus','متوقعة'],invScanned:['scannés','ممسوحة'],invMissing:['manquants','ناقصة'],invUnexpected:['non attendus','غير متوقعة'],invFinish:['Terminer l’inventaire','إنهاء الجرد'],invSaved:['Inventaire enregistré','تم حفظ الجرد'],
  label:['Étiquette','الملصق'],popupBlocked:['Autorisez les fenêtres pop-up pour imprimer.','اسمح بالنوافذ المنبثقة للطباعة.'],scanBtn:['Scanner','مسح'],
});
