/* SADEN — delivery insights built from past parcels:
   • « Statistiques › Livraison & réussite »: how long deliveries take, cities / délégations / addresses that succeed most,
     risky addresses, best hours and days;
   • « Priorités »: active parcels scored from the history (client, address, délégation, city, shop, attempts) and organised
     by délégation — risky ones to confirm by phone before leaving, old / promised ones first. Data: /api/stats/delivery,
     /api/insights/priority (read-only). */

const fmtDur=h=>{if(h==null)return '—';const ar=lang()==='ar';if(h<1)return Math.max(1,Math.round(h*60))+(ar?' د':' min');if(h<48)return String(Math.round(h*10)/10).replace('.',',')+(ar?' س':' h');return String(Math.round(h/24*10)/10).replace('.',',')+(ar?' ي':' j');};
const pctS=v=>v==null?'—':String(v).replace('.',',')+' %';
const LVL={high:['#12B76A','var(--gb)','var(--gf)'],mid:['#F5B544','var(--wb)','var(--wf)'],low:['#D92D20','var(--rb)','var(--rf)']};

/* ---------------------------------------------------------------- data */
function smartKey(){return (state.smartScope||'todo')+'|'+(state.agencyFilter||'');}
function ensureSmart(){
  const k=smartKey();
  if(state.smart&&state.smart.key===k&&Date.now()-state.smart.at<60000)return state.smart.d;
  if(state._smartReq===k)return state.smart&&state.smart.key===k?state.smart.d:null;
  state._smartReq=k;
  const qs=new URLSearchParams({scope:state.smartScope||'todo'});if(role()==='admin'&&state.agencyFilter)qs.set('agency_id',state.agencyFilter);
  api('insights/priority?'+qs).then(d=>{state.smart={key:k,at:Date.now(),d};}).catch(e=>{state.smart={key:k,at:Date.now(),d:null,err:e.message};})
    .finally(()=>{state._smartReq=null;if(['dash','smart'].includes(state.page))render();});
  return state.smart&&state.smart.key===k?state.smart.d:null;
}
function dlvQuery(){const f=state.dlvf||{},qs=new URLSearchParams({days:String(f.days||180)});if(f.city_id)qs.set('city_id',f.city_id);if(f.shop_id)qs.set('shop_id',f.shop_id);if(role()==='admin'&&state.agencyFilter)qs.set('agency_id',state.agencyFilter);return qs.toString();}
function ensureDlv(){
  const k=dlvQuery();
  if(state.dlv&&state.dlv.key===k)return state.dlv.d;
  if(state._dlvReq!==k){state._dlvReq=k;api('stats/delivery?'+k).then(d=>{state.dlv={key:k,d};}).catch(e=>toast(e.message,'err')).finally(()=>{state._dlvReq=null;render();});}
  return null;
}

/* ---------------------------------------------------------------- reasons */
function reasonL(r){
  const Lx=L(),ar=lang()==='ar';
  switch(r.k){
    case 'phone':return `${Lx.rClient} : ${r.d}/${r.n} ${Lx.deliveredN}`;
    case 'address':return `${Lx.rAddress} : ${r.d}/${r.n} ${Lx.deliveredN}`;
    case 'zone':case 'city':return `${r.name||'—'} : ${r.rate} %`;
    case 'shop':return `${ar?'المتجر':'Boutique'} ${r.name||''} : ${r.rate} %`;
    case 'attempts':return `${r.n} ${Lx.rAttempts}`;
    case 'waiting':return `${Lx.rWaiting} ${r.n} ${ar?'ي':'j'}`;
    case 'rdv':return Lx.rRdv;
  }
  return r.k;
}
const scoreDot=(it,size=46)=>{const c=LVL[it.level]||LVL.mid,r=size/2-4,C=2*Math.PI*r;
  return `<span title="${esc(L()['lvl_'+it.level]||'')}" style="position:relative;width:${size}px;height:${size}px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="position:absolute;inset:0;transform:rotate(-90deg)"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="4"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${c[0]}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-(it.score||0)/100)}"/></svg>
    <b style="font-family:var(--disp);font-size:${size>40?15:12}px">${it.score??'—'}</b></span>`;};
function actionChip(it){
  const Lx=L();
  if(it.action==='call')return `<a href="${esc(telHref(it.client_phone))}" onclick="event.stopPropagation()" style="${css(badge('r'))};text-decoration:none">${ico('phone',13)} ${esc(Lx.aCall)}</a>`;
  if(it.action==='rdv')return `<span style="${css(badge('i'))}">${ico('calendar',13)} ${esc(Lx.aRdv)}</span>`;
  if(it.action==='first')return `<span style="${css(badge('o'))}">${ico('zap',13)} ${esc(Lx.aFirst)}</span>`;
  return '';
}

