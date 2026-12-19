(()=>{
const C='#ffd60a',K='notes',LS='notes.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=`
#pg-notes{--hc:${C}}
.ntgr{display:grid;grid-template-columns:340px 1fr;gap:16px;align-items:start}
.ntside{display:flex;flex-direction:column;gap:10px;position:sticky;top:16px;max-height:calc(100vh - 140px)}
.ntsrch{display:flex;align-items:center;gap:8px;padding:0 12px;border-radius:14px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12)}
.ntsrch svg{width:16px;height:16px;stroke:#8e8e93;fill:none;stroke-width:2;stroke-linecap:round;flex:none}
.ntsrch input{flex:1;min-width:0;background:none;border:0;color:#fff;font:inherit;font-size:15px;padding:10px 0;outline:none}
.ntlist{overflow:auto;padding:6px;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03));box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12)}
.ntgh{font-size:12.5px;font-weight:700;color:#8e8e93;text-transform:uppercase;letter-spacing:.05em;margin:10px 10px 4px}
.ntit{display:block;width:100%;text-align:left;padding:11px 12px;border-radius:14px;color:#fff;cursor:pointer;background:none}
.ntit b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ntit small{display:block;font-size:13px;color:#8e8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.ntit small i{font-style:normal;color:#aeaeb2;margin-right:6px}
.ntit[aria-current=true]{background:color-mix(in srgb,${C} 26%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,${C} 60%,transparent)}
@media(hover:hover){.ntit:hover:not([aria-current=true]){background:rgba(255,255,255,.06)}}
.ntempty{padding:30px 12px;color:#8e8e93;text-align:center;font-size:15px}
.nted{display:flex;flex-direction:column;min-height:min(70vh,640px)}
.ntbar{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.ntbar .ntback{display:none}
.ntbar small{flex:1;color:#8e8e93;font-size:13px}
.ntbtn{min-width:36px;height:36px;padding:0 10px;border-radius:18px;display:inline-flex;align-items:center;justify-content:center;gap:6px;color:#fff;font-weight:600;font-size:14px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.16);cursor:pointer}
.ntbtn svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ntbtn[aria-pressed=true]{color:${C}}.ntbtn[aria-pressed=true] svg{fill:${C}}
.ntbtn.dan{color:#ff453a}
@media(hover:hover){.ntbtn:hover{background:rgba(255,255,255,.18)}}
.nted textarea{flex:1;width:100%;resize:none;background:none;border:0;color:#fff;font:inherit;font-size:16px;line-height:1.55;padding:6px 2px;outline:none;min-height:50vh}
#ntta{background:transparent!important;box-shadow:none!important;border:0!important}
.ntnone{flex:1;display:grid;place-items:center;color:#8e8e93;font-size:15px;text-align:center}
.ntbtn:focus-visible,.ntit:focus-visible{outline:2px solid #0a84ff;outline-offset:2px}
@media(max-width:700px){
 .ntgr{grid-template-columns:1fr}
 .ntside{position:static;max-height:none}
 .ntsrch input{font-size:17px}
 .ntit{padding:13px 12px}
 #pg-notes.ntedit .ntside,#pg-notes.ntedit .hd{display:none}
 #pg-notes:not(.ntedit) .nted{display:none}
 #pg-notes.ntedit .nted{min-height:calc(100vh - 140px)}
 .ntbar .ntback{display:inline-flex;color:${C};background:none;box-shadow:none;padding:0 4px;font-size:17px}
 .ntbtn{min-width:44px;height:44px;border-radius:22px}
 .nted textarea{font-size:17px}
 #pg-notes.ntedit~#addnt,body:has(#pg-notes.ntedit) #addnt{display:none}
}`;
const ICO={pin:'<path d="M9 4h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 15v5"/>',del:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',back:'<path d="m15 5-7 7 7 7"/>',
 nav:'<path class="f" d="M6 3.8h8.6L19 8.2V19a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 19V5A1.2 1.2 0 0 1 6 3.8z"/><path d="M6 3.8h8.6L19 8.2V19a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 19V5A1.2 1.2 0 0 1 6 3.8z"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4.5"/>'};
let notes=[],col=null,live=false,cur=null,q='',tm=0,G=null;
const $=id=>document.getElementById(id);
try{notes=JSON.parse(localStorage.getItem(LS)||'[]')}catch(e){}
const lsave=()=>{try{localStorage.setItem(LS,JSON.stringify(notes))}catch(e){}};
const ttl=n=>(n.body||'').split('\n').find(l=>l.trim())?.trim().slice(0,80)||'Nouvelle note';
const prev=n=>{const L=(n.body||'').split('\n').filter(l=>l.trim());return (L[1]||'').trim().slice(0,90)};
const when=t=>{const d=new Date(t),n=new Date();if(d.toDateString()==n.toDateString())return d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 const y=new Date(n);y.setDate(n.getDate()-1);if(d.toDateString()==y.toDateString())return 'Hier';
 return d.toLocaleDateString('fr-FR',d.getFullYear()==n.getFullYear()?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'})};
const toast=(m,u)=>{try{G.toast(m,u)}catch(e){}};
async function put(n){const i=notes.findIndex(x=>x.id==n.id);i<0?notes.push(n):notes[i]=n;lsave();renderList();
 if(live){try{await col.doc(n.id).set(n)}catch(e){toast("Échec de l'enregistrement")}}}
async function del(n){notes=notes.filter(x=>x.id!=n.id);lsave();if(cur==n.id){cur=null;openEd()}renderList();
 if(live){try{await col.doc(n.id).delete()}catch(e){toast('Échec de la suppression')}}}
function build(){if($('pg-notes'))return;
 const st=document.createElement('style');st.id='gos-notes';st.textContent=css;document.head.appendChild(st);
 const ref=$('pg-taches')||$('pg-veille');const pg=document.createElement('div');pg.className='page';pg.id='pg-notes';pg.hidden=true;
 pg.innerHTML=`<header class="hd"><div class="htop"><div class="ttl"><div><div class="eyebrow" id="nteye"></div><h1>Notes</h1></div></div></div></header>
 <div class="ntgr"><div class="ntside"><label class="ntsrch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5"/></svg><input id="ntq" type="search" placeholder="Rechercher dans les notes" aria-label="Rechercher dans les notes" autocomplete="off"></label><div class="ntlist" id="ntl" role="list"></div></div>
 <section class="pan nted" id="nted"><div class="ntbar"><button type="button" class="ntbtn ntback" id="ntback"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.back}</svg>Notes</button><small id="ntw"></small><button type="button" class="ntbtn" id="ntpin" aria-pressed="false" aria-label="Épingler" title="Épingler"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.pin}</svg></button><button type="button" class="ntbtn dan" id="ntdel" aria-label="Supprimer la note" title="Supprimer"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.del}</svg></button></div>
 <textarea id="ntta" placeholder="Écris ta note… La 1re ligne devient le titre." aria-label="Texte de la note" spellcheck="true"></textarea><div class="ntnone" id="ntnone">Choisis une note ou crée-en une.</div></section></div>`;
 ref.parentNode.insertBefore(pg,ref.nextSibling);
 const fab=document.createElement('button');fab.className='fab';fab.id='addnt';fab.hidden=true;fab.setAttribute('aria-label','Nouvelle note');fab.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Note</span>';
 const af=$('addtd')||$('addtk');af.parentNode.insertBefore(fab,af);
 const nb=document.querySelector('.appbar.lg27 .ab-mid');if(nb&&!nb.querySelector('a[data-p=notes]')){const a=document.createElement('a');a.href='#notes';a.dataset.p='notes';a.style.setProperty('--c',C);a.title='Notes';
  a.innerHTML=`<i class="nic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO.nav}</svg></i><span>Notes</span>`;const t=nb.querySelector('a[data-p=taches]');t?t.after(a):nb.appendChild(a)}
 {const h=pg.querySelector('.hd h1'),box=h.parentElement,sv=document.querySelector('.appbar a[data-p=notes] svg');if(sv&&!box.parentElement.querySelector('.pgico')){const t=document.createElement('span');t.className='pgico';t.setAttribute('aria-hidden','true');t.appendChild(sv.cloneNode(true));box.parentElement.insertBefore(t,box)}}
 $('ntq').oninput=e=>{q=e.target.value.trim().toLowerCase();renderList()};
 $('ntl').onclick=e=>{const b=e.target.closest('[data-nid]');if(b){cur=b.dataset.nid;openEd(true)}};
 fab.onclick=newNote;$('ntback').onclick=()=>{flush();pg.classList.remove('ntedit');cur=null;renderList()};
 $('ntpin').onclick=()=>{const n=notes.find(x=>x.id==cur);if(!n)return;put({...n,pin:!n.pin});$('ntpin').setAttribute('aria-pressed',!n.pin);toast(n.pin?'Note désépinglée':'Note épinglée')};
 $('ntdel').onclick=async()=>{const n=notes.find(x=>x.id==cur);if(!n)return;
  if(window.gosPop&&!await gosPop.confirm({title:`Supprimer « ${ttl(n)} » ?`,text:"Elle disparaît sur le PC et l'iPhone."}))return;
  pg.classList.remove('ntedit');del(n);toast('Note supprimée',()=>put(n))};
 $('ntta').oninput=()=>{clearTimeout(tm);tm=setTimeout(flush,600);$('ntw').textContent='…'};
 $('ntta').onblur=flush;
 document.addEventListener('keydown',e=>{if(pg.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;
  if(e.key=='Escape'&&a&&a.id=='ntta'){a.blur();return}
  if(a&&a.matches('input,textarea,select,[contenteditable]'))return;if(document.querySelector('.gp-scrim'))return;
  if(e.key=='n'||e.key=='N'){e.preventDefault();newNote()}});
}
function flush(){clearTimeout(tm);const n=notes.find(x=>x.id==cur);if(!n)return;const v=$('ntta').value;
 if(v===n.body){$('ntw').textContent=n.up?'Modifiée '+when(n.up).toLowerCase():'';return}
 if(!v.trim()&&!n.body){return}put({...n,body:v.slice(0,20000),up:Date.now()});$('ntw').textContent='Enregistrée'}
function newNote(){flush();const n={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),body:'',pin:false,ts:Date.now(),up:Date.now()};
 notes.push(n);cur=n.id;renderList();openEd(true);if(live)col.doc(n.id).set(n).catch(()=>{})}
function openEd(focus){const n=notes.find(x=>x.id==cur),pg=$('pg-notes');
 $('ntta').hidden=!n;$('ntnone').hidden=!!n;$('ntpin').hidden=$('ntdel').hidden=!n;
 if(!n){$('ntw').textContent='';pg.classList.remove('ntedit');return}
 if(document.activeElement!==$('ntta'))$('ntta').value=n.body||'';
 $('ntpin').setAttribute('aria-pressed',!!n.pin);$('ntw').textContent=n.up?'Modifiée '+when(n.up).toLowerCase():'';
 if(focus){pg.classList.add('ntedit');$('ntta').focus({preventScroll:true});if(!n.body)$('ntta').setSelectionRange(0,0)}renderList()}
function renderList(){if(!$('ntl'))return;
 // une note vide qu'on quitte est retirée
 for(const n of notes.filter(x=>!x.body&&x.id!=cur))del(n);
 const L=notes.filter(n=>n.id==cur||n.body).filter(n=>!q||(n.body||'').toLowerCase().includes(q)).sort((a,b)=>(b.up||0)-(a.up||0));
 const it=n=>`<button type="button" class="ntit" role="listitem" data-nid="${esc(n.id)}" aria-current="${n.id==cur}"><b>${esc(ttl(n))}</b><small><i>${esc(when(n.up||n.ts))}</i>${esc(prev(n)||'Pas de texte en plus')}</small></button>`;
 const P=L.filter(n=>n.pin),O=L.filter(n=>!n.pin);
 $('ntl').innerHTML=(P.length?'<div class="ntgh">Épinglées</div>'+P.map(it).join('')+(O.length?'<div class="ntgh">Notes</div>':''):'')+O.map(it).join('')||`<div class="ntempty">${q?'Aucune note trouvée':'Aucune note. Appuie sur + pour en créer une.'}</div>`;
 const nb=notes.filter(n=>n.body).length;$('nteye').textContent=nb?nb+' note'+(nb>1?'s':''):'Bloc-notes';}
function connect(){G=window.__gb;if(!G||!G.db||!G.uidUser)return false;
 col=G.db.collection('data/users/'+G.uidUser+'/lists/nt');let first=true;
 col.onSnapshot(async snap=>{if(snap.metadata?.fromCache&&first)return;const remote=snap.docs.map(x=>x.data());
  if(first){first=false;live=true;const ids=new Set(remote.map(x=>x.id));for(const n of notes.filter(x=>!ids.has(x.id)&&x.body)){try{await col.doc(n.id).set(n);remote.push(n)}catch(e){}}}
  const c=notes.find(x=>x.id==cur);notes=remote;if(c&&!remote.find(x=>x.id==c.id))notes.push(c);
  else if(c&&document.activeElement===$('ntta')){const i=notes.findIndex(x=>x.id==c.id);notes[i]=c}
  lsave();renderList();if(cur)openEd()},()=>{});return true}
window.GOSP=window.GOSP||{};
window.GOSP[K]={route(pg){const f=$('addnt');if(f)f.hidden=pg!=K;if(pg!=K){flush();return}renderList();openEd()}};
const go=()=>{build();renderList();openEd();if(location.hash=='#'+K)dispatchEvent(new HashChangeEvent('hashchange'));
 if(!connect()){let n=0;const iv=setInterval(()=>{if(connect()||++n>120)clearInterval(iv)},500)}};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):setTimeout(go,0);
})();
