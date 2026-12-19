(()=>{
const C='#30d158',K='habitudes',LS='habitudes.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=`
#pg-habitudes{--hc:${C}}
.hbwrap{display:grid;gap:14px;max-width:860px}
.hbsum{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;text-align:left!important;gap:16px}
.hbring{--p:0;width:64px;height:64px;border-radius:50%;flex:none;background:conic-gradient(${C} calc(var(--p)*1%),rgba(255,255,255,.1) 0);display:grid;place-items:center}
.hbring b{width:50px;height:50px;border-radius:50%;background:#1c1c1e;display:grid;place-items:center;font-size:15px;font-variant-numeric:tabular-nums}
.hbsum h3{margin:0;font-size:17px;font-weight:700}.hbsum p{margin:2px 0 0;color:#8e8e93;font-size:14px}
.hbadd{display:flex;gap:8px}
.hbadd input{flex:1;min-width:0;background:rgba(255,255,255,.08);border:0;border-radius:14px;color:#fff;font:inherit;font-size:15px;padding:11px 14px;outline:none;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12)}
.hbadd input:focus{box-shadow:inset 0 0 0 1.5px ${C}}
.hbadd button{border-radius:14px;padding:0 16px;font-weight:700;color:#000;background:${C};cursor:pointer}
.hblist{display:grid;gap:8px}
.hbit{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03));box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12)}
.hbck{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;cursor:pointer;background:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.3);transition:background .15s}
.hbck svg{width:18px;height:18px;stroke:#000;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:0}
.hbck[aria-pressed=true]{background:${C};box-shadow:none}.hbck[aria-pressed=true] svg{opacity:1}
.hbn b{display:block;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hbn small{display:block;color:#8e8e93;font-size:13px;margin-top:1px}
.hbn small em{font-style:normal;color:${C};font-weight:600}
.hbwk{display:flex;gap:5px}
.hbd{display:flex;flex-direction:column;align-items:center;gap:3px;background:none;cursor:pointer;padding:0;color:#8e8e93;font-size:10.5px;font-weight:600}
.hbd i{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)}
.hbd.on i{background:${C};box-shadow:none}.hbd.td span{color:#fff}
.hbdel{width:32px;height:32px;border-radius:16px;display:grid;place-items:center;background:none;color:#8e8e93;cursor:pointer}
.hbdel svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media(hover:hover){.hbdel:hover{color:#ff453a;background:rgba(255,69,58,.12)}.hbit:hover{background:linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.05))}}
.hbempty{padding:28px 12px;color:#8e8e93;text-align:center;font-size:15px}
.hbck:focus-visible,.hbd:focus-visible,.hbdel:focus-visible{outline:2px solid #0a84ff;outline-offset:2px}
@media(max-width:700px){
 .hbit{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ck n del" "wk wk wk";row-gap:10px}
 .hbck{grid-area:ck;width:44px;height:44px}.hbn{grid-area:n}.hbdel{grid-area:del;width:44px;height:44px}
 .hbwk{grid-area:wk;justify-content:space-between}.hbd i{width:30px;height:30px}.hbd{font-size:11.5px}
 .hbadd input{font-size:17px;padding:13px 14px}.hbadd button{min-height:48px}
 .lg27 .ab-mid a[data-p=habitudes]{display:none!important}
}`;
const ICO={ck:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',del:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
 nav:'<path d="M12 21a9 9 0 1 1 9-9"/><path d="m8 12 3 3 6-6"/><path d="M17 17h5M19.5 14.5v5"/>'};
let hb=[],col=null,live=false,G=null;
const $=id=>document.getElementById(id);
try{hb=JSON.parse(localStorage.getItem(LS)||'[]')}catch(e){}
const lsave=()=>{try{localStorage.setItem(LS,JSON.stringify(hb))}catch(e){}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=o=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate()-o)};
const toast=(m,u)=>{try{G.toast(m,u)}catch(e){}};
function streak(h){const j=h.j||{};let n=0,o=j[iso(day(0))]?0:1;while(j[iso(day(o))]){n++;o++}return n}
function week(h){const j=h.j||{};let n=0;for(let o=0;o<7;o++)if(j[iso(day(o))])n++;return n}
async function put(h){const i=hb.findIndex(x=>x.id==h.id);i<0?hb.push(h):hb[i]=h;lsave();render();
 if(live){try{await col.doc(h.id).set(h)}catch(e){toast("Échec de l'enregistrement")}}}
async function del(h){hb=hb.filter(x=>x.id!=h.id);lsave();render();if(live){try{await col.doc(h.id).delete()}catch(e){toast('Échec de la suppression')}}}
function tog(id,k){const h=hb.find(x=>x.id==id);if(!h)return;const j={...(h.j||{})};j[k]?delete j[k]:j[k]=1;put({...h,j});return !!j[k]}
function build(){if($('pg-habitudes'))return;
 const st=document.createElement('style');st.id='gos-habitudes';st.textContent=css;document.head.appendChild(st);
 const ref=$('pg-notes')||$('pg-taches')||$('pg-veille');const pg=document.createElement('div');pg.className='page';pg.id='pg-habitudes';pg.hidden=true;
 pg.innerHTML=`<header class="hd"><div class="htop"><div class="ttl"><div><div class="eyebrow" id="hbeye"></div><h1>Habitudes</h1></div></div></div></header>
 <div class="hbwrap"><section class="pan hbsum"><div class="hbring" id="hbring"><b id="hbpct">0</b></div><div><h3 id="hbt">Aujourd'hui</h3><p id="hbs"></p></div></section>
 <form class="hbadd" id="hbf"><input id="hbin" placeholder="Nouvelle habitude, ex. Boire 1,5 L d'eau" aria-label="Nouvelle habitude" autocomplete="off" maxlength="60"><button type="submit">Ajouter</button></form>
 <div class="hblist" id="hbl" role="list"></div></div>`;
 ref.parentNode.insertBefore(pg,ref.nextSibling);
 const nb=document.querySelector('.appbar.lg27 .ab-mid');if(nb&&!nb.querySelector('a[data-p=habitudes]')){const a=document.createElement('a');a.href='#habitudes';a.dataset.p='habitudes';a.style.setProperty('--c',C);a.title='Habitudes';
  a.innerHTML=`<i class="nic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.nav}</svg></i><span>Habitudes</span>`;const t=nb.querySelector('a[data-p=notes]')||nb.querySelector('a[data-p=taches]');t?t.after(a):nb.appendChild(a)}
 window.GOSPLUS=window.GOSPLUS||[];if(!GOSPLUS.includes(K))GOSPLUS.unshift(K);
 {const h=pg.querySelector('.hd h1'),box=h.parentElement,sv=document.querySelector('.appbar a[data-p=habitudes] svg');if(sv&&!box.parentElement.querySelector('.pgico')){const t=document.createElement('span');t.className='pgico';t.setAttribute('aria-hidden','true');t.appendChild(sv.cloneNode(true));box.parentElement.insertBefore(t,box)}}
 $('hbf').onsubmit=e=>{e.preventDefault();const v=$('hbin').value.trim();if(!v)return;
  put({id:'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),nom:v.slice(0,60),ts:Date.now(),ord:hb.length,j:{}});$('hbin').value='';toast('Habitude ajoutée')};
 $('hbl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const id=b.closest('[data-hid]')?.dataset.hid;if(!id)return;
  if(b.classList.contains('hbck')){const on=tog(id,iso(day(0)));if(on)toast('Bravo, cochée pour aujourd\'hui')}
  else if(b.classList.contains('hbd'))tog(id,b.dataset.k);
  else if(b.classList.contains('hbdel')){const h=hb.find(x=>x.id==id);if(!h)return;
   if(window.gosPop&&!await gosPop.confirm({title:`Supprimer « ${h.nom} » ?`,text:"Son historique disparaît sur le PC et l'iPhone."}))return;
   del(h);toast('Habitude supprimée',()=>put(h))}};
 document.addEventListener('keydown',e=>{if(pg.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;
  if(a&&a.matches('input,textarea,select,[contenteditable]'))return;if(document.querySelector('.gp-scrim'))return;
  if(e.key=='n'||e.key=='N'){e.preventDefault();$('hbin').focus()}});
}
function render(){if(!$('hbl'))return;const td=iso(day(0)),L=[...hb].sort((a,b)=>(a.ord??0)-(b.ord??0)||(a.ts||0)-(b.ts||0));
 const done=L.filter(h=>h.j?.[td]).length,p=L.length?Math.round(done/L.length*100):0;
 $('hbring').style.setProperty('--p',p);$('hbpct').textContent=L.length?done+'/'+L.length:'0';
 $('hbs').textContent=!L.length?'Ajoute ta première habitude ci-dessous.':done==L.length?'Tout est fait aujourd\'hui.':(L.length-done)+' à faire aujourd\'hui';
 $('hbeye').textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
 const J='LMMJVSD';
 $('hbl').innerHTML=L.map(h=>{const on=!!h.j?.[td],s=streak(h),w=week(h);
  const days=[6,5,4,3,2,1,0].map(o=>{const d=day(o),k=iso(d),x=!!h.j?.[k];const lab=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric'});
   return `<button type="button" class="hbd${x?' on':''}${o==0?' td':''}" data-k="${k}" aria-pressed="${x}" aria-label="${esc(h.nom)}, ${lab}"><i></i><span>${J[(d.getDay()+6)%7]}</span></button>`}).join('');
  return `<div class="hbit" role="listitem" data-hid="${esc(h.id)}"><button type="button" class="hbck" aria-pressed="${on}" aria-label="${esc(h.nom)} : fait aujourd'hui"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.ck}</svg></button>
   <div class="hbn"><b>${esc(h.nom)}</b><small>${s?`<em>Série de ${s} jour${s>1?'s':''}</em> · `:''}${w}/7 cette semaine</small></div>
   <div class="hbwk">${days}</div><button type="button" class="hbdel" aria-label="Supprimer ${esc(h.nom)}" title="Supprimer"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.del}</svg></button></div>`}).join('')||'<div class="hbempty">Aucune habitude pour l\'instant.</div>'}
function connect(){G=window.__gb;if(!G||!G.db||!G.uidUser)return false;
 col=G.db.collection('data/users/'+G.uidUser+'/lists/hb');let first=true;
 col.onSnapshot(async snap=>{if(snap.metadata?.fromCache&&first)return;const remote=snap.docs.map(x=>x.data());
  if(first){first=false;live=true;const ids=new Set(remote.map(x=>x.id));for(const h of hb.filter(x=>!ids.has(x.id))){try{await col.doc(h.id).set(h);remote.push(h)}catch(e){}}}
  hb=remote;lsave();render()},()=>{});return true}
window.GOSP=window.GOSP||{};
window.GOSP[K]={route(pg){if(pg==K)render()}};
const go=()=>{build();render();if(location.hash=='#'+K)dispatchEvent(new HashChangeEvent('hashchange'));
 if(!connect()){let n=0;const iv=setInterval(()=>{if(connect()||++n>120)clearInterval(iv)},500)}};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):setTimeout(go,0);
// le jour change à minuit : on redessine
setInterval(()=>{if(!$('pg-habitudes')?.hidden)render()},60000);
})();