/* ---------------------------------------------------------------- dashboard teaser */
function tplSmartTeaser(){
  const Lx=L(),d=ensureSmart();
  if(!d||!d.summary.total)return '';
  const s=d.summary;
  return `<button class="tile" ${on(()=>goPage('smart'))} data-smart-teaser style="${CARD};border:0;padding:16px;display:flex;gap:14px;align-items:center;text-align:start;cursor:pointer;color:var(--ink);width:100%">
    <span style="width:48px;height:48px;border-radius:16px;background:var(--accentSoft);color:var(--of);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${ico('sparkle',24)}</span>
    <span style="flex:1;display:flex;flex-direction:column;gap:3px;min-width:0"><b style="font-size:15px">${esc(Lx.smartTitle)}</b>
      <span style="font-size:12.5px;color:var(--mute)">${s.total} ${esc(Lx.smartToPlan)} · <b style="color:var(--gf)">${s.high} ${esc(Lx.lvs_high)}</b>${s.low?` · <b style="color:var(--rf)">${s.low} ${esc(Lx.lvs_low)}</b>`:''}</span></span>
    <span style="color:var(--mute)">${ico(lang()==='ar'?'arrowLeft':'arrowRight',18)}</span></button>`;
}

/* ---------------------------------------------------------------- « Priorités » page */
function tplSmart(){
  const Lx=L(),sc=state.smartScope||'todo',d=ensureSmart(),err=state.smart&&state.smart.key===smartKey()&&state.smart.err;
  const seg2=`<div style="display:flex;gap:6px;flex-wrap:wrap" data-smart-scope>${each([['todo',Lx.scTodo],['ongoing',Lx.scOngoing],['all',Lx.scAll]],([k,l])=>`<button ${on(()=>{state.smartScope=k;render();})} data-scope="${k}" style="${css(chip(sc===k))}">${esc(l)}</button>`)}</div>`;
  if(err)return seg2+`<div style="${CARD};padding:20px;color:var(--rf)">${esc(err)}</div>`;
  if(!d)return seg2+`<div style="${CARD};padding:24px"><span class="spin"></span></div>`;
  const s=d.summary,m=d.model;
  const stat=(v,l,c,bg)=>`<div style="background:${bg||'var(--surface2)'};border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:4px;min-width:0"><b style="font-family:var(--disp);font-size:26px;line-height:1;color:${c||'var(--ink)'}">${v}</b><span style="font-size:12px;color:var(--mute)">${esc(l)}</span></div>`;
  const head=`<div style="${CARD};border:0;padding:18px;display:flex;flex-direction:column;gap:14px" data-smart-summary>
    <div style="display:flex;gap:12px;align-items:flex-start"><span style="width:44px;height:44px;border-radius:14px;background:var(--accentSoft);color:var(--of);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${ico('sparkle',22)}</span>
      <div style="display:flex;flex-direction:column;gap:3px;min-width:0"><b style="font-size:16px">${esc(Lx.smartTitle)}</b><span style="font-size:13px;color:var(--mute);line-height:1.45">${esc(Lx.smartIntro)}</span></div></div>
    ${seg2}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px">
      ${stat(s.total,Lx.smartParcels)}${stat(s.high,Lx.lvl_high,'var(--gf)','var(--gb)')}${stat(s.mid,Lx.lvl_mid,'var(--wf)','var(--wb)')}${stat(s.low,Lx.lvl_low,'var(--rf)','var(--rb)')}${stat('≈ '+s.expected,Lx.smartExpected,'#fff','#171717')}
    </div>
    <span style="font-size:12px;color:var(--mute)">${esc(Lx.smartBase)} ${m.global!=null?m.global+' %':'—'} · ${m.history} ${esc(Lx.smartHist)}</span>
  </div>`;
  if(!s.total)return head+`<div style="${CARD};padding:8px">${emptyState(Lx.smartEmpty)}</div>`;
  const row=it=>`<div class="trow" ${on(()=>selectOrder(it.id))} data-smart-item="${it.id}" style="display:flex;gap:12px;align-items:flex-start;padding:12px 16px;border-top:1px solid var(--line);cursor:pointer">
    ${scoreDot(it)}
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px">
      <div style="display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center"><b style="font-family:var(--mono);font-size:12.5px">${esc(it.ref)}</b><span style="font-weight:600">${esc(it.client_name)}</span><span style="${css(stB(it.status))}">${esc(stL(it.status))}</span>${actionChip(it)}</div>
      <span style="font-size:12.5px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.address||'')}${it.shop_name?' · '+esc(it.shop_name):''}${it.driver_name?' · '+esc(it.driver_name):''}</span>
      ${it.reasons&&it.reasons.length?`<span style="display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px">${each(it.reasons.slice(0,3),r=>`<span style="color:${r.effect>0.05?'var(--gf)':r.effect<-0.05?'var(--rf)':'var(--mute)'}">${r.effect>0.05?'▲':r.effect<-0.05?'▼':'•'} ${esc(reasonL(r))}</span>`)}</span>`:''}
    </div>
    <span style="font-weight:700;white-space:nowrap;font-size:13px">${esc(fmt(it.cod))}</span>
  </div>`;
  const groups=each(d.groups,(g,i)=>`<div style="${CARD};border:0;overflow:hidden" data-smart-group>
    <div style="display:flex;align-items:center;gap:12px;padding:14px 16px">
      <span style="width:32px;height:32px;border-radius:50%;background:${i===0?'var(--orange)':'var(--surface2)'};color:${i===0?'#171717':'var(--ink)'};display:inline-flex;align-items:center;justify-content:center;font-weight:800;flex-shrink:0">${i+1}</span>
      <div style="flex:1;min-width:0;display:flex;flex-direction:column"><b style="font-size:15px">${esc(g.zone||g.city)}</b><span style="font-size:12px;color:var(--mute)">${esc(g.zone?g.city:'')}${g.zone?' · ':''}${g.n} ${esc(Lx.parcels)} · ${esc(Lx.smartAvg)} ${g.avg} %${g.to_call?` · <b style="color:var(--rf)">${g.to_call} ${esc(Lx.lvs_low)}</b>`:''}</span></div>
      <span style="${css(badge(g.avg>=75?'g':g.avg>=50?'w':'r'))}">≈ ${g.expected}/${g.n}</span>
    </div>${each(g.items,row)}</div>`);
  const how=`<details style="${CARD};border:0;padding:14px 18px"><summary style="cursor:pointer;font-weight:700">${esc(Lx.smartHow)}</summary>
    <ul style="margin:10px 0 0;padding-inline-start:20px;display:flex;flex-direction:column;gap:6px;color:var(--mute);line-height:1.5;font-size:13px">${each(Lx.smartHowList,x=>`<li>${esc(x)}</li>`)}</ul></details>`;
  return head+groups+how;
}

