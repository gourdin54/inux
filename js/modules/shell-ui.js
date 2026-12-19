/* iNUX bloc 1 */
(()=>{const T=()=>{if(location.hash.slice(1).startsWith('tiktok'))location.replace('#accueil')};addEventListener('hashchange',T);T();
 const ic=document.querySelector('link[rel=icon]');if(ic)ic.href=window.__LOGO;
 document.querySelectorAll('img[data-logo]').forEach(i=>{i.src=window.__LOGO});})();



(()=>{const EP='com.epicgames.launcher://apps/Sugar?action=launch&silent=true';
 const aid=g=>g.src=='steam'?Number(g.appid)||0:0;
 let busy=false;
 const fix=()=>{if(busy)return;busy=true;try{const G=window.__gb&&window.__gb.JG;if(!G||!G.length)return;
  let cut=0;for(let i=G.length-1;i>=0;i--)if(G[i].src=='pc'){G.splice(i,1);cut++}
  if(cut){const q=document.getElementById('jq');if(q)q.dispatchEvent(new Event('input',{bubbles:true}))}
  document.querySelectorAll('.jg:not([data-gf])').forEach(card=>{const k=card.querySelector('[data-k]')?.dataset.k;if(!k)return;
   if(/^pc:/.test(k)){card.remove();return}
   const g=G.find(x=>x.key==k);if(!g)return;card.dataset.gf=1;
   const cv=card.querySelector('.jcv');if(cv&&!cv.querySelector('img')){const id=aid(g);if(id){const im=document.createElement('img');im.alt='';im.loading='lazy';im.src='/api/cover?id='+id;im.onerror=()=>im.remove();cv.prepend(im)}}
   const b=card.querySelector('.jplay.off');if(b&&/^Sur le PC/.test(b.textContent)&&/^rocket ?league/i.test(g.nom)){const a=document.createElement('a');a.className='jplay';a.href=EP;a.dataset.k=k;a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Jouer';b.replaceWith(a)}})}catch(e){console.warn('gjeux',e)}finally{busy=false}};
 let t=0;const go=()=>{clearTimeout(t);t=setTimeout(fix,60)};
 addEventListener('load',()=>{new MutationObserver(go).observe(document.body,{childList:true,subtree:true});go()});
})();


/* ===== Bloc 2 : pop-ups du dock (Tâches, Notes, Calendrier, Habitudes) + Veille dans le dock ===== */
(()=>{
const SV={taches:'<rect x="4" y="4" width="16" height="16" rx="4.2"/><path d="m7.6 9.3 1.5 1.5 2.7-2.8M13.8 9.6h2.8M7.6 15.1l1.5 1.5 2.7-2.8M13.8 15.4h2.8"/>',
 notes:'<path d="M6 3.8h8.6L19 8.2V19a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 19V5A1.2 1.2 0 0 1 6 3.8z"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4.5"/>',
 habitudes:'<path d="M12 21a9 9 0 1 1 9-9"/><path d="m8 12 3 3 6-6"/><path d="M17 17h5M19.5 14.5v5"/>',
 lanceur:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
 calendrier:'<rect x="4" y="4.5" width="16" height="15.5" rx="2.5"/><path d="M4 10h16M8.5 3v3.2M15.5 3v3.2"/>'};
const P={taches:{t:'Tâches',c:'#0a84ff'},notes:{t:'Notes',c:'#ffd60a'},calendrier:{t:'Calendrier',c:'#ff453a'},habitudes:{t:'Habitudes',c:'#30d158'},lanceur:{t:'Raccourcis',c:'#ffffff'},veille:{t:'Veille',c:'#bf5af2'}};
const FULL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
const VC={ram:['RAM','#ffd60a'],gpu:['GPU','#30d158'],cpu:['CPU','#ff9f0a'],ssd:['SSD','#64d2ff']};
const LK=['calendrier','habitudes','notes','taches'];let lanA=null;
const CK='<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const day=o=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate()-o)};
const G=()=>window.__gb;let cur=null,box=null,NT=[],HB=[],live={},sub=null,calM=null,calSel=null,ntEdit=null,ntT=0;
// --- données Notes (lists/nt) et Habitudes (lists/hb)
function hook(){const g=G();if(!g||!g.db||!g.uidUser)return false;
 const on=(k,set)=>{const c=g.db.collection('data/users/'+g.uidUser+'/lists/'+k);live[k]=c;c.onSnapshot(sn=>{set(sn.docs.map(x=>x.data()));if(cur)paint()},()=>{})};
 on('nt',v=>NT=v);on('hb',v=>HB=v);on('ui',v=>{const d=v.find(x=>x.id=='dock');pinLoad();if(d&&Array.isArray(d.apps)&&(d.ts||0)>PINT){PIN=d.apps.filter(k=>ALL.includes(k));PINT=d.ts;try{localStorage.setItem('inux.dock',JSON.stringify({a:PIN,t:PINT}))}catch(e){}dockApply()}});return true}
(function w(n){if(!hook()&&n<120)setTimeout(()=>w(n+1),500)})(0);
const save=(k,d)=>live[k]?live[k].doc(d.id).set(d).catch(()=>G().toast("Échec de l'enregistrement")):null;
const rm=(k,d)=>live[k]?live[k].doc(d.id).delete().catch(()=>{}):null;
// --- dock
/* Task Bar Update (0.2) : on épingle dans la barre les applis choisies depuis Raccourcis */
const PAGES=['calendrier','sante','finances'],POPS=['taches','notes','habitudes'],ALL=['calendrier','sante','finances','taches','notes','habitudes'],DEF=['calendrier','sante','finances'];
const NOM={jeux:'Jeux',veille:'Veille'};let PIN=null,PINT=0,lanEd=false;
function pinLoad(){if(PIN)return PIN;try{const o=JSON.parse(localStorage.getItem('inux.dock')||'null');if(o&&Array.isArray(o.a)){PIN=o.a.filter(k=>ALL.includes(k));PINT=o.t||0}}catch(e){}if(!PIN)PIN=[...DEF];return PIN}
function pinSave(){PINT=Date.now();try{localStorage.setItem('inux.dock',JSON.stringify({a:PIN,t:PINT}))}catch(e){}save('ui',{id:'dock',apps:PIN,ts:PINT})}
const appEl=k=>document.querySelector(`.appbar.lg27 .ab-mid a[data-p="${k}"]`);
const appIco=k=>POPS.includes(k)||k=='lanceur'||SV[k]?`<svg viewBox="0 0 24 24" aria-hidden="true">${SV[k]}</svg>`:(appEl(k)?.querySelector('svg')?.outerHTML||'');
const appCol=k=>P[k]?.c||appEl(k)?.style.getPropertyValue('--c')||'#8e8e93',appNom=k=>NOM[k]||P[k]?.t||appEl(k)?.title||k;
function dockApply(){const mid=document.querySelector('.appbar.lg27 .ab-mid');if(!mid||!lanA)return;const pins=pinLoad(),sep=lanA.previousElementSibling;
 for(const k of POPS){const a=appEl(k);if(!a)continue;if(!SV[k]){const v=a.querySelector('svg');if(v)SV[k]=v.innerHTML;const c=a.style.getPropertyValue('--c');if(c&&P[k])P[k].c=c.trim()}a.classList.add('inxoff')}
 for(const k of PAGES){const a=appEl(k);if(a)a.classList.toggle('inxoff',!pins.includes(k))}
 mid.querySelectorAll('a.ipop[data-pop]:not([data-pop=lanceur])').forEach(a=>{if(!pins.includes(a.dataset.pop))a.remove()});
 for(const k of pins){let a=PAGES.includes(k)?appEl(k):mid.querySelector(`a.ipop[data-pop="${k}"]`);
  if(!a&&POPS.includes(k)){a=document.createElement('a');a.href='#';a.className='ipop';a.dataset.pop=k;a.title=P[k].t;a.style.setProperty('--c',P[k].c);a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-expanded','false');a.innerHTML=`<i class="nic">${appIco(k)}</i><span>${P[k].t}</span>`}
  if(a)sep.before(a)}
 sep.classList.toggle('inxoff',!pins.length);setTimeout(()=>{rzSkip=1;dispatchEvent(new Event('resize'));rzSkip=0;if(box&&cur){const a=cur=='lanceur'?lanA:document.querySelector(`.appbar.lg27 a.ipop[data-pop="${cur}"]`)||lanA,r=a.getBoundingClientRect(),W=box.getBoundingClientRect().width,x=Math.max(12,Math.min(innerWidth-W-12,r.left+r.width/2-W/2));box.style.left=x+'px';box.style.setProperty('--ax',(r.left+r.width/2-x)+'px')}},30)}
function dock(){const mid=document.querySelector('.appbar.lg27 .ab-mid');if(!mid||lanA)return;
 const sep=document.createElement('i');sep.className='gsep';sep.setAttribute('aria-hidden','true');mid.appendChild(sep);
 {const k='lanceur',a=document.createElement('a');a.href='#';a.className='ipop';a.dataset.pop=k;a.title=P[k].t;a.style.setProperty('--c','#fff');a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-expanded','false');
  a.innerHTML=`<i class="nic"><svg viewBox="0 0 24 24" aria-hidden="true">${SV[k]}</svg></i><span>${P[k].t}</span>`;mid.appendChild(a);lanA=a}
 mid.addEventListener('click',e=>{const a=e.target.closest('a.ipop');if(!a)return;e.preventDefault();e.stopPropagation();cur==a.dataset.pop?close():(lanEd=false,open(a.dataset.pop,a))},true);
 dockApply()}
function open(k,a){close(true);cur=k;ntEdit=null;calSel=iso(new Date());calM=new Date();
 box=document.createElement('div');box.className='ipw';box.setAttribute('role','dialog');box.setAttribute('aria-label',P[k].t);if(k=='lanceur')box.classList.add('iplan');box.style.setProperty('--c',P[k].c);document.body.appendChild(box);
 a.setAttribute('aria-expanded','true');const r=a.getBoundingClientRect(),W=k=='lanceur'?280:360,x=Math.max(12,Math.min(innerWidth-W-12,r.left+r.width/2-W/2));box.style.left=x+'px';box.style.setProperty('--ax',(r.left+r.width/2-x)+'px');
 paint();requestAnimationFrame(()=>box.classList.add('on'));const f=box.querySelector('.ipadd input');if(f)setTimeout(()=>f.focus(),60)}
window.inxOpenPop=k=>{const l=lanA||document.querySelector('.appbar.lg27 a.ipop[data-pop=lanceur]');if(l)open(k,document.querySelector(`.appbar.lg27 a.ipop[data-pop="${k}"]`)||l)};
function close(now){if(!box)return;flushNote();document.querySelectorAll('a.ipop[aria-expanded=true]').forEach(x=>x.setAttribute('aria-expanded','false'));const b=box;box=null;cur=null;
 if(now)b.remove();else{b.classList.remove('on');setTimeout(()=>b.remove(),200)}}
document.addEventListener('mousedown',e=>{if(box&&!box.contains(e.target)&&!e.target.closest('a.ipop'))close()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&box){if(cur=='notes'&&ntEdit){flushNote();ntEdit=null;paint()}else close()}});
addEventListener('hashchange',()=>close());let rzSkip=0;addEventListener('resize',()=>{if(rzSkip)return;close(true)});
const head=(k,extra='')=>`<div class="iph"><button type="button" class="iplb" data-a="lan" aria-label="Retour aux raccourcis">‹</button><i><svg viewBox="0 0 24 24" aria-hidden="true">${SV[k]||''}</svg></i><h3>${P[k].t}</h3>${extra}${POPS.includes(k)?`<button type="button" class="ipfull" data-a="pgo" title="Ouvrir la page ${P[k].t}" aria-label="Ouvrir la page ${P[k].t} en entier">${FULL}</button>`:''}</div>`;
function paint(){if(!box)return;const k=cur,g=G();if(!g)return;let h='';
 if(k=='lanceur'){const pins=pinLoad();h=`<div class="iph"><i><svg viewBox="0 0 24 24" aria-hidden="true">${SV.lanceur}</svg></i><h3>${lanEd?'Barre des tâches':'Raccourcis'}</h3><button type="button" class="ipgo" data-a="led">${lanEd?'OK':'Modifier'}</button></div>`+(lanEd?'<p class="iplh">Touche une appli pour l\'ajouter à la barre ou l\'en retirer.</p>':'')+'<div class="ipln'+(lanEd?' ed':'')+'">'+ALL.map(x=>{const on=pins.includes(x);return `<button type="button" data-a="lgo" data-k="${x}" style="--c:${appCol(x)}"${lanEd?` aria-pressed="${on}" aria-label="${appNom(x)} : ${on?'retirer de':'ajouter à'} la barre"`:''}><i>${appIco(x)}${lanEd?`<em class="${on?'on':''}">${on?'−':'+'}</em>`:''}</i><span>${appNom(x)}</span></button>`}).join('')+'</div>'}else
 if(k=='taches'){const td=iso(new Date()),R=(g.raps||[]).filter(r=>!r.done).sort((a,b)=>{const x=a.date?a.date+' '+(a.time||'99'):'~'+a.ts,y=b.date?b.date+' '+(b.time||'99'):'~'+b.ts;return x<y?-1:x>y?1:0});
  h=head(k,`<small>${R.length} à faire</small>`)+'<div class="ipb">'+(R.map(r=>{const late=r.date&&r.date<td,sb=r.date?(r.date==td?"Aujourd'hui":new Date(r.date+'T00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}))+(r.time?' · '+r.time.replace(':','h'):''):'';
   return `<div class="ipr" data-id="${esc(r.id)}"><button type="button" class="ck" data-a="done" aria-label="Terminer ${esc(r.title)}">${CK}</button><div class="tx" data-a="edit"><b>${esc(r.title)}</b>${sb?`<small class="${late?'late':''}">${late?'En retard · ':''}${sb}</small>`:''}</div></div>`}).join('')||'<div class="ipe">Rien à faire. Bien joué.</div>')+'</div><form class="ipadd"><input placeholder="Nouvelle tâche" aria-label="Nouvelle tâche" maxlength="120"></form>'}
 else if(k=='habitudes'){const td=iso(new Date()),L=[...HB].sort((a,b)=>(a.ord??0)-(b.ord??0)||(a.ts||0)-(b.ts||0)),dn=L.filter(x=>x.j?.[td]).length;
  h=head(k,`<small>${L.length?dn+'/'+L.length+" aujourd'hui":''}</small>`)+'<div class="ipb">'+(L.map(x=>{const on=!!x.j?.[td];let s=0,o=on?0:1;while(x.j?.[iso(day(o))]){s++;o++}
   return `<div class="ipr" data-id="${esc(x.id)}"><button type="button" class="ck${on?' on':''}" data-a="hb" aria-pressed="${on}" aria-label="${esc(x.nom)} fait aujourd'hui">${CK}</button><div class="tx"><b>${esc(x.nom)}</b><small>${s?'Série de '+s+' j':'Pas de série en cours'}</small></div><div class="ipdots">${[6,5,4,3,2,1,0].map(o=>`<i class="${x.j?.[iso(day(o))]?'on':''}"></i>`).join('')}</div></div>`}).join('')||'<div class="ipe">Aucune habitude. Ajoute la première.</div>')+'</div><form class="ipadd"><input placeholder="Nouvelle habitude" aria-label="Nouvelle habitude" maxlength="60"></form>'}
 else if(k=='notes'){if(ntEdit){const n=NT.find(x=>x.id==ntEdit)||{body:''};h=`<div class="iph"><button type="button" class="ipback" data-a="back">‹ Notes</button><span style="flex:1"></span><button type="button" class="ipgo" data-a="ndel" style="color:#ff453a">Supprimer</button></div><div class="ipb ipnt"><textarea placeholder="Écris… La 1re ligne devient le titre." aria-label="Texte de la note">${esc(n.body)}</textarea></div>`}
  else{const L=NT.filter(n=>n.body).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(b.up||0)-(a.up||0));
   h=head(k,'<button type="button" class="ipgo" data-a="nnew">Nouvelle</button>')+'<div class="ipb">'+(L.map(n=>{const ls=n.body.split('\n').filter(l=>l.trim());return `<div class="ipr" data-id="${esc(n.id)}"><div class="tx" data-a="nopen"><b>${esc((ls[0]||'').slice(0,80))}</b><small>${esc((ls[1]||'').slice(0,90))||new Date(n.up||n.ts).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</small></div></div>`}).join('')||'<div class="ipe">Aucune note.</div>')+'</div>'}}
 else if(k=='veille'){let L=[];try{L=typeof vitems=='function'?vitems():[]}catch(e){}const lp=it=>it.hist&&it.hist.length?it.hist[it.hist.length-1][1]:null,nb=v=>v.toLocaleString('fr-FR',{maximumFractionDigits:v<100?2:0});
  h=head(k,`<small>${L.length?L.length+' suivi'+(L.length>1?'s':''):''}</small>`)+'<div class="ipb">'+(L.slice(0,8).map(it=>{const c=VC[it.cat]||['Pièce','#8e8e93'],v=lp(it),ok=v!=null&&it.cible!=null&&v<=it.cible,dv=it.dev||'€';
   return `<div class="ipr ipv" data-a="pgo" style="--vc:${c[1]}"><i class="ipvd"></i><div class="tx"><b>${esc(it.nom)}</b><small>${c[0]}${it.cible!=null?' · cible '+nb(it.cible)+'\u00a0'+esc(dv):''}</small></div><div class="ipvp"><b>${v==null?'—':nb(v)+'\u00a0'+esc(dv)}</b>${ok?'<small class="ok">Cible atteinte</small>':''}</div></div>`}).join('')||'<div class="ipe">Aucun composant suivi.<br>Ouvre la page pour en ajouter.</div>')+'</div>'}
 else if(k=='calendrier'){const m=calM,y=m.getFullYear(),mo=m.getMonth(),f=new Date(y,mo,1),st=new Date(y,mo,1-((f.getDay()+6)%7)),end=new Date(st);end.setDate(st.getDate()+41);
  let O=[];try{O=g.occ(iso(st),iso(end))}catch(e){}const has=new Set(O.map(x=>x.d)),td=iso(new Date());
  let cells='';for(let i=0;i<42;i++){const d=new Date(st);d.setDate(st.getDate()+i);const k2=iso(d);cells+=`<button type="button" data-a="cday" data-d="${k2}" class="${d.getMonth()!=mo?'o ':''}${k2==td?'td ':''}${k2==calSel?'sel ':''}${has.has(k2)?'ev':''}">${d.getDate()}</button>`}
  const E=O.filter(x=>x.d==calSel).sort((a,b)=>(a.e.start||'').localeCompare(b.e.start||''));const lab=new Date(calSel+'T00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  h=head(k,'<button type="button" class="ipgo" data-a="calgo">Ouvrir</button>')+`<div class="ipcm"><button type="button" data-a="m-" aria-label="Mois précédent">‹</button><span>${m.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</span><button type="button" data-a="m+" aria-label="Mois suivant">›</button></div><div class="ipcal">${'LMMJVSD'.split('').map(c=>`<span>${c}</span>`).join('')}${cells}</div>`+
   `<div class="ipb"><div style="font-size:12.5px;font-weight:700;color:rgba(255,255,255,.6);padding:2px 8px 4px">${lab[0].toUpperCase()+lab.slice(1)}</div>`+(E.map((x,i)=>`<div class="ipev" data-i="${i}" data-a="ev" style="--ec:${(g.ECAT&&g.ECAT[x.e.cat]&&g.ECAT[x.e.cat].c)||'#0a84ff'}"><i></i><div><b>${esc(x.e.title)}</b><small>${x.e.allDay||!x.e.start?'Toute la journée':x.e.start.replace(':','h')+(x.e.end?' – '+x.e.end.replace(':','h'):'')}</small></div></div>`).join('')||'<div class="ipe" style="padding:14px">Rien de prévu.</div>')+'</div>';box._E=E}
 const ta=box.querySelector('textarea');const keep=ta&&document.activeElement===ta;box.innerHTML=h;
 const t2=box.querySelector('textarea');if(t2){t2.oninput=()=>{clearTimeout(ntT);ntT=setTimeout(flushNote,600)};if(!keep)setTimeout(()=>t2.focus(),30)}
 const fm=box.querySelector('.ipadd');if(fm)fm.onsubmit=e=>{e.preventDefault();const v=fm.querySelector('input').value.trim();if(!v)return;
  if(cur=='taches'){g.rput({id:'r'+Date.now().toString(36),title:v.slice(0,120),date:'',time:'',flag:false,note:'',done:false,ts:Date.now()});g.toast('Tâche ajoutée')}
  else save('hb',{id:'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),nom:v.slice(0,60),ts:Date.now(),ord:HB.length,j:{}});
  fm.querySelector('input').value='';setTimeout(()=>{paint();box&&box.querySelector('.ipadd input')?.focus()},50)}}
function flushNote(){clearTimeout(ntT);if(!box||cur!='notes'||!ntEdit)return;const ta=box.querySelector('textarea');if(!ta)return;const n=NT.find(x=>x.id==ntEdit),v=ta.value;
 if(n&&n.body===v)return;if(!n&&!v.trim())return;const d={...(n||{id:ntEdit,pin:false,ts:Date.now()}),body:v.slice(0,20000),up:Date.now()};const i=NT.findIndex(x=>x.id==d.id);i<0?NT.push(d):NT[i]=d;save('nt',d)}
document.addEventListener('click',async e=>{if(!box||!box.contains(e.target))return;const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.closest('[data-id]')?.dataset.id,g=G();
 if(a=='done'){const r=g.raps.find(x=>x.id==id);if(r){g.rput({...r,done:true,doneAt:Date.now()});g.toast('Tâche terminée',()=>g.rput(r));setTimeout(paint,50)}}
 else if(a=='edit'){const r=g.raps.find(x=>x.id==id);close(true);if(r)g.openR(r)}
 else if(a=='hb'){const x=HB.find(y=>y.id==id);if(!x)return;const td=iso(new Date()),j={...(x.j||{})};j[td]?delete j[td]:j[td]=1;const d={...x,j};HB[HB.indexOf(x)]=d;save('hb',d);paint()}
 else if(a=='nnew'){ntEdit='n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);paint()}
 else if(a=='nopen'){ntEdit=id;paint()}
 else if(a=='led'){lanEd=!lanEd;paint()}
 else if(a=='lgo'){const k=b.dataset.k;if(lanEd){const p=pinLoad(),i=p.indexOf(k);i<0?p.push(k):p.splice(i,1);pinSave();dockApply();paint()}else if(PAGES.includes(k)&&k!='calendrier'){close();location.hash=k}else open(k,lanA)}
 else if(a=='lan'){open('lanceur',lanA)}
 else if(a=='pgo'){const k=cur;close(true);if(k)location.hash=k}
 else if(a=='back'){flushNote();ntEdit=null;paint()}
 else if(a=='ndel'){const n=NT.find(x=>x.id==ntEdit);if(!n){ntEdit=null;paint();return}if(window.gosPop&&!await gosPop.confirm({title:'Supprimer cette note ?',text:"Elle disparaît partout."}))return;NT=NT.filter(x=>x!==n);rm('nt',n);ntEdit=null;paint();g.toast('Note supprimée',()=>save('nt',n))}
 else if(a=='cday'){calSel=b.dataset.d;paint()}
 else if(a=='m-'||a=='m+'){calM=new Date(calM.getFullYear(),calM.getMonth()+(a=='m+'?1:-1),1);paint()}
 else if(a=='calgo'){close(true);location.hash='calendrier'}
 else if(a=='ev'){const x=box._E[+b.dataset.i];close(true);if(x)try{g.openEv(x.e)}catch(err){location.hash='calendrier'}}},true);
const go=()=>{dock();if(!document.querySelector('.ipop'))setTimeout(go,300)};document.readyState=='loading'?document.addEventListener('DOMContentLoaded',go):go();
})();

/* 0.2 : écran verrouillé — les widgets se mettent à jour dès que les données arrivent (avant : seulement au changement de minute) + mode raccourci (clic = ouvre l'appli) */
(()=>{let t=null;
 /* le shim envoie « gos:data » à chaque arrivée de données : on redessine l'écran verrouillé (les données vivent dans le script principal, pas lisibles d'ici) */
 const redo=()=>{clearTimeout(t);t=setTimeout(()=>{const g=document.getElementById('gosl');if(g&&!g.hidden)try{gLock()}catch(e){}},60)};
 addEventListener('gos:data',redo);setTimeout(redo,300);setTimeout(redo,1500);
 const go={'Calendrier':()=>{location.hash='calendrier'},'À faire':()=>{window.inxOpenPop&&window.inxOpenPop('taches')},'Activité':()=>{location.hash='sante'}};
 document.addEventListener('click',e=>{const w=e.target.closest('#gosl .glw');if(!w)return;e.stopPropagation();e.preventDefault();const ck=e.target.closest('#gosl button.glchk');if(ck){window.gRapDone&&window.gRapDone(ck.dataset.rid,ck);return}const k=((w.querySelector('em')||{}).textContent||'').split(' · ')[0];gOpen();const f=go[k];if(f)setTimeout(f,380)},true);
})();


/* ===== iNUX 0.2.2 : plein écran, barre des tâches qui se réduit, menu d'alimentation, barre d'état, raccourci IA =====
   Règle : rien de simulé. Chrome ne peut ni éteindre le PC ni lire le Wi-Fi, le micro ou le son :
   ces fonctions marchent dans l'appli PC iNUX (commandes Windows) et sont grisées dans Chrome. */
(()=>{
const $=s=>document.querySelector(s),H=document.documentElement;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svg=(d,cls='')=>`<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${d}</svg>`;
const IC={
 sleep:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 restart:'<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4.5h-4.5"/>',
 power:'<path d="M12 3v8"/><path d="M6.6 6.6a8 8 0 1 0 10.8 0"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 wifi:'<path class="w3" d="M2.5 9a14 14 0 0 1 19 0"/><path class="w2" d="M5.5 12.3a9.5 9.5 0 0 1 13 0"/><path class="w1" d="M8.6 15.5a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19" r="1.3" class="dot"/>',
 eth:'<rect x="4" y="3" width="16" height="12" rx="2"/><path d="M8 15v3M12 15v5M16 15v3M8 7v3M12 7v3M16 7v3"/>',
 bt:'<path d="m7 7 10 10-5 4V3l5 4L7 17"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
 head:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/>',
 spk:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
 vol:'<path class="spkb" d="M3.5 9.5h3.5L11.5 5.5v13l-4.5-4H3.5z"/><path class="v1" d="M14.5 10a2.8 2.8 0 0 1 0 4"/><path class="v2" d="M17 7.8a6 6 0 0 1 0 8.4"/><path class="v3" d="M19.5 5.5a9.3 9.3 0 0 1 0 13"/>',
 chat:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 3 13.5z" transform="translate(.5 0)"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 list:'<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
 code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
 gauge:'<path d="M4.5 17a8.5 8.5 0 1 1 15 0"/><path d="m12 13 4-4"/>',
 ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
 ref:'<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4.5h-4.5"/>',
 lock:'<rect x="5" y="11" width="14" height="9.5" rx="2.2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
 hp:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/>',
 kb:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14h10"/>',
 mouse:'<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>',
 phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18h2"/>',
 dev:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 20h8"/>'
};

/* ---------- appli PC : accès aux commandes Windows (null dans Chrome) ---------- */
let DESK=null;const deskP=(async()=>{try{const u=window.gosUse||(window.claude&&window.claude.use);if(!u)return null;const d=await u('desktop');DESK=d&&d.childProcess?d:null}catch(e){DESK=null}return DESK})();
/* service iNUX (installer.cmd) : petit serveur local sur le PC, pour iNUX ouvert dans Chrome/Edge */
const AG='http://localhost:47811';let AGENT=false,agMiss=0;
const agFetch=(path,opt={},ms=8000)=>{if(DESK)return deskFetch(path,opt,ms);const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);return fetch(AG+path,{...opt,signal:ac.signal,cache:'no-store'}).finally(()=>clearTimeout(t))};
/* dans l'appli PC (Claude), la page ne peut pas joindre localhost : on passe par curl.exe, même service, mêmes réponses */
let deskD=null,deskQ=Promise.resolve();
async function deskDir(){if(!deskD){const home=(await DESK.os.homedir()).replace(/\\/g,'/');deskD=home+'/iNUX';await DESK.fs.mkdir(deskD,{recursive:true}).catch(()=>{})}return deskD}
function deskFetch(path,opt,ms){const job=deskQ.then(async()=>{
 let cmd=`curl.exe -s -m ${Math.ceil(ms/1000)} -H "Origin: https://inux.local" -w "\n%{http_code}"`,f='';
 if(opt.method=='POST'){f=((await deskDir())+'/inux-req.json').replace(/\//g,'\\');await DESK.fs.writeFile(f,opt.body||'{}','utf8');cmd+=` -X POST -H "content-type: application/json" --data-binary "@${f}"`}
 cmd+=` "http://127.0.0.1:47811${path}"`;let out='';
 try{out=await run(cmd,ms+4000)}finally{if(f)DESK.fs.writeFile(f,'{}','utf8').catch(()=>{})}
 const i=out.lastIndexOf('\n'),code=+out.slice(i+1).trim(),txt=out.slice(0,i);if(!code)throw new Error('service iNUX injoignable');
 return{ok:code>=200&&code<300,status:code,json:async()=>JSON.parse(txt),text:async()=>txt}});deskQ=job.catch(()=>{});return job}
async function agStatus(){try{const r=await agFetch('/status');if(!r.ok)throw 0;const j=await r.json();AGENT=true;agMiss=0;return j}catch(e){if(AGENT)agMiss++;if(agMiss>2||!AGENT)AGENT=false;return null}}
const run=(cmd,ms=20000)=>DESK.childProcess.exec(cmd,{timeout:ms}).then(r=>String(r?.stdout??r??''));


/* ---------- 2. barre des tâches qui se réduit après 3 s ---------- */
const nav=()=>$('nav.appbar.lg27');let idleT=0,overBar=false;
const busy=()=>$('#inxvol.on')||$('#inxnp.on')||$('.ipw.on')||$('#inxpw.on')||$('#inxai.on')||(document.activeElement&&nav()?.contains(document.activeElement)&&document.activeElement.matches(':focus-visible'));
function dkShow(){clearTimeout(idleT);H.classList.remove('inx-dkmin');dkArm()}
function dkArm(){clearTimeout(idleT);idleT=setTimeout(()=>{if(overBar||busy())return dkArm();if(matchMedia('(max-width:700px)').matches)return;H.classList.add('inx-dkmin')},3000)}
function dkInit(){const n=nav();if(!n)return setTimeout(dkInit,300);
 n.addEventListener('mouseenter',()=>{overBar=true;dkShow()});n.addEventListener('mouseleave',()=>{overBar=false;dkArm()});
 setTimeout(()=>{const t=$('#inxst');if(t){t.addEventListener('mouseenter',()=>{overBar=true;dkShow()});t.addEventListener('mouseleave',()=>{overBar=false;dkArm()})}},0);
 const z=document.createElement('div');z.id='inxdz';z.innerHTML='<i id="inxdh"></i>';document.body.appendChild(z);
 z.addEventListener('mouseenter',dkShow);z.addEventListener('click',dkShow);
 addEventListener('mousemove',e=>{if(H.classList.contains('inx-dkmin')&&e.clientY>=innerHeight-8)dkShow()},{passive:true});
 addEventListener('focusin',e=>{if(n.contains(e.target))dkShow()});
 const gl=$('#gosl');if(gl)new MutationObserver(()=>{if(gl.hidden)dkShow()}).observe(gl,{attributes:true,attributeFilter:['hidden']});
 dkArm()}

/* ---------- 3. menu d'alimentation : appui long (ou clic droit) sur le logo ---------- */
let pw=null,pwAsk=null,lpT=0,lpDone=false;
const ACT={
 sleep:{t:'Mettre en veille',ic:'sleep',q:'Mettre le PC en veille ?',cmd:'powershell -NoProfile -NonInteractive -Command "Add-Type -AssemblyName System.Windows.Forms;[void][System.Windows.Forms.Application]::SetSuspendState(\'Suspend\',$false,$false)"'},
 restart:{t:'Redémarrer',ic:'restart',q:'Redémarrer le PC maintenant ?',cmd:'shutdown /r /t 0'},
 off:{t:'Arrêter',ic:'power',q:'Éteindre le PC maintenant ?',cmd:'shutdown /s /t 0'}
};
function pwPaint(){if(!pw)return;const ok=!!DESK||AGENT;
 pw.innerHTML=Object.entries(ACT).map(([k,a])=>pwAsk==k
  ?`<div class="pwq"><p>${a.q}</p><small>Pense à enregistrer ton travail.</small><div><button type="button" data-pw="no">Annuler</button><button type="button" class="go" data-pw="yes" data-k="${k}">${a.t}</button></div></div>`
  :`<button type="button" class="pwi${k=='off'?' red':''}" data-pw="${k}" ${ok?'':'disabled'}><i>${svg(IC[a.ic])}</i><span>${a.t}</span>${ok?'':'<em>Appli PC</em>'}</button>`).join('')
  +'<hr><button type="button" class="pwi" disabled><i>'+svg(IC.gear)+'</i><span>Paramètres</span><em>Bientôt</em></button>'
  +(ok?'':'<p class="pwn">Chrome n\'a pas le droit d\'éteindre le PC tout seul. Installe une fois le <a href="/inux-service.zip" download>service iNUX</a> (double-clic sur installer.cmd), puis recharge : ces boutons marcheront.</p>')}
function pwPlace(){const a=$('.ab-home');if(!a||!pw)return;const r=a.getBoundingClientRect(),W=pw.getBoundingClientRect().width;const x=Math.max(12,Math.min(innerWidth-W-12,r.left+r.width/2-W/2));pw.style.left=x+'px';pw.style.bottom=(innerHeight-r.top+14)+'px';pw.style.setProperty('--ax',(r.left+r.width/2-x)+'px')}
function pwOpen(){aiClose();if(!DESK&&!AGENT)agStatus().then(j=>{if(j)pwPaint()});if(!pw){pw=document.createElement('div');pw.id='inxpw';pw.setAttribute('role','menu');pw.setAttribute('aria-label','Alimentation');document.body.appendChild(pw);
  pw.addEventListener('click',async e=>{const b=e.target.closest('button[data-pw]');if(!b||b.disabled)return;const k=b.dataset.pw;
   if(k=='no'){pwAsk=null;return pwPaint()}
   if(k=='yes'){const a=ACT[b.dataset.k];b.disabled=true;b.textContent='…';try{if(DESK)await run(a.cmd,15000);else{const r=await agFetch('/power?a='+b.dataset.k,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});if(!r.ok)throw new Error('service '+r.status)}pwClose()}catch(err){pwAsk=null;pwPaint();window.__gb?.toast?.('Le PC a refusé : '+(err&&err.message||'service iNUX injoignable'))}return}
   pwAsk=k;pwPaint()})}
 pwAsk=null;pwPaint();dkShow();pw.classList.add('on');pwPlace();setTimeout(pwPlace,500);setTimeout(()=>pw.querySelector('button:not([disabled])')?.focus({preventScroll:true}),50)}
function pwClose(){if(pw){pw.classList.remove('on');pwAsk=null}dkArm()}
function lpInit(){const a=$('.ab-home a');if(!a)return setTimeout(lpInit,300);
 a.addEventListener('pointerdown',e=>{if(e.button)return;if(pw?.classList.contains('on')){lpDone=true;pwClose();return}lpDone=false;a.classList.add('inxpress');clearTimeout(lpT);lpT=setTimeout(()=>{lpDone=true;a.classList.remove('inxpress');pwOpen()},550)});
 ['pointerup','pointerleave','pointercancel'].forEach(t=>a.addEventListener(t,()=>{clearTimeout(lpT);a.classList.remove('inxpress')}));
 a.addEventListener('click',e=>{if(lpDone){e.preventDefault();e.stopImmediatePropagation();lpDone=false}},true);
 a.addEventListener('contextmenu',e=>{e.preventDefault();pw?.classList.contains('on')?pwClose():pwOpen()});
 a.title='Accueil'}
document.addEventListener('pointerdown',e=>{if(pw?.classList.contains('on')&&!pw.contains(e.target)&&!e.target.closest('.ab-home'))pwClose();if(ai?.classList.contains('on')&&!ai.contains(e.target)&&!e.target.closest('.ab-ai'))aiClose()},true);
addEventListener('keydown',e=>{if(e.key=='Escape'){if(pw?.classList.contains('on'))pwClose();if(ai?.classList.contains('on'))aiClose()}});
addEventListener('resize',()=>{if(pw?.classList.contains('on'))pwPlace();if(ai?.classList.contains('on'))aiPlace()});

/* ---------- 4. barre d'état en bas à droite ---------- */
let st=null,stT=0,PS=null,stOk=0;
const PS1="# iNUX 0.2.2 : \u00e9tat r\u00e9el du PC pour la barre d'\u00e9tat (Wi-Fi, Bluetooth, micro, sortie son). Sortie : une ligne JSON.\n$ErrorActionPreference='SilentlyContinue'\ntry{[Console]::OutputEncoding=[Text.Encoding]::UTF8}catch{}\n$o=[ordered]@{}\n# --- Wi-Fi : netsh (SSID + signal), sinon carte r\u00e9seau\n$w=(netsh wlan show interfaces) -join \"`n\"\nif($w -match '(?m)^\\s*SSID\\s*:\\s*(.+)$'){$o.ssid=$matches[1].Trim()}\nif($w -match '(?m)Signal\\s*:\\s*(\\d+)\\s*%'){$o.sig=[int]$matches[1]}\n$ad=Get-NetAdapter -Physical | Where-Object Status -eq 'Up'\n$o.wifi=[bool]($ad | Where-Object { $_.NdisPhysicalMedium -eq 9 -or $_.InterfaceDescription -match 'Wi-?Fi|Wireless|WLAN|802\\.11' })\n$o.eth=[bool]($ad | Where-Object { $_.NdisPhysicalMedium -eq 14 })\n# --- Radios (Wi-Fi / Bluetooth allum\u00e9s ou non) via WinRT\ntry{\n Add-Type -AssemblyName System.Runtime.WindowsRuntime\n $at=([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]\n [void][Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]\n $t=$at.MakeGenericMethod([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]]).Invoke($null,@([Windows.Devices.Radios.Radio]::GetRadiosAsync()))\n [void]$t.Wait(4000)\n foreach($r in $t.Result){ if(\"$($r.Kind)\" -eq 'Bluetooth'){$o.bt=\"$($r.State)\"} elseif(\"$($r.Kind)\" -eq 'WiFi'){$o.wifiRadio=\"$($r.State)\"} }\n}catch{}\nif(-not $o.bt){ if(Get-PnpDevice -Class Bluetooth -PresentOnly){$o.bt='Unknown'}else{$o.bt='None'} }\n# --- Son : p\u00e9riph\u00e9riques par d\u00e9faut (sortie = 0, micro = 1), sourdine, nom, type\ntry{\nAdd-Type -TypeDefinition @'\nusing System;using System.Runtime.InteropServices;\nnamespace InxAudio{\n[StructLayout(LayoutKind.Sequential)] public struct PK{public Guid f;public int p;}\n[StructLayout(LayoutKind.Explicit)] public struct PV{[FieldOffset(0)]public short vt;[FieldOffset(8)]public IntPtr p;[FieldOffset(8)]public uint u;[FieldOffset(16)]public long pad;}\n[Guid(\"886d8eeb-8cf2-4446-8d02-cdba1dbdcf99\"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IPS{int GetCount(out int c);int GetAt(int i,out PK k);int GetValue(ref PK k,out PV v);}\n[Guid(\"5CDF2C82-841E-4546-9722-0CF74078229A\"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVol{\n int a();int b();int c();int d();int e();int f();int GetMasterVolumeLevelScalar(out float v);int g();int h();int i();int j();int SetMute(bool m,IntPtr ctx);int GetMute(out bool m);}\n[Guid(\"D666063F-1587-4E43-81F1-B948E807363F\"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDev{int Activate(ref Guid id,int ctx,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)]out object o);int OpenPropertyStore(int a,out IPS ps);}\n[Guid(\"A95664D2-9614-4F35-A746-DE8DB63617E6\"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnum{int EnumAudioEndpoints(int f,int s,out IntPtr c);int GetDefaultAudioEndpoint(int f,int r,out IDev d);}\n[ComImport,Guid(\"BCDE0395-E52F-467C-8E3D-C4579291692E\")] class MMDE{}\npublic static class A{\n public static string Get(int flow){\n  try{\n   IEnum en=(IEnum)new MMDE();IDev d;if(en.GetDefaultAudioEndpoint(flow,1,out d)!=0||d==null)return \"none\";\n   Guid iid=typeof(IVol).GUID;object o;d.Activate(ref iid,23,IntPtr.Zero,out o);IVol v=(IVol)o;bool m;v.GetMute(out m);float lv;v.GetMasterVolumeLevelScalar(out lv);\n   IPS ps;d.OpenPropertyStore(0,out ps);\n   PK k=new PK{f=new Guid(\"a45c254e-df1c-4efd-8020-67d146a850e0\"),p=14};PV pv;string n=\"\";if(ps.GetValue(ref k,out pv)==0&&pv.vt==31)n=Marshal.PtrToStringUni(pv.p);\n   PK k2=new PK{f=new Guid(\"1da5d803-d492-4edd-8c23-e0c0ffee7f0e\"),p=0};PV pv2;uint ff=0;if(ps.GetValue(ref k2,out pv2)==0&&pv2.vt==19)ff=pv2.u;\n   return (m?\"1\":\"0\")+\"|\"+((int)Math.Round(lv*100))+\"|\"+ff+\"|\"+n;\n  }catch(Exception e){return \"err|\"+e.Message;}\n }\n}}\n'@\n $o.out=[InxAudio.A]::Get(0);$o.mic=[InxAudio.A]::Get(1)\n}catch{$o.audioErr=\"$_\"}\n$o | ConvertTo-Json -Compress\n";
const ACTK={wifi:'wifi',eth:'wifi',bt:'bt',mic:'mic',vol:'vol'};
function ico(k,cls,title,extra=''){return `<button type="button" class="sti ${cls}" data-st="${ACTK[k]||''}" title="${esc(title)}" aria-label="${esc(title)}">${svg(IC[k]+extra)}</button>`}
const SL='<path class="sl" d="M3.5 3.5l17 17"/>';
let LAST={};
function stPaint(o){if(!st)return;LAST=o||{};let h='';
 if(o.desk&&o.err){const t='iNUX n\'a pas pu lire l\'état de Windows';h=ico('wifi','dim',t)+ico('bt','dim',t)+ico('mic','dim',t)+ico('vol','dim w3',t)}
 else if(o.desk){
  // réseau
  if(o.ssid||o.wifi){const s=o.sig||0,b=!o.sig?3:s>66?3:s>33?2:1;h+=ico('wifi','b'+b,'Wi-Fi'+(o.ssid?' : '+o.ssid:' connecté')+(o.sig?' · signal '+o.sig+' %':''))}
  else if(o.eth)h+=ico('eth','','Câble réseau connecté');
  else h+=ico('wifi','off',o.wifiRadio=='Off'?'Wi-Fi désactivé':'Pas de connexion',SL);
  // bluetooth
  h+=o.bt=='On'?ico('bt','','Bluetooth activé'):o.bt=='Off'?ico('bt','off','Bluetooth désactivé',SL):o.bt=='None'?'':ico('bt','dim','Bluetooth : état inconnu');
  // micro
  const m=String(o.mic||'none').split('|');
  h+=m[0]=='none'||m[0]=='err'?ico('mic','dim','Aucun micro'):m[0]=='1'?ico('mic','mute','Micro coupé · '+(m.slice(3).join('|')||''),SL):ico('mic','','Micro actif · '+(m.slice(3).join('|')||''));
  // volume façon Windows : haut-parleur + 0 à 3 ondes selon le niveau, barre rouge si coupé
  const s=String(o.out||'none').split('|'),nm=s.slice(3).join('|'),lv=+s[1]||0,wv=lv<=0?0:lv<34?1:lv<67?2:3;
  h+=s[0]=='none'||s[0]=='err'?ico('vol','dim w0','Aucune sortie son',SL):s[0]=='1'?ico('vol','mute w0','Son coupé · '+nm,SL):ico('vol','w'+wv,'Volume '+lv+' % · '+nm);
 }else{
  h+=navigator.onLine?ico('wifi','b3','Connecté à Internet (installe le service iNUX pour le Wi-Fi et le signal)'):ico('wifi','off','Pas de connexion Internet',SL);
  h+=o.bt===true?ico('bt','','Bluetooth disponible sur ce PC'):o.bt===false?ico('bt','off','Bluetooth éteint ou absent',SL):ico('bt','dim','Bluetooth : installe le service iNUX');
  h+=ico('mic','dim','Micro : installe le service iNUX (Chrome ne peut pas le lire seul)');
  h+=ico('vol','dim w3','Volume : installe le service iNUX (Chrome ne peut pas le lire seul)');
 }
 st.innerHTML=h}
async function stDesk(){try{
  if(!PS){const home=(await DESK.os.homedir()).replace(/\\/g,'/');const dir=home+'/iNUX';await DESK.fs.mkdir(dir,{recursive:true}).catch(()=>{});PS=(dir+'/inux-status.ps1').replace(/\//g,'\\');await DESK.fs.writeFile(PS,'﻿'+PS1,'utf8')}
  const out=(await run(`powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${PS}"`,25000)).replace(/^﻿/,'').trim();
  const j=JSON.parse(out.slice(out.indexOf('{'),out.lastIndexOf('}')+1));j.desk=1;stOk=1;stPaint(j)}catch(e){if(!stOk)stPaint({desk:1,err:1})}}
async function stWeb(){let bt;try{bt=navigator.bluetooth?.getAvailability?await navigator.bluetooth.getAvailability():undefined}catch(e){}stPaint({bt})}
let agNext=0;
async function stTick(){if(document.visibilityState!='visible')return;
 if(AGENT||Date.now()>=agNext){const j=await agStatus();if(j){j.desk=1;stPaint(j);if(vp?.classList.contains('on'))volPaint();if(pw?.classList.contains('on')&&!pwAsk)pwPaint();return}agNext=Date.now()+60000}
 if(DESK)return stDesk();stWeb()}
const AGV='0.2.2-4';
const agPost=(path,b,ms)=>agFetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b||{})},ms);
const toast=m=>window.__gb?.toast?.(m);
function needSvc(){
 if(!AGENT){toast('Installe le service iNUX (installer.cmd) pour utiliser ce bouton');return true}
 if(LAST.agent!==AGV){toast('Mets à jour le service iNUX : relance installer.cmd');return true}return false}
async function stAct(k,b){
 if(k=='wifi'||k=='bt'){if(needSvc())return;return npToggle(k,b)}
 if(k=='mic'){if(needSvc())return;try{const r=await(await agPost('/mic')).json();const m=String(LAST.mic||'0|0|0|').split('|');m[0]=r.mic=='1'?'1':'0';LAST.mic=m.join('|');stPaint(LAST);toast(r.mic=='1'?'Micro coupé':'Micro réactivé')}catch(e){toast('Service iNUX injoignable')}return}
 if(k=='vol'){volToggle(b)}}

/* ---------- pop-ups Wi-Fi et Bluetooth : tout se gère dans iNUX (service iNUX rév. 3 : API Windows WinRT + netsh) ---------- */
let np=null,npK='',NPD={wifi:null,bt:null},npBusy={},npOpenSsid='',npAsk='',btFound=null;
const KIND={AudioVideo:'hp',Peripheral:'kb',Phone:'phone',Computer:'dev'};
const LEK={Headset:'hp',Headphones:'hp',Speaker:'hp',Keyboard:'kb',Mouse:'mouse',HumanInterfaceDevice:'kb',Phone:'phone'};
const bars=v=>v>75?'b3':v>45?'b2':'b1';
async function npGet(k,scan){npBusy[k+'g']=1;npPaint();try{const r=await agFetch(k=='wifi'?'/wifi'+(scan?'?scan=1':''):'/bt',{},scan?25000:15000);NPD[k]=await r.json()}catch(e){NPD[k]={err:'Service iNUX injoignable'}}npBusy[k+'g']=0;npPaint()}
async function npDo(path,body,msg,ms){try{const r=await agPost(path,body,ms||20000);const j=await r.json();return j}catch(e){toast(msg||'Service iNUX injoignable');return null}}
const sw=(k,on,dis)=>`<button type="button" class="npsw${on?' on':''}" data-np="radio" ${dis?'disabled':''} role="switch" aria-checked="${on}" aria-label="${k=='wifi'?'Wi-Fi':'Bluetooth'}"><i></i></button>`;
function npPaint(){if(!np)return;const k=npK,d=NPD[k];let h='';
 if(k=='wifi'){
  const on=d?.radio=='On';
  h+=`<div class="nph"><i>${svg(IC.wifi)}</i><b>Wi-Fi</b>${d&&d.radio!='None'?sw('wifi',on,npBusy.radio):''}</div>`;
  if(!d)h+='<p class="npm">Chargement…</p>';
  else if(d.err)h+=`<p class="npm">${esc(d.err)}</p>`;
  else if(d.radio=='None')h+='<p class="npm">Pas de carte Wi-Fi sur ce PC.</p>';
  else if(!on)h+='<p class="npm">Wi-Fi désactivé.</p>';
  else{
   if(d.cur){h+=`<div class="npc"><span class="npi sti ${bars(d.sig||0)}">${svg(IC.wifi)}</span><div><b>${esc(d.cur)}</b><small>Connecté${d.sig?' · signal '+d.sig+' %':''}</small></div></div><div class="npa"><button type="button" data-np="disc">Déconnecter</button><button type="button" data-np="forget" data-s="${esc(d.cur)}">${npAsk==d.cur?'Sûr ? Oublier':'Oublier'}</button></div>`}
   h+=`<div class="nps"><span>Réseaux disponibles</span><button type="button" data-np="scan" title="Rechercher" aria-label="Rechercher">${svg(IC.ref,npBusy.wifig?'spin':'')}</button></div><div class="npl">`;
   const L=(d.nets||[]).filter(n=>n.ssid!=d.cur);
   if(!L.length)h+='<p class="npm">'+(npBusy.wifig?'Recherche…':'Aucun réseau trouvé. Touche ↻.')+'</p>';
   for(const n of L){const op=npOpenSsid==n.ssid;
    h+=`<div class="npr${op?' op':''}"><button type="button" class="npn" data-np="net" data-s="${esc(n.ssid)}"><span class="npi sti ${bars(n.sig)}">${svg(IC.wifi)}</span><span class="npt">${esc(n.ssid)}${n.known?'<small>Enregistré</small>':''}</span>${n.sec?'<span class="npk">'+svg(IC.lock)+'</span>':''}</button>`;
    if(op){if(n.ent)h+='<p class="npm">Réseau d\'entreprise (identifiant + mot de passe) : passe par les paramètres Windows.</p>';
     else h+=`<form class="npf" data-s="${esc(n.ssid)}">${n.sec&&!n.known?'<input type="password" name="p" placeholder="Mot de passe" autocomplete="off" required minlength="8">':''}<button type="submit" ${npBusy.conn?'disabled':''}>${npBusy.conn?'Connexion…':'Se connecter'}</button>${n.known?`<button type="button" class="ghost" data-np="forget" data-s="${esc(n.ssid)}">${npAsk==n.ssid?'Sûr ?':'Oublier'}</button>`:''}</form>`}
    h+='</div>'}
   h+='</div>'}
  h+='<button type="button" class="npx" data-np="set" data-w="wifi">Paramètres Wi-Fi de Windows ›</button>';
 }else{
  const on=d?.radio=='On';
  h+=`<div class="nph"><i>${svg(IC.bt)}</i><b>Bluetooth</b>${d&&d.radio!='None'?sw('bt',on,npBusy.radio):''}</div>`;
  if(!d)h+='<p class="npm">Chargement…</p>';
  else if(d.err)h+=`<p class="npm">${esc(d.err)}</p>`;
  else if(d.radio=='None')h+='<p class="npm">Pas de Bluetooth sur ce PC.</p>';
  else if(!on)h+='<p class="npm">Bluetooth désactivé.</p>';
  else{
   h+='<div class="nps"><span>Mes appareils</span></div><div class="npl">';
   if(!(d.dev||[]).length)h+='<p class="npm">Aucun appareil associé.</p>';
   for(const x of d.dev||[]){const ic=x.le?(LEK[x.kind]||'dev'):(KIND[x.kind]||'dev'),aud=!x.le&&x.kind=='AudioVideo',bz=npBusy['c'+x.id];
    h+=`<div class="npr dv"><span class="npi">${svg(IC[ic])}</span><span class="npt">${esc(x.name)}<small class="${x.on?'ok':''}">${x.on?'Connecté':'Non connecté'}</small></span><span class="npb">`
     +(aud?`<button type="button" data-np="conn" data-i="${esc(x.id)}" ${bz?'disabled':''}>${bz?'…':x.on?'Déconnecter':'Connecter'}</button>`:`<button type="button" class="ghost" data-np="set" data-w="bt" title="Windows ne permet de connecter cet appareil que depuis ses paramètres">${x.on?'Déconnecter':'Connecter'} ›</button>`)
     +`<button type="button" class="ghost" data-np="unpair" data-i="${esc(x.id)}">${npAsk==x.id?'Sûr ?':'Oublier'}</button></span></div>`}
   h+=`</div><div class="nps"><span>Autres appareils</span><button type="button" data-np="find" title="Rechercher" aria-label="Rechercher">${svg(IC.ref,npBusy.find?'spin':'')}</button></div><div class="npl">`;
   if(npBusy.find)h+='<p class="npm">Recherche… (10 s, mets ton appareil en mode association)</p>';
   else if(!btFound)h+='<p class="npm">Touche ↻ pour chercher des appareils à associer.</p>';
   else if(!btFound.length)h+='<p class="npm">Rien trouvé. Vérifie que l\'appareil est en mode association, puis réessaie.</p>';
   else for(const x of btFound){const bz=npBusy['p'+x.id];h+=`<div class="npr dv"><span class="npi">${svg(IC.dev)}</span><span class="npt">${esc(x.name)}</span><span class="npb"><button type="button" data-np="pair" data-i="${esc(x.id)}" ${bz?'disabled':''}>${bz?'…':'Associer'}</button></span></div>`}
   h+='</div>'}
  h+='<button type="button" class="npx" data-np="set" data-w="bt">Paramètres Bluetooth de Windows ›</button>';
 }
 np.innerHTML=h;np.dataset.k=k;npPlace()}
function npPlace(){if(!np||!npB)return;const r=npB.getBoundingClientRect(),W=np.offsetWidth;np.style.left=Math.max(12,Math.min(innerWidth-W-12,r.left+r.width/2-W/2))+'px';np.style.bottom=(innerHeight-st.getBoundingClientRect().top+12)+'px'}
let npB=null;
function npClose(){if(np)np.classList.remove('on');npAsk='';npOpenSsid='';dkArm()}
function npToggle(k,b){if(np?.classList.contains('on')&&npK==k)return npClose();vp?.classList.remove('on');npK=k;npB=b;npAsk='';npOpenSsid='';
 if(!np){np=document.createElement('div');np.id='inxnp';np.setAttribute('role','dialog');document.body.appendChild(np);np.addEventListener('click',npClick);np.addEventListener('submit',npSubmit)}
 np.setAttribute('aria-label',k=='wifi'?'Wi-Fi':'Bluetooth');npPaint();np.classList.add('on');dkShow();npGet(k,false);if(k=='wifi')setTimeout(()=>{if(npK=='wifi'&&np.classList.contains('on'))npGet('wifi',true)},400)}
async function npClick(e){const b=e.target.closest('[data-np]');if(!b||b.disabled)return;const a=b.dataset.np,k=npK,d=NPD[k]||{};
 if(a!='forget'&&a!='unpair')npAsk='';
 if(a=='set'){agPost('/open?w='+(b.dataset.w=='wifi'?'wifi':'bt')).catch(()=>{});return npClose()}
 if(a=='radio'){const on=d.radio!='On';npBusy.radio=1;npPaint();const j=await npDo('/'+k+'/radio',{on:on?1:0});npBusy.radio=0;if(j&&j.r!='Allowed')toast('Windows a refusé ('+j.r+')');setTimeout(()=>{npGet(k);stTick()},on?1500:300);return}
 if(a=='scan')return npGet('wifi',true);
 if(a=='net'){npOpenSsid=npOpenSsid==b.dataset.s?'':b.dataset.s;npPaint();np.querySelector('.npf input')?.focus();return}
 if(a=='disc'){const j=await npDo('/wifi/disconnect');if(j)toast(j.r=='ok'?'Wi-Fi déconnecté':'Windows a refusé');setTimeout(()=>{npGet('wifi');stTick()},800);return}
 if(a=='forget'){const s=b.dataset.s;if(npAsk!=s){npAsk=s;return npPaint()}npAsk='';const j=await npDo('/wifi/forget',{ssid:s});if(j)toast(j.r=='ok'?'Réseau oublié':'Windows a refusé');npGet('wifi');return}
 if(a=='find'){npBusy.find=1;npPaint();const j=await npDo('/bt/scan',{},'Recherche impossible',40000);npBusy.find=0;const mine=new Set((d.dev||[]).map(x=>x.name));btFound=(j?.dev||[]).filter(x=>!mine.has(x.name));npPaint();return}
 if(a=='pair'){const id=b.dataset.i;npBusy['p'+id]=1;npPaint();toast('Association… accepte la demande de Windows si elle s\'affiche');const j=await npDo('/bt/pair',{id},null,70000);npBusy['p'+id]=0;
  const ok=j&&/^(Paired|AlreadyPaired)$/.test(j.r);toast(ok?'Appareil associé':'Association impossible'+(j?' ('+j.r+')':''));if(ok)btFound=(btFound||[]).filter(x=>x.id!=id);npGet('bt');return}
 if(a=='unpair'){const id=b.dataset.i;if(npAsk!=id){npAsk=id;return npPaint()}npAsk='';const j=await npDo('/bt/forget',{id});toast(j&&/^(Unpaired|AlreadyUnpaired)$/.test(j.r)?'Appareil oublié':'Windows a refusé'+(j?' ('+j.r+')':''));npGet('bt');return}
 if(a=='conn'){const id=b.dataset.i,x=(d.dev||[]).find(y=>y.id==id);if(!x)return;npBusy['c'+id]=1;npPaint();const j=await npDo('/bt/conn',{mac:x.mac,name:x.name,on:x.on?0:1});
  const ok=j&&String(j.r).startsWith('ok');if(!ok)toast('Windows ne l\'a pas fait : passe par les paramètres Bluetooth');else toast(x.on?'Déconnexion…':'Connexion…');
  setTimeout(async()=>{await npGet('bt');npBusy['c'+id]=0;npPaint();stTick()},ok?4000:300);return}}
async function npSubmit(e){e.preventDefault();const f=e.target.closest('.npf');if(!f)return;const ssid=f.dataset.s,pass=f.querySelector('input')?.value||'';npBusy.conn=1;npPaint();
 const j=await npDo('/wifi/connect',{ssid,pass},null,45000);npBusy.conn=0;
 const M={Success:'Connecté à '+ssid,InvalidCredential:'Mot de passe incorrect',NetworkNotAvailable:'Réseau hors de portée',Timeout:'Délai dépassé',AccessRevoked:'Accès refusé par Windows (active la localisation pour les applis de bureau)'};
 if(j){toast(M[j.r]||('Connexion impossible ('+j.r+')'));if(j.r=='Success')npOpenSsid=''}npPaint();setTimeout(()=>{npGet('wifi');stTick()},1200)}
document.addEventListener('pointerdown',e=>{if(np?.classList.contains('on')&&!np.contains(e.target)&&!e.target.closest('[data-st=wifi],[data-st=bt]'))npClose()},true);
addEventListener('keydown',e=>{if(e.key=='Escape'&&np?.classList.contains('on'))npClose()});
/* couper / remettre le son (bouton de la pop-up ou clic droit sur l'icône) */
async function volMute(){if(needSvc())return;try{const x=await(await agPost('/vol?m=t')).json();if(String(x.out).startsWith('err'))throw new Error(x.out);const s=String(LAST.out||'0|0|0|').split('|');s[0]=x.out=='1'?'1':'0';LAST.out=s.join('|');stPaint(LAST);volPaint();toast(x.out=='1'?'Son coupé':'Son remis')}catch(e){toast('Windows a refusé : '+(e.message||'service iNUX injoignable'))}}
/* pop-up volume : barre verticale */
let vp=null,vT=0,vBusy=0;
function volPaint(){if(!vp)return;const s=String(LAST.out||'none').split('|'),lv=+s[1]||0,mu=s[0]=='1',nm=s.slice(3).join('|');
 vp.querySelector('.vpv').textContent=mu?'Coupé':lv+' %';vp.querySelector('.vpn').textContent=nm||'Sortie son';
 const r=vp.querySelector('input');if(!vBusy)r.value=lv;vp.style.setProperty('--p',(mu?0:+r.value)+'%');vp.classList.toggle('mu',mu)}
function volToggle(b){if(vp?.classList.contains('on')){vp.classList.remove('on');return}if(needSvc())return;
 if(!vp){vp=document.createElement('div');vp.id='inxvol';vp.innerHTML='<b class="vpv"></b><div class="vpt"><input type="range" min="0" max="100" step="1" aria-label="Volume"></div><button type="button" class="vpm" aria-label="Couper le son">'+svg(IC.vol)+'</button><small class="vpn"></small><button type="button" class="vps">Paramètres du son</button>';document.body.appendChild(vp);
  const r=vp.querySelector('input');
  r.addEventListener('input',()=>{vBusy=1;vp.style.setProperty('--p',r.value+'%');vp.querySelector('.vpv').textContent=r.value+' %';vp.classList.remove('mu');clearTimeout(vT);vT=setTimeout(async()=>{try{await agPost('/vol?v='+r.value);const s=String(LAST.out||'0|0|0|').split('|');s[0]='0';s[1]=r.value;LAST.out=s.join('|');stPaint(LAST)}catch(e){}vBusy=0},90)});
  r.addEventListener('change',()=>setTimeout(()=>vBusy=0,200));
  vp.querySelector('.vpm').onclick=volMute;
  vp.querySelector('.vps').onclick=()=>{agPost('/open?w=son').catch(()=>{});vp.classList.remove('on')}}
 volPaint();vp.classList.add('on');const rr=b.getBoundingClientRect();vp.style.left=Math.min(innerWidth-vp.offsetWidth-12,rr.left+rr.width/2-vp.offsetWidth/2)+'px';vp.style.bottom=(innerHeight-st.getBoundingClientRect().top+12)+'px';dkShow()}
document.addEventListener('pointerdown',e=>{if(vp?.classList.contains('on')&&!vp.contains(e.target)&&!e.target.closest('[data-st=vol]'))vp.classList.remove('on')},true);
function stInit(){if(st)return;st=document.createElement('div');st.id='inxst';st.setAttribute('role','toolbar');st.setAttribute('aria-label','État du PC');document.body.appendChild(st);stPaint({});
 st.addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(b&&b.dataset.st)stAct(b.dataset.st,b)});
 st.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-st=vol]');if(!b)return;e.preventDefault();volMute()});
 deskP.then(()=>{stTick();setInterval(stTick,DESK?15000:10000)});
 addEventListener('online',stTick);addEventListener('offline',stTick);document.addEventListener('visibilitychange',stTick);
 try{navigator.bluetooth?.addEventListener?.('availabilitychanged',stTick)}catch(e){}}

/* ---------- 5. raccourci IA : sphère animée + infos publiques sur Claude ---------- */
let ai=null,aiB=null,aiD=null,aiBusy=false;
try{aiD=JSON.parse(localStorage.getItem('inux.ai')||'null')}catch(e){}
const ORB='<span class="inxorb" aria-hidden="true"><i></i><i></i><i></i><b></b></span>';
function aiBtn(){const n=nav(),home=$('.ab-home');if(!n||!home)return setTimeout(aiBtn,300);if($('.ab-ai'))return;
 const d=document.createElement('div');d.className='abg ab-ai';d.innerHTML='<button type="button" aria-label="IA : infos sur Claude" title="IA">'+ORB+'</button>';home.after(d);aiB=d.querySelector('button');
 aiB.addEventListener('click',()=>ai?.classList.contains('on')?aiClose():aiOpen());setTimeout(()=>dispatchEvent(new Event('resize')),50)}
const frD=t=>{const d=new Date(Date.parse(t));return isNaN(d)?t:d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})};
const fmtT=iso=>{try{return new Date(iso).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}catch(e){return''}};
const STC={none:['#30d158','Tout fonctionne'],minor:['#ffd60a','Petit souci en cours'],major:['#ff9f0a','Panne partielle'],critical:['#ff453a','Panne importante'],maintenance:['#64d2ff','Maintenance']};
const W=(cls,href,ic,c,t,sub,extra='')=>`<a class="aiw ${cls}" href="${href}" target="_blank" rel="noopener" style="--c:${c}"><i>${svg(IC[ic])}</i><b>${t}</b><small>${sub}</small>${extra}</a>`;
function aiPaint(){if(!ai)return;const d=aiD;
 let h='<div class="aih">'+ORB+'<div><h3>Claude</h3><small>Ton tableau de bord</small></div><button type="button" class="aire" data-ai="ref" title="Actualiser" aria-label="Actualiser">'+svg(IC.ref,aiBusy?'spin':'')+'</button></div><div class="aib"><div class="aig">';
 // raccourcis (ouvrent claude.ai : les chats et l'utilisation ne sont pas lisibles depuis une autre appli)
 h+=W('w2 aiu','https://claude.ai/settings/usage','gauge','#d97757','Utilisation restante','Anthropic ne la partage pas hors de claude.ai : touche pour voir tes vraies jauges','<em>Ouvrir ›</em>');
 h+=W('','https://claude.ai/new','plus','#d97757','Nouveau chat','claude.ai');
 h+=W('','https://claude.ai/recents','list','#0a84ff','Mes chats','Récents sur claude.ai');
 h+=W('','https://claude.ai/code','code','#30d158','Claude Code','Sessions en cours');
 const sc=d?.status?.ok?(STC[d.status.ind]||['#8e8e93',d.status.desc||'?']):['#8e8e93',d?'Indisponible':'…'];
 h+=`<a class="aiw" href="https://status.anthropic.com" target="_blank" rel="noopener" style="--c:${sc[0]}"><i class="dot"><span></span></i><b>Services</b><small>${esc(sc[1])}</small></a>`;
 h+='</div>';
 if(d?.status?.ok&&d.status.inc?.length)h+='<section>'+d.status.inc.map(i=>'<a class="ail" href="'+esc(i.url||'https://status.anthropic.com')+'" target="_blank" rel="noopener"><span>⚠︎ '+esc(i.name)+'</span></a>').join('')+'</section>';
 if(d?.code?.ok&&d.code.rel?.length){const r=d.code.rel[0];h+='<section><h4>Nouveautés de Claude Code <span>v'+esc(r.v)+'</span></h4><ul class="aiul">'+r.items.slice(0,3).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><a class="ail" href="https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md" target="_blank" rel="noopener"><span>Tout le journal ('+r.n+' changements, en anglais)</span></a></section>'}
 if(d?.news?.ok)h+='<section><h4>Actus Anthropic</h4>'+d.news.list.slice(0,4).map(n=>'<a class="ail" href="'+esc(n.url)+'" target="_blank" rel="noopener"><span>'+esc(n.title)+'</span>'+(n.date?'<em>'+esc(frD(n.date))+'</em>':'')+'</a>').join('')+'</section>';
 if(!d&&!aiBusy)h+='<section><p class="aim">Pas encore de nouvelles. Touche ↻.</p></section>';
 if(d)h+='<p class="aift">Mis à jour à '+fmtT(d.at)+' · sources : Anthropic, GitHub</p>';
 ai.innerHTML=h+'</div>'}
async function aiLoad(force){if(aiBusy)return;if(!force&&aiD&&Date.now()-new Date(aiD.at).getTime()<15*60e3)return;if(!window.gosPost)return;aiBusy=true;aiPaint();
 try{const r=await window.gosPost('/api/claude',{});if(r&&r.status==200&&r.json&&r.json.at){aiD=r.json;try{localStorage.setItem('inux.ai',JSON.stringify(aiD))}catch(e){}}}catch(e){}
 aiBusy=false;aiPaint();aiPlace()}
function aiPlace(){if(!ai||!aiB)return;const r=aiB.getBoundingClientRect(),W=ai.getBoundingClientRect().width;const x=Math.max(12,Math.min(innerWidth-W-12,r.left+r.width/2-W/2));ai.style.left=x+'px';ai.style.bottom=(innerHeight-r.top+16)+'px';ai.style.setProperty('--ax',(r.left+r.width/2-x)+'px')}
function aiOpen(){pwClose();document.querySelectorAll('.ipw.on').forEach(p=>p.classList.remove('on'));if(!ai){ai=document.createElement('div');ai.id='inxai';ai.setAttribute('role','dialog');ai.setAttribute('aria-label','IA');document.body.appendChild(ai);ai.addEventListener('click',e=>{if(e.target.closest('[data-ai=ref]'))aiLoad(true)})}
 aiPaint();dkShow();ai.classList.add('on');aiPlace();setTimeout(aiPlace,500);aiLoad(false)}
function aiClose(){if(ai)ai.classList.remove('on');dkArm()}

const go=()=>{dkInit();aiBtn()};
document.readyState=='loading'?document.addEventListener('DOMContentLoaded',go):go();
window.inux022={pwOpen,aiOpen,dkShow,stPaint};
})();


(function(){document.documentElement.classList.add('ob-all');var pg=document.getElementById('pg-accueil');if(!pg)return;
 function up(){var on=pg.offsetParent!==null||getComputedStyle(pg).display!=='none';document.documentElement.classList.toggle('ob-home',on)}
 new MutationObserver(up).observe(pg,{attributes:true,attributeFilter:['class','hidden','style']});
 window.addEventListener('hashchange',function(){setTimeout(up,0);setTimeout(up,400)});up();setTimeout(up,500)})();

(function(){var r=function(){try{if(typeof gHead==='function')gHead()}catch(e){}};window.addEventListener('gos:data',function(){r();setTimeout(r,350);setTimeout(r,1300)});[600,1500,3500].forEach(function(t){setTimeout(r,t)})})();

/* 0.2 : tout est lu, on affiche (après l'écran verrouillé) */setTimeout(function(){document.documentElement.classList.add('inxr')},0)