/* ---------------------------------------------------------------- « Livraison & réussite » (statistics tab) */
function tplDeliveryStats(){
  const Lx=L(),f=state.dlvf||(state.dlvf={days:180,city_id:'',shop_id:''}),dd=state.data||{};
  const set=p=>()=>{state.dlvf={...state.dlvf,...p};render();};
  const filters=`<div style="${CARD};padding:var(--pad);display:flex;flex-wrap:wrap;gap:8px;align-items:end" data-dlv-filters>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${each([[30,Lx.d30],[90,Lx.d90],[180,Lx.d180],[365,Lx.d365]],([k,l])=>`<button ${on(set({days:k}))} style="${css(chip(+f.days===k))}">${esc(l)}</button>`)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end">
      <select class="fld" style="max-width:220px" ${onInput(e=>{state.dlvf={...state.dlvf,city_id:e.target.value};render();},'dlv-city')}>${each([['',Lx.city+' : '+Lx.any],...cityOptions()],([v,l])=>`<option value="${esc(v)}"${String(v)===String(f.city_id)?' selected':''}>${esc(l)}</option>`)}</select>
      <select class="fld" style="max-width:220px" ${onInput(e=>{state.dlvf={...state.dlvf,shop_id:e.target.value};render();},'dlv-shop')}>${each([['',Lx.colShop+' : '+Lx.any],...(dd.shops||[]).map(x=>[x.id,x.shop_name])],([v,l])=>`<option value="${esc(v)}"${String(v)===String(f.shop_id)?' selected':''}>${esc(l)}</option>`)}</select>
    </div></div>`;
  const s=ensureDlv();
  if(!s)return filters+`<div style="${CARD};padding:24px"><span class="spin"></span></div>`;
  const t=s.time,k=s.kpis;
  const card=(title,inner,sub)=>`<div style="${CARD};border:0;padding:var(--pad);display:flex;flex-direction:column;gap:12px;min-width:0"><div style="display:flex;flex-direction:column;gap:2px"><b style="font-size:15px">${esc(title)}</b>${sub?`<span style="font-size:12px;color:var(--mute)">${esc(sub)}</span>`:''}</div>${inner}</div>`;
  const nothing=`<span style="color:var(--mute);font-size:13px">${esc(Lx.dlvNoData)}</span>`;
  // delivery time histogram (single series → no legend; value + share on each bar)
  const bt=Math.max(1,...t.buckets.map(b=>b.n)),bsum=t.buckets.reduce((a,b)=>a+b.n,0);
  const hist=t.n?`<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-items:end;height:190px" data-dlv-hist>${each(t.buckets,(b,i)=>`<div title="${esc(Lx['bk_'+b.k]+' : '+b.n)}" style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;height:100%">
      <span style="font-size:12px;font-weight:700">${b.n}</span><span style="width:100%;max-width:56px;height:${Math.max(3,b.n/bt*130)}px;background:${i<2?'var(--orange)':'#F5B544'};border-radius:6px 6px 0 0"></span>
      <span style="font-size:11.5px;color:var(--mute);text-align:center;line-height:1.2">${esc(Lx['bk_'+b.k])}<br><b style="color:var(--ink)">${bsum?Math.round(b.n/bsum*100):0} %</b></span></div>`)}</div>`:nothing;
  const rateBar=v=>`<span style="flex:1;height:8px;background:var(--surface2);border-radius:999px;overflow:hidden;min-width:50px"><span style="display:block;height:100%;width:${v||0}%;background:${v>=90?'#12B76A':v>=75?'#F5B544':'#D92D20'};border-radius:999px"></span></span>`;
  const table=(rows,cols=true)=>rows.length?`<div style="display:flex;flex-direction:column">${each(rows,(r,i)=>`<div class="dlt" style="display:grid;grid-template-columns:22px minmax(0,1.6fr) minmax(80px,1fr) ${cols?'64px ':''}auto;gap:10px;align-items:center;padding:9px 0;border-top:${i?'1px solid var(--line)':'0'};font-size:13px" title="${esc(r.name+' : '+r.delivered+'/'+r.n)}">
      <span style="color:var(--mute);font-weight:700">${i+1}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600">${esc(r.name)}</span>
      <span style="display:flex;align-items:center;gap:8px">${rateBar(r.rate)}<b style="min-width:46px;text-align:end">${pctS(r.rate)}</b></span>
      ${cols?`<span class="hide-sm" style="color:var(--mute);text-align:end">${r.delivered}/${r.n}</span>`:''}<span style="text-align:end;white-space:nowrap">${r.avg_h!=null?esc(fmtDur(r.avg_h)):'—'}</span></div>`)}</div>`:nothing;
  const tableHead=`<div class="dlt" style="display:grid;grid-template-columns:22px minmax(0,1.6fr) minmax(80px,1fr) 64px auto;gap:10px;font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em"><span></span><span></span><span>${esc(Lx.dlvRate)}</span><span class="hide-sm" style="text-align:end">${esc(Lx.deliveredK)}</span><span style="text-align:end">${esc(Lx.dlvAvg)}</span></div>`;
  // hours: success rate of doorstep attempts by hour (bars faded when few attempts)
  const hours=s.hours.filter(h=>h.delivered+h.failed>0);
  const best=[...hours].filter(h=>h.delivered+h.failed>=3).sort((a,b)=>b.rate-a.rate||b.delivered-a.delivered)[0];
  const hoursChart=hours.length?`<div style="display:flex;gap:4px;align-items:end;height:150px;overflow-x:auto" data-dlv-hours>${each(hours,h=>{const n=h.delivered+h.failed,few=n<3;return `<div title="${esc(h.h+' h : '+pctS(h.rate)+' ('+h.delivered+'/'+n+')')}" style="flex:1;min-width:26px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%">
      <span style="font-size:10.5px;font-weight:700">${h.rate!=null?Math.round(h.rate):''}</span><span style="width:100%;max-width:26px;height:${Math.max(3,(h.rate||0)/100*100)}px;background:var(--orange);opacity:${few?.35:1};border-radius:5px 5px 0 0"></span><span style="font-size:10.5px;color:var(--mute)">${h.h}h</span></div>`;})}</div>
    <span style="font-size:12px;color:var(--mute)">${esc(Lx.dlvHoursNote)}${best?` · <b style="color:var(--ink)">${esc(Lx.dlvBestHour)} ${best.h} h – ${best.h+1} h (${pctS(best.rate)})</b>`:''}</span>`:nothing;
  const wd=s.weekdays.filter(x=>x.delivered+x.failed>0);
  const days=wd.length?`<div style="display:flex;flex-direction:column;gap:7px">${each(wd,x=>`<div style="display:grid;grid-template-columns:90px 1fr 54px;gap:8px;align-items:center;font-size:12.5px" title="${esc(Lx.wdays[x.d-1]+' : '+x.delivered+'/'+(x.delivered+x.failed))}"><span>${esc(Lx.wdays[x.d-1])}</span>${rateBar(x.rate)}<b style="text-align:end">${pctS(x.rate)}</b></div>`)}</div>`:nothing;
  const addr=(rows,risk)=>rows.length?`<div style="display:flex;flex-direction:column">${each(rows,(r,i)=>`<div style="display:flex;gap:10px;align-items:center;padding:9px 0;border-top:${i?'1px solid var(--line)':'0'};font-size:13px">
      <span style="width:30px;height:30px;border-radius:10px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;background:${risk?'var(--rb)':'var(--gb)'};color:${risk?'var(--rf)':'var(--gf)'}">${ico(risk?'alert':'pin',15)}</span>
      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}</span><b style="white-space:nowrap">${r.delivered}/${r.n}</b><span style="${css(badge(risk?'r':'g'))}">${pctS(r.rate)}</span></div>`)}</div>`:nothing;
  return `${filters}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:var(--gap)" data-dlv-kpis>
    ${kpiCard(Lx.dlvAvg,fmtDur(t.avg_h),t.n+' '+Lx.deliveredN,'clock','o')}
    ${kpiCard(Lx.dlvMedian,fmtDur(t.median_h),Lx.dlvMedianSub,'clock','i')}
    ${kpiCard(Lx.dlvP90,fmtDur(t.p90_h),Lx.dlvP90Sub,'trend','w')}
    ${kpiCard(Lx.dlvRun,t.run_min!=null?fmtDur(t.run_min/60):'—',Lx.dlvRunSub,'scooter','i')}
    ${kpiCard(Lx.dlvRateK,pctS(k.rate),k.delivered+' / '+k.resolved,'checkCircle','g')}
    ${kpiCard(Lx.firstPass,pctS(k.first_pass_rate),k.first_pass+' '+Lx.parcels,'zap','g')}
  </div>
  ${card(Lx.dlvHowLong,hist,Lx.dlvHowLongSub)}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:var(--gap)">
    ${card(Lx.dlvCities,tableHead+table(s.cities),Lx.dlvMinN.replace('{n}',s.min))}
    ${card(Lx.dlvZones,tableHead+table(s.zones),Lx.dlvMinN.replace('{n}',s.min))}
    ${card(Lx.dlvAddrTop,addr(s.addresses,false),Lx.dlvAddrTopSub)}
    ${card(Lx.dlvAddrRisk,addr(s.riskyAddresses,true),Lx.dlvAddrRiskSub)}
    ${card(Lx.dlvHours,hoursChart)}
    ${card(Lx.dlvDays,days,Lx.dlvDaysSub)}
  </div>
  <div style="${CARD};border:0;padding:14px 18px;display:flex;gap:12px;align-items:center;cursor:pointer" ${on(()=>goPage('smart'))}><span style="color:var(--of)">${ico('sparkle',22)}</span><span style="flex:1;font-size:13px;line-height:1.45">${esc(Lx.dlvToSmart)}</span><b style="color:var(--of);white-space:nowrap">${esc(Lx.smart)} →</b></div>`;
}

/* « Statistiques »: three tabs (general · advanced performance · delivery & success) */
tplStats=function(){
  const Lx=L(),t=state.stTab||'base';
  return `<div class="no-print" style="display:flex;gap:6px;flex-wrap:wrap">${each([['base',Lx.statsBase],['adv',Lx.statsAdv],['dlv',Lx.statsDlv]],([k,l])=>`<button ${on(()=>{state.stTab=k;render();})} data-sttab="${k}" style="${css(chip(t===k))}">${esc(l)}</button>`)}</div>`+(t==='adv'?tplStatsAdv():t==='dlv'?tplDeliveryStats():_tplStatsBase());
};

Object.assign(K,{
  statsDlv:['Livraison & réussite','التوصيل والنجاح'],
  smartTitle:['Priorité intelligente','الأولوية الذكية'],smartToPlan:['colis à organiser','طرد للتنظيم'],
  smartIntro:['Chaque colis reçoit une chance de livraison calculée sur l’historique : le client, l’adresse, la délégation, la ville et la boutique. Les colis sont regroupés par délégation, les plus sûrs d’abord ; ceux à risque sont à confirmer par téléphone avant la sortie.','لكل طرد نسبة نجاح محسوبة من السجل: الحريف، العنوان، المعتمدية، المدينة والمتجر. تُجمّع الطرود حسب المعتمدية، الأكثر أمانا أولا؛ الطرود الخطرة يجب تأكيدها بالهاتف قبل الخروج.'],
  scTodo:['À affecter','للإسناد'],scOngoing:['Chez les livreurs','لدى الموزعين'],scAll:['Tous les actifs','كل النشطة'],
  smartParcels:['Colis','طرود'],smartExpected:['livraisons attendues','توصيلات متوقعة'],smartBase:['Taux de référence','النسبة المرجعية'],smartHist:['colis terminés sur 12 mois','طرد منتهٍ خلال 12 شهرا'],
  smartEmpty:['Aucun colis à organiser pour le moment.','لا توجد طرود للتنظيم حاليا.'],smartAvg:['moyenne','المعدل'],
  lvl_high:['Livraison probable','توصيل مرجح'],lvl_mid:['À surveiller','للمتابعة'],lvl_low:['À appeler avant','اتصل قبل الخروج'],
  lvs_high:['probables','مرجحة'],lvs_mid:['à surveiller','للمتابعة'],lvs_low:['à appeler','للاتصال'],
  aCall:['Appeler avant la sortie','اتصل قبل الخروج'],aRdv:['Rendez-vous aujourd’hui','موعد اليوم'],aFirst:['À livrer en premier','يُسلّم أولا'],
  rClient:['Client','الحريف'],rAddress:['Adresse','العنوان'],rAttempts:['tentative(s) échouée(s)','محاولة فاشلة'],rWaiting:['En attente depuis','في الانتظار منذ'],rRdv:['Rendez-vous aujourd’hui','موعد اليوم'],
  smartHow:['Comment le score est calculé ?','كيف تُحسب النتيجة؟'],
  smartHowList:[['Point de départ : le taux de livraison de tous les colis terminés des 12 derniers mois.','نقطة البداية: نسبة التوصيل لكل الطرود المنتهية خلال 12 شهرا.'],
    ['Historique du client (même numéro de téléphone) : c’est le signal le plus fort — un client qui a déjà refusé fait baisser le score.','سجل الحريف (نفس الرقم): أقوى مؤشر — الحريف الذي رفض سابقا يخفض النتيجة.'],
    ['Puis l’adresse exacte, la délégation, la ville et la boutique. Les petits échantillons sont lissés pour éviter les conclusions hâtives.','ثم العنوان، المعتمدية، المدينة والمتجر. العينات الصغيرة تُعدّل لتجنب الاستنتاجات المتسرعة.'],
    ['Chaque tentative échouée et une attente de plus de 7 jours font baisser le score ; un rendez-vous aujourd’hui le fait monter.','كل محاولة فاشلة وانتظار أكثر من 7 أيام يخفضان النتيجة؛ موعد اليوم يرفعها.'],
    ['Ordre conseillé : rendez-vous, puis colis anciens ou déjà tentés, puis par score ; les colis à risque en dernier, après un appel de confirmation.','الترتيب المقترح: المواعيد، ثم الطرود القديمة أو التي سبقت محاولتها، ثم حسب النتيجة؛ الطرود الخطرة أخيرا بعد مكالمة تأكيد.'],
    ['Le score ne change aucun statut et ne bloque rien : c’est une aide à la décision.','النتيجة لا تغيّر أي حالة ولا تمنع شيئا: هي مساعدة على القرار.']],
  d30:['30 jours','30 يوما'],d90:['90 jours','90 يوما'],d180:['6 mois','6 أشهر'],d365:['12 mois','12 شهرا'],
  dlvNoData:['Pas encore assez de colis terminés sur cette période.','لا توجد طرود منتهية كافية في هذه الفترة.'],
  dlvAvg:['Délai moyen','متوسط المدة'],dlvMedian:['Délai médian','المدة الوسيطة'],dlvMedianSub:['la moitié des colis livrés plus vite','نصف الطرود سُلّمت أسرع'],
  dlvP90:['90 % livrés en moins de','90٪ سُلّمت في أقل من'],dlvP90Sub:['de la création à la livraison','من الإنشاء إلى التسليم'],
  dlvRun:['Temps en tournée','مدة الجولة'],dlvRunSub:['de « en livraison » à « livré »','من «قيد التوصيل» إلى «تم التسليم»'],dlvRateK:['Taux de livraison','نسبة التوصيل'],
  dlvHowLong:['Colis livrés : en combien de temps ?','الطرود المسلّمة: في كم من الوقت؟'],dlvHowLongSub:['Durée entre la création du colis et sa livraison','المدة بين إنشاء الطرد وتسليمه'],
  bk_lt24:['< 24 h','< 24 س'],bk_d1:['1 à 2 j','1-2 ي'],bk_d2:['2 à 3 j','2-3 ي'],bk_d3_4:['3 à 5 j','3-5 ي'],bk_gt5:['5 j et +','5 ي فأكثر'],
  dlvCities:['Villes qui réussissent le mieux','المدن الأكثر نجاحا'],dlvZones:['Délégations qui réussissent le mieux','المعتمديات الأكثر نجاحا'],
  dlvMinN:['Colis terminés (livrés ou retournés) · au moins {n} colis par ligne','طرود منتهية · {n} طرود على الأقل لكل سطر'],dlvRate:['Réussite','النجاح'],
  dlvAddrTop:['Adresses les plus fiables','العناوين الأكثر موثوقية'],dlvAddrTopSub:['Adresses déjà livrées plusieurs fois','عناوين سُلّمت عدة مرات'],
  dlvAddrRisk:['Adresses à risque','عناوين خطرة'],dlvAddrRiskSub:['Retours ou refus répétés : confirmez par téléphone','إرجاع أو رفض متكرر: أكّد بالهاتف'],
  dlvHours:['Meilleures heures de livraison','أفضل ساعات التوصيل'],dlvHoursNote:['Réussite des passages chez le client, par heure (barres claires : moins de 3 passages)','نجاح المرور عند الحريف حسب الساعة'],dlvBestHour:['Meilleur créneau :','أفضل توقيت:'],
  dlvDays:['Réussite par jour de la semaine','النجاح حسب أيام الأسبوع'],dlvDaysSub:['Passages livrés / passages tentés','مرور ناجح / مرور مُحاول'],
  wdays:[['Lundi','الاثنين'],['Mardi','الثلاثاء'],['Mercredi','الأربعاء'],['Jeudi','الخميس'],['Vendredi','الجمعة'],['Samedi','السبت'],['Dimanche','الأحد']],
  dlvToSmart:['Utilisez ces résultats au quotidien : la page « Priorités » classe les colis à livrer d’après cet historique.','استعمل هذه النتائج يوميا: صفحة «الأولويات» ترتب الطرود حسب هذا السجل.'],
});

/* ================================================================ automatic use in parcel creation and parcel page */
const nkey=s=>' '+String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').trim()+' ';
/** zone (délégation) written in the address → chooses the zone, and the city when nothing matches in the current one */
function autoZone(key){
  const f=state[key];if(!f||f.zone_id||String(f.address||'').length<4)return false;
  const a=nkey(f.address),zs=G().zones.filter(z=>z.active!==false&&nkey(z.name).trim().length>=4&&a.includes(nkey(z.name)));
  if(!zs.length)return false;
  const best=list=>list.sort((x,y)=>nkey(y.name).length-nkey(x.name).length)[0];
  const here=zs.filter(z=>z.city_id===+f.dest_city_id);
  const z=here.length?best(here):(new Set(zs.map(x=>x.city_id)).size===1?best(zs):null);
  if(!z)return false;
  state[key]={...f,dest_city_id:String(z.city_id),zone_id:String(z.id)};
  (state.autoZ||(state.autoZ={}))[key]=z.id;
  return true;
}
const previewTimers={};
function requestPreview(key){
  clearTimeout(previewTimers[key]);
  previewTimers[key]=setTimeout(async()=>{
    const f=state[key];if(!f)return;
    const ph=String(f.client_phone||'').replace(/\D/g,'');
    const sig=JSON.stringify([ph.slice(-8),String(f.address||'').trim().toLowerCase(),f.dest_city_id,f.zone_id,f.shop_id]);
    const P=state.previews||(state.previews={});
    if(P[key]?.sig===sig)return;
    if(ph.length<8){if(P[key]){delete P[key];render();}return;}
    P[key]={sig,loading:true};
    try{P[key]={sig,r:await api('insights/preview',{method:'POST',body:{client_phone:f.client_phone,address:f.address,dest_city_id:f.dest_city_id,zone_id:f.zone_id,shop_id:f.shop_id}})};}
    catch(e){P[key]={sig,err:e.message};}
    if(state[key])render();
  },450);
}
function tplPreview(key){
  requestPreview(key);
  const Lx=L(),p=(state.previews||{})[key],zHint=(state.autoZ||{})[key]&&+(state[key]||{}).zone_id===state.autoZ[key]?zoneById(state.autoZ[key]):null;
  const hint=zHint?`<div data-autozone style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:var(--gf);background:var(--gb);padding:8px 12px;border-radius:12px">${ico('pin',15)}<span style="flex:1;min-width:0">${esc(Lx.autoZoneK)} : <b>${esc(zHint.name)}</b> · ${esc(cityById(zHint.city_id)?.name||'')}</span></div>`:'';
  if(!p||p.err||!p.r||p.r.score==null)return hint;
  const r=p.r,c=LVL[r.level]||LVL.mid,noHist=!r.reasons.some(x=>['phone','address','zone','city','shop'].includes(x.k));
  const advice=r.level==='low'?Lx.advLow:r.level==='mid'?Lx.advMid:Lx.advHigh;
  return hint+`<div data-preview style="display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:16px;background:${c[1]};color:var(--ink)">
    ${scoreDot(r,48)}
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px">
      <b style="color:${c[2]}">${esc(Lx.chanceK)} ${r.score} % · ${esc(Lx['lvl_'+r.level])}</b>
      <span style="font-size:12.5px;line-height:1.4">${esc(noHist?Lx.advNoHist:advice)}</span>
      ${r.reasons.length?`<span style="display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12px">${each(r.reasons.slice(0,3),x=>`<span style="color:${x.effect>0.05?'var(--gf)':x.effect<-0.05?'var(--rf)':'var(--mute)'}">${x.effect>0.05?'▲':x.effect<-0.05?'▼':'•'} ${esc(reasonL(x))}</span>`)}</span>`:''}
    </div></div>`;
}
/* parcel page: chance of delivery of an active parcel */
const _tplOrderDetailIns=tplOrderDetail;
tplOrderDetail=function(){
  const base=_tplOrderDetailIns(),o=state.selData?.order;
  if(!o||!['attente','en_agence','arrive','reporte','absent','affecte','accepte','ramasse','livraison','sur_place'].includes(o.status)||o.kind==='pickup')return base;
  const S=state.oscore||(state.oscore={}),c=S[o.id];
  if(!c&&!S['_'+o.id]){S['_'+o.id]=1;api('insights/score?ids='+o.id).then(r=>{S[o.id]=r.scores[0]||{none:1};}).catch(()=>{S[o.id]={none:1};}).finally(()=>{delete S['_'+o.id];render();});}
  if(!c||c.none)return base;
  const Lx=L(),col=LVL[c.level]||LVL.mid;
  return `<div style="display:flex;flex-direction:column;gap:10px;align-self:start;min-width:0">
    <div data-order-score style="${CARD};border:0;padding:12px 14px;display:flex;gap:12px;align-items:center;background:${col[1]}">${scoreDot(c,44)}
      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px"><b style="color:${col[2]}">${esc(Lx.chanceK)} ${c.score} % · ${esc(Lx['lvl_'+c.level])}</b>
        <span style="display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12px">${each((c.reasons||[]).slice(0,3),x=>`<span>${x.effect>0.05?'▲':x.effect<-0.05?'▼':'•'} ${esc(reasonL(x))}</span>`)}</span></div>
      ${c.action==='call'?`<a href="${esc(telHref(o.client_phone))}" style="${BTN_PRIMARY};text-decoration:none;padding:8px 12px">${ico('phone',15)} ${esc(Lx.aCall)}</a>`:actionChip(c)}
    </div>${base}</div>`;
};
Object.assign(K,{
  autoZoneK:['Zone détectée dans l’adresse','منطقة مكتشفة من العنوان'],chanceK:['Chance de livraison','فرصة التوصيل'],
  advHigh:['Bon historique : rien de spécial à faire.','سجل جيد: لا شيء خاص.'],
  advMid:['Historique moyen : vérifiez le numéro et l’adresse avec le client.','سجل متوسط: تحقق من الرقم والعنوان.'],
  advLow:['Risque élevé : appelez le client pour confirmer la commande avant d’expédier.','خطر مرتفع: اتصل بالحريف لتأكيد الطلب قبل الإرسال.'],
  advNoHist:['Pas encore d’historique pour ce client ni cette adresse : estimation d’après la moyenne.','لا يوجد سجل بعد: تقدير حسب المعدل.'],
});
