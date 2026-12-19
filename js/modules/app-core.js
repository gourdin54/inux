/* === iNUX App · Moteur principal (Finances, Calendrier, Santé, Fichiers, Navigateur) === */

{
const PAL=['#0a84ff','#30d158','#ff9f0a','#ff453a','#bf5af2','#64d2ff','#ffd60a','#5e5ce6','#ff375f','#ac8e68','#66d4cf','#8e8e93'];
const CATS={
 exp:[['logement','Logement & factures'],['courses','Courses'],['sorties','Sorties & loisirs'],['transport','Transport'],['shopping','Shopping'],['epargne','Épargne'],['autre','Autre']],
 inc:[['salaire','Salaire & jobs'],['rembours','Remboursements'],['autrein','Autres revenus'],['retraitep',"Retrait d'épargne"]]};
const LEGACY={abos:'logement',pret:'logement',resto:'sorties',loisirs:'sorties',voyages:'sorties',sante:'autre',virement:'autre',freelance:'salaire',vente:'autrein',cadeau:'autrein'};
const NC=t=>{if(t&&LEGACY[t.cat])t.cat=LEGACY[t.cat];return t};
const CAT={};let ci=0;for(const t in CATS)for(const [id,n] of CATS[t])CAT[id]={id,n,t,c:PAL[ci++%PAL.length]};
const COL={logement:'#7d7aff',courses:'#30d158',sorties:'#ff9f0a',transport:'#ffd60a',shopping:'#ff375f',epargne:'#64d2ff',autre:'#a2845e',salaire:'#30d158',autrein:'#66d4cf',rembours:'#bf5af2',retraitep:'#64d2ff'};for(const k in COL)if(CAT[k])CAT[k].c=COL[k];
const BILLS=['logement'],NEEDS=['logement','courses','transport'];
const $=s=>document.getElementById(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const eur0=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const mkey=d=>d.getFullYear()+'-'+p2(d.getMonth()+1);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=s=>{const v=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isFinite(v)?v:NaN};
const sgn=v=>(v<0?'−':'')+eur.format(Math.abs(v));
const short=v=>{const a=Math.abs(v),s=v<0?'−':'';return a>=1000?s+(a/1000).toFixed(a>=10000?0:1).replace('.',',')+' k':s+Math.round(a)};
const mshort=d=>d.toLocaleDateString('fr-FR',{month:'short'}).replace('.','');

let real=[],budget=0,start=0,hideDemo=false,filter='all',q='';
const now=new Date();let cur=new Date(now.getFullYear(),now.getMonth(),1);
let db=null,uidUser=null,col=null,live=false;

const demo=(()=>{const out=[];let s=7;const r=()=>(s=(s*9301+49297)%233280)/233280;
 for(let k=5;k>=0;k--){const m=new Date(now.getFullYear(),now.getMonth()-k,1);const last=k?new Date(m.getFullYear(),m.getMonth()+1,0).getDate():now.getDate();
  const at=(d,l,c,a)=>{if(d<=last)out.push({id:'d'+out.length,date:ymd(new Date(m.getFullYear(),m.getMonth(),d)),label:l,cat:LEGACY[c]||c,amount:a,type:CAT[LEGACY[c]||c].t})};
  at(1,'Salaire','salaire',1650);at(3,'Loyer','logement',620);at(5,'Forfait mobile','abos',12.99);at(6,'Spotify','abos',11.99);at(8,'Navigo','transport',86.4);at(2,'Livret','epargne',100);
  if(k%2==0)at(14,'Baby-sitting','freelance',Math.round(120+r()*80));
  for(let w=0;w<4;w++)at(4+w*7,['Carrefour','Lidl','Monoprix'][w%3],'courses',+(38+r()*45).toFixed(2));
  for(let i=0;i<4;i++)at(2+Math.floor(r()*26),['Resto','Bar','Kebab','Cinéma'][i],'resto',+(14+r()*32).toFixed(2));
  at(9+Math.floor(r()*15),'Shopping','shopping',+(25+r()*70).toFixed(2));at(18,'Salle de sport','loisirs',29.9);}
 return out})();
const all=()=>real;

function setSync(ok,t){$('sync').className='sync'+(ok?' ok':'');$('sync').lastChild.textContent=t}
const LS='fin.v1';
function lload(){try{const o=JSON.parse(localStorage.getItem(LS)||'{}');real=(o.tx||[]).map(NC);budget=o.budget||0;start=o.start||0;hideDemo=!!o.hideDemo}catch(e){}}
function lsave(){try{localStorage.setItem(LS,JSON.stringify({tx:live?[]:real,budget,start,hideDemo}))}catch(e){}}
async function put(t){const i=real.findIndex(x=>x.id==t.id);i<0?real.push(t):real[i]=t;render();
 if(live){try{await col.doc(t.id).set(t)}catch(e){toast("Échec de l'enregistrement")}}else lsave()}
async function del(t){real=real.filter(x=>x.id!=t.id);render();
 if(live){try{await col.doc(t.id).delete()}catch(e){toast('Échec de la suppression')}}else lsave()}
async function saveSettings(){lsave();if(live){try{await db.doc('data/users/'+uidUser+'/settings').set({budget,start,hideDemo})}catch(e){}}}

function stats(L,key){const s={inc:0,spend:0,save:0,bills:0,day:0,vir:0,pret:0,needs:0,wants:0,byInc:{},byDay:{},byCat:{}};
 for(const t of L){if(t.date.slice(0,7)!=key)continue;NC(t);const a=t.amount;
  if(t.cat=='epargne'){s.save+=a;continue}if(t.cat=='retraitep'){s.save-=a;continue}
  if(t.type=='inc'){s.inc+=a;const b=s.byInc[t.cat]||(s.byInc[t.cat]={v:0,n:0});b.v+=a;b.n++;continue}
  s.spend+=a;s.byCat[t.cat]=(s.byCat[t.cat]||0)+a;const d=+t.date.slice(8);s.byDay[d]=(s.byDay[d]||0)+a;
  if(BILLS.includes(t.cat))s.bills+=a;else if(t.cat=='sorties')s.vir+=a;else s.day+=a;
  NEEDS.includes(t.cat)?s.needs+=a:s.wants+=a}
 s.left=s.inc-s.spend-s.save;return s}
const balAt=(L,end)=>{let b=L===demo?0:start;for(const t of L)if(t.date<=end)b+=t.type=='inc'?t.amount:-t.amount;return b};

/* ---------- graphiques ---------- */
const specs={};
function chart(id,s){specs[id]=s;drawC(id)}
function grid(o,mx,mn,l,W,r,Y){const ts=mn<0?[mn,0,mx]:[0,mx/2,mx];for(const v of ts){const y=Y(v);o.push(`<line x1="${l}" x2="${W-r}" y1="${y}" y2="${y}" stroke="${v==0&&mn<0?'#48484a':'#2c2c2e'}"/><text x="${l-6}" y="${y+3}" text-anchor="end">${esc(short(v))}</text>`)}}
function drawC(id){const svg=$(id),s=specs[id];if(!svg||!s)return;const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);const o=[],l=42,r=8,t=16,b=22,cw=W-l-r,ch=H-t-b;
 if(s.type=='bars'){const n=s.labels.length;let mx=1,mn=0;
  for(let i=0;i<n;i++){let p=0,q=0;for(const se of s.series){const v=se.v[i]||0;if(s.stack){v>0?p+=v:q+=v}else{mx=Math.max(mx,v);mn=Math.min(mn,v)}}if(s.stack){mx=Math.max(mx,p);mn=Math.min(mn,q)}}
  if(s.max)mx=Math.max(mx,s.max);const Y=v=>t+(mx-v)/(mx-mn)*ch;grid(o,mx,mn,l,W,r,Y);
  const gw=cw/n,k=s.stack?1:s.series.length,bw=Math.max(3,Math.min(30,gw*.72/k));
  for(let i=0;i<n;i++){let p=0,q=0;const op=s.sel==null||s.sel==i?1:.5;
   s.series.forEach((se,j)=>{const v=se.v[i]||0;if(!v)return;let y0=0,y1=v;if(s.stack){if(v>0){y0=p;p+=v;y1=p}else{y0=q;q+=v;y1=q}}
    const x=s.stack?l+gw*i+gw/2-bw/2:l+gw*i+gw/2-(k*bw+(k-1)*3)/2+j*(bw+3);const ya=Y(Math.max(y0,y1)),yb=Y(Math.min(y0,y1));
    const c=typeof se.c=='function'?se.c(v,i):se.c;
    o.push(`<rect x="${x}" y="${ya}" width="${bw}" height="${Math.max(1,yb-ya)}" rx="2" fill="${c}" opacity="${op}"><title>${esc(s.labels[i])} · ${esc(se.n)} : ${esc(s.fmt?s.fmt(v):eur.format(v))}</title></rect>`)});
   if(s.vals){const v=s.vals[i];if(v!=null&&v!==''){const y=Y(Math.max(0,s.stack?p:Math.max(...s.series.map(se=>se.v[i]||0))))-5;o.push(`<text class="v" x="${l+gw*i+gw/2}" y="${Math.max(10,y)}" text-anchor="middle">${esc(v)}</text>`)}}
   o.push(`<text ${s.sel==i?'class="sel"':''} x="${l+gw*i+gw/2}" y="${H-6}" text-anchor="middle">${esc(s.labels[i])}</text>`)}
  if(s.goal!=null){const y=Y(s.goal);o.push(`<line x1="${l}" x2="${W-r}" y1="${y}" y2="${y}" stroke="var(--warn)" stroke-dasharray="4 4"/><text x="${l+4}" y="${y-4}" text-anchor="start" style="fill:var(--warn)">${esc(s.goalL||'')}</text>`)}}
 if(s.type=='line'){const n=s.labels.length;let mx=-Infinity,mn=Infinity;for(const se of s.series)for(const v of se.v){mx=Math.max(mx,v);mn=Math.min(mn,v)}
  if(s.zero){mx=Math.max(mx,0);mn=Math.min(mn,0)}if(mx==mn){mx+=1;mn-=1}const pad=(mx-mn)*.08;mx+=pad;if(mn<0||!s.zero)mn-=pad;
  const Y=v=>t+(mx-v)/(mx-mn)*ch,X=i=>l+(n>1?i/(n-1)*cw:cw/2);grid(o,mx,mn,l,W,r,Y);
  for(const se of s.series){const pts=se.v.map((v,i)=>[X(i),Y(v)]);const step=s.step?pts.flatMap((p,i)=>i?[[p[0],pts[i-1][1]],p]:[p]):pts;
   if(se.area)o.push(`<path d="M${step.map(p=>p.join(',')).join('L')}L${step[step.length-1][0]},${Y(Math.max(mn,0))}L${step[0][0]},${Y(Math.max(mn,0))}Z" fill="${se.c}" opacity=".14"/>`);
   o.push(`<polyline fill="none" stroke="${se.c}" stroke-width="2" ${se.dash?'stroke-dasharray="4 4"':''} points="${step.map(p=>p.join(',')).join(' ')}"/>`);
   const lp=pts[pts.length-1];if(lp&&!se.dash)o.push(`<circle cx="${lp[0]}" cy="${lp[1]}" r="3.5" fill="${se.c}"/><text class="v" x="${Math.min(lp[0],W-r-2)}" y="${lp[1]-8}" text-anchor="end">${esc(eur0.format(se.v[se.v.length-1]))}</text>`)}
  const tk=s.ticks||[0,Math.floor((n-1)/2),n-1];for(const i of [...new Set(tk)])if(s.labels[i]!=null)o.push(`<text x="${X(i)}" y="${H-6}" text-anchor="${i==0?'start':i==n-1?'end':'middle'}">${esc(s.labels[i])}</text>`)}
 if(s.type=='water'){let run=0,mx=0,mn=0;const steps=s.items.map(it=>{let a,b2;if(it.k=='tot'){a=0;b2=it.v;run=it.v}else{a=run;run+=it.v;b2=run}mx=Math.max(mx,a,b2);mn=Math.min(mn,a,b2);return{...it,a,b:b2}});
  if(mx==mn)mx=1;const Y=v=>t+(mx-v)/(mx-mn)*ch;grid(o,mx,mn,l,W,r,Y);const n=steps.length,gw=cw/n,bw=Math.min(46,gw*.64);
  steps.forEach((st,i)=>{const x=l+gw*i+gw/2-bw/2,ya=Y(Math.max(st.a,st.b)),yb=Y(Math.min(st.a,st.b));const c=st.k=='tot'?'var(--b2)':st.v>=0?'var(--pos)':'var(--red)';
   o.push(`<rect x="${x}" y="${ya}" width="${bw}" height="${Math.max(1,yb-ya)}" rx="2" fill="${c}"><title>${esc(st.l)} : ${esc(sgn(st.v))}</title></rect>`);
   if(i<n-1)o.push(`<line x1="${x+bw}" x2="${x+gw}" y1="${Y(st.b)}" y2="${Y(st.b)}" stroke="#48484a" stroke-dasharray="2 2"/>`);
   o.push(`<text class="v" x="${x+bw/2}" y="${ya-5}" text-anchor="middle">${esc(short(st.v))}</text><text x="${x+bw/2}" y="${H-6}" text-anchor="middle">${esc(gw<62?st.l.slice(0,4)+(st.l.length>4?".":""):st.l)}</text>`)})}
 svg.innerHTML=o.join('')}
const ro=new ResizeObserver(es=>{for(const e of es){const i=e.target.id;if(i=='line')drawLine();else if(minis[i]||/^mk|^hbal/.test(i))drawMini(i);else drawC(i)}});
for(const s of document.querySelectorAll('svg.ch,#line,svg.mini,#hbal'))ro.observe(s);

let hero=null;
const balHTML=b=>{const [eu,ce]=eur.format(b).split(',');return esc(eu)+(ce?'<small>,'+esc(ce)+'</small>':'')};
function heroShow(h){$('k5').innerHTML=balHTML(h.bal);$('k5').style.color=h.bal<0?'var(--r)':'';$('k5d').textContent=h.pill;$('k5d').className='pill'+(h.cls?' '+h.cls:'');$('k5s').textContent=h.sub}
const minis={};let gid=0;
/* survol / glisser sur le graphique du solde */
let scrubI=-1;
function snapPts(){const o=minis.hbal;if(!o||!o.days)return[];const n=o.days.length;return o.days.map((x,i)=>i).filter(i=>i==0||i==n-1||o.days[i].ops.length)}
function scrubClear(){scrubI=-1;$('hero').classList.remove('scrub');const g=$('hscrub');if(g)g.remove();$('scrubops').hidden=true;if(hero)heroShow(hero)}
function scrubAt(i){const o=minis.hbal,svg=$('hbal');if(!o||!o.days||!o.days.length||!o.geo)return;const dy=o.days[i],{X,Y,W,H}=o.geo;scrubI=i;$('hero').classList.add('scrub');
 const x=X(i),y=Y(dy.bal),lab=pd(dy.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.','');
 const bw=62,bx=Math.max(bw/2,Math.min(W-bw/2,x));
 let g=$('hscrub');if(g)g.remove();
 svg.insertAdjacentHTML('beforeend',`<g id="hscrub" pointer-events="none"><line x1="${x}" x2="${x}" y1="22" y2="${H-14}" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><rect x="${bx-bw/2}" y="1" width="${bw}" height="20" rx="10" fill="#3a3a3c"/><text class="bub" x="${bx}" y="15" text-anchor="middle">${esc(lab)}</text><circle cx="${x}" cy="${y}" r="6" fill="${o.c}" stroke="#fff" stroke-width="2.5"/></g>`);
 const dl=dy.delta;heroShow({bal:dy.bal,pill:dy.ops.length?(dl>=0?'+':'−')+eur.format(Math.abs(dl)):'Aucun mouvement',cls:dy.ops.length?(dl<0?'neg':''):'flat',sub:pd(dy.date).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+(dy.ops.length?' · '+dy.ops.length+' opération'+(dy.ops.length>1?'s':''):'')});
 const so=$('scrubops');if(dy.ops.length){const sh=dy.ops.slice(0,4);so.innerHTML=sh.map(t=>{const pos=t.type=='inc';return `<div><span>${esc(t.label||CAT[t.cat]?.n||'')}</span><span class="${pos?'pos':'neg'}">${pos?'+':'−'}${esc(eur.format(t.amount))}</span></div>`}).join('')+(dy.ops.length>4?`<div class="mut"><span>+ ${dy.ops.length-4} autre${dy.ops.length>5?'s':''}</span></div>`:'');
  so.style.left=x>W/2?'2px':'auto';so.style.right=x>W/2?'auto':'2px';so.hidden=false}else so.hidden=true}
function scrubPointer(e){const o=minis.hbal,svg=$('hbal');if(!o||!o.days||!o.geo)return;const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*(o.geo.W/r.width);
 let best=-1,bd=1e9;for(const i of snapPts()){const d=Math.abs(o.geo.X(i)-px);if(d<bd){bd=d;best=i}}if(best>=0&&best!=scrubI)scrubAt(best)}
{const svg=document.getElementById('hbal');let down=false;
 svg.addEventListener('pointerdown',e=>{down=true;try{svg.setPointerCapture(e.pointerId)}catch(_){}scrubPointer(e)});
 svg.addEventListener('pointermove',e=>{if(down||e.pointerType=='mouse')scrubPointer(e)});
 const up=()=>{down=false;scrubClear()};
 svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);svg.addEventListener('pointerleave',e=>{if(e.pointerType=='mouse')scrubClear()});
 svg.addEventListener('blur',scrubClear);
 svg.addEventListener('keydown',e=>{const pts=snapPts();if(!pts.length)return;const k=e.key;
  if(k=='Escape'){scrubClear();return}
  if(k!='ArrowLeft'&&k!='ArrowRight'&&k!='Home'&&k!='End')return;e.preventDefault();
  let j=pts.indexOf(scrubI);if(j<0)j=pts.length-1;
  j=k=='ArrowLeft'?Math.max(0,j-1):k=='ArrowRight'?Math.min(pts.length-1,j+1):k=='Home'?0:pts.length-1;scrubAt(pts[j])})}
function drawMini(id){const svg=$(id),o=minis[id];if(!svg||!o)return;const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);if(o.fn){svg.innerHTML=o.fn(W,H);return}
 const v=o.v,n=o.n,bt=o.big?16:2,tp=4,mx=Math.max(...v,0),mn=Math.min(...v,0),rg=mx-mn||1;const X=i=>n>1?i/(n-1)*(W-4)+2:W/2,Y=x=>tp+(mx-x)/rg*(H-tp-bt);
 const pts=v.map((x,i)=>[X(i),Y(x)]);let d='M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L');const g='g'+(++gid);
 let s=`<defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${o.c}" stop-opacity=".35"/><stop offset="1" stop-color="${o.c}" stop-opacity="0"/></linearGradient></defs>`;
 s+=`<line x1="2" x2="${W-2}" y1="${Y(0)}" y2="${Y(0)}" stroke="#3a3a3c" stroke-dasharray="${o.big?'3 4':'0'}" stroke-width="1"/>`;
 if(pts.length>1)s+=`<path d="${d}L${pts[pts.length-1][0]},${Y(Math.max(mn,0))}L${pts[0][0]},${Y(Math.max(mn,0))}Z" fill="url(#${g})"/>`;
 s+=`<path d="${d}" fill="none" stroke="${o.c}" stroke-width="${o.big?2.5:2}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const lp=pts[pts.length-1];if(lp)s+=`<circle cx="${lp[0]}" cy="${lp[1]}" r="${o.big?5:3.5}" fill="${o.c}" stroke="#1c1c1e" stroke-width="2"/>`;
 if(o.lab)for(const [dd,t] of o.lab)s+=`<text x="${X(dd-1)}" y="${H-2}" text-anchor="${dd==1?'start':dd==n?'end':'middle'}">${esc(t)}</text>`;
 svg.innerHTML=s;if(o.big){o.geo={X,Y,W,H};if(scrubI>=0&&o.days&&o.days[scrubI])scrubAt(scrubI)}}
function donutSVG(rows,total,label){if(!rows.length||!total)return '<circle cx="21" cy="21" r="15.9" fill="none" stroke="#2c2c2e" stroke-width="7"/>';let acc=0,o='';
 for(const [n,v,c] of rows){const f=v/total*100,w=Math.max(0,f-.6);o+=`<circle cx="21" cy="21" r="15.9" fill="none" stroke="${c}" stroke-width="7" pathLength="100" stroke-dasharray="${w} ${100-w}" stroke-dashoffset="${25-acc}"><title>${esc(n)} : ${esc(eur.format(v))}</title></circle>`;acc+=f}
 if(label)o+=`<text x="21" y="21" text-anchor="middle" font-size="5" fill="var(--ink)" font-family="-apple-system,BlinkMacSystemFont,Inter,sans-serif" font-weight="700">${esc(eur0.format(total))}</text><text x="21" y="26" text-anchor="middle" font-size="2.6" fill="var(--mut)">${esc(label)}</text>`;
 return o}
function spark(id,v){const mx=Math.max(...v),mn=Math.min(...v,0),rg=mx-mn||1,n=v.length;
 $(id).innerHTML=`<polyline fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${v.map((x,i)=>(n>1?i/(n-1)*100:50)+','+(20-(x-mn)/rg*18)).join(' ')}"/>`}
const hbar=(rows,mx,c)=>rows.map(([n,v,s2,cc])=>`<div class="row"><span title="${esc(n)}">${esc(n)}</span><div class="bar"><i style="width:${mx?Math.max(0,v/mx*100):0}%;background:${cc||c}"></i></div><b>${esc(s2??eur0.format(v))}</b></div>`).join('');

const dshort=d=>pd(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.','');
const ovrow=(c,title,sub,val,cls,extra='',id='')=>`<div class="ovr"${id?` data-id="${esc(id)}" tabindex="0" role="button"`:''} style="--c:${c}"><i></i><div class="ot"><span>${esc(title)}</span>${sub?`<small>${esc(sub)}</small>`:''}${extra}</div><b class="${cls||''}">${esc(val)}</b></div>`;
const ovtot=(title,val,cls)=>`<div class="ovr tot"><div class="ot"><span>${esc(title)}</span></div><b class="${cls||''}">${esc(val)}</b></div>`;
const oprow=(t,sub,edit)=>{const c=CAT[t.cat]||{},inc=t.type=='inc',nm=c.n||t.cat||'?';return `<div class="opr" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="Modifier ${esc(t.label||nm)}"><span class="oav" style="--c:${c.c||'#8e8e93'}">${esc((t.label||nm).trim().charAt(0).toUpperCase())}</span><div class="ot"><span>${esc(t.label||nm)}</span><small>${esc(sub)}</small></div><b class="${inc?'pos':'out'}">${inc?'+':'−'}${esc(eur.format(t.amount))}</b>${edit?`<button class="edit" type="button" tabindex="-1">Modifier</button>`:''}</div>`};
const setK=(id,val,sub,cls)=>{const e=$(id);if(!e)return;e.textContent=val;e.className=cls||'';const x=$(id+'s');if(x)x.textContent=sub||''};
let lineData=null;
function render(){
 const L=all(),key=mkey(cur),pk=mkey(new Date(cur.getFullYear(),cur.getMonth()-1,1));
 const dim=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate(),isCur=key==mkey(now);
 const elapsed=isCur?now.getDate():key<mkey(now)?dim:0,endKey=key+'-'+p2(dim);
 const m=stats(L,key),pm=stats(L,pk);
 const M6=[];for(let k=5;k>=0;k--){const d=new Date(cur.getFullYear(),cur.getMonth()-k,1),kk=mkey(d),e=kk+'-'+p2(new Date(d.getFullYear(),d.getMonth()+1,0).getDate());M6.push({d,k:kk,l:mshort(d),s:stats(L,kk),bal:balAt(L,e)})}
 $('demo').hidden=L!==demo;
 $('mname').textContent=cur.toLocaleDateString('fr-FR',{month:'long'});
 $('mrange').textContent='1 – '+dim+' '+cur.toLocaleDateString('fr-FR',{month:'short',year:'numeric'})+(isCur?' · jour '+elapsed:' · terminé');
 $('next').disabled=key>=mkey(now);
 const bal=balAt(L,endKey),open=balAt(L,ymd(new Date(cur.getFullYear(),cur.getMonth(),0)));
 const vs=(a2,b2)=>b2?(a2>=b2?'+':'−')+eur0.format(Math.abs(a2-b2))+' vs mois préc.':'';
 $('k1').textContent=eur0.format(m.inc);$('k1s').textContent=vs(m.inc,pm.inc)||(Object.keys(m.byInc).length+' source'+(Object.keys(m.byInc).length>1?'s':'')+' ce mois');
 $('k2').textContent=eur0.format(m.spend);$('k2s').textContent=m.inc?Math.round(m.spend/m.inc*100)+' % de tes revenus':vs(m.spend,pm.spend);
 $('k3').textContent=(m.save<0?'−':'')+eur0.format(Math.abs(m.save));$('k3s').textContent='sur le livret ce mois';
 {const lastOps=[...L].sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0)).slice(0,3);
  if($('k4l'))$('k4l').innerHTML=lastOps.length?lastOps.map(t=>{const c=CAT[t.cat]||{};return `<div class="lr"><i style="background:${c.c||'#8e8e93'}"></i><div class="lt"><span>${esc(t.label||c.n||'')}</span><small>${esc(pd(t.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.',''))}<em> · ${esc(c.n||t.cat)}</em></small></div><b class="${t.type=='inc'?'pos':'out'}">${t.type=='inc'?'+':'−'}${esc(eur.format(t.amount))}</b></div>`}).join(''):'<div class="s">Aucune opération</div>'}
 {const dl=bal-open;hero={bal,pill:(dl>=0?'+':'−')+eur.format(Math.abs(dl)),cls:dl<0?'neg':'',sub:isCur?"depuis le 1ᵉʳ · aujourd'hui":'sur le mois'};heroShow(hero)}
 {const cum=(f)=>{const o=[];let c=0;for(let d=1;d<=dim;d++){if(d<=Math.max(1,elapsed)){for(const t of L)if(t.date==key+'-'+p2(d))c+=f(t);o.push(c)}}return o};
  const isSave=t=>t.cat=='epargne'?t.amount:t.cat=='retraitep'?-t.amount:0;
  minis.mk1={v:cum(t=>t.type=='inc'&&t.cat!='retraitep'?t.amount:0),c:'#30d158',n:dim};
  minis.mk2={v:cum(t=>t.type=='exp'&&t.cat!='epargne'?t.amount:0),c:'#ff453a',n:dim};
  minis.mk3={v:cum(isSave),c:'#64d2ff',n:dim};
  let rb=open;const bv=[],days=[];for(let d=1;d<=Math.max(1,elapsed);d++){const ops=L.filter(t=>t.date==key+'-'+p2(d)).sort((a,b)=>(a.ts||0)-(b.ts||0));let dd=0;for(const t of ops)dd+=t.type=='inc'?t.amount:-t.amount;rb+=dd;bv.push(rb);days.push({d,date:key+'-'+p2(d),bal:rb,delta:dd,ops})}
  scrubClear();
  minis.hbal={v:bv,days,c:bal<0?'#ff453a':'#30d158',n:dim,big:1,lab:[1,Math.ceil(dim/2),dim].map(d=>[d,d+' '+mshort(cur)])};
  for(const k in minis)drawMini(k);
  const base=Math.max(m.inc,m.spend+Math.max(0,m.save))||1,seg=[['Dépenses',m.spend,'#ff453a'],['Livret',Math.max(0,m.save),'#64d2ff'],['Reste',Math.max(0,m.left),'#30d158']];
  $('flow').innerHTML=seg.map(([n,v,c])=>v>0?`<i style="width:${v/base*100}%;background:${c}" title="${n} : ${esc(eur.format(v))}"></i>`:'').join('');
  $('flowleg').innerHTML=`<span>Sur ${esc(eur0.format(m.inc))} reçus :</span>`+seg.map(([n,v,c])=>`<span><i style="background:${c}"></i>${n} <b>${esc(eur0.format(v))}</b>${m.inc?' · '+Math.round(v/m.inc*100)+' %':''}</span>`).join('')}
 // vue d'ensemble
 const pv=v=>v?'mois préc. : '+eur0.format(v):'';
 const ov=[['Début de mois','solde au 1ᵉʳ',open,'b2',''],['Argent reçu',pv(pm.inc),m.inc,'b1','+'],['Dépenses courantes',pv(pm.day),m.day,'red','−'],['Logement & factures',pv(pm.bills),m.bills,'b3','−'],['Sorties & loisirs',pv(pm.vir),m.vir,'b5','−'],['Mis sur le livret',pv(pm.save),m.save,'b4','−']];
 $('ov').innerHTML=ov.map(([l,sub,v,c,sg])=>{const z=!v;const txt=z?eur.format(0):sg==''?sgn(v):(v<0?(sg=='+'?'−':'+'):sg)+eur.format(Math.abs(v));return `<div class="ovr${z?' zero':''}" style="--c:var(--${c})"><i></i><div class="ot"><span>${esc(l)}</span><small>${esc(sub)}</small></div><b class="${sg=='+'&&v>0?'pos':txt.startsWith('−')?'out':''}">${esc(txt)}</b></div>`}).join('')+`<div class="ovr tot"><div class="ot"><span>Solde de fin de mois</span></div><b class="${bal<0?'out':''}">${esc(sgn(bal))}</b></div>`;
 const rate=m.inc?Math.round((m.inc-m.spend)/m.inc*100):0;
 if($('t1')){$('t1').textContent=m.inc?rate+' %':'—';$('t1s').textContent=m.inc?eur0.format(m.inc-m.spend)+' gardés sur '+eur0.format(m.inc):'aucun revenu ce mois';
 $('r1').setAttribute('stroke-dasharray',Math.max(0,Math.min(100,rate))+' 100')}
 if(!isCur){const kept=budget>0?budget-m.spend:m.left;$('safe').textContent='terminé';$('safel').textContent='mois clos';$('safes').textContent=(kept>=0?'Tu as gardé ':'Dépassement de ')+eur0.format(Math.abs(kept))+' ce mois'}
 else{const dl=dim-now.getDate()+1,pool=budget>0?budget-m.spend:m.left;$('safe').textContent=eur0.format(Math.max(0,pool/dl));$('safel').textContent=dl+' jours restants';
  $('safes').textContent=budget>0?'pour rester dans ton budget':'pour finir le mois sans entamer ton solde'}
 const cats=Object.entries(m.byCat).sort((a,b)=>b[1]-a[1]).map(([c,v])=>[CAT[c]?.n||c,v,CAT[c]?.c||'#8e8e93']);
 $('donut').innerHTML=donutSVG(cats,m.spend);
 $('donl').textContent=m.spend?eur0.format(m.spend)+' dépensés':'';$('leg').innerHTML=cats.length?cats.slice(0,7).map(([n,v,c])=>`<div><i style="background:${c}"></i><span>${esc(n)}</span><b>${esc(eur0.format(v))}</b><em>${Math.round(v/m.spend*100)} %</em></div>`).join(''):'<div class="mut">Aucune dépense ce mois</div>';
 const pctM=Math.round(elapsed/dim*100);
 if(budget>0){const left=budget-m.spend,pc=Math.round(m.spend/budget*100);$('pacel').textContent=pctM+' % du mois écoulé';
  $('pace').innerHTML=`<div class="cbig" style="color:${left<0?'var(--r)':''}">${esc(eur0.format(Math.abs(left)))}</div><div class="cs">${left<0?'de dépassement':'restants'} sur ${esc(eur0.format(budget))} · ${pc} % dépensé</div><div class="track"><i style="width:${Math.min(100,pc)}%;background:${pc>pctM?'var(--warn)':'var(--b2)'}"></i><u style="left:${pctM}%"></u></div><div class="m">${pc>100?'Budget dépassé de '+esc(eur0.format(-left))+'.':pc>pctM?'Tu dépenses plus vite que prévu : ralentis un peu.':'Tu es dans les clous.'}</div>`}
 else{$('pacel').textContent=pctM+' % du mois écoulé';$('pace').innerHTML=`<div class="cbig">${esc(eur0.format(m.spend))}</div><div class="cs">dépensés · ${m.inc?Math.round(m.spend/m.inc*100)+' % de tes revenus':'aucun revenu ce mois'}</div><div class="track"><i style="width:${m.inc?Math.min(100,m.spend/m.inc*100):0}%;background:${m.inc&&m.spend/m.inc*100>pctM?'var(--warn)':'var(--b2)'}"></i><u style="left:${pctM}%"></u></div><div class="m">Le trait blanc, c'est où tu en es dans le mois. Fixe un budget (onglet Opérations) pour suivre ton rythme.</div>`}
 $('lgb').hidden=!(budget>0);
 const sv=m.inc-m.needs-m.wants,P=v=>m.inc?Math.round(v/m.inc*100):0;
 const sp=[['Besoins',m.needs,50,'b2','Logement & factures, courses, transport',1],['Envies',m.wants,30,'b4','Sorties & loisirs, shopping, autre',1],['Épargne & reste',sv,20,'b1',"Tout ce qui n'est pas dépensé",0]];
 $('split').innerHTML=m.inc?sp.map(([n,v,g,c,h,up])=>{const p=P(v),d=p-g,bad=up?d>0:d<0;return `<div><div class="r"><b>${n}<small>objectif ${g} %</small></b><em>${p} %</em></div><div class="track"><i style="width:${Math.max(0,Math.min(100,p))}%;background:var(--${c})"></i><u style="left:${g}%"></u></div><div class="n ${bad?'warn':'mut'}">${d==0?"Pile dans l'objectif":Math.abs(d)+(d>0?' points au-dessus':' points en dessous')+" de l'objectif"} · ${esc(eur0.format(v))}</div><div class="n" style="color:var(--dim)">${esc(h)}</div></div>`}).join(''):'<div class="empty">Ajoute un revenu ce mois-ci pour voir la répartition.</div>';
 // cascade, solde, 6 mois
 const bd=[],bl=[];let rb=open;const lastD=Math.max(1,elapsed||dim);for(let d=1;d<=lastD;d++){const ds=key+'-'+p2(d);for(const t of L)if(t.date==ds)rb+=t.type=='inc'?t.amount:-t.amount;bd.push(Math.round(rb*100)/100);bl.push(d+' '+mshort(cur))}
 renderFT(L,key,isCur,elapsed,cats,m);
 // OPÉRATIONS
 const qq=q.trim().toLowerCase();
 const tx=L.filter(t=>t.date.slice(0,7)==key&&(filter=='all'||t.type==filter)&&(!qq||(t.label+' '+(t.note||'')+' '+(CAT[t.cat]?.n||'')).toLowerCase().includes(qq))).sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0));
 $('opn').textContent=tx.length+' opération'+(tx.length>1?'s':'');
 const dayA={};let oi=0,oe=0;for(const t of tx){const a=dayA[t.date]||(dayA[t.date]={i:0,e:0,n:0});t.type=='inc'?(a.i+=t.amount,oi+=t.amount):(a.e+=t.amount,oe+=t.amount);a.n++}
 const fullD=filter=='all'&&!qq;
 let h='',last='';for(const t of tx){if(t.date!=last){last=t.date;const a=dayA[t.date],net=a.i-a.e,parts=[];
   if(a.e)parts.push('Dépensé <b>'+esc(eur.format(a.e))+'</b>');if(a.i)parts.push('Reçu <b>'+esc(eur.format(a.i))+'</b>');if(fullD)parts.push('Solde <b>'+esc(eur.format(balAt(L,t.date)))+'</b>');
   h+=`<div class="dayh"><div class="dt"><b>${esc(pd(t.date).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}</b><small>${parts.join(' · ')}</small></div><b class="${net<0?'out':'pos'}">${esc((net>0?'+':'')+sgn(net))}</b></div>`}
  h+=oprow(t,(CAT[t.cat]?.n||'')+(t.note?' · '+t.note:''))}
 $('list').innerHTML=h||`<div class="empty">${qq?'Aucun résultat.':'Aucune opération ce mois-ci.'}</div>`;
 setK('ok1','+'+eur0.format(oi),'reçus ce mois','pos');setK('ok2','−'+eur0.format(oe),'sortis ce mois');
 setK('ok3',(oi-oe>0?'+':'')+sgn(Math.round(oi-oe)).replace(',00',''),'entrées − sorties',oi-oe<0?'neg':'pos');setK('ok4',String(tx.length),Object.keys(dayA).length+' jour'+(Object.keys(dayA).length>1?'s':'')+' avec des mouvements');
 for(const k of ['mdk1','mdk2','mrk1','mek1'])drawMini(k);
 lineData={m,dim,elapsed};drawLine();renderHome();
}

function drawLine(){const svg=$('line'),W=svg.clientWidth,H=200;if(!W||!lineData)return;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const {m,dim,elapsed}=lineData,l=40,r=6,t=8,b=20,cw=W-l-r,ch=H-t-b;let cum=0;const pts=[];
 for(let d=1;d<=elapsed;d++){cum+=m.byDay[d]||0;pts.push([d,cum])}
 const mx=Math.max(1,cum,budget||0,...Object.values(m.byDay));const X=d=>l+(d-.5)/dim*cw,Y=v=>t+ch-v/mx*ch;let s='';
 for(const g of [0,.5,1]){const y=Y(mx*g);s+=`<line x1="${l}" x2="${W-r}" y1="${y}" y2="${y}" stroke="#2c2c2e"/><text x="${l-6}" y="${y+3}" text-anchor="end">${esc(short(mx*g))}</text>`}
 const bw=Math.max(1,cw/dim*.55);for(let d=1;d<=dim;d++){const v=m.byDay[d]||0;if(v)s+=`<rect x="${X(d)-bw/2}" y="${Y(v)}" width="${bw}" height="${t+ch-Y(v)}" fill="var(--b4)" opacity=".55"><title>${d} : ${esc(eur.format(v))}</title></rect>`}
 if(budget>0)s+=`<line x1="${X(.5)}" y1="${Y(0)}" x2="${X(dim+.5)}" y2="${Y(budget)}" stroke="var(--warn)" stroke-dasharray="4 4" stroke-width="1.5"/>`;
 if(pts.length)s+=`<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="${[[.5,0],...pts].map(([d,v])=>X(d)+','+Y(v)).join(' ')}"/>`;
 for(const d of [1,Math.ceil(dim/2),dim])s+=`<text x="${X(d)}" y="${H-5}" text-anchor="middle">${d}</text>`;
 svg.innerHTML=s}

/* onglets */
const TABS=['apercu','depenses','revenus','epargne','operations'],PAGES=['accueil','finances','calendrier','taches','sante','veille','jeux','fichiers','navigateur'];
let curPage='';
function route(){const h=location.hash.slice(1);let pg='accueil',t=null;
 if(TABS.includes(h)){pg='finances';t=h}else if(h=='finances'){pg='finances'}else if(h=='calendrier')pg='calendrier';else if(h=='sante')pg='sante';else if(h=='taches')pg='taches';else if(window.GOSP&&GOSP[h])pg=h;else if(h=='fichiers')pg='fichiers';else if(h=='navigateur')pg='navigateur';
 if(pg=='finances'&&!t){try{t=sessionStorage.getItem('fin.tab')}catch(e){}if(!TABS.includes(t))t='apercu'}
 window.gosStop?.();const fly=pg=='accueil'&&curPage&&curPage!=pg&&!document.hidden&&window.gosHome?gosHome(curPage):null;
 {const GP=window.GOSP||{};for(const p of PAGES.concat(Object.keys(GP)))if($('pg-'+p))$('pg-'+p).hidden=p!=pg;for(const k in GP)try{GP[k].route&&GP[k].route(pg)}catch(e){}}
 $('add').hidden=pg!='finances';$('addev').hidden=pg!='calendrier';$('addh').hidden=pg!='sante';$('addv').hidden=pg!='veille';$('addtd').hidden=pg!='taches';
 for(const a of document.querySelectorAll('.appbar a'))a.dataset.p==pg?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
 for(const a of document.querySelectorAll('.menu .mrow'))a.dataset.p==pg?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
 if(pg=='accueil')for(const g of document.querySelectorAll('.sgroup'))setOpen(g,false);
 if(pg!=curPage){curPage=pg;scrollTo(0,0)}
 if(pg=='finances'){for(const s of document.querySelectorAll('[data-tab]'))s.hidden=s.dataset.tab!=t;
  for(const a of document.querySelectorAll('.tabs a'))a.dataset.t==t?(a.setAttribute('aria-current','page'),a.scrollIntoView({block:'nearest',inline:'nearest'})):a.removeAttribute('aria-current');
  try{sessionStorage.setItem('fin.tab',t)}catch(e){}}
 if(pg=='calendrier')renderCal();if(pg=='taches')renderTaches();if(pg=='accueil'){renderHome();if(typeof hubok!='undefined')hubR()}if(pg=='sante')renderHealth();if(pg=='veille'&&vready)renderVeille();if(pg=='jeux'&&typeof jready!='undefined')renderJeux();
 if(pg=='fichiers'&&window.gosFx)renderFx();if(pg=='navigateur'&&window.gosFx)renderWeb();document.documentElement.dataset.pg=pg;fly?.();
 try{sessionStorage.setItem('app.route',TABS.includes(h)||PAGES.includes(h)?h:pg)}catch(e){}}
window.addEventListener('hashchange',route);
function goTab(t){try{history.replaceState(null,'','#'+t)}catch(_){location.hash=t}const wasFin=curPage=='finances';route();if(!TABS.includes(t)||!wasFin)return;const tb=document.querySelector('.tabbar');if(!tb)return;if(getComputedStyle(tb).position=='fixed'){const sec=document.querySelector('[data-tab]:not([hidden])');if(sec)scrollTo({top:sec.getBoundingClientRect().top+scrollY-16,behavior:'smooth'})}else tb.scrollIntoView({behavior:'smooth',block:'start'})}
/* menu */
let menuBtn=null;
function openMenu(btn){const m=$('menu');menuBtn=btn;const r=btn.getBoundingClientRect();m.style.top=(r.bottom+10)+'px';m.style.left=Math.max(12,r.left)+'px';m.style.maxHeight=Math.max(240,innerHeight-r.bottom-22)+'px';m.scrollTop=0;
 const h=location.hash.slice(1);for(const g of m.querySelectorAll('.mgroup'))setOpen(g,false);
 for(const x of m.querySelectorAll('.ss'))(curPage=='finances'&&x.dataset.sgo==h)||(curPage=='calendrier'&&x.dataset.sgo=='calendrier-month')?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current');
 m.hidden=false;$('mscrim').hidden=false;
 for(const b of document.querySelectorAll('.burger'))b.setAttribute('aria-expanded',b==btn);const cur=m.querySelector('[aria-current=page]')||m.querySelector('a');setTimeout(()=>cur&&cur.focus(),30)}
function closeMenu(){const m=$('menu');if(m.hidden)return;m.hidden=true;$('mscrim').hidden=true;for(const b of document.querySelectorAll('.burger'))b.setAttribute('aria-expanded','false');if(menuBtn&&document.activeElement&&m.contains(document.activeElement))menuBtn.focus()}
for(const b of document.querySelectorAll('.burger'))b.addEventListener('click',e=>{e.stopPropagation();$('menu').hidden?openMenu(b):closeMenu()});
document.addEventListener('click',e=>{if(!$('menu').hidden&&!e.target.closest('#menu'))closeMenu()});
window.addEventListener('scroll',()=>{if(!$('menu').hidden)closeMenu()},{passive:true});
$('menu').addEventListener('click',e=>{const tg=e.target.closest('.mtog');if(tg){e.stopPropagation();const g=tg.closest('.mgroup');setOpen(g,!g.classList.contains('open'));return}
 const sg=e.target.closest('[data-sgo]');if(sg){e.preventDefault();closeMenu();subGo(sg.dataset.sgo);return}
 const a=e.target.closest('a');if(!a)return;e.preventDefault();const p=a.dataset.p;closeMenu();
 let h=p;if(p=='finances')h='apercu';
 try{history.replaceState(null,'','#'+h)}catch(_){location.hash=h}route()});
$('menu').addEventListener('keydown',e=>{const it=[...$('menu').querySelectorAll('.mrow,.mtog,.ss')].filter(x=>getComputedStyle(x).visibility!='hidden'&&x.getClientRects().length),i=it.indexOf(document.activeElement);
 if(e.key=='ArrowDown'){e.preventDefault();it[(i+1)%it.length].focus()}else if(e.key=='ArrowUp'){e.preventDefault();it[(i-1+it.length)%it.length].focus()}else if(e.key=='Tab')closeMenu()});
for(const el of document.querySelectorAll('[data-go]')){el.addEventListener('click',()=>goTab(el.dataset.go));el.addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();goTab(el.dataset.go)}})}
for(const a of document.querySelectorAll('.tabs a'))a.addEventListener('click',e=>{e.preventDefault();const t=a.dataset.t;try{history.replaceState(null,'','#'+t)}catch(_){location.hash=t}route()});

/* feuille d'ajout / édition */
let editing=null,ftype='exp',fcat='courses';
function chips(){$('fcats').innerHTML=CATS[ftype].map(([id,n])=>`<button type="button" class="chip" data-c="${id}" aria-pressed="${id==fcat}">${esc(n)}</button>`).join('');
 for(const b of $('ftype').children)b.setAttribute('aria-pressed',b.dataset.t==ftype)}
function openSheet(t){editing=t&&real.find(x=>x.id==t.id)?t:null;
 ftype=t?.type||'exp';fcat=t?.cat||(ftype=='exp'?'courses':'salaire');
 $('ftitle').textContent=editing?'Modifier':'Nouvelle opération';
 $('famt').value=t&&t.amount?String(t.amount).replace('.',','):'';$('flab').value=t?.label||'';$('fnote').value=t?.note||'';
 $('fdate').value=t?.date||(mkey(cur)==mkey(now)?ymd(now):ymd(new Date(cur.getFullYear(),cur.getMonth()+1,0)));
 $('fdel').hidden=!editing;chips();$('scrim').classList.add('on');setTimeout(()=>$('famt').focus(),50)}
function close(){for(const id of ['scrim','bscrim','escrim','hscrim','rscrim','vscrim'])$(id).classList.remove('on')}
$('add').onclick=()=>openSheet(null);
$('cancel').onclick=close;$('bcancel').onclick=close;
for(const s of ['scrim','bscrim','escrim','hscrim','rscrim','vscrim'])$(s).addEventListener('click',e=>{if(e.target.id==s)close()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$('menu').hidden)closeMenu();else close()}});
$('ftype').onclick=e=>{const b=e.target.closest('button');if(!b)return;ftype=b.dataset.t;fcat=CATS[ftype][0][0];chips()};
$('fcats').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;fcat=b.dataset.c;chips()};
$('form').onsubmit=e=>{e.preventDefault();const a=num($('famt').value);if(!(a>0)){$('famt').focus();return}
 const t={id:editing?.id||uid(),type:ftype,cat:fcat,amount:Math.round(Math.abs(a)*100)/100,label:$('flab').value.trim()||CAT[fcat].n,note:$('fnote').value.trim(),date:$('fdate').value||ymd(now),ts:editing?.ts||Date.now()};
 close();const d=pd(t.date);cur=new Date(d.getFullYear(),d.getMonth(),1);put(t)};
$('fdel').onclick=()=>{const t=editing;close();del(t);toast('Opération supprimée',()=>put(t))};
const pick=id=>{const t=all().find(x=>x.id==id);if(!t)return;if(t.id[0]=='d'&&!real.length){toast("C'est un exemple : ajoute tes propres opérations");return}openSheet(t)};
for(const id of ['list','tliv','dlist','rlist2']){$(id).onclick=e=>{const r=e.target.closest('[data-id]');if(r)pick(r.dataset.id)};
 $(id).onkeydown=e=>{const r=e.target.closest('[data-id]');if(r&&(e.key=='Enter'||e.key==' ')){e.preventDefault();pick(r.dataset.id)}}}
$('addliv').onclick=()=>openSheet({type:'exp',cat:'epargne',label:'Livret jeune',amount:0});
$('setb').onclick=()=>{$('bamt').value=budget?String(budget).replace('.',','):'';$('bscrim').classList.add('on');setTimeout(()=>$('bamt').focus(),50)};
$('bform').onsubmit=e=>{e.preventDefault();const v=num($('bamt').value);budget=v>0?Math.round(v):0;close();render();saveSettings()};
$('nodemo').onclick=()=>{hideDemo=true;render();saveSettings()};
$('prev').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()-1,1);render()};
$('next').onclick=()=>{if(mkey(cur)<mkey(now)){cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);render()}};
$('q').oninput=e=>{q=e.target.value;render()};

let tt;function toast(msg,undo){$('tmsg').textContent=msg;$('tbtn').hidden=!undo;$('tbtn').onclick=()=>{$('toast').classList.remove('on');undo&&undo()};$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),5000)}

$('csv').onclick=async()=>{const L=real.slice().sort((a,b)=>a.date.localeCompare(b.date));
 const s='date;libellé;catégorie;montant;note\n'+L.map(t=>[t.date,t.label,CAT[t.cat]?.n||'',(t.type=='inc'?'':'-')+String(t.amount).replace('.',','),t.note||''].map(v=>String(v).replace(/;/g,',')).join(';')).join('\n');
 try{await navigator.clipboard.writeText(s);toast(L.length+' opérations copiées')}catch(e){toast('Copie impossible dans ce navigateur')}};

const KW=[[/loyer|edf|engie|assurance|eau|netflix|spotify|free|orange|sfr|bouygues|disney|apple|icloud|pr[eê]t|cr[ée]dit/i,'logement'],[/carrefour|lidl|leclerc|auchan|monop|franprix|intermarch|super/i,'courses'],[/resto|bar|uber ?eats|deliveroo|mcdo|burger|kebab|caf|cin[ée]|airbnb|booking|ryanair|easyjet|air france|h[oô]tel/i,'sorties'],[/sncf|ratp|navigo|uber|essence|total|bolt|blabla/i,'transport'],[/amazon|zara|fnac|h&m|decathlon|nike|uniqlo/i,'shopping'],[/livret|[ée]pargne/i,'epargne'],[/livret|[ée]pargne/i,'retraitep'],[/salaire|paie/i,'salaire'],[/rembours|ameli|cpam|mutuelle|virement de/i,'rembours']];
$('doimp').onclick=async()=>{const lines=$('imp').value.split(/\r?\n/);let n=0;
 for(const l of lines){const p=l.split(/[;\t]/).map(x=>x.trim().replace(/^"|"$/g,''));if(p.length<3)continue;
  let d=p[0];const fr=d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(fr)d=fr[3]+'-'+p2(fr[2])+'-'+p2(fr[1]);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))continue;
  const a=num(p[p.length>=4&&isNaN(num(p[2]))?3:2]);if(!a)continue;const type=a<0?'exp':'inc';
  let cat=type=='exp'?'autre':'autrein';for(const [re,c] of KW)if(re.test(p[1])&&CAT[c].t==type){cat=c;break}
  n++;await put({id:uid(),type,cat,amount:Math.round(Math.abs(a)*100)/100,label:p[1].slice(0,80),note:'',date:d,ts:Date.now()+n})}
 $('impmsg').textContent=n?n+' opérations importées':'Aucune ligne reconnue';if(n)$('imp').value=''};


/* ================= CALENDRIER ================= */
const ECATS=[['perso','Perso','#0a84ff'],['cours','Cours','#5e5ce6'],['travail','Travail','#bf5af2'],['sport','Sport','#30d158'],['sante','Santé','#ff453a'],['famille','Famille','#ff9f0a'],['sorties','Sorties','#ff375f'],['anniv','Anniversaire','#ffd60a'],['autre','Autre','#8e8e93']];
const ECAT={};for(const [id,n,c] of ECATS)ECAT[id]={id,n,c};
let evs=[],ecol=null,elive=false,ccur=new Date(now.getFullYear(),now.getMonth(),1),csel=ymd(now);
const LSE='cal.v1';
function eload(){try{const o=JSON.parse(localStorage.getItem(LSE)||'[]');evs=Array.isArray(o)?o:[]}catch(e){}}
function esave(){try{localStorage.setItem(LSE,JSON.stringify(elive?[]:evs))}catch(e){}}
function renderEv(){renderCal();renderHome()}
async function eput(e){const i=evs.findIndex(x=>x.id==e.id);i<0?evs.push(e):evs[i]=e;renderEv();
 if(elive){try{await ecol.doc(e.id).set(e)}catch(x){toast("Échec de l'enregistrement")}}else esave()}
async function edelete(e){evs=evs.filter(x=>x.id!=e.id);renderEv();
 if(elive){try{await ecol.doc(e.id).delete()}catch(x){toast('Échec de la suppression')}}else esave()}
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);return new Date(y,Math.floor((h+l-7*m+114)/31)-1,((h+l-7*m+114)%31)+1)}
const FER={};
function fer(d){const y=+d.slice(0,4);if(!FER[y]){const E=easter(y),ad=n=>ymd(new Date(E.getFullYear(),E.getMonth(),E.getDate()+n)),o={};
 o[y+'-01-01']="Jour de l'an";o[ad(1)]='Lundi de Pâques';o[y+'-05-01']='Fête du Travail';o[y+'-05-08']='Victoire 1945';o[ad(39)]='Ascension';o[ad(50)]='Lundi de Pentecôte';
 o[y+'-07-14']='Fête nationale';o[y+'-08-15']='Assomption';o[y+'-11-01']='Toussaint';o[y+'-11-11']='Armistice';o[y+'-12-25']='Noël';FER[y]=o}return FER[y][d]}
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
function occ(a,b){const out=[],A=pd(a),B=pd(b);
 for(const e of evs){if(!e||!e.date)continue;const d0=e.date,r=e.repeat||'none';
  if(r=='none'){if(d0>=a&&d0<=b)out.push({e,d:d0});continue}
  const D=pd(d0);let g=0;
  if(r=='week'){let d=D;if(d<A){const k=Math.floor((A-d)/(7*864e5));d=addD(D,7*k)}for(;d<=B&&g<400;d=addD(d,7),g++){const s2=ymd(d);if(s2>=a&&s2>=d0)out.push({e,d:s2})}}
  else if(r=='month'){const day=D.getDate();for(let y=A.getFullYear(),mo=A.getMonth()-1;g<60;mo++,g++){const dd=new Date(y,mo,day);if(dd.getDate()!=day)continue;const s2=ymd(dd);if(s2>b)break;if(s2>=a&&s2>=d0)out.push({e,d:s2})}}
  else if(r=='year'){for(let y=A.getFullYear();y<=B.getFullYear();y++){const dd=new Date(y,D.getMonth(),D.getDate());if(dd.getMonth()!=D.getMonth())continue;const s2=ymd(dd);if(s2>=a&&s2<=b&&s2>=d0)out.push({e,d:s2})}}}
 return out.sort((x,y)=>x.d.localeCompare(y.d)||((y.e.allDay||!y.e.start)-(x.e.allDay||!x.e.start))||(x.e.start||'').localeCompare(y.e.start||'')||String(x.e.title).localeCompare(String(y.e.title)))}
const relDay=s2=>{const t=ymd(now);if(s2==t)return "Aujourd'hui";if(s2==ymd(addD(now,1)))return 'Demain';return pd(s2).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'')};
const evWhen=e=>e.allDay||!e.start?'Toute la journée':e.start.replace(':','h')+(e.end?' – '+e.end.replace(':','h'):'');
const evrow=(o,withDate)=>{const e=o.e,c=ECAT[e.cat]||ECAT.autre,sub=(withDate?relDay(o.d)+' · ':'')+evWhen(e)+(e.place?' · '+e.place:'');
 return `<div class="evr" data-eid="${esc(e.id)}" tabindex="0" role="button" aria-label="Modifier ${esc(e.title)}" style="--c:${c.c}"><i></i><div class="ot"><span>${esc(e.title)}</span><small>${esc(sub)}</small></div>${e.repeat&&e.repeat!='none'?'<b class="rep" title="Se répète">↻</b>':''}</div>`};
function renderCal(){if(!$('cgrid'))return;
 $('cmname').textContent=ccur.toLocaleDateString('fr-FR',{month:'long'});
 const first=new Date(ccur.getFullYear(),ccur.getMonth(),1),off=(first.getDay()+6)%7,st=addD(first,-off),a=ymd(st),b=ymd(addD(st,41));
 const O=occ(a,b),by={};for(const o of O)(by[o.d]||(by[o.d]=[])).push(o);
 const mk=mkey(ccur),nm=O.filter(o=>o.d.slice(0,7)==mk).length;
 $('cyear').textContent=ccur.getFullYear()+' · '+(nm?nm+' événement'+(nm>1?'s':''):'aucun événement');
 const td=ymd(now);let h='';
 for(let i=0;i<42;i++){const d=addD(st,i),s2=ymd(d),L=by[s2]||[],f=fer(s2),wd=(d.getDay()+6)%7;
  h+=`<button type="button" class="cd${d.getMonth()!=ccur.getMonth()?' out':''}${s2==td?' today':''}${s2==csel?' sel':''}${wd>=5?' we':''}" data-d="${s2}" aria-label="${esc(d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}${f?', '+esc(f):''}${L.length?', '+L.length+' événement'+(L.length>1?'s':''):''}"${s2==csel?' aria-current="date"':''}><span class="n">${d.getDate()}</span>${f?`<span class="fer">${esc(f)}</span>`:''}<span class="chips">${L.slice(0,3).map(o=>`<i style="--c:${(ECAT[o.e.cat]||ECAT.autre).c}">${o.e.allDay||!o.e.start?'':esc(o.e.start.replace(':','h'))+' '}${esc(o.e.title)}</i>`).join('')}${L.length>3?`<em>+${L.length-3} autre${L.length>4?'s':''}</em>`:''}</span><span class="dots">${L.slice(0,4).map(o=>`<i style="background:${(ECAT[o.e.cat]||ECAT.autre).c}"></i>`).join('')}</span></button>`}
 $('cgrid').innerHTML=h;
 const DL=occ(csel,csel),fs=fer(csel);
 $('cdayt').textContent=pd(csel).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase());
 $('cdays').textContent=(csel==td?"Aujourd'hui · ":'')+(DL.length?DL.length+' événement'+(DL.length>1?'s':''):'Rien de prévu');
 $('cday').innerHTML=(fs?`<div class="ferr">Jour férié · ${esc(fs)}</div>`:'')+(DL.map(o=>evrow(o)).join('')||'<div class="empty">Journée libre.</div>');
 const U=occ(td,ymd(addD(now,30))).slice(0,8);
 $('cup').innerHTML=U.map(o=>evrow(o,1)).join('')||'<div class="empty">Rien dans les 30 prochains jours.</div>'}
function calMove(n){ccur=new Date(ccur.getFullYear(),ccur.getMonth()+n,1);renderCal()}
$('cprev').onclick=()=>calMove(-1);$('cnext').onclick=()=>calMove(1);
$('ctoday').onclick=()=>{ccur=new Date(now.getFullYear(),now.getMonth(),1);csel=ymd(now);renderCal()};
$('cgrid').onclick=e=>{const c=e.target.closest('.cd');if(!c)return;const d=c.dataset.d;if(d==csel&&matchMedia('(min-width:701px)').matches){openEv(null,d);return}
 csel=d;const pdd=pd(d);if(pdd.getMonth()!=ccur.getMonth()||pdd.getFullYear()!=ccur.getFullYear())ccur=new Date(pdd.getFullYear(),pdd.getMonth(),1);renderCal();
 if(matchMedia('(max-width:960px)').matches){const t=$('cday').closest('.pan');if(t&&t.getBoundingClientRect().top>innerHeight*.8)t.scrollIntoView({behavior:'smooth',block:'start'})}};
{let x0=null;$('cgrid').addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
 $('cgrid').addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>60)calMove(dx<0?1:-1)},{passive:true})}
for(const id of ['cday','cup']){$(id).onclick=e=>{const r=e.target.closest('[data-eid]');if(r){const ev=evs.find(x=>x.id==r.dataset.eid);if(ev)openEv(ev)}};
 $(id).onkeydown=e=>{const r=e.target.closest('[data-eid]');if(r&&(e.key=='Enter'||e.key==' ')){e.preventDefault();const ev=evs.find(x=>x.id==r.dataset.eid);if(ev)openEv(ev)}}}
/* feuille événement */
let eediting=null,ecat='perso';
function echips(){$('ecats').innerHTML=ECATS.map(([id,n,c])=>`<button type="button" class="chip" data-c="${id}" aria-pressed="${id==ecat}"><span class="cdot" style="background:${c}"></span>${esc(n)}</button>`).join('')}
function etoggle(){const a=$('eall').checked;$('esl').hidden=a;$('eel').hidden=a}
function openEv(e,date){closeMenu();eediting=e&&evs.find(x=>x.id==e.id)?e:null;ecat=e?.cat||'perso';
 $('etitle').textContent=eediting?"Modifier":'Nouvel événement';
 $('etit').value=e?.title||'';$('edate').value=e?.date||date||csel;$('eall').checked=!!e?.allDay;$('es').value=e?.start||'';$('ee').value=e?.end||'';
 $('eloc').value=e?.place||'';$('erep').value=e?.repeat||'none';$('enote').value=e?.note||'';
 $('edel').hidden=!eediting;echips();etoggle();$('escrim').classList.add('on');setTimeout(()=>$('etit').focus(),50)}
$('ecats').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;ecat=b.dataset.c;if(ecat=='anniv'&&$('erep').value=='none'){$('erep').value='year';$('eall').checked=true;etoggle()}echips()};
$('eall').onchange=etoggle;$('ecancel').onclick=close;
$('eform').onsubmit=e=>{e.preventDefault();const title=$('etit').value.trim();if(!title){$('etit').focus();return}
 const date=$('edate').value||csel,all=$('eall').checked;let st=all?'':$('es').value,en=all?'':$('ee').value;if(st&&en&&en<st)en='';
 const ev={id:eediting?.id||'e'+uid(),title:title.slice(0,120),date,allDay:all||!st,start:st,end:en,place:$('eloc').value.trim().slice(0,120),note:$('enote').value.trim().slice(0,300),repeat:$('erep').value,cat:ecat,ts:eediting?.ts||Date.now()};
 close();csel=date;const d=pd(date);ccur=new Date(d.getFullYear(),d.getMonth(),1);eput(ev)};
$('edel').onclick=()=>{const ev=eediting;if(!ev)return;close();edelete(ev);toast('Événement supprimé',()=>eput(ev))};
$('addev').onclick=()=>openEv(null,csel);$('cadd2').onclick=()=>openEv(null,csel);

/* ================= RAPPELS ================= */
const LSR='rap.v1';let raps=[],rcol=null,rlive=false,rediting=null,rdone=false,rall=false;
function rload(){try{const o=JSON.parse(localStorage.getItem(LSR)||'[]');raps=Array.isArray(o)?o:[]}catch(e){}}
function rsave(){try{localStorage.setItem(LSR,JSON.stringify(rlive?[]:raps))}catch(e){}}
async function rput(r){const i=raps.findIndex(x=>x.id==r.id);i<0?raps.push(r):raps[i]=r;renderRap();
 if(rlive){try{await rcol.doc(r.id).set(r)}catch(x){toast("Échec de l'enregistrement")}}else rsave()}
async function rdelete(r){raps=raps.filter(x=>x.id!=r.id);renderRap();
 if(rlive){try{await rcol.doc(r.id).delete()}catch(x){toast('Échec de la suppression')}}else rsave()}
const rkey=r=>r.date?r.date+' '+(r.time||'99:99'):'~'+String(r.ts||0).padStart(15,'0');
function renderRap(){renderTaches();if(!$('rlist'))return;const td=ymd(now),hm=p2(now.getHours())+':'+p2(now.getMinutes());
 const todo=raps.filter(r=>!r.done).sort((a,b)=>{const x=rkey(a),y=rkey(b);return x<y?-1:x>y?1:0}),done=raps.filter(r=>r.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
 const late=r=>r.date&&(r.date<td||(r.date==td&&r.time&&r.time<hm));
 const row=r=>{const lt=!r.done&&late(r),sub=r.date?(lt?'En retard · ':'')+relDay(r.date)+(r.time?' · '+r.time.replace(':','h'):''):(r.note||'');
  return `<div class="rr${r.done?' done':''}${lt?' late':''}" data-rid="${esc(r.id)}"><button type="button" class="rchk" aria-pressed="${!!r.done}" aria-label="${r.done?'Marquer comme à faire':'Marquer comme fait'} : ${esc(r.title)}"></button><div class="rt" tabindex="0" role="button" aria-label="Modifier ${esc(r.title)}"><span>${esc(r.title)}</span>${sub?`<small>${esc(sub)}</small>`:''}</div>${r.flag?'<svg class="rflag" viewBox="0 0 24 24" aria-label="Important"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>':''}</div>`};
 const lim=4,show=rdone?done.slice(0,20):(rall?todo:todo.slice(0,lim));
 $('rlist').innerHTML=show.map(row).join('')+(!rdone&&todo.length>lim?`<button type="button" class="rmore" id="rmore">${rall?'Réduire':'+ '+(todo.length-lim)+' autre'+(todo.length-lim>1?'s':'')}</button>`:'')||`<div class="rempty">${rdone?'Aucun rappel terminé':'Rien à faire'}</div>`;
 const nl=todo.filter(late).length;$('hrapl').textContent=todo.length?todo.length+' à faire'+(nl?' · '+nl+' en retard':''):'tout est fait';
 $('rshow').textContent=rdone?'À faire':'Terminés'+(done.length?' ('+done.length+')':'');$('rshow').setAttribute('aria-pressed',rdone)}
function openR(r){closeMenu();rediting=r&&raps.find(x=>x.id==r.id)?r:null;
 $('rtitle').textContent=rediting?'Modifier':'Nouveau rappel';$('rtit').value=r?.title||'';$('rdate').value=r?.date||'';$('rtime').value=r?.time||'';
 $('rflag').checked=!!r?.flag;$('rnote').value=r?.note||'';$('rdel').hidden=!rediting;$('rscrim').classList.add('on');setTimeout(()=>$('rtit').focus(),50)}
$('rnew').onclick=()=>openR(null);$('rcancel').onclick=close;
$('rclr').onclick=()=>{$('rdate').value='';$('rtime').value=''};
$('rtime').onchange=()=>{if($('rtime').value&&!$('rdate').value)$('rdate').value=ymd(now)};
$('rshow').onclick=()=>{rdone=!rdone;rall=false;renderRap()};
$('rform').onsubmit=e=>{e.preventDefault();const title=$('rtit').value.trim();if(!title){$('rtit').focus();return}
 const date=$('rdate').value||'',r={...(rediting||{}),id:rediting?.id||'r'+uid(),title:title.slice(0,140),date,time:date?$('rtime').value||'':'',flag:$('rflag').checked,note:$('rnote').value.trim().slice(0,300),done:!!rediting?.done,ts:rediting?.ts||Date.now()};
 close();rput(r)};
$('rdel').onclick=()=>{const r=rediting;if(!r)return;close();rdelete(r);toast('Rappel supprimé',()=>rput(r))};
{const L=$('rlist');L.onclick=e=>{if(e.target.closest('#rmore')){rall=!rall;renderRap();return}const rw=e.target.closest('[data-rid]');if(!rw)return;const r=raps.find(x=>x.id==rw.dataset.rid);if(!r)return;
  if(e.target.closest('.rchk')){const nr={...r,done:!r.done,doneAt:r.done?null:Date.now()};if(nr.done){rw.classList.add('done','going');rw.querySelector('.rchk').setAttribute('aria-pressed','true');setTimeout(()=>{rput(nr);toast('Rappel terminé',()=>rput({...nr,done:false,doneAt:null}))},450)}else rput(nr);return}
  openR(r)};
 L.onkeydown=e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches('.rt')){e.preventDefault();const r=raps.find(x=>x.id==e.target.closest('[data-rid]').dataset.rid);if(r)openR(r)}}}

/* ================= TÂCHES (cycle 3) : mêmes données que les rappels (lists/rp) ================= */
let tdv='today';
const TDV={today:["Aujourd'hui",'#0a84ff'],plan:['Planifiées','#ff453a'],all:['Toutes','#8e8e93'],flag:['Importantes','#ff9f0a'],done:['Terminées','#636366']};
const TDI={today:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
 plan:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8 14h2M12 14h2M8 17h2"/>',
 all:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="3"/>',
 flag:'<path d="M5.5 21V4h11l-1.5 4 1.5 4h-11"/>',done:'<path d="m5 12.5 4.2 4.2L19 7"/>'};
const TDG=['En retard',"Aujourd'hui",'Demain','Cette semaine','Plus tard','Sans date'];
function tdSets(){const td=ymd(now),hm=p2(now.getHours())+':'+p2(now.getMinutes()),todo=raps.filter(r=>!r.done);
 const late=r=>!!(r.date&&(r.date<td||(r.date==td&&r.time&&r.time<hm)));
 return {td,late,todo,today:todo.filter(r=>r.date&&r.date<=td),plan:todo.filter(r=>r.date),all:todo,flag:todo.filter(r=>r.flag),done:raps.filter(r=>r.done)}}
function tdGrp(r,td){if(!r.date)return 'Sans date';if(r.date<td)return 'En retard';if(r.date==td)return "Aujourd'hui";const d=Math.round((pd(r.date)-pd(td))/864e5);return d==1?'Demain':d<7?'Cette semaine':'Plus tard'}
let tdfirst=true;
function renderTaches(){if(!$('tdl'))return;const S=tdSets(),td=S.td;if(tdfirst&&raps.length){tdfirst=false;if(!S.today.length)tdv='all'}
 $('tdtiles').innerHTML=Object.keys(TDV).map(k=>`<button type="button" class="tdtile" data-v="${k}" aria-pressed="${k==tdv}" style="--c:${TDV[k][1]}"><span class="tdi"><svg viewBox="0 0 24 24" aria-hidden="true">${TDI[k]}</svg></span><b>${S[k].length}</b><span class="tdn">${TDV[k][0]}</span></button>`).join('');
 const nl=S.todo.filter(S.late).length;$('tdeye').textContent=S.todo.length?S.todo.length+' à faire'+(nl?' · '+nl+' en retard':''):'Tout est fait';
 $('tdhd').style.setProperty('--c',TDV[tdv][1]);$('tdico').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${TDI[tdv]}</svg>`;$('tdt').textContent=TDV[tdv][0];
 const L=S[tdv].slice().sort(tdv=='done'?(a,b)=>(b.doneAt||0)-(a.doneAt||0):(a,b)=>{const x=rkey(a),y=rkey(b);return x<y?-1:x>y?1:0});
 $('tds').textContent=L.length?L.length+(tdv=='done'?' terminée':' tâche')+(L.length>1?'s':''):'';
 $('tdadd').hidden=tdv=='done';$('tdin').placeholder=tdv=='today'?"Nouvelle tâche pour aujourd'hui":tdv=='flag'?'Nouvelle tâche importante':'Nouvelle tâche';
 const row=r=>{const lt=!r.done&&S.late(r),sub=r.done?(r.doneAt?'Faite '+relDay(ymd(new Date(r.doneAt))).toLowerCase():''):r.date?(lt?'En retard · ':'')+relDay(r.date)+(r.time?' · '+r.time.replace(':','h'):''):(r.note||'');
  return `<div class="rr${r.done?' done':''}${lt?' late':''}" data-rid="${esc(r.id)}"><button type="button" class="rchk" aria-pressed="${!!r.done}" aria-label="${r.done?'Marquer comme à faire':'Marquer comme fait'} : ${esc(r.title)}"></button><div class="rt" tabindex="0" role="button" aria-label="Ouvrir ${esc(r.title)}"><span>${esc(r.title)}</span>${sub?`<small>${esc(sub)}</small>`:''}</div>${r.flag?'<svg class="rflag" viewBox="0 0 24 24" aria-label="Important"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>':''}</div>`};
 let h='';
 if(tdv=='done'||tdv=='flag'&&L.length<6)h=L.slice(0,60).map(row).join('');
 else for(const g of TDG){const G=L.filter(r=>tdGrp(r,td)==g);if(G.length)h+=`<div class="tdgh"${g=='En retard'?' style="--gc:#ff453a"':''}>${g}</div>`+G.map(row).join('')}
 $('tdl').innerHTML=h||`<div class="tdempty">${tdv=='done'?'Aucune tâche terminée':tdv=='today'?"Rien pour aujourd'hui":'Rien à faire'}</div>`}
$('tdtiles').onclick=e=>{const b=e.target.closest('.tdtile');if(!b)return;tdv=b.dataset.v;renderTaches()};
$('tdadd').onsubmit=e=>{e.preventDefault();const t=$('tdin').value.trim();if(!t)return;
 rput({id:'r'+uid(),title:t.slice(0,140),date:tdv=='today'?ymd(now):'',time:'',flag:tdv=='flag',note:'',done:false,ts:Date.now()});$('tdin').value='';$('tdin').focus()};
{const L=$('tdl');L.onclick=e=>{const rw=e.target.closest('[data-rid]');if(!rw)return;const r=raps.find(x=>x.id==rw.dataset.rid);if(!r)return;
  if(e.target.closest('.rchk')){const nr={...r,done:!r.done,doneAt:r.done?null:Date.now()};if(nr.done){rw.classList.add('done','going');rw.querySelector('.rchk').setAttribute('aria-pressed','true');setTimeout(()=>{rput(nr);toast('Tâche terminée',()=>rput({...nr,done:false,doneAt:null}))},450)}else rput(nr);return}
  window.gosRapFiche?gosRapFiche(r.id):openR(r)};
 L.onkeydown=e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches('.rt')){e.preventDefault();const r=raps.find(x=>x.id==e.target.closest('[data-rid]').dataset.rid);if(r)window.gosRapFiche?gosRapFiche(r.id):openR(r)}}}
$('addtd').onclick=()=>{openR(null);$('rtitle').textContent='Nouvelle tâche';if(tdv=='today')$('rdate').value=ymd(now);if(tdv=='flag')$('rflag').checked=true};
document.addEventListener('keydown',e=>{if(e.key!='n'&&e.key!='N'||e.ctrlKey||e.metaKey||e.altKey||$('pg-taches').hidden)return;const a=document.activeElement;if(a&&(a.matches('input,textarea,select,[contenteditable]')))return;if(document.querySelector('.gp-scrim,.scrim.on'))return;e.preventDefault();if(tdv=='done'){tdv='today';renderTaches()}$('tdin').focus()});

/* ================= SANTÉ ================= */
const HM=[
 {k:'steps',n:'Pas',u:'pas',c:'#ff9f0a',d:'M8 3c1.5 0 2.5 1.8 2.5 4.2S9.5 12 8 12 5.5 9.6 5.5 7.2 6.5 3 8 3zM16 9c1.5 0 2.5 1.8 2.5 4.2S17.5 18 16 18s-2.5-2.4-2.5-4.8S14.5 9 16 9zM6.2 15h3.6M14.2 21h3.6',dec:0,goal:10000},
 {k:'walk',n:'Distance',u:'km',c:'#64d2ff',d:'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 9.5h.01',dec:1,goal:5},
 {k:'act',n:'Énergie active',u:'kcal',c:'#fa114f',d:'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2.5 2.5 2.5C11 8.5 11 6 12 3z',dec:0,goal:200},
 {k:'fl',n:'Étages',u:'étages',c:'#ffd60a',d:'M4 20h5v-5h5v-5h6',dec:0},
 {k:'sleep',n:'Sommeil',u:'h',c:'#5e5ce6',d:'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',dec:1,goal:8,last:1,avg:1},
 {k:'weight',n:'Poids',u:'kg',c:'#bf5af2',d:'M5 4h14v16H5zM9 9a3 3 0 0 1 6 0M12 9l1.5-1.5',dec:1,last:1,line:1,avg:1},
 {k:'spd',n:'Vitesse de marche',u:'km/h',c:'#30d158',d:'M13 4.5a1.5 1.5 0 1 0 0 .01M9 21l2.5-6 2.5 2v4M11.5 15l1-5.5 3 3H19M8 11l2.5-2.5h3',dec:1,last:1,line:1,avg:1},
 {k:'aud',n:'Audio casque',u:'dB',c:'#ff375f',d:'M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z',dec:0,last:1,line:1,avg:1}];
const HMK={};for(const m of HM)HMK[m.k]=m;
let hdays=[],hcol=null,hlive=false,hsel=ymd(now),htk='steps',hper=30,hcomk='weight';
let hxdocs=[],HX={},HD={},HDK=[],hxcol=null;
const LSH='sante.v1',LSX='santex.v1';
function hload(){try{const o=JSON.parse(localStorage.getItem(LSH)||'[]');hdays=Array.isArray(o)?o:[]}catch(e){}
 try{const o=JSON.parse(localStorage.getItem(LSX)||'[]');hxdocs=Array.isArray(o)?o:[]}catch(e){}hxbuild();hrebuild()}
function hsave(){try{localStorage.setItem(LSH,JSON.stringify(hlive?[]:hdays))}catch(e){}}
function hxsave(){try{localStorage.setItem(LSX,JSON.stringify(hxdocs))}catch(e){}}
function hxbuild(){HX={};for(const m of hxdocs){if(!m||!/^\d{4}-\d{2}$/.test(m.id||'')||!m.d)continue;for(const dd in m.d)if(/^\d{2}$/.test(dd)&&m.d[dd])HX[m.id+'-'+dd]=m.d[dd]}}
function hrebuild(){HD={};for(const k in HX)HD[k]=HX[k];for(const d of hdays)if(d&&d.date)HD[d.date]=HD[d.date]?{...HD[d.date],...d}:d;HDK=Object.keys(HD).sort()}
function renderH(){hrebuild();renderHealth();renderHome()}
async function hput(d){const i=hdays.findIndex(x=>x.id==d.id);i<0?hdays.push(d):hdays[i]=d;renderH();
 if(hlive){try{await hcol.doc(d.id).set(d)}catch(x){toast("Échec de l'enregistrement")}}else hsave()}
async function hdelete(d){hdays=hdays.filter(x=>x.id!=d.id);renderH();
 if(hlive){try{await hcol.doc(d.id).delete()}catch(x){toast('Échec de la suppression')}}else hsave()}
const hday=date=>HD[date]||null,hman=date=>hdays.find(x=>x.date==date)||null;
const hv=(d,k)=>d&&typeof d[k]=='number'?d[k]:null;
function hidx(upto){let lo=0,hi=HDK.length;while(lo<hi){const m=(lo+hi)>>1;HDK[m]<=upto?lo=m+1:hi=m}return lo-1}
function hlast(k,upto,before){for(let i=hidx(upto);i>=0;i--){const t=HDK[i];if(before&&t>=before)continue;const v=hv(HD[t],k);if(v!=null)return {v,date:t}}return null}
const hval=(k,date)=>HMK[k].last?hlast(k,date):(v=>v==null?null:{v,date})(hv(hday(date),k));
function hfmt(k,v){if(v==null)return '—';const m=HMK[k]||{dec:1};
 if(k=='sleep'){const t=Math.round(v*60),h=Math.floor(t/60),mn=t%60;return mn?h+' h '+p2(mn):h+' h'}
 return v.toLocaleString('fr-FR',{maximumFractionDigits:m.dec,minimumFractionDigits:0}).replace(/ /g,' ')}
const hunit=(k,v)=>k=='sleep'?'':k=='fl'&&v!=null&&Math.round(v)<2?'étage':HMK[k].u;
const hn=(v,dec)=>v.toLocaleString('fr-FR',{minimumFractionDigits:dec,maximumFractionDigits:dec}).replace(/ /g,' ');
function hdates(end,n){const e=pd(end),o=[];for(let i=n-1;i>=0;i--)o.push(ymd(addD(e,-i)));return o}
const hgoal=d=>d&&d.mg||HMK.act.goal;
function ringsSVG(vals){const R=[[52,'#fa114f'],[38,'#a6ff00'],[24,'#00d7ff']];let o='';
 R.forEach(([r,c],i)=>{const p=Math.max(0,Math.min(1,vals[i]||0))*100;o+=`<circle cx="60" cy="60" r="${r}" stroke="${c}" stroke-opacity=".2" stroke-width="12"/>`+
  (p>0?`<circle class="rg" cx="60" cy="60" r="${r}" stroke="${c}" stroke-width="12" pathLength="100" stroke-dasharray="${Math.max(p,.5)} 100" transform="rotate(-90 60 60)" style="filter:drop-shadow(0 0 4px ${c}66)"/>`:'')});return o}
function relD(date){return date==ymd(now)?"Aujourd'hui":date==ymd(addD(now,-1))?'Hier':pd(date).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:date.slice(0,4)==String(now.getFullYear())?undefined:'numeric'}).replace(/\./g,'')}
function miniChart(k,end){const m=HMK[k],W=140,H=30;let ds,vs;if(m.line){vs=[];for(let i=hidx(end);i>=0&&vs.length<20;i--){const v=hv(HD[HDK[i]],k);if(v!=null)vs.unshift(v)}ds=vs}else{ds=hdates(end,7);vs=ds.map(d=>hv(hday(d),k))}const n=Math.max(2,ds.length);
 const nums=vs.filter(v=>v!=null);if(!nums.length)return `<line x1="0" y1="${H}" x2="${W}" y2="${H}" stroke="rgba(255,255,255,.12)" stroke-width="2" stroke-linecap="round"/>`;
 if(m.line){const mn=Math.min(...nums),mx=Math.max(...nums),sp=mx-mn||1;const pts=vs.map((v,i)=>v==null?null:[i*W/(n-1),H-4-(v-mn)/sp*(H-8)]).filter(Boolean);
  if(pts.length==1)return `<circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="2.5" fill="${m.c}"/>`;
  return `<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${m.c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`}
 const mx=Math.max(...nums,m.goal||0)||1,bw=W/7*.56;return vs.map((v,i)=>`<rect x="${i*W/7+(W/7-bw)/2}" y="${v==null?H-2:H-Math.max(2,v/mx*H)}" width="${bw}" height="${v==null?2:Math.max(2,v/mx*H)}" rx="${Math.min(3,bw/2)}" fill="${v==null?'rgba(255,255,255,.12)':m.c}" opacity="${i==6?1:.7}"/>`).join('')}
/* composition corporelle */
const BC=[['weight','Poids','kg',1],['fat','Masse grasse','%',1],['muscle','Masse musculaire','kg',1],['lean','Masse maigre','kg',1],['bwater','Masse hydrique','kg',1],['bone','Masse osseuse','kg',1],['visc','Graisse viscérale','',0],['bmi','IMC','',1],['bmr','Métabolisme de base','kcal',0]],BCK=BC.slice(1).map(x=>x[0]);
const BCM={};for(const b of BC)BCM[b[0]]=b;
function renderComp(){let d=null;for(let i=hidx(hsel);i>=0;i--){const x=HD[HDK[i]];if(BCK.some(k=>hv(x,k)!=null)){d={...x,date:HDK[i]};break}}
 $('h-comp').hidden=!d;if(!d)return;
 $('hcompl').textContent=(d.src?d.src+' · ':'')+pd(d.date).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 $('hcg').innerHTML=BC.filter(([k])=>hv(d,k)!=null).map(([k,n,u,dec])=>{const v=d[k],p=hlast(k,d.date,d.date),df=p?Math.round((v-p.v)*10)/10:null;
  return `<div class="hct"><small>${n}</small><b>${esc(hn(v,dec))}<span>${u}</span></b>${df?`<em class="${df<0?'dn':'up'}" title="depuis le ${esc(pd(p.date).toLocaleDateString('fr-FR'))}">${df>0?'+':'−'}${esc(hn(Math.abs(df),1))} ${u}</em>`:''}</div>`}).join('');
 compChart()}
function compChart(){const svg=$('hcch');const [k,n,u,dec]=BCM[hcomk];const P=[];for(let i=0,e=hidx(hsel);i<=e;i++){const v=hv(HD[HDK[i]],k);if(v!=null)P.push([HDK[i],v])}
 const W=Math.max(260,svg.clientWidth||520),H=130,L=6,R=46,T=10,B=20,cw=W-L-R,ch=H-T-B;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 if(P.length<2){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Pas assez de mesures</text>`;$('hcchl').textContent='';return}
 const t0=+pd(P[0][0]),t1=+pd(P[P.length-1][0]),vs=P.map(p=>p[1]);let mn=Math.min(...vs),mx=Math.max(...vs);const pad=(mx-mn)*.2||1;mn-=pad;mx+=pad;
 const X=t=>L+(t1==t0?cw/2:(t-t0)/(t1-t0)*cw),Y=v=>T+ch-(v-mn)/(mx-mn)*ch,pts=P.map(p=>[X(+pd(p[0])),Y(p[1])]);
 let o='';for(let g=0;g<=2;g++){const v=mn+(mx-mn)*(g+.5)/3,y=Y(v);o+=`<line x1="${L}" x2="${L+cw}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.08)"/><text x="${W-R+6}" y="${y+4}">${esc(hn(v,dec))}</text>`}
 let yr=new Date(t0).getFullYear()+1;while(+new Date(yr,0,1)<=t1){const x=X(+new Date(yr,0,1));o+=`<line x1="${x}" x2="${x}" y1="${T}" y2="${T+ch}" stroke="rgba(255,255,255,.06)"/><text x="${x}" y="${H-4}" text-anchor="middle">${yr}</text>`;yr++}
 o+=`<path d="M${pts.map(p=>p.join(',')).join('L')}L${pts[pts.length-1][0]},${T+ch}L${pts[0][0]},${T+ch}Z" fill="#bf5af2" opacity=".14"/><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#bf5af2" stroke-width="2.2" stroke-linejoin="round"/>`+
  pts.map((p,i)=>`<circle class="br" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="${i==pts.length-1?4:2.2}" fill="#bf5af2"${i==pts.length-1?' stroke="#fff" stroke-width="1.5"':''}><title>${esc(pd(P[i][0]).toLocaleDateString('fr-FR'))} : ${esc(hn(P[i][1],dec))} ${u}</title></circle>`).join('');
 svg.innerHTML=o;scrubData(svg,pts.map((p,i)=>({i,x:p[0],y:p[1],v:hn(P[i][1],dec)+(u?' '+u:''),d:pd(P[i][0]).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}).replace('.','')})),W,T+ch);svg.setAttribute('aria-label',`${n} : ${P.length} mesures, de ${hn(vs[0],dec)} à ${hn(vs[vs.length-1],dec)} ${u}`);
 const df=vs[vs.length-1]-vs[0];$('hcchl').textContent=`${P.length} mesures depuis ${pd(P[0][0]).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})} · ${df>=0?'+':'−'}${hn(Math.abs(df),dec)} ${u}`.trim()}
/* sommeil */
const SST=[['sdp','Profond','#3634a3'],['scr','Léger','#0a84ff'],['srem','Paradoxal','#5ac8fa'],['saw','Éveillé','#ff9f0a']];
let hslpSel=null;
function renderSleep(){const ss=hslpSel&&hslpSel<=hsel&&hv(hday(hslpSel),'sleep')!=null?{v:hday(hslpSel).sleep,date:hslpSel}:null,s=ss||hlast('sleep',hsel),el=$('hslp');
 if(!s){$('hslpl').textContent='';el.innerHTML='<div class="empty">Aucune nuit enregistrée. Les nuits suivies avec Sleep Cycle apparaissent ici.</div>';return}
 const d=hday(s.date),st=SST.filter(([k])=>hv(d,k)!=null),tot=st.reduce((a,[k])=>a+d[k],0)||1;
 $('hslpl').textContent='nuit du '+pd(ymd(addD(pd(s.date),-1))).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.','')+' au '+pd(s.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.','');
 const days=hdates(hsel,14),vs=days.map(x=>hv(hday(x),'sleep')),mx=Math.max(9,...vs.map(v=>v||0));
 const L30=hdates(hsel,30).map(x=>hv(hday(x),'sleep')).filter(v=>v!=null),avg=L30.length?L30.reduce((a,b)=>a+b,0)/L30.length:null;
 el.innerHTML=`<div class="slt"><div><small>Temps de sommeil</small><b>${hfmt('sleep',s.v)}</b></div>${d.bed?`<div><small>Coucher → réveil</small><b>${esc(d.bed)} → ${esc(d.wake||'')}</b></div>`:''}${avg!=null?`<div><small>Moyenne 30 j</small><b>${hfmt('sleep',avg)}</b></div>`:''}</div>`+
  (st.length?`<div class="slbar" role="img" aria-label="${esc(st.map(([k,n])=>n+' '+hfmt('sleep',d[k])).join(', '))}">${st.map(([k,n,c])=>`<i style="flex:${d[k]};background:${c}"></i>`).join('')}</div><div class="slleg">${st.map(([k,n,c])=>`<span style="--c:${c}">${n}<b>${hfmt('sleep',d[k])}</b><em>${Math.round(d[k]/tot*100)} %</em></span>`).join('')}</div>`:'')+
  `<div class="slh" aria-label="14 dernières nuits">${days.map((x,i)=>{const v=vs[i];return `<div class="${v==null?'no':'go'}${x==s.date?' sel':''}"${v==null?'':` data-d="${x}" role="button" tabindex="0" aria-label="${esc(relD(x))} : ${hfmt('sleep',v)}"`} title="${esc(relD(x))} : ${v==null?'aucune donnée':hfmt('sleep',v)}"><i style="height:${v==null?3:Math.max(4,v/mx*100)}%"></i><em>${i%2==1?pd(x).getDate():''}</em></div>`}).join('')}<span class="gl" style="bottom:calc(16px + ${8/mx}*(100% - 16px))"></span></div>`}
/* mobilité */
const MOB=[['spd','Vitesse de marche','km/h',1],['slen','Longueur du pas','cm',0],['asym','Asymétrie','%',1],['dsup','Double appui','%',1],['stdy','Stabilité','%',0],['walk','Distance / jour','km',1]];
function renderMob(){const a=(end,k)=>{const v=hdates(end,30).map(x=>hv(hday(x),k)).filter(v=>v!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};let any=false;
 $('hmg').innerHTML=MOB.map(([k,n,u,dec])=>{let v,p,sub;
  if(k=='stdy'){const l=hlast(k,hsel);v=l?.v??null;const q=l?hlast(k,l.date,l.date):null;p=q?.v??null;sub=l?relD(l.date):''}
  else{v=a(hsel,k);p=a(ymd(addD(pd(hsel),-30)),k);sub='moy. 30 j'}
  if(v!=null)any=true;const df=v!=null&&p!=null?Math.round((v-p)*10**dec)/10**dec:null;
  return `<div class="hct"><small>${n}</small><b>${v==null?'—':esc(hn(v,dec))}<span>${u}</span></b><em class="${df?df<0?'dn':'up':''}">${df?(df>0?'+':'−')+esc(hn(Math.abs(df),dec))+' '+u+' · ':''}${esc(sub)}</em></div>`}).join('');
 $('h-mob').hidden=!any}
function renderHealth(){if(!$('hrings')||curPage!='sante')return;if(hslpSel&&hslpSel>hsel)hslpSel=null;
 const d=hday(hsel),isT=hsel==ymd(now);
 $('hdlbl').textContent=pd(hsel).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
 $('hnext').disabled=hsel>=ymd(now);$('htoday').hidden=isT;
 const st=hv(d,'steps'),ac=hv(d,'act'),wk=hv(d,'walk'),g=hgoal(d);
 $('hrings').innerHTML=ringsSVG([(ac||0)/g,(st||0)/HMK.steps.goal,(wk||0)/HMK.walk.goal]);
 $('hactl').textContent=isT?"aujourd'hui":relD(hsel);
 const leg=(c,n,v,gl,k,u)=>`<div style="--c:${c}"><small>${n}</small><b>${v==null?'—':hfmt(k,v)}<span> / ${hfmt(k,gl)} ${u}</span></b></div>`;
 $('hleg').innerHTML=leg('#fa114f','Bouger',ac,g,'act','kcal')+leg('#a6ff00','Pas',st,HMK.steps.goal,'steps','pas')+leg('#00d7ff','Distance',wk,HMK.walk.goal,'walk','km')+
  (hv(d,'bas')!=null?`<p class="rbas">+ ${hfmt('act',d.bas)} kcal au repos${hv(d,'fl')!=null?' · '+hfmt('fl',d.fl)+' étage'+(d.fl>1?'s':''):''}</p>`:'');
 const mon=addD(pd(hsel),-((pd(hsel).getDay()+6)%7)),wd=[...Array(7)].map((_,i)=>ymd(addD(mon,i))),wv=wd.map(x=>hv(hday(x),'steps')),wmx=Math.max(HMK.steps.goal,...wv.map(v=>v||0))*1.08;
 const tot=wv.reduce((a,v)=>a+(v||0),0),nd=wv.filter(v=>v!=null).length;
 $('hwkl2').textContent=nd?'moyenne '+hfmt('steps',Math.round(tot/nd))+' pas/jour':'aucune donnée cette semaine';
 $('hwbars').innerHTML=`<div class="gl" style="bottom:${22+(HMK.steps.goal/wmx)*(150-22)}px"><span>objectif</span></div>`+wd.map((x,i)=>{const v=wv[i];return `<div class="bw${v==null?' no':''}${x==hsel?' sel':''}" title="${esc(relD(x))} : ${v==null?'aucune donnée':hfmt('steps',v)+' pas'}"><i style="height:${v==null?3:Math.max(3,v/wmx*100)}%"></i><em>${'LMMJVSD'[i]}</em></div>`}).join('');
 $('h-mes').innerHTML=HM.map(m=>{const r=hval(m.k,hsel);return `<button type="button" class="htile" data-k="${m.k}" style="--c:${m.c}" aria-pressed="${m.k==htk}"><div class="hth"><span class="ico">${ico(m.d)}</span><span class="htn">${esc(m.n)}</span><time>${r&&m.last?esc(relD(r.date)):''}</time></div>`+
  `<div class="htv${r?'':' empty'}"><strong>${r?hfmt(m.k,r.v):'—'}</strong><span>${r?hunit(m.k,r.v):'pas de donnée'}</span></div><svg class="htm" viewBox="0 0 140 30" preserveAspectRatio="none" aria-hidden="true">${miniChart(m.k,hsel)}</svg></button>`}).join('');
 renderTrend();renderSleep();renderComp();renderMob()}
function ico(d){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`}
function hbuckets(n){const end=pd(hsel),sel=hsel;
 if(n&&n<=60)return {u:'d',b:hdates(sel,n).map(x=>({d:x,ds:[x]}))};
 if(n==182){const ds=hdates(sel,182),b=[];for(let i=0;i<26;i++)b.push({d:ds[i*7],ds:ds.slice(i*7,i*7+7)});return {u:'w',b}}
 let y,m;if(n==365){const s=new Date(end.getFullYear(),end.getMonth()-11,1);y=s.getFullYear();m=s.getMonth()}else{const f=HDK[0]||sel;y=+f.slice(0,4);m=+f.slice(5,7)-1}
 const b=[];while(y<end.getFullYear()||(y==end.getFullYear()&&m<=end.getMonth())){const s=new Date(y,m,1),ds=[];for(let d=s;d.getMonth()==m&&ymd(d)<=sel;d=addD(d,1))ds.push(ymd(d));b.push({d:ymd(s),ds});if(++m>11){m=0;y++}}
 return {u:'m',b}}
function renderTrend(){const m=HMK[htk],svg=$('hchart');if(!svg)return;
 $('htc').style.setProperty('--c',m.c);$('hti').innerHTML=ico(m.d);$('htt').textContent=m.n;
 const n=hper,{u:bu,b:pts0}=hbuckets(n),all=[];
 const pts=pts0.map(p=>{const vs=p.ds.map(x=>hv(hday(x),m.k)).filter(v=>v!=null);all.push(...vs);return {d:p.d,v:vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:null}});
 const vals=pts.map(p=>p.v).filter(v=>v!=null);
 $('hts').textContent=n==7?'7 derniers jours':n==30?'30 derniers jours':n==182?'6 derniers mois · moyenne par semaine':n==365?'12 derniers mois · moyenne par mois':'depuis '+pd(pts0[0].d).toLocaleDateString('fr-FR',{month:'short',year:'numeric'}).replace('.','')+' · moyenne par mois';
 const W=Math.max(260,svg.clientWidth||600),H=210,L=8,R=44,T=12,B=24,cw=W-L-R,ch=H-T-B;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 svg.setAttribute('aria-label',m.n+' : '+(vals.length?'moyenne '+hfmt(m.k,all.reduce((a,b)=>a+b,0)/all.length)+' '+hunit(m.k):'aucune donnée'));
 if(!vals.length){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" style="font-size:13px">Aucune donnée sur cette période</text>`;$('hstats').innerHTML='';return}
 let mn=m.line?Math.min(...vals):0,mx=Math.max(...vals,m.line?0:(m.goal||0));if(m.line){const pad=(mx-mn)*.25||1;mn-=pad;mx+=pad}else mx*=1.1;
 const Y=v=>T+ch-(v-mn)/(mx-mn||1)*ch,X=i=>L+(i+.5)*cw/pts.length;let o='';
 for(let g=0;g<=3;g++){const v=mn+(mx-mn)*g/3,y=Y(v);o+=`<line x1="${L}" x2="${L+cw}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.08)"/><text x="${W-R+6}" y="${y+4}">${hfmt(m.k,m.dec?Math.round(v*10)/10:Math.round(v))}</text>`}
 const avg=all.reduce((a,b)=>a+b,0)/all.length,tl=p=>bu=='d'?relD(p.d):bu=='w'?'semaine du '+pd(p.d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):pd(p.d).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 if(m.line){const P=pts.map((p,i)=>p.v==null?null:[X(i),Y(p.v),p]).filter(Boolean);
  o+=`<polyline points="${P.map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="${m.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`+P.map(p=>`<circle class="br" data-i="${pts.indexOf(p[2])}" cx="${p[0]}" cy="${p[1]}" r="${pts.length>40?2.5:3.5}" fill="${m.c}" stroke="#000" stroke-width="1"><title>${esc(tl(p[2]))} : ${hfmt(m.k,p[2].v)} ${hunit(m.k)}</title></circle>`).join('')}
 else{const bw=Math.max(2,cw/pts.length*.62);pts.forEach((p,i)=>{if(p.v==null)return;const y=Y(p.v);o+=`<rect class="br" data-i="${i}" x="${X(i)-bw/2}" y="${y}" width="${bw}" height="${Math.max(1.5,T+ch-y)}" rx="${Math.min(5,bw/2)}" fill="${m.c}" opacity="${(bu=='d'&&p.d==hsel)||(bu!='d'&&i==pts.length-1)?1:.75}"><title>${esc(tl(p))} : ${hfmt(m.k,p.v)} ${hunit(m.k)}</title></rect>`})
  if(m.goal){const y=Y(m.goal);o+=`<line x1="${L}" x2="${L+cw}" y1="${y}" y2="${y}" stroke="${m.c}" stroke-dasharray="4 4" opacity=".6"/>`}}
 o+=`<line x1="${L}" x2="${L+cw}" y1="${Y(avg)}" y2="${Y(avg)}" stroke="#fff" stroke-dasharray="2 5" stroke-width="1.5" opacity=".55"/>`;
 pts.forEach((p,i)=>{const dt=pd(p.d);let lb='';if(n==7)lb='LMMJVSD'[(dt.getDay()+6)%7];else if(n==30){if(i%5==0||i==pts.length-1)lb=String(dt.getDate())}
  else if(bu=='w'){if(i==0||pd(pts[i-1].d).getMonth()!=dt.getMonth())lb=dt.toLocaleDateString('fr-FR',{month:'short'}).replace('.','')}
  else if(n==365)lb=dt.toLocaleDateString('fr-FR',{month:'narrow'});else if(dt.getMonth()==0||i==0)lb=String(dt.getFullYear());
  if(lb)o+=`<text x="${X(i)}" y="${H-6}" text-anchor="${n==0&&i==0&&dt.getMonth()!=0?'start':'middle'}">${esc(lb)}</text>`});
 svg.innerHTML=o;
 scrubData(svg,pts.map((p,i)=>p.v==null?null:{i,x:X(i),y:Y(p.v),v:(bu!='d'&&!m.line&&!m.avg?'moy. ':'')+hfmt(m.k,p.v)+(hunit(m.k)?' '+hunit(m.k,p.v):'')+(bu!='d'&&!m.line&&!m.avg?'/j':''),d:tl(p)}).filter(Boolean),W,T+ch);
 const st=(l,v)=>`<div><small>${l}</small><b>${v}</b></div>`,un=hunit(m.k)?' '+hunit(m.k):'',per=bu=='d'?'':bu=='w'?' (sem.)':' (mois)';
 $('hstats').innerHTML=st(m.avg?'Moyenne':'Moyenne / jour',hfmt(m.k,avg)+un)+(m.line?st('Variation',(vals[vals.length-1]-vals[0]>=0?'+':'−')+hfmt(m.k,Math.abs(vals[vals.length-1]-vals[0]))+un):m.avg?st(m.k=='sleep'?'Nuits':'Jours',String(all.length)):st('Total',hfmt(m.k,all.reduce((a,b)=>a+b,0))+un))+st('Min'+per,hfmt(m.k,Math.min(...vals))+(un&&' '+hunit(m.k,Math.min(...vals))))+st('Max'+per,hfmt(m.k,Math.max(...vals))+un)}
function homeHealth(){const td=ymd(now),d=hday(td),st=hv(d,'steps'),ac=hv(d,'act'),wk=hv(d,'walk'),g=hgoal(d),w=hlast('weight',td),s=hlast('sleep',td);
 $('hrings2').innerHTML=ringsSVG([(ac||0)/g,(st||0)/HMK.steps.goal,(wk||0)/HMK.walk.goal]);
 const c=(col,n,v,u)=>`<div style="--c:${col}"><small>${n}</small><b>${v}<span>${u}</span></b></div>`;
 $('hsvals').innerHTML=(d||w)?c('#fa114f','Bouger',hfmt('act',ac),'kcal')+c('#a6ff00','Pas',hfmt('steps',st),'')+c('#00d7ff','Distance',hfmt('walk',wk),'km')+c('#bf5af2','Poids',w?hfmt('weight',w.v):'—','kg'):'<div class="hsempty">Aucune donnée aujourd\'hui. Touche pour voir ta santé ou saisir tes pas.</div>';
 $('sv3').textContent=st!=null?hfmt('steps',st):'—';$('sv3s').textContent=st!=null?"pas aujourd'hui":'aucune donnée';
 $('ss9').textContent=ac!=null?Math.round(ac/g*100)+' %':'';$('ss10').textContent=w?hfmt('weight',w.v)+' kg':'';$('ss11').textContent=s?hfmt('sleep',s.v):'';if(typeof hubok!='undefined')hubSante()}
$('h-mes').onclick=e=>{const b=e.target.closest('.htile');if(!b)return;htk=b.dataset.k;for(const t of $('h-mes').querySelectorAll('.htile'))t.setAttribute('aria-pressed',t==b);renderTrend();
 if(matchMedia('(max-width:760px)').matches){const c=$('h-tend');scrollTo({top:c.getBoundingClientRect().top+scrollY-16,behavior:'smooth'})}};
$('hper').onclick=e=>{const b=e.target.closest('button');if(!b)return;hper=+b.dataset.n;for(const x of $('hper').children)x.setAttribute('aria-pressed',x==b);renderTrend()};
$('hcseg').onclick=e=>{const b=e.target.closest('button');if(!b)return;hcomk=b.dataset.k;for(const x of $('hcseg').children)x.setAttribute('aria-pressed',x==b);compChart()};
$('hslp').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;hslpSel=b.dataset.d;renderSleep();const f=$('hslp').querySelector(`[data-d="${hslpSel}"]`);if(f&&e.detail===0)f.focus()};
$('hslp').onkeydown=e=>{if((e.key=='Enter'||e.key==' ')&&e.target.closest('[data-d]')){e.preventDefault();e.target.click()}};
/* bulle de valeur au toucher/survol des graphiques (comme le solde) */
function scrubData(svg,P,W,B){svg._P=P;svg._W=W;svg._B=B;svg._si=-1;svg.classList.remove('scrubbing')}
function scrubOff(svg){svg._si=-1;svg.classList.remove('scrubbing');const g=svg.querySelector('.hsc');if(g)g.remove();for(const e of svg.querySelectorAll('.br.on'))e.classList.remove('on')}
function scrubSet(svg,j){const P=svg._P;if(!P||!P[j])return;svg._si=j;const p=P[j],W=svg._W;let g=svg.querySelector('.hsc');if(g)g.remove();
 for(const e of svg.querySelectorAll('.br.on'))e.classList.remove('on');const el=svg.querySelector(`.br[data-i="${p.i}"]`);if(el)el.classList.add('on');svg.classList.add('scrubbing');
 const bw=Math.max(p.v.length*7.4,p.d.length*6)+22,bx=Math.max(bw/2,Math.min(W-bw/2,p.x)),by=Math.max(0,p.y-46);
 svg.insertAdjacentHTML('beforeend',`<g class="hsc" pointer-events="none"><line x1="${p.x}" x2="${p.x}" y1="${by+36}" y2="${svg._B}" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><rect x="${bx-bw/2}" y="${by}" width="${bw}" height="36" rx="12" fill="rgba(40,40,46,.96)" stroke="rgba(255,255,255,.18)"/><text class="t1" x="${bx}" y="${by+16}" text-anchor="middle">${esc(p.v)}</text><text class="t2" x="${bx}" y="${by+30}" text-anchor="middle">${esc(p.d)}</text></g>`);
 svg.setAttribute('aria-valuetext',p.v+', '+p.d)}
function scrubBind(svg){const at=e=>{const P=svg._P;if(!P||!P.length)return;const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*(svg._W/r.width);let b=0,bd=1e9;P.forEach((p,j)=>{const d=Math.abs(p.x-px);if(d<bd){bd=d;b=j}});if(b!=svg._si)scrubSet(svg,b)};
 svg.setAttribute('tabindex','0');
 svg.addEventListener('pointerdown',at);svg.addEventListener('pointermove',e=>{if(e.pointerType=='mouse'||e.buttons)at(e)});
 svg.addEventListener('pointerleave',e=>{if(e.pointerType=='mouse')scrubOff(svg)});
 svg.addEventListener('keydown',e=>{const P=svg._P;if(!P||!P.length)return;const k=e.key;if(k=='Escape'){scrubOff(svg);return}if(!['ArrowLeft','ArrowRight','Home','End'].includes(k))return;e.preventDefault();
  let j=svg._si<0?P.length-1:svg._si;j=k=='ArrowLeft'?Math.max(0,j-1):k=='ArrowRight'?Math.min(P.length-1,j+1):k=='Home'?0:P.length-1;scrubSet(svg,j)});
 svg.addEventListener('blur',()=>scrubOff(svg))}
scrubBind($('hchart'));scrubBind($('hcch'));
/* ===== Finances : onglets façon Santé (tuiles + tendance + détail) ===== */
const FT={d:'all',r:'inc',e:'liv'},FP={d:'6',r:'6',e:'12'},FTS={};
const FI={all:'M12 19V5M6 11l6-6 6 6',logement:'M4 11 12 4l8 7v9h-5.5v-5.5h-5V20H4z',courses:'M3 4h2l2.4 11h11L21 8H6.2M9 20h.01M18 20h.01',sorties:'M8 3v8a2 2 0 0 0 4 0V3M10 13v8M17 3c-1.7 0-3 2-3 5s1.3 4 3 4v9',transport:'M5 16V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8M5 12h14M7 19v-3M17 19v-3',shopping:'M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0',autre:'M5 12h.01M12 12h.01M19 12h.01',
 inc:'M12 5v14M6 13l6 6 6-6',salaire:'M4 7h16v12H4zM9 7V5h6v2M4 12h16',autrein:'M20 12v8H4v-8M3 8h18v4H3zM12 20V8M12 8S10.5 4 8 4a2 2 0 0 0 0 4M12 8s1.5-4 4-4a2 2 0 0 1 0 4',rembours:'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4M12 8v4l3 2',left:'M4 7.5h14a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7.5 16 4v3.5M16 13.5h4',
 liv:'M4 9h16v10H4zM4 9l2-4h12l2 4M10 13h4',save:'M12 5v14M5 12h14',rate:'M19 5 5 19M7.5 7.5h.01M16.5 16.5h.01',ops:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',net:'M17 5H7l6 7-6 7h10'};
function renderFT(L,key,isCur,elapsed,cats,m){
 const SMc={},SM=k=>SMc[k]||(SMc[k]=stats(L,k)),BD={};for(const t of L)(BD[t.date]||(BD[t.date]=[])).push(t);
 const sumD=(ds,f)=>(BD[ds]||[]).reduce((a,t)=>a+(f(t)||0),0),isExp=t=>t.type=='exp'&&t.cat!='epargne',isInc=t=>t.type=='inc'&&t.cat!='retraitep';
 const lv=L.filter(t=>t.cat=='epargne'||t.cat=='retraitep').sort((a,b)=>a.date.localeCompare(b.date)||(a.ts||0)-(b.ts||0));
 const livAt=end=>{let b=0;for(const t of lv)if(t.date<=end)b+=t.cat=='epargne'?t.amount:-t.amount;return b};
 const mEnd=k=>{const [y,mo]=k.split('-').map(Number);return k+'-'+p2(new Date(y,mo,0).getDate())},today=ymd(now),endK=isCur?today:mEnd(key);
 const DEF={d:[{k:'all',n:'Toutes',t:'Toutes les dépenses',c:'#ff453a',mon:k=>SM(k).spend,day:ds=>sumD(ds,t=>isExp(t)?t.amount:0)},
   ...CATS.exp.filter(([c])=>c!='epargne').map(([c,n])=>({k:c,n,c:CAT[c].c,mon:k=>SM(k).byCat[c]||0,day:ds=>sumD(ds,t=>isExp(t)&&t.cat==c?t.amount:0)}))],
  r:[{k:'inc',n:'Reçu',t:'Tous les revenus',c:'#30d158',mon:k=>SM(k).inc,day:ds=>sumD(ds,t=>isInc(t)?t.amount:0)},
   ...CATS.inc.filter(([c])=>c!='retraitep').map(([c,n])=>({k:c,n,c:CAT[c].c,mon:k=>SM(k).byInc[c]?.v||0,day:ds=>sumD(ds,t=>isInc(t)&&t.cat==c?t.amount:0)})),
   {k:'left',n:'Il te reste',c:'#7d7aff',neg:1,mon:k=>SM(k).inc-SM(k).spend,day:ds=>sumD(ds,t=>isInc(t)?t.amount:isExp(t)?-t.amount:0)}],
  e:[{k:'liv',n:'Sur le livret',c:'#64d2ff',line:1,mon:k=>livAt(mEnd(k)),day:ds=>livAt(ds),now:()=>livAt(endK)},
   {k:'save',n:'Mis de côté',c:'#0a84ff',neg:1,mon:k=>SM(k).save,day:ds=>sumD(ds,t=>t.cat=='epargne'?t.amount:t.cat=='retraitep'?-t.amount:0)},
   {k:'rate',n:"Taux d'épargne",c:'#30d158',pct:1,goal:20,noday:1,mon:k=>{const s=SM(k);return s.inc?Math.round((s.inc-s.spend)/s.inc*100):null}}]};
 const fm=(d,v)=>v==null?'—':d.pct?v+' %':(v<0?'−':'')+eur0.format(Math.abs(v));
 const mk=(n,end=cur)=>[...Array(n)].map((_,i)=>mkey(new Date(end.getFullYear(),end.getMonth()-n+1+i,1)));
 const first=L.reduce((a,t)=>t.date<a?t.date:a,key+'-01'),nAll=Math.max(1,(cur.getFullYear()-+first.slice(0,4))*12+cur.getMonth()-(+first.slice(5,7)-1)+1);
 const pk=mkey(new Date(cur.getFullYear(),cur.getMonth()-1,1)),pmon=mshort(new Date(cur.getFullYear(),cur.getMonth()-1,1));
 const mini=(d)=>{const v=mk(6).map(k=>d.mon(k)),ok=v.filter(x=>x!=null);if(!ok.length)return '';const mn=Math.min(0,...ok),mx=Math.max(0,...ok,d.goal||0)||1,Y=x=>28-(x-mn)/(mx-mn||1)*26;
  if(d.line)return `<polyline points="${v.map((x,i)=>(i*28+2)+','+Y(x??0)).join(' ')}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  return `<line x1="0" x2="140" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(255,255,255,.18)" stroke-width="1" vector-effect="non-scaling-stroke"/>`+v.map((x,i)=>{if(!x)return '';const y=Y(Math.max(x,0)),y0=Y(Math.min(x,0));return `<rect x="${i*140/6+7}" y="${y}" width="9.3" height="${Math.max(2,y0-y)}" rx="2" fill="${x<0?'#ff6961':'rgba(255,255,255,'+(i==5?.95:.5)+')'}"/>`}).join('')};
 for(const x of ['d','r','e']){const defs=DEF[x],sel=defs.find(d=>d.k==FT[x])||defs[0];FT[x]=sel.k;
  $(x+'tiles').innerHTML=defs.map(d=>{const v=d.now?d.now():d.mon(key),pv=d.mon(pk);
   const sub=d.pct?(v==null?'aucun revenu':v>=20?'objectif 20 % atteint':'objectif : 20 %'):d.k=='liv'?lv.length+' mouvement'+(lv.length>1?'s':''):pv?((v>=pv?'+':'−')+eur0.format(Math.abs(v-pv))+' vs '+pmon):'ce mois';
   return `<button type="button" class="htile" data-k="${d.k}" style="--c:${d.c}" aria-pressed="${d.k==sel.k}"><div class="hth"><span class="ico">${ico(FI[d.k]||FI.autre)}</span><span class="htn">${esc(d.n)}</span></div><div class="htv${v==null?' empty':''}"><strong>${esc(fm(d,v))}</strong></div><small class="hts2">${esc(sub)}</small><svg class="htm" viewBox="0 0 140 30" preserveAspectRatio="none" aria-hidden="true">${mini(d)}</svg></button>`}).join('');
  let per=FP[x];if(per=='m'&&sel.noday)per='6';
  for(const b of $(x+'per').children){b.setAttribute('aria-pressed',b.dataset.p==per);b.disabled=b.dataset.p=='m'&&!!sel.noday}
  let pts;if(per=='m'){const nd=isCur?now.getDate():new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();pts=[...Array(nd)].map((_,i)=>{const ds=key+'-'+p2(i+1);return {v:sel.day(ds),lab:pd(ds).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.',''),ax:(i%5==0||i==nd-1)?String(i+1):''}})}
  else{const ks=mk(per=='6'?6:per=='12'?12:Math.max(nAll,2));pts=ks.map((k,i)=>{const d=pd(k+'-01');return {v:sel.mon(k),lab:d.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),ax:per=='all'&&ks.length>12?(d.getMonth()==0||i==0?String(d.getFullYear()):''):d.toLocaleDateString('fr-FR',{month:ks.length>6?'narrow':'short'}).replace('.','')}})}
  $(x+'tc').style.setProperty('--c',sel.c);$(x+'ti').innerHTML=ico(FI[sel.k]||FI.autre);$(x+'tt').textContent=sel.t||sel.n;
  $(x+'ts').textContent=per=='m'?'jour par jour · '+cur.toLocaleDateString('fr-FR',{month:'long'}):per=='6'?'6 derniers mois':per=='12'?'12 derniers mois':'depuis '+pd(first).toLocaleDateString('fr-FR',{month:'short',year:'numeric'}).replace('.','');
  FTS[x]={d:sel,pts,per,fm};fdraw(x)}
 // dépenses : répartition + détail
 $('dTot').textContent=m.spend?eur.format(m.spend)+' ce mois':'';$('donut2').innerHTML=donutSVG(cats,m.spend,'dépensés');
 $('leg2').innerHTML=cats.length?cats.map(([n,v,c])=>`<div><i style="background:${c}"></i><span>${esc(n)}</span><b>${esc(eur0.format(v))}</b><em>${Math.round(v/m.spend*100)} %</em></div>`).join(''):'<div class="mut">Aucune dépense ce mois</div>';
 {const sd=DEF.d.find(d=>d.k==FT.d),tx=L.filter(t=>t.date.slice(0,7)==key&&isExp(t)&&(FT.d=='all'||t.cat==FT.d)).sort((a,b)=>b.amount-a.amount);
  $('dlc').style.setProperty('--c',sd.c);$('dlt').textContent=FT.d=='all'?'Toutes les dépenses':sd.n;$('dls').textContent=tx.length?tx.length+' opération'+(tx.length>1?'s':'')+' · du plus gros au plus petit':'';
  $('dlist').innerHTML=tx.map(t=>oprow(t,dshort(t.date)+(FT.d=='all'?' · '+(CAT[t.cat]?.n||''):''))).join('')||'<div class="empty">Aucune dépense ce mois-ci</div>'}
 // revenus
 {const inc=Object.entries(m.byInc).sort((a,b)=>b[1].v-a[1].v),ir=inc.map(([c,o])=>[CAT[c]?.n||c,o.v,CAT[c]?.c]);
  $('rTot').textContent=m.inc?eur.format(m.inc)+' ce mois':'';$('donut3').innerHTML=donutSVG(ir,m.inc,'reçus');
  $('leg3').innerHTML=ir.length?ir.map(([n,v,c])=>`<div><i style="background:${c}"></i><span>${esc(n)}</span><b>${esc(eur0.format(v))}</b><em>${Math.round(v/m.inc*100)} %</em></div>`).join(''):'<div class="mut">Aucun revenu ce mois</div>';
  const cf=CAT[FT.r]?FT.r:null,tx=L.filter(t=>t.date.slice(0,7)==key&&isInc(t)&&(!cf||t.cat==cf)).sort((a,b)=>b.date.localeCompare(a.date)||b.amount-a.amount);
  $('rlt').textContent=cf?CAT[cf].n:'Chaque entrée';$('rlc').style.setProperty('--c',cf?CAT[cf].c:'var(--g)');$('rls').textContent=tx.length?tx.length+' entrée'+(tx.length>1?'s':''):'';
  $('rlist2').innerHTML=tx.map(t=>oprow(t,dshort(t.date)+(cf?'':' · '+(CAT[t.cat]?.n||''))+(t.note?' · '+t.note:''))).join('')||'<div class="empty">Aucun revenu ce mois-ci</div>'}
 // épargne : livret
 $('livbal').textContent=eur.format(livAt(endK));$('livs').textContent=lv.length?lv.length+' mouvement'+(lv.length>1?'s':''):'';
 $('tliv').innerHTML=lv.slice().reverse().slice(0,10).map(t=>{const i=t.cat=='epargne';return ovrow(i?'var(--t)':'var(--o)',i?'Versement':'Retrait',dshort(t.date)+(t.label&&!/^livret/i.test(t.label)?' · '+t.label:''),(i?'+':'−')+eur.format(t.amount),i?'pos':'out','',t.id)}).join('')||'<div class="empty">Aucun mouvement</div>';
 // opérations : tuiles = filtres
 {const mt=L.filter(t=>t.date.slice(0,7)==key),oi=mt.filter(t=>t.type=='inc').reduce((a,t)=>a+t.amount,0),oe=mt.filter(t=>t.type=='exp').reduce((a,t)=>a+t.amount,0),nd=Object.keys(mt.reduce((a,t)=>(a[t.date]=1,a),{})).length;
  const dd=(f)=>{const n=isCur?now.getDate():new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate(),v=[...Array(n)].map((_,i)=>sumD(key+'-'+p2(i+1),f)),mx=Math.max(1,...v);return v.map((x,i)=>x?`<rect x="${i*140/n+.5}" y="${28-x/mx*26}" width="${Math.max(1.5,140/n-1.5)}" height="${Math.max(1.5,x/mx*26)}" rx="1.5" fill="rgba(255,255,255,.7)"/>`:'').join('')};
  const T=[['all','Toutes','#7d7aff',String(mt.length),nd+' jour'+(nd>1?'s':'')+' avec des mouvements',t=>1],['inc','Entrées','#30d158','+'+eur0.format(oi),'reçus ce mois',t=>t.type=='inc'?t.amount:0],['exp','Sorties','#ff453a',(oe?'−':'')+eur0.format(oe),'sortis ce mois',t=>t.type=='exp'?t.amount:0]];
  $('otiles').innerHTML=T.map(([k,n,c,v,s,f])=>`<button type="button" class="htile" data-k="${k}" style="--c:${c}" aria-pressed="${filter==k}"><div class="hth"><span class="ico">${ico(FI[k]||FI.ops)}</span><span class="htn">${n}</span></div><div class="htv"><strong>${esc(v)}</strong></div><small class="hts2">${esc(s)}</small><svg class="htm" viewBox="0 0 140 30" preserveAspectRatio="none" aria-hidden="true">${dd(f)}</svg></button>`).join('')+
   `<div class="htile static" style="--c:${oi-oe<0?'#ff453a':'#64d2ff'}"><div class="hth"><span class="ico">${ico(FI.net)}</span><span class="htn">Net du mois</span></div><div class="htv"><strong>${esc((oi-oe>0?'+':oi-oe<0?'−':'')+eur0.format(Math.abs(oi-oe)))}</strong></div><small class="hts2">entrées − sorties</small></div>`}
}
function fdraw(x){const o0=FTS[x],svg=$(x+'ch');if(!o0||!svg)return;const {d,pts,per,fm}=o0;
 const W=Math.max(260,svg.clientWidth||600),H=210,Lm=8,R=50,T=14,B=24,cw=W-Lm-R,ch=H-T-B;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const vals=pts.map(p=>p.v).filter(v=>v!=null);
 if(!vals.length||(!d.line&&vals.every(v=>!v))){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" style="font-size:13px">Rien sur cette période</text>`;$(x+'st').innerHTML='';scrubData(svg,[],W,T+ch);svg.setAttribute('aria-label',d.n+' : aucune donnée');return}
 let mn=Math.min(0,...vals),mx=Math.max(0,...vals,d.goal||0);if(d.line){const pad=(mx-mn)*.15||1;mx+=pad;if(mn<0)mn-=pad}else{mx=mx*1.12||1;mn=mn*1.12}
 const Y=v=>T+ch-(v-mn)/(mx-mn||1)*ch,X=i=>Lm+(i+.5)*cw/pts.length,sh=v=>d.pct?Math.round(v)+' %':short(v);let o='';
 for(let g=0;g<=3;g++){const v=mn+(mx-mn)*g/3,y=Y(v);o+=`<line x1="${Lm}" x2="${Lm+cw}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.08)"/><text x="${W-R+6}" y="${y+4}">${esc(sh(v))}</text>`}
 if(mn<0)o+=`<line x1="${Lm}" x2="${Lm+cw}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(255,255,255,.3)"/>`;
 if(d.line){const P=pts.map((p,i)=>p.v==null?null:[X(i),Y(p.v),i]).filter(Boolean);
  o+=`<path d="M${P[0][0]},${Y(Math.max(mn,0))}L${P.map(p=>p[0]+','+p[1]).join('L')}L${P[P.length-1][0]},${Y(Math.max(mn,0))}Z" fill="${d.c}" opacity=".14"/><polyline points="${P.map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="${d.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`+
   P.map(p=>`<circle class="br" data-i="${p[2]}" cx="${p[0]}" cy="${p[1]}" r="${pts.length>40?2.5:3.5}" fill="${d.c}" stroke="#000" stroke-width="1"/>`).join('')}
 else{const bw=Math.min(44,Math.max(2,cw/pts.length*.62)),y0=Y(0);pts.forEach((p,i)=>{if(p.v==null||!p.v)return;const y=Y(p.v);o+=`<rect class="br" data-i="${i}" x="${X(i)-bw/2}" y="${Math.min(y,y0)}" width="${bw}" height="${Math.max(1.5,Math.abs(y0-y))}" rx="${Math.min(5,bw/2)}" fill="${p.v<0?'#ff453a':d.c}" opacity="${i==pts.length-1?1:.78}"/>`})
  const avg=vals.reduce((a,b)=>a+b,0)/vals.length;o+=`<line x1="${Lm}" x2="${Lm+cw}" y1="${Y(avg)}" y2="${Y(avg)}" stroke="#fff" stroke-dasharray="2 5" stroke-width="1.5" opacity=".5"/>`}
 if(d.goal){const y=Y(d.goal);o+=`<line x1="${Lm}" x2="${Lm+cw}" y1="${y}" y2="${y}" stroke="#ff9f0a" stroke-dasharray="4 4" opacity=".8"/><text x="${Lm+4}" y="${y-5}" style="fill:#ff9f0a">objectif ${d.goal} %</text>`}
 pts.forEach((p,i)=>{if(p.ax)o+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle">${esc(p.ax)}</text>`});
 svg.innerHTML=o;svg.setAttribute('aria-label',d.n);
 scrubData(svg,pts.map((p,i)=>p.v==null?null:{i,x:X(i),y:Y(p.v),v:fm(d,p.v),d:p.lab}).filter(Boolean),W,T+ch);
 const st=(l,v)=>`<div><small>${l}</small><b>${esc(v)}</b></div>`,u=per=='m'?'jour':'mois',sum=vals.reduce((a,b)=>a+b,0);
 $(x+'st').innerHTML=d.line?st('Début',fm(d,vals[0]))+st('Aujourd’hui',fm(d,vals[vals.length-1]))+st('Variation',(vals[vals.length-1]-vals[0]>=0?'+':'−')+eur0.format(Math.abs(vals[vals.length-1]-vals[0])))+st('Max',fm(d,Math.max(...vals)))
  :d.pct?st('Moyenne',fm(d,Math.round(sum/vals.length)))+st('Min',fm(d,Math.min(...vals)))+st('Max',fm(d,Math.max(...vals)))+st('Mois ≥ 20 %',vals.filter(v=>v>=20).length+' / '+vals.length)
  :st('Moyenne / '+u,fm(d,sum/vals.length))+st('Total',fm(d,sum))+st('Min / '+u,fm(d,Math.min(...vals)))+st('Max / '+u,fm(d,Math.max(...vals)))}
for(const x of ['d','r','e']){scrubBind($(x+'ch'));
 $(x+'tiles').onclick=e=>{const b=e.target.closest('.htile');if(!b)return;FT[x]=b.dataset.k;render()};
 $(x+'per').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;FP[x]=b.dataset.p;render()}}
$('otiles').onclick=e=>{const b=e.target.closest('button.htile');if(!b)return;filter=b.dataset.k;render()};
document.addEventListener('pointerdown',e=>{for(const x of ['d','r','e']){const s=$(x+'ch');if(s&&s._si>=0&&!s.contains(e.target))scrubOff(s)}});
addEventListener('resize',()=>{if(curPage=='finances')for(const x of ['d','r','e'])fdraw(x)});

document.addEventListener('pointerdown',e=>{for(const id of ['hchart','hcch']){const s=$(id);if(s&&s._si>=0&&!s.contains(e.target))scrubOff(s)}});
$('hprev').onclick=()=>{hsel=ymd(addD(pd(hsel),-1));renderHealth()};$('hnext').onclick=()=>{if(hsel<ymd(now)){hsel=ymd(addD(pd(hsel),1));renderHealth()}};$('htoday').onclick=()=>{hsel=ymd(now);renderHealth()};
$('hwbars').onclick=e=>{const b=e.target.closest('.bw');if(!b)return;const i=[...$('hwbars').querySelectorAll('.bw')].indexOf(b);const mon=addD(pd(hsel),-((pd(hsel).getDay()+6)%7)),d=ymd(addD(mon,i));if(d<=ymd(now)){hsel=d;renderHealth()}};
addEventListener('resize',()=>{if(curPage=='sante'){renderTrend();if(!$('h-comp').hidden)compChart()}});
/* feuille santé : saisie manuelle, prioritaire sur l'import Apple Santé */
const HF=['steps','walk','fl','weight','sleep'];
function hnum(v){v=String(v).replace(',','.').replace(/[\s ]/g,'');if(v==='')return null;const n=parseFloat(v);return isFinite(n)&&n>=0?n:null}
function hfill(date){const d=hman(date),x=HX[date];for(const k of HF){const v=hv(d,k),iv=hv(x,k),el=$('h_'+k);el.value=v==null?'':String(v).replace('.',',');el.placeholder=iv==null?'—':hfmt(k,iv)}
 $('hdel').hidden=!d||!HF.some(k=>hv(d,k)!=null);
 $('htitle').textContent=date==ymd(now)?"Aujourd'hui":pd(date).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'')}
function openH(date){closeMenu();date=date&&date<=ymd(now)?date:ymd(now);$('hsdate').value=date;$('hsdate').max=ymd(now);hfill(date);$('hscrim').classList.add('on');setTimeout(()=>$('h_steps').focus(),60)}
$('hsdate').onchange=()=>{const v=$('hsdate').value;if(v&&v<=ymd(now))hfill(v)};
$('hcancel').onclick=close;$('addh').onclick=()=>openH(hsel);
$('hform').onsubmit=e=>{e.preventDefault();const date=$('hsdate').value||ymd(now);if(date>ymd(now)){toast('Choisis une date passée ou aujourd\'hui');return}
 const lim={steps:200000,walk:300,fl:500,weight:400,sleep:24},old=hman(date),rec=old?{...old}:{id:date,date};for(const k of HF)delete rec[k];rec.ts=Date.now();
 for(const k of HF){const raw=$('h_'+k).value.trim();if(raw==='')continue;const v=hnum(raw);if(v==null||v>lim[k]){$('h_'+k).focus();toast('Valeur invalide : '+HMK[k].n);return}rec[k]=k=='steps'||k=='fl'?Math.round(v):Math.round(v*100)/100}
 close();hsel=date;const any=Object.keys(rec).some(k=>!['id','date','ts','src'].includes(k));
 if(!any){if(old){hdelete(old);toast('Saisie effacée',()=>hput(old))}return}
 hput(rec);toast('Données enregistrées')};
$('hdel').onclick=()=>{const d=hman($('hsdate').value);if(!d)return;close();const rec={...d};for(const k of HF)delete rec[k];
 if(Object.keys(rec).some(k=>!['id','date','ts','src'].includes(k)))hput(rec);else hdelete(d);toast('Saisie effacée',()=>hput(d))};

/* ================= ACCUEIL ================= */
function renderHome(){if(!$('hhello'))return;
 const L=all(),key=mkey(now),m=stats(L,key),td=ymd(now),hr=now.getHours();
 
 $('hdate').textContent=now.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
 const dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),bal=balAt(L,key+'-'+p2(dim)),open=balAt(L,ymd(new Date(now.getFullYear(),now.getMonth(),0)));
 setK('ak1',eur0.format(bal),'',bal<0?'neg':'');setK('ak2',eur0.format(m.spend));$('hmonl').textContent=now.toLocaleDateString('fr-FR',{month:'long'});
 const T=occ(td,td);renderRap();
 {const cumS=[],bv=[];let c=0,rb=open;for(let d=1;d<=now.getDate();d++){c+=m.byDay[d]||0;cumS.push(c);for(const t of L)if(t.date==key+'-'+p2(d))rb+=t.type=='inc'?t.amount:-t.amount;bv.push(rb)}
  minis.mak1={v:bv,c:'#ffffff',n:dim};minis.mak2={v:cumS,c:'#ff453a',n:dim}}
 for(const k of ['mak1','mak2'])drawMini(k);
 // semaine : agenda sur 7 colonnes
 const mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()),w0=ymd(mon),w1=ymd(addD(mon,6)),WO=occ(w0,w1),by={};for(const o of WO)(by[o.d]||(by[o.d]=[])).push(o);
 $('hwkl').textContent='7 prochains jours';
 let h='';for(let i=0;i<7;i++){const d=addD(mon,i),s2=ymd(d),Lw=by[s2]||[],sh=Lw.slice(0,3);
  h+=`<div class="wcol${s2==td?' today':''}${s2<td?' past':''}${Lw.length?'':' empty'}"><button type="button" class="wdh" data-d="${s2}" aria-label="${esc(d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}, ${Lw.length} événement${Lw.length>1?'s':''}"><small>${esc(d.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.',''))}</small><b>${d.getDate()}</b></button><div class="wevs">`+
   sh.map(o=>{const e=o.e,c=(ECAT[e.cat]||ECAT.autre).c;return `<div class="wev" data-eid="${esc(e.id)}" tabindex="0" role="button" aria-label="Modifier ${esc(e.title)}" style="--c:${c}"><small>${e.allDay||!e.start?'Journée':esc(e.start.replace(':','h'))}</small><span>${esc(e.title)}</span></div>`}).join('')+
   (Lw.length>3?`<button type="button" class="wmore" data-d="${s2}">+${Lw.length-3}</button>`:'')+(Lw.length?'':'<i class="wnone"></i>')+'</div></div>'}
 $('hwk').innerHTML=h;
 // finances : donut des dépenses par catégorie
 const dl=dim-now.getDate()+1,pool=budget>0?budget-m.spend:m.left;
 $('hfinl').textContent=now.toLocaleDateString('fr-FR',{month:'long'});
 {const cats=Object.entries(m.byCat).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),top=cats.slice(0,5),rest=cats.slice(5).reduce((a,x)=>a+x[1],0);if(rest>0)top.push(['_autres',rest]);
  const tot=m.spend||0,R=48,gap=top.length>1?1.2:0;let off=0,o=`<circle cx="60" cy="60" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="14"/>`;
  if(tot>0)for(const [c,v] of top){const len=v/tot*100,col=c=='_autres'?'#636366':(COL[c]||CAT[c]?.c||'#8e8e93');
   o+=`<circle cx="60" cy="60" r="${R}" fill="none" stroke="${col}" stroke-width="14" pathLength="100" stroke-dasharray="${Math.max(.3,len-gap).toFixed(2)} ${(100-Math.max(.3,len-gap)).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"/>`;off+=len}
  o+=`<text x="60" y="58" text-anchor="middle" class="dv">${esc(eur0.format(tot))}</text><text x="60" y="75" text-anchor="middle" class="dl">dépensés</text>`;
  $('hdon').innerHTML=o;
  $('hdleg').innerHTML=top.length?top.map(([c,v])=>`<div><i style="background:${c=='_autres'?'#636366':(COL[c]||CAT[c]?.c||'#8e8e93')}"></i><span>${esc(c=='_autres'?'Autres':CAT[c]?.n||c)}</span><b>${Math.round(v/tot*100)} %</b></div>`).join(''):'<div class="none">Aucune dépense</div>'}
 // finances : barres revenus / dépenses / livret
 {const sv=Math.abs(m.save),mx=Math.max(m.inc,m.spend,sv,1),bar=(g,c,n,v,x)=>`<div class="fb" data-lgo="${g}" role="link" tabindex="0" style="--c:${c}"><div class="fbl"><span>${n}</span><b>${v}</b></div><div class="fbt"><i style="width:${x?Math.max(2,x/mx*100):0}%"></i></div></div>`;
  $('hfin').innerHTML=bar('revenus','#30d158','Revenus','+'+eur0.format(m.inc),m.inc)+bar('depenses','#ff453a','Dépenses',(m.spend?'−':'')+eur0.format(m.spend),m.spend)+bar('epargne','#64d2ff',m.save<0?'Retiré du livret':'Livret',eur0.format(sv),sv)+
   `<div class="fdpj" data-lgo="apercu" role="link" tabindex="0"><span>Disponible / jour</span><b>${esc(eur0.format(Math.max(0,pool/dl)))}</b><small>${dl} j restants</small></div>`}
 const lastOps=[...L].sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0)).slice(0,5);
 {const hm=p2(now.getHours())+':'+p2(now.getMinutes()),nx=occ(td,ymd(addD(now,90))).find(o=>o.d>td||o.e.allDay||!o.e.start||(o.e.end||o.e.start)>=hm);
  $('sv1').textContent=eur0.format(bal);$('sv1').className=bal<0?'neg':'';
  $('ss2').textContent=eur0.format(m.spend);$('ss3').textContent=eur0.format(m.inc);$('ss4').textContent=eur0.format(Math.abs(m.save));$('ss5').textContent=String(L.filter(t=>t.date.startsWith(key)).length);
  $('ss6').textContent=T.length?T.length+' évén.':'libre';$('ss8').textContent=String(occ(td,ymd(addD(now,30))).length);
  homeHealth();
  for(const x of document.querySelectorAll('#menu em[data-v]'))x.textContent=$(x.dataset.v).textContent;
  $('sv2').textContent=nx?nx.e.title:'—';$('sv2s').textContent=nx?(nx.d.slice(0,7)==key&&nx.d>ymd(addD(now,1))?pd(nx.d).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'}).replace(/\./g,''):relDay(nx.d))+(nx.e.allDay||!nx.e.start?'':' · '+nx.e.start.replace(':','h')):'rien de prévu'}
 $('hops').innerHTML=lastOps.map(t=>oprow(t,dshort(t.date)+' · '+(CAT[t.cat]?.n||''))).join('')||'<div class="empty">Aucune opération</div>'}
{const act=e=>{const ev=e.target.closest('[data-eid]');if(ev){const x=evs.find(y=>y.id==ev.dataset.eid);if(x)openEv(x);return}const b=e.target.closest('[data-d]');if(!b)return;csel=b.dataset.d;const d=pd(csel);ccur=new Date(d.getFullYear(),d.getMonth(),1);goTab('calendrier')};
 $('hwk').onclick=act;$('hwk').onkeydown=e=>{if((e.key=='Enter'||e.key==' ')&&e.target.closest('.wev')){e.preventDefault();act(e)}}}
function setOpen(g,o){g.classList.toggle('open',!!o);const t=g.querySelector('.stog,.mtog');if(t)t.setAttribute('aria-expanded',!!o)}
function subGo(h){
 if(hubGo(h))return;
 if(h.startsWith('sante')){if(h=='sante-new'){openH(ymd(now));return}hsel=ymd(now);goTab('sante');const id={'sante-act':'h-act','sante-mes':'h-mes','sante-tend':'h-tend','sante-sleep':'h-sleep','sante-mob':'h-mob'}[h];
  if(id)setTimeout(()=>{const c=$(id);if(c)scrollTo({top:c.getBoundingClientRect().top+scrollY-16,behavior:'smooth'})},60);return}
 if(h=='calendrier-new'){openEv(null,ymd(now));return}
 if(h.startsWith('calendrier')){if(h!='calendrier-up'){csel=ymd(now);ccur=new Date(now.getFullYear(),now.getMonth(),1)}goTab('calendrier');
  if(h=='calendrier-up')setTimeout(()=>{const c=$('cup').closest('.pan');if(c)scrollTo({top:c.getBoundingClientRect().top+scrollY-16,behavior:'smooth'})},60);return}
 goTab(h)}
document.querySelector('.snav').addEventListener('click',e=>{const tg=e.target.closest('.stog');
 if(tg){const g=tg.closest('.sgroup');setOpen(g,!g.classList.contains('open'));return}
 const a=e.target.closest('[data-sgo]');if(!a)return;e.preventDefault();subGo(a.dataset.sgo)});
{const fp=document.querySelector('.hfinp'),f=e=>e.target.closest('[data-id]')?null:e.target.closest('[data-lgo]');fp.addEventListener('click',e=>{const r=f(e);if(r)goTab(r.dataset.lgo)});fp.addEventListener('keydown',e=>{const r=f(e);if(r&&r==e.target&&(e.key=='Enter'||e.key==' ')){e.preventDefault();goTab(r.dataset.lgo)}})}
$('hops').onclick=e=>{const r=e.target.closest('[data-id]');if(r)pick(r.dataset.id)};
{const hs=document.querySelector('.hmoney'),f=e=>{const r=e.target.closest('.sbox[data-lgo]');if(r){goTab(r.dataset.lgo);return true}};
 hs.addEventListener('click',f);hs.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&(e.target.matches('.sbox[data-lgo]'))){e.preventDefault();f(e)}})}

document.querySelector('.appbar').addEventListener('click',e=>{const a=e.target.closest('a[data-p]');if(!a)return;e.preventDefault();closeMenu();
 if(a.dataset.p==curPage&&(curPage!='finances'||location.hash=='#apercu')){scrollTo({top:0,behavior:'smooth'});return}
 if(a.dataset.p=='calendrier'){csel=ymd(now);ccur=new Date(now.getFullYear(),now.getMonth(),1)}if(a.dataset.p=='sante')hsel=ymd(now);
 goTab(a.dataset.p=='finances'?'apercu':a.dataset.p)});
if(!location.hash){let t=null;try{t=sessionStorage.getItem('app.route')}catch(e){}if(t&&(TABS.includes(t)||PAGES.includes(t)))try{history.replaceState(null,'','#'+t)}catch(e){}}
lload();eload();hload();rload();setSync(false,'Sur cet appareil');render();route();

(async()=>{try{const use=window.claude?.use;if(!use)return;
 const [d,u]=await Promise.all([use('db'),use('user')]);if(!d||!u)return;
 const id=await u.id();if(!id)return;db=d;uidUser=id;col=db.collection('data/users/'+id+'/lists/tx');
 setSync(false,'Synchronisation…');const timer=setTimeout(()=>setSync(false,'Hors ligne · données de cet appareil'),10000);
 let first=true;
 hcol=db.collection('data/users/'+id+'/lists/hl');let hfirst=true;
 hcol.onSnapshot(async snap=>{if(snap.metadata?.fromCache&&hfirst)return;const remote=snap.docs.map(x=>x.data());
  if(hfirst){hfirst=false;const ids=new Set(remote.map(x=>x.id));const pending=hdays.filter(x=>!ids.has(x.id));hlive=true;
   for(const d of pending){try{await hcol.doc(d.id).set(d);remote.push(d)}catch(x){}}hsave()}
  hdays=remote;renderH()},()=>{});
 hxcol=db.collection('data/users/'+id+'/lists/hx');
 hxcol.onSnapshot(snap=>{if(snap.metadata?.fromCache&&!snap.docs.length)return;if(!snap.docs.length&&hxdocs.length)return;
  hxdocs=snap.docs.map(x=>x.data());hxbuild();hxsave();renderH()},()=>{});
 rcol=db.collection('data/users/'+id+'/lists/rp');let rfirst=true;
 rcol.onSnapshot(async snap=>{if(snap.metadata?.fromCache&&rfirst)return;const remote=snap.docs.map(x=>x.data());
  if(rfirst){rfirst=false;const ids=new Set(remote.map(x=>x.id));const pending=raps.filter(x=>!ids.has(x.id));rlive=true;
   for(const r of pending){try{await rcol.doc(r.id).set(r);remote.push(r)}catch(x){}}rsave()}
  raps=remote;renderRap()},()=>{});
 ecol=db.collection('data/users/'+id+'/lists/ev');let efirst=true;
 ecol.onSnapshot(async snap=>{if(snap.metadata?.fromCache&&efirst)return;const remote=snap.docs.map(x=>x.data());
  if(efirst){efirst=false;const ids=new Set(remote.map(x=>x.id));const pending=evs.filter(x=>!ids.has(x.id));elive=true;
   for(const e of pending){try{await ecol.doc(e.id).set(e);remote.push(e)}catch(x){}}esave()}
  evs=remote;renderEv()},()=>{});
 col.onSnapshot(async snap=>{clearTimeout(timer);if(snap.metadata?.fromCache&&first)return;
  const remote=snap.docs.map(x=>NC(x.data()));
  if(first){first=false;const ids=new Set(remote.map(x=>x.id));const pending=real.filter(x=>!ids.has(x.id));live=true;
   for(const t of pending){try{await col.doc(t.id).set(t);remote.push(t)}catch(e){}}
   try{const s=await db.doc('data/users/'+id+'/settings').get();if(s.exists){const o=s.data();budget=o.budget||0;start=o.start||0;hideDemo=!!o.hideDemo}else if(budget||start||hideDemo)saveSettings()}catch(e){}
   lsave()}
  real=remote;setSync(true,'Synchronisé');render()},
  ()=>{clearTimeout(timer);setSync(false,'Hors ligne · données de cet appareil')});
}catch(e){}})();


const VD={maj:null,suivi:[],actus:[]},VCAT={},JG=[],JSRC={},JCV=new Map(),JL=new Map(),jdesk=null,jro=true;
let vedit=null,vsel=null;
const vnum=s=>{const v=parseFloat(String(s||'').replace(/\s/g,'').replace(',','.'));return isFinite(v)?v:null};
const jh=()=>'',jago=()=>'',jdopen=()=>{},jlaunch=async()=>false,jcovers=async()=>{},jq1=s=>'"'+String(s).replace(/"/g,'')+'"';
const vitems=()=>[],vlast=()=>null,vmoney=()=>'',vshort=()=>'',vopen=()=>{},renderVeille=()=>{};
/* (retiré dans la version publique) */
/* (retiré dans la version publique) */
/* ===== Accueil : résumés Veille / TikTok / Jeux + valeurs du menu de gauche ===== */
const hubPort=o=>{const m=String(o.port||'').match(/^\s*\+\s*([\d\s,.]+)/);return m?vnum(m[1])||0:0};
function hubDeals(){const out=[];
 for(const it of vitems()){const nf=(it.offres||[]).filter(o=>o.etat=='neuf'&&o.prix!=null).map(o=>o.prix+hubPort(o));const ref=vlast(it)??(nf.length?Math.min(...nf):null);if(ref==null)continue;
  let best={it,o:null,tot:ref,ref,g:0};for(const o of it.offres||[]){if(o.prix==null)continue;const tot=o.prix+hubPort(o),g=(ref-tot)/ref;if(g>best.g)best={it,o,tot,ref,g}}
  out.push(best)}
 return out.sort((a,b)=>b.g-a.g)}
function hubR(){
 /* Veille : meilleure offre de chaque composant, classée de la plus intéressante à la moins intéressante */
 if($('hv')&&typeof vitems=='function'){const rows=hubDeals();
  $('hvl').textContent=VD.maj?'prix du '+new Date(VD.maj).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.',''):'';
  $('hv').innerHTML=rows.length?'<div class="hvl">'+rows.map(r=>{const c=VCAT[r.it.cat]||VCAT.gpu,pc=Math.round(r.g*100),good=pc>=10;
   const src=r.o?(r.o.etat=='occasion'?'Occasion':'Neuf')+' · '+r.o.vendeur.split(' · ')[0]:'prix suivi';
   return `<button type="button" class="hvr ${good?'good':'bad'}" data-vid="${esc(r.it.id)}" aria-haspopup="dialog"><i></i><div class="hvt"><b>${esc(c.n)}</b><small>${esc(r.it.nom)} · ${esc(src)}</small></div><div class="hvp"><b>${vmoney(r.tot,r.it.dev)}</b><em>${pc>0?'−'+pc+' % vs neuf':pc<0?'+'+(-pc)+' % vs neuf':'pas de remise'}</em></div></button>`}).join('')+'</div>'
   :'<p class="hempty">Aucun composant suivi.</p>';
  const d=rows[0];if(d){$('sv4').textContent=vmoney(d.tot,d.it.dev);$('sv4s').textContent=(d.o?.etat=='occasion'?'occasion · ':'')+(VCAT[d.it.cat]||{}).n}else{$('sv4').textContent='—';$('sv4s').textContent='rien de suivi'}}
 
 /* Jeux */
 if($('hjx')&&typeof JG!='undefined'){const rec=[...JG].sort((a,b)=>(b.last||0)-(a.last||0))[0];
  $('hjxl').textContent=JG.length?JG.length+' installé'+(JG.length>1?'s':'')+' sur le PC':'sur ton PC';
  if(rec){const played=!!rec.last,top=[...JG].filter(g=>g.min2w>0&&g.key!=rec.key).sort((a,b)=>b.min2w-a.min2w).slice(0,3),info=[jago(rec.last),rec.min?jh(rec.min)+' au total':''].filter(Boolean).join(' · ');
   $('hjx').innerHTML=`<div class="hjtop">${hubCover(rec)}<div><small>${played?'Dernier joué':'Sur ton PC'}</small><h4>${esc(rec.nom)}</h4><p>${esc(info||(JG.length+' jeux installés'))}</p>${jbtn(rec)}</div></div>`
    +(top.length?'<div class="hhl">'+top.map(g=>`<div class="hhr" role="link" tabindex="0" data-hgo="jeux" style="--c:#ff9f0a"><i></i><span>${esc(g.nom)}</span><b>${jh(g.min2w)}<small style="color:#8e8e93;font-weight:500"> / 2 sem.</small></b></div>`).join('')+'</div>':'');
   hubCovLoad(rec);$('sv6').textContent=rec.nom;$('sv6s').textContent=played?jago(rec.last):JG.length+' installés'}
  else{$('hjx').innerHTML=`<p class="hempty">Tes jeux ne sont pas encore reliés. Ouvre le Board <b>en appli sur ton PC</b> pour les lister et les lancer d'ici.</p>`;
   $('sv6').textContent='—';$('sv6s').textContent='à relier'}}
 for(const x of document.querySelectorAll('#menu em[data-v]'))if($(x.dataset.v))x.textContent=$(x.dataset.v).textContent}
/* jaquette du dernier jeu : lue sur le PC, réduite et gardée (appareil + base lists/jx doc 'cover') pour l'avoir partout */
let HUBCOV=null,hubCovAsk=false,hubCovBusy=false;try{HUBCOV=JSON.parse(localStorage.getItem('hub.cover')||'null')}catch(e){}
function hubCover(g){const src=gcv(g)||(HUBCOV&&HUBCOV.key==g.key?HUBCOV.img:''),s=(typeof JSRC!='undefined'&&JSRC[g.src])||null;
 if(src)return `<div class="hjcv"><img alt="" src="${esc(src)}">${s?`<i>${esc(s[0])}</i>`:''}</div>`;
 const ini=String(g.nom||'?').split(/[\s:–-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
 return `<div class="hjcv none"><b>${esc(ini)}</b>${s?`<i>${esc(s[0])}</i>`:''}</div>`}
function hubCovKeep(key,src){const im=new Image();im.onload=()=>{try{const W=240,H=360,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),r=Math.max(W/im.width,H/im.height),w=im.width*r,h=im.height*r;x.drawImage(im,(W-w)/2,(H-h)/2,w,h);
 const img=cv.toDataURL('image/jpeg',.82);HUBCOV={key,img};try{localStorage.setItem('hub.cover',JSON.stringify(HUBCOV))}catch(e){}if(typeof jcol!='undefined'&&jcol)jcol.doc('cover').set({id:'cover',kind:'cover',key,img}).catch(()=>{});hubR()}catch(e){}};im.src=src}
async function hubCovLoad(g){
 if(HUBCOV?.key==g.key&&HUBCOV.img)return;
 const have=JCV.get(g.key);if(have){hubCovKeep(g.key,have);return}
 if(typeof jdesk!='undefined'&&jdesk?.fs&&!hubCovBusy){hubCovBusy=true;try{await jcovers([g])}catch(e){}hubCovBusy=false;if(JCV.get(g.key)){hubCovKeep(g.key,JCV.get(g.key));return}}
 if(!hubCovAsk&&typeof jcol!='undefined'&&jcol){hubCovAsk=true;try{const sn=await jcol.get();const d=sn.docs.map(x=>x.data()).find(x=>x.id=='cover');if(d?.img){HUBCOV={key:d.key,img:d.img};try{localStorage.setItem('hub.cover',JSON.stringify(HUBCOV))}catch(e){}if(d.key==g.key)hubR()}}catch(e){hubCovAsk=false}}}
/* Météo (Nancy) : la mise à jour auto écrit les prévisions heure par heure dans lists/mt doc 'meteo' ; la page affiche l'heure en cours */
let METEO=null;try{METEO=JSON.parse(localStorage.getItem('hub.meteo')||'null')}catch(e){}
const HWMO=c=>c==0?['Ensoleillé','M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4','#ffd60a']
 :c<=2?['Éclaircies','M8 4.5v1.2M3.5 9H4.7M5 6l.9.9M11 6.1A3.5 3.5 0 0 0 4.9 9.6M8 20h9.5a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 8 20z','#ffd60a']
 :c==3?['Couvert','M7 19h10.5a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.6 1.6A3.7 3.7 0 0 0 7 19z','#aeaeb2']
 :c<=48?['Brouillard','M4 9h16M4 13h16M6 17h12M8 5h8','#aeaeb2']
 :c<=67||(c>=80&&c<=82)?['Pluie','M7 15h10.5a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15zM8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5','#64d2ff']
 :c<=77||c==85||c==86?['Neige','M7 15h10.5a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15zM8 19h.01M12 20h.01M16 19h.01','#ffffff']
 :['Orage','M7 14h10.5a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 14zM12 14l-2 4h3l-2 4','#ffd60a'];
function hubMeteo(){const el=$('hmeteo');if(!el)return;const m=METEO,d=new Date(),k=ymd(d)+'T'+String(d.getHours()).padStart(2,'0');
 const i=m?.h?m.h.findIndex(x=>String(x.t).startsWith(k)):-1;if(i<0){el.hidden=true;return}const h=m.h[i];
 const j=m.j?.find(x=>x.d==ymd(d)),[lab,ic,c]=HWMO(h.code),sv=(p,col,cl)=>`<svg class="${cl}" viewBox="0 0 24 24" aria-hidden="true" style="stroke:${col}"><path d="${p}"/></svg>`;
 const nx=m.h.slice(i+1).filter((x,n)=>n%2==1).slice(0,4);el.hidden=false;el.style.setProperty('--mc',c);
 el.innerHTML=`<div class="hmm">${sv(ic,c,'hmi')}<b>${Math.round(h.temp)}°</b><div><span>${lab}</span><small>${j?`${Math.round(j.min)}° / ${Math.round(j.max)}°`:''}${h.ress!=null?` · ressenti ${Math.round(h.ress)}°`:''}</small><small>${esc(m.ville||'')}</small></div></div>`
  +(nx.length?`<div class="hmh">${nx.map(x=>{const[,ii,cc]=HWMO(x.code);return `<div><small>${String(x.t).slice(11,13)} h</small>${sv(ii,cc,'')}<b>${Math.round(x.temp)}°</b></div>`}).join('')}</div>`:'');
 el.title='Prévisions du '+new Date(m.maj).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
(async()=>{try{const use=window.claude?.use;if(!use)return;const[d,u]=await Promise.all([use('db'),use('user')]);if(!d||!u)return;const uid=await u.id();if(!uid)return;
 d.collection('data/users/'+uid+'/lists/mt').onSnapshot(snap=>{const x=snap.docs.map(y=>y.data()).find(y=>y.id=='meteo');if(!x?.h)return;METEO=x;try{localStorage.setItem('hub.meteo',JSON.stringify(x))}catch(e){}hubMeteo()},()=>{})}catch(e){}})();
/* Santé : 7 derniers jours + dernières mesures */
let HSWMOY='';
function hubSante(){const el=$('hsx');if(!el)return;HSRD="";const td=ymd(now),days=[];for(let i=6;i>=0;i--){const d=ymd(addD(now,-i));days.push([d,hv(hday(d),'steps')])}
 const vs=days.map(x=>x[1]).filter(v=>v!=null),mx=Math.max(HMK.steps.goal,...vs,1),moy=vs.length?Math.round(vs.reduce((a,v)=>a+v,0)/vs.length):null;
 const act=[];for(let i=0;i<7;i++){const v=hv(hday(ymd(addD(now,-i))),'act');if(v!=null)act.push(v)}
 const sl=hlast('sleep',td),w=hlast('weight',td),wp=w?hlast('weight',td,w.date):null,sp=hlast('spd',td),fl=hv(hday(td),'fl');
 const ago=d=>d==td?"aujourd'hui":d==ymd(addD(now,-1))?'hier':pd(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.','');
 const t=(k,v,sub)=>`<div style="--c:${HMK[k].c}" data-hs="${k}" role="link" tabindex="0" title="Voir ${esc(HMK[k].n.toLowerCase())}"><span class="ico">${ico(HMK[k].d)}</span><b>${v}</b><small>${esc(sub)}</small></div>`;
 const dlab=d=>d==td?"Aujourd'hui":d==ymd(addD(now,-1))?'Hier':(x=>x.charAt(0).toUpperCase()+x.slice(1))(pd(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'short'}).replace('.',''));
 HSWMOY=`<span>Pas sur 7 jours</span><b>${moy==null?'—':hfmt('steps',moy)}<small> / jour en moy.</small></b>`;
 el.innerHTML=`<div class="hsw"><div class="hswh" aria-live="polite">${HSWMOY}</div><div class="hswb">${days.map(([d,v])=>`<div class="${d==td?'on':''}${v!=null&&v>=HMK.steps.goal?' ok':''}" data-lab="${esc(dlab(d))}" data-d="${d}" data-v="${v==null?'':v}" tabindex="0" aria-label="${esc(dlab(d))} : ${v==null?'aucune donnée':hfmt('steps',v)+' pas'}"><i style="height:${v?Math.max(4,v/mx*100):0}%"></i><small>${pd(d).toLocaleDateString('fr-FR',{weekday:'narrow'})}</small></div>`).join('')}</div></div>`
  +`<div class="hsg">${t('sleep',sl?hfmt('sleep',sl.v):'—',sl?'sommeil · '+ago(sl.date):'sommeil')}${t('weight',w?hfmt('weight',w.v)+' kg':'—',w?(wp?((w.v-wp.v>=0?'+':'')+hfmt('weight',w.v-wp.v)+' kg · '):'')+ago(w.date):'poids')}${t('act',act.length?Math.round(act.reduce((a,v)=>a+v,0)/act.length)+' kcal':'—','énergie / jour (7 j)')}${sp?t('spd',hfmt('spd',sp.v)+' km/h','vitesse de marche'):(()=>{let k=0,n=0;for(let i=0;i<7;i++){const v=hv(hday(ymd(addD(now,-i))),'walk');if(v!=null){k+=v;n++}}return t('walk',n?hfmt('walk',k)+' km':'—','marchés sur 7 j')})()}</div>`
 const rg=$('hrings2');if(rg){rg.dataset.hp='act';rg.setAttribute('role','button');rg.setAttribute('tabindex','0');rg.setAttribute('aria-haspopup','dialog')}
 const vk=['act','steps','walk','weight'];[...($('hsvals')?.children||[])].forEach((x,i)=>{if(vk[i]&&!x.classList.contains('hsempty')){x.dataset.hp=vk[i];x.setAttribute('role','button');x.setAttribute('tabindex','0');x.setAttribute('aria-haspopup','dialog')}})}
function hubPop(btn){const pop=$('hvpop');if(!pop.hidden&&pop.dataset.vid==btn.dataset.vid){hubPopClose();return}
 const it=vitems().find(x=>x.id==btn.dataset.vid);if(!it)return;const c=VCAT[it.cat]||VCAT.gpu,ref=vlast(it);
 const offs=(it.offres||[]).filter(o=>o.prix!=null).map(o=>({o,tot:o.prix+hubPort(o)})).sort((a,b)=>a.tot-b.tot);
 pop.dataset.vid=it.id;pop.style.setProperty('--c',c.c);
 pop.innerHTML=`<div class="hph"><span class="ico">${ico(c.d)}</span><div><b>${esc(it.nom)}</b><small>${esc(c.n)}${ref!=null?' · neuf '+vmoney(ref,it.dev):''}${it.cible!=null?' · cible '+vmoney(it.cible,it.dev):''}</small></div><button type="button" class="hpx" aria-label="Fermer">${ico('M6 6l12 12M18 6 6 18')}</button></div>`
  +(offs.length?offs.map(({o,tot})=>{const g=ref?Math.round((ref-tot)/ref*100):0;
   return `<a class="hpo" ${o.url?`href="${esc(o.url)}" target="_blank" rel="noopener"`:''}><span class="hpe ${o.etat=='occasion'?'occ':''}">${o.etat=='occasion'?'Occasion':'Neuf'}</span><div><b>${esc(o.vendeur||'')}</b><small>${esc(o.titre||'')}${o.port?' · '+esc(o.port):''}</small></div><div class="hpr"><b>${vmoney(tot,it.dev)}</b>${g>0?`<em>−${g} %</em>`:''}</div></a>`}).join(''):'<p class="hempty">Pas encore d\'offre repérée.</p>');
 pop.hidden=false;pop.setAttribute('aria-label',it.nom);
 const r=btn.getBoundingClientRect(),W=Math.min(360,innerWidth-24);pop.style.width=W+'px';
 const left=Math.max(12,Math.min(r.left+r.width/2-W/2,innerWidth-W-12));pop.style.left=left+'px';
 const h=pop.offsetHeight,below=r.bottom+8+h<innerHeight-90;pop.style.top=(below?r.bottom+8:Math.max(12,r.top-8-h))+'px';
 requestAnimationFrame(()=>pop.classList.add('on'));setTimeout(()=>pop.querySelector('.hpx').focus(),30)}
function hubPopClose(){const pop=$('hvpop');if(!pop||pop.hidden)return;pop.classList.remove('on');pop.hidden=true;const b=document.querySelector(`.hvr[data-vid="${CSS.escape(pop.dataset.vid||'')}"]`);pop.dataset.vid='';if(b)b.focus({preventScroll:true})}
function hubScroll(sel){setTimeout(()=>{const c=document.querySelector(sel);if(c&&!c.hidden)scrollTo({top:c.getBoundingClientRect().top+scrollY-16,behavior:'smooth'})},80)}
function hubGo(h){
 const T={'veille-liste':['veille','.vlist'],'veille-acheter':['veille','.vbuy'],'veille-actus':['veille','.vnews'],
  'jeux-reprendre':['jeux','#jhero'],'jeux-lib':['jeux','.jlib']}[h];
 if(T){goTab(T[0]);hubScroll(T[1]);return true}
 if(h=='veille-new'){goTab('veille');setTimeout(()=>$('vaddl').click(),60);return true}
 return false}
{const hr=$('hrow3');
 const act=async e=>{const pl=e.target.closest('a.jplay[data-k]');
  if(pl){if(typeof jdesk=='undefined'||!jdesk?.childProcess||typeof JL=='undefined')return;const l=JL.get(pl.dataset.k);if(!l)return;e.preventDefault();const os=await jdesk.os.platform().catch(()=>'win32');
   const cmd=l.uri?(os=='win32'?`start "" ${jq1(l.uri)}`:(os=='darwin'?'open ':'xdg-open ')+jq1(l.uri)):`start "" ${l.cwd?'/D '+jq1(l.cwd)+' ':''}${jq1(l.exe)}${l.args?' '+l.args:''}`;
   try{await jdesk.childProcess.exec(cmd,{timeout:10000});toast('Lancement…')}catch(x){toast('Le jeu n\'a pas pu être lancé')}return}
  const vb=e.target.closest('.hvr[data-vid]');if(vb){e.stopPropagation();hubPop(vb);return}
  const r=e.target.closest('[data-hgo]');if(!r||r.closest('a[target]'))return;e.preventDefault();
  if(!hubGo(r.dataset.hgo))goTab(r.dataset.hgo)};
 hr.addEventListener('click',act);hr.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches('.hhr')){e.preventDefault();act(e)}})}
{const pop=document.createElement('div');pop.id='hvpop';pop.className='hvpop';pop.hidden=true;pop.setAttribute('role','dialog');document.body.appendChild(pop);
 pop.addEventListener('click',e=>{if(e.target.closest('.hpx'))hubPopClose()});
 document.addEventListener('click',e=>{if(!pop.hidden&&!e.target.closest('#hvpop,.hvr'))hubPopClose()});
 document.addEventListener('keydown',e=>{if(e.key=='Escape')hubPopClose()});
 addEventListener('scroll',()=>hubPopClose(),{passive:true});addEventListener('resize',()=>hubPopClose());addEventListener('hashchange',()=>hubPopClose())}
/* Santé : chaque tuile / graphique de la carte Accueil ouvre le bon endroit de la page Santé */
function hubSanteGo(k){goTab('sante');
 setTimeout(()=>{const vis=id=>{const c=$(id);return c&&!c.hidden};
  if(k=='anneaux'){hubScroll('#h-act');return}
  if(k=='semaine'){hubScroll('#pg-sante .hweek');return}
  if(k=='sleep'&&vis('h-sleep')){$('h-mes')?.querySelector('.htile[data-k="sleep"]')?.click();hubScroll('#h-sleep');return}
  if(k=='weight'&&vis('h-comp')){const b=$('hcseg')?.querySelector('[data-k="weight"]');if(b)b.click();hubScroll('#h-comp');return}
  const tl=$('h-mes')?.querySelector(`.htile[data-k="${k}"]`);if(tl)tl.click();hubScroll('#h-tend')},120)}
/* anneaux + valeurs du haut pour un jour donné (survol / toucher d'une barre) */
let HSRD='';
function hubSRing(day,force){const td=ymd(now),d0=day||td;if(!force&&HSRD==d0)return;HSRD=d0;const d=hday(d0),st=hv(d,'steps'),ac=hv(d,'act'),wk=hv(d,'walk'),g=hgoal(d),w=hlast('weight',d0);
 const rg=$('hrings2'),sv=$('hsvals');if(!rg||!sv)return;
 rg.innerHTML=ringsSVG([(ac||0)/g,(st||0)/HMK.steps.goal,(wk||0)/HMK.walk.goal]);
 const c=(col,n,v,u,k)=>`<div style="--c:${col}" data-hp="${k}" role="button" tabindex="0" aria-haspopup="dialog"><small>${n}</small><b>${v}<span>${u}</span></b></div>`;
 sv.innerHTML=c('#fa114f','Bouger',hfmt('act',ac),'kcal','act')+c('#a6ff00','Pas',hfmt('steps',st),'','steps')+c('#00d7ff','Distance',hfmt('walk',wk),'km','walk')+c('#bf5af2','Poids',w?hfmt('weight',w.v):'—','kg','weight');
 const sl=$('hsl');if(sl)sl.textContent=d0==td?"aujourd'hui":d0==ymd(addD(now,-1))?'hier':pd(d0).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
 rg.closest('.hsmini')?.classList.toggle('hday',d0!=td)}
function hubSDay(bar){hubSRing(bar?bar.dataset.d:null);const h=document.querySelector('#hsx .hswh');if(!h)return;
 for(const b of document.querySelectorAll('#hsx .hswb>div'))b.classList.toggle('hov',b==bar);
 if(!bar){h.innerHTML=HSWMOY;return}const v=bar.dataset.v;
 h.innerHTML=`<span>${esc(bar.dataset.lab)}</span><b>${v===''?'—':hfmt('steps',+v)}<small> pas${v!==''&&+v>=HMK.steps.goal?' · objectif atteint':''}</small></b>`}
let HSPK='';
function hubSPopClose(){const p=$('hspop');if(!p||p.hidden)return;p.classList.remove('on');p.hidden=true;HSPK=''}
function hubSPop(src,k){const p=$('hspop');if(!p.hidden&&HSPK==k){hubSPopClose();return}HSPK=k;
 const m=HMK[k],td=ymd(now),wd=d=>pd(d).toLocaleDateString('fr-FR',{weekday:'narrow'}),dl=d=>d==td?"aujourd'hui":d==ymd(addD(now,-1))?'hier':pd(d).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'');
 const u=k=='steps'?'pas':m.u,X=v=>v==null?'—':hfmt(k,v);let body='';
 if(k=='weight'){const L=[];let b=null;for(let i=0;i<6;i++){const w=hlast('weight',td,b);if(!w)break;L.push(w);b=w.date}
  const w=L[0],dv=L[1]?w.v-L[1].v:null;
  body=w?`<div class="hspb1"><b>${X(w.v)}<small> kg</small></b><span>${dl(w.date)}${dv!=null?` · <em class="${dv<=0?'g':'r'}">${dv>=0?'+':''}${hfmt('weight',dv)} kg</em> depuis ${dl(L[1].date)}`:''}</span></div>`
   +'<div class="hspl">'+L.map((x,i)=>{const d=L[i+1]?x.v-L[i+1].v:null;return `<div><span>${dl(x.date)}</span><b>${X(x.v)} kg</b><em class="${d==null?'':d<=0?'g':'r'}">${d==null?'':(d>=0?'+':'')+hfmt('weight',d)}</em></div>`}).join('')+'</div>'
   :'<p class="hempty">Aucune pesée enregistrée.</p>'}
 else{const days=[];for(let i=6;i>=0;i--){const d=ymd(addD(now,-i));days.push([d,hv(hday(d),k)])}
  const g=k=='act'?hgoal(hday(td)):m.goal,vs=days.map(x=>x[1]).filter(v=>v!=null),mx=Math.max(g||0,...vs,1),tv=days[6][1];
  const moy=vs.length?vs.reduce((a,v)=>a+v,0)/vs.length:null,best=days.filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1])[0],ok=g?vs.filter(v=>v>=g).length:0;
  body=`<div class="hspb1"><b>${X(tv)}<small> ${u}</small></b><span>aujourd'hui${g&&tv!=null?` · ${Math.round(tv/g*100)} % de l'objectif (${hfmt(k,g)} ${u})`:''}</span></div>`
   +`<div class="hspc">${days.map(([d,v])=>`<div class="${d==td?'on':''}${g&&v!=null&&v>=g?' ok':''}"><em>${v==null?'':k=='steps'&&v>=1000?Math.round(v/100)/10+'k':X(v)}</em><i style="height:${v?Math.max(4,v/mx*100):0}%"></i><small>${wd(d)}</small></div>`).join('')}</div>`
   +`<div class="hsps"><div><small>Moyenne 7 j</small><b>${X(moy)}</b></div><div><small>Meilleur jour</small><b>${best?X(best[1]):'—'}</b><span>${best?dl(best[0]):''}</span></div>${g?`<div><small>Objectif atteint</small><b>${ok} / 7</b><span>jours</span></div>`:''}</div>`}
 p.style.setProperty('--c',m.c);
 p.innerHTML=`<div class="hph"><span class="ico">${ico(m.d)}</span><div><b>${esc(k=='act'?'Bouger (énergie active)':m.n)}</b><small>${k=='weight'?'dernières pesées':'7 derniers jours'}</small></div><button type="button" class="hpx" aria-label="Fermer">${ico('M6 6l12 12M18 6 6 18')}</button></div>${body}`
  +`<button type="button" class="hspgo" data-hs="${k}">Tout voir dans Santé ${ico('m9 6 6 6-6 6')}</button>`;
 p.hidden=false;const r=src.getBoundingClientRect(),W=Math.min(340,innerWidth-24);p.style.width=W+'px';
 p.style.left=Math.max(12,Math.min(r.left+r.width/2-W/2,innerWidth-W-12))+'px';
 const h=p.offsetHeight,below=r.bottom+8+h<innerHeight-90;p.style.top=(below?r.bottom+8:Math.max(12,r.top-8-h))+'px';
 p.dataset.y=scrollY;requestAnimationFrame(()=>p.classList.add('on'))}
{const p=document.createElement('div');p.id='hspop';p.className='hvpop hspop';p.hidden=true;p.setAttribute('role','dialog');document.body.appendChild(p);
 p.addEventListener('click',e=>{if(e.target.closest('.hpx')){hubSPopClose();return}const g=e.target.closest('[data-hs]');if(g){const k=g.dataset.hs;hubSPopClose();hubSanteGo(k)}});
 document.addEventListener('click',e=>{if(!p.hidden&&!e.target.closest('#hspop,[data-hp]'))hubSPopClose()});
 document.addEventListener('keydown',e=>{if(e.key=='Escape')hubSPopClose()});
 addEventListener('scroll',()=>{if(Math.abs(scrollY-(+p.dataset.y||0))>60)hubSPopClose()},{passive:true});
 addEventListener('hashchange',hubSPopClose)}
{const hs=$('hsx')?.closest('section');if(hs){
 const go=e=>{const pp=e.target.closest('[data-hp]');if(pp){e.preventDefault();e.stopPropagation();hubSPop(pp,pp.dataset.hp);return}
  const bar=e.target.closest('#hsx .hswb>div');if(bar){e.stopPropagation();hubSDay(bar);return}
  const x=e.target.closest('[data-hs]');if(!x)return;e.preventDefault();e.stopPropagation();hubSanteGo(x.dataset.hs)};
 hs.addEventListener('click',go);document.addEventListener('click',e=>{if(!e.target.closest('#hsx .hswb')&&document.querySelector('#hsx .hswb>.hov'))hubSDay(null)});hs.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches('[data-hs],[data-hp]'))go(e)});
 hs.addEventListener('mouseover',e=>{const bar=e.target.closest('#hsx .hswb>div');if(bar)hubSDay(bar)});
 hs.addEventListener('mouseout',e=>{if(e.target.closest('#hsx .hswb')&&!e.relatedTarget?.closest?.('#hsx .hswb'))hubSDay(null)});
 hs.addEventListener('focusin',e=>{const bar=e.target.closest('#hsx .hswb>div');if(bar)hubSDay(bar)});
 hs.addEventListener('focusout',e=>{if(e.target.closest('#hsx .hswb'))hubSDay(null)})}}
/* Date de l'Accueil : en haut à droite, au-dessus de la recherche (pastille façon icône Calendrier) */
function hubDate(){const ti=$('hhello');if(!ti)return;const top=ti.closest('.htop');if(!top)return;
 let r=top.querySelector('.hrt');if(!r){r=document.createElement('div');r.className='hrt';r.innerHTML='<div class="hdt" id="hdt" role="link" tabindex="0" data-go="calendrier" title="Ouvrir le calendrier"></div>';top.appendChild(r);
  r.firstChild.addEventListener('click',()=>goTab('calendrier'));r.firstChild.addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();goTab('calendrier')}})}
 const osb=top.querySelector(':scope>.osb');if(osb)r.appendChild(osb);
 const d=new Date(),wd=d.toLocaleDateString('fr-FR',{weekday:'long'}),wk=(()=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);return Math.ceil(((t-Date.UTC(t.getUTCFullYear(),0,1))/864e5+1)/7)})();
 $('hdt').innerHTML=`<span class="hdc"><small>${esc(wd.slice(0,3))}</small><b>${d.getDate()}</b></span><span class="hdx"><b>${esc(wd[0].toUpperCase()+wd.slice(1))}</b><small>${esc(d.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}))} · sem. ${wk}</small></span>`}
/* Finances du mois : clic sur le montant = modifier ; clic ailleurs sur la ligne = fiche de l'opération */
function hubTxClose(){const p=$('htxpop');if(!p||p.hidden)return;p.classList.remove('on');p.hidden=true;p.dataset.id=''}
function hubTx(row){const p=$('htxpop'),id=row.dataset.id;if(!p.hidden&&p.dataset.id==id){hubTxClose();return}
 const L=all(),t=L.find(x=>x.id==id);if(!t)return;const c=CAT[t.cat]||{},inc=t.type=='inc',nm=t.label||c.n||t.cat||'?',d=pd(t.date);
 const same=L.filter(x=>x.cat==t.cat&&x.type==t.type&&mkey(pd(x.date))==mkey(d)),tot=same.reduce((a,x)=>a+x.amount,0);
 const ago=Math.round((pd(ymd(now))-d)/864e5),agoT=ago==0?"aujourd'hui":ago==1?'hier':ago>1?'il y a '+ago+' jours':'';
 const ln=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
 p.dataset.id=id;p.style.setProperty('--c',c.c||'#8e8e93');
 p.innerHTML=`<div class="hph"><span class="oav" style="--c:${c.c||'#8e8e93'}">${esc(nm.trim().charAt(0).toUpperCase())}</span><div><b>${esc(nm)}</b><small>${esc(c.n&&c.n!=nm?c.n:(inc?'Revenu':'Dépense'))}</small></div><button type="button" class="hpx" aria-label="Fermer">${ico('M6 6l12 12M18 6 6 18')}</button></div>`
  +`<div class="htxa ${inc?'pos':'out'}">${inc?'+':'−'}${esc(eur.format(t.amount))}<small>${inc?'revenu':'dépense'}</small></div>`
  +`<div class="htxl">${ln('Date',esc(d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+(agoT?`<small>${agoT}</small>`:''))}`
  +ln('Catégorie',`<i style="background:${c.c||'#8e8e93'}"></i>${esc(c.n||t.cat||'—')}`)
  +ln(`${esc(c.n||'Catégorie')} ce mois`,`${esc(eur.format(tot))}<small>${same.length} opération${same.length>1?'s':''}</small>`)
  +(t.note?ln('Note',esc(t.note)):'')
  +(t.src?ln('Source',esc(t.src)):'')
  +(t.ts?ln('Ajoutée le',esc(new Date(t.ts).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}))):'')
  +(id[0]=='d'?ln('Type','<small style="margin:0">exemple de démonstration</small>'):'')+'</div>'
  +`<button type="button" class="hspgo htxe">Modifier l'opération ${ico('m9 6 6 6-6 6')}</button>`;
 p.hidden=false;const r=row.getBoundingClientRect(),W=Math.min(340,innerWidth-24);p.style.width=W+'px';
 p.style.left=Math.max(12,Math.min(r.left+r.width/2-W/2,innerWidth-W-12))+'px';
 const h=p.offsetHeight,below=r.bottom+8+h<innerHeight-90;p.style.top=(below?r.bottom+8:Math.max(12,r.top-8-h))+'px';
 p.dataset.y=scrollY;requestAnimationFrame(()=>p.classList.add('on'))}
{const p=document.createElement('div');p.id='htxpop';p.className='hvpop htxpop';p.hidden=true;p.setAttribute('role','dialog');document.body.appendChild(p);
 p.addEventListener('click',e=>{if(e.target.closest('.hpx')){hubTxClose();return}if(e.target.closest('.htxe')){const id=p.dataset.id;hubTxClose();pick(id)}});
 document.addEventListener('click',e=>{if(!p.hidden&&!e.target.closest('#htxpop,#hops'))hubTxClose()});
 document.addEventListener('keydown',e=>{if(e.key=='Escape')hubTxClose()});
 addEventListener('scroll',()=>{if(Math.abs(scrollY-(+p.dataset.y||0))>60)hubTxClose()},{passive:true});addEventListener('hashchange',hubTxClose);
 const ops=$('hops');if(ops){
  ops.addEventListener('click',e=>{const r=e.target.closest('[data-id]');if(!r)return;e.stopPropagation();
   if(e.target.closest('.opr>b')){hubTxClose();pick(r.dataset.id)}else hubTx(r)},true);
  ops.addEventListener('keydown',e=>{const r=e.target.closest('[data-id]');if(r&&(e.key=='Enter'||e.key==' ')){e.preventDefault();e.stopPropagation();hubTx(r)}},true)}}
var hubok=true;hubDate();setTimeout(hubDate,400);hubR();hubSante();hubMeteo();setInterval(hubMeteo,5*60000);setInterval(()=>{if(curPage=='accueil'){hubR();hubDate()}},60000);


/* Liquid Glass : reflet qui suit la souris */
{const SEL='.sbox[data-lgo],.rt,.rnew,.wev,.wdh,.fb,.fdpj,.fdon,.fsub,.htile,.sl,.ss,.stog,.mtog,.chd.lnk,.ovr.lnk,.tl.go,.evr,.cd:not(.out),.wd,.opr,.ovr[data-id],.menu .mrow,.burger,.btn,.pillbtn,.nav button:not(:disabled),.tabs a,.fab,.chip,.edit';
 const fx=el=>{let f=el.querySelector(':scope>.lqfx');if(!f){f=document.createElement('span');f.className='lqfx';f.setAttribute('aria-hidden','true');el.appendChild(f)}return f};
 const pos=(el,e)=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top,r]};
 document.addEventListener('pointermove',e=>{if(e.pointerType!='mouse')return;const el=e.target.closest(SEL);if(!el)return;
  const[x,y]=pos(el,e);el.style.setProperty('--mx',x+'px');el.style.setProperty('--my',y+'px');fx(el)},{passive:true});
}
(()=>{const Q=s=>document.getElementById(s),p=n=>String(n).padStart(2,'0'),td=()=>ymd(new Date());
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const fmtD=d=>{if(!d)return'';const t=td(),dt=new Date(d+'T12:00');const diff=Math.round((dt-new Date(t+'T12:00'))/864e5);
 return diff==0?"Aujourd'hui":diff==1?'Demain':diff==-1?'Hier':dt.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})};
/* boutons dans chaque en-tête */
const SVGS='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
for(const h of document.querySelectorAll('.htop')){const d=document.createElement('div');d.className='osb';
 d.innerHTML=`<button type="button" class="osbs" aria-label="Rechercher (Ctrl+K)">${SVGS}<span class="osl">Rechercher</span><kbd>Ctrl K</kbd></button>`;
 const c=h.querySelector('.ctrl');c?h.insertBefore(d,c):h.appendChild(d);if(c)d.style.marginLeft='auto',c.style.marginLeft='8px'}
document.addEventListener('click',e=>{if(e.target.closest('.osbs'))openQ()});
/* notifications */
function notifs(){const t=td(),out=[],hm=new Date();const hhmm=p(hm.getHours())+':'+p(hm.getMinutes());
 for(const r of (typeof raps!='undefined'?raps:[])){if(!r||r.done||!r.date||r.date>t)continue;const late=r.date<t||(r.time&&r.time<hhmm);
  out.push({k:'r',o:r,c:late?'#ff453a':'#ff9f0a',ic:'🔔',t:r.title,s:(late?'En retard · ':'')+fmtD(r.date)+(r.time?' · '+r.time.replace(':','h'):''),late})}
 if(typeof occ=='function'){const tm=ymd(new Date(Date.now()+864e5));for(const x of occ(t,tm).sort((a,b)=>(a.d+(a.e.start||'')).localeCompare(b.d+(b.e.start||''))))
  out.push({k:'e',o:x.e,d:x.d,c:'#bf5af2',ic:'📅',t:x.e.title||'Événement',s:fmtD(x.d)+(x.e.allDay||!x.e.start?'':' · '+x.e.start.replace(':','h'))+(x.e.place?' · '+x.e.place:'')})}
 return out}
function tick(){const d=new Date(),s=p(d.getHours())+':'+p(d.getMinutes());let n=0;try{n=notifs().filter(x=>x.k=='r').length}catch(e){}
 for(const b of document.querySelectorAll('.osbc')){b.querySelector('.osclk').textContent=s;let dot=b.querySelector('.osdot');if(n&&!dot){dot=document.createElement('i');dot.className='osdot';b.appendChild(dot)}else if(!n&&dot)dot.remove()}}
/* ouverture / fermeture */
let openP=null,lastF=null;
function show(el){closeP(true);lastF=document.activeElement;if(typeof closeMenu=='function')closeMenu();openP=el;const s=Q('osscrim');s.hidden=false;el.hidden=false;requestAnimationFrame(()=>{s.classList.add('on');el.classList.add('on')})}
function closeP(quick){if(!openP)return;const el=openP,s=Q('osscrim');openP=null;el.classList.remove('on');s.classList.remove('on');
 const f=()=>{if(openP!==el){el.hidden=true;if(!openP)s.hidden=true}};quick?f():setTimeout(f,200);if(!quick&&lastF&&lastF.focus)lastF.focus()}
Q('osscrim').onclick=()=>closeP();
/* ===== recherche ===== */
let items=[],sel=0;
function pages(){const seen=new Set(),out=[];for(const a of document.querySelectorAll('.snav a, .menu a')){const n=(a.querySelector('.sn,b')||a).textContent.trim();if(!n||seen.has(n))continue;seen.add(n);
 const ic=a.querySelector('.ico');out.push({g:'Pages',t:n,s:'Ouvrir',c:ic?getComputedStyle(ic).getPropertyValue('--c'):'',ic:'→',go:()=>a.click()})}return out}
function search(q){const out=[],nq=norm(q).trim();
 const m=q.trim().match(/^([+-])?\s*(\d+(?:[.,]\d{1,2})?)\s*€?\s+(.+)$/);
 if(m){const amt=parseFloat(m[2].replace(',','.')),inc=m[1]=='+',lab=m[3].trim();
  out.push({g:'Ajout rapide',t:(inc?'Ajouter un revenu':'Ajouter une dépense')+' : '+lab,s:eur.format(amt)+' · aujourd\'hui',c:inc?'#30d158':'#ff453a',ic:inc?'＋':'−',
   go:()=>{location.hash=inc?'revenus':'depenses';setTimeout(()=>openSheet({type:inc?'inc':'exp',amount:amt,label:lab.charAt(0).toUpperCase()+lab.slice(1),date:td()}),60)}})}
 const pg=pages();if(!nq){out.push(...pg);return out}
 out.push(...pg.filter(x=>norm(x.t).includes(nq)));
 if(nq.length>=2){
  const tx=(typeof all=='function'?all():[]).filter(t=>norm(t.label+' '+t.cat+' '+(t.note||'')).includes(nq)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  for(const t of tx)out.push({g:'Opérations',t:t.label||t.cat,s:fmtD(t.date)+' · '+t.cat,c:t.type=='inc'?'#30d158':'#ff453a',ic:t.type=='inc'?'↓':'↑',r:(t.type=='inc'?'+':'−')+eur.format(t.amount),
   go:()=>{if(real.includes(t))openSheet(t);else location.hash='operations'}});
  for(const e of (typeof evs!='undefined'?evs:[]).filter(e=>norm(e.title+' '+(e.place||'')+' '+(e.note||'')).includes(nq)).slice(0,5))
   out.push({g:'Événements',t:e.title,s:fmtD(e.date)+(e.place?' · '+e.place:''),c:'#bf5af2',ic:'📅',go:()=>{location.hash='calendrier';setTimeout(()=>openEv(e),60)}});
  for(const r of (typeof raps!='undefined'?raps:[]).filter(r=>norm(r.title+' '+(r.note||'')).includes(nq)).slice(0,5))
   out.push({g:'Rappels',t:r.title,s:r.done?'Fait':(r.date?fmtD(r.date):'Sans date'),c:'#ff9f0a',ic:'🔔',go:()=>openR(r)})}
 return out}
function drawQ(){const q=Q('osqi').value;items=search(q);sel=Math.min(sel,Math.max(0,items.length-1));let g='',h='';
 items.forEach((x,i)=>{if(x.g!=g){g=x.g;h+=`<div class="osg">${esc(g)}</div>`}
  h+=`<div class="osr${i==sel?' sel':''}" role="option" aria-selected="${i==sel}" data-i="${i}"><i style="--c:${esc(x.c||'#0a84ff')}">${esc(x.ic)}</i><div><b>${esc(x.t)}</b><small>${esc(x.s||'')}</small></div>${x.r?`<em>${esc(x.r)}</em>`:''}</div>`});
 Q('osres').innerHTML=h||`<div class="osempty">Rien trouvé pour « ${esc(q)} »</div>`;const s=Q('osres').querySelector('.sel');s&&s.scrollIntoView({block:'nearest'})}
function run(i){const x=items[i];if(!x)return;closeP(true);x.go()}
function openQ(){show(Q('osq'));Q('osqi').value='';sel=0;drawQ();setTimeout(()=>Q('osqi').focus(),30)}
Q('osqi').oninput=()=>{sel=0;drawQ()};
Q('osqi').onkeydown=e=>{if(e.key=='ArrowDown'){sel=Math.min(items.length-1,sel+1);drawQ();e.preventDefault()}else if(e.key=='ArrowUp'){sel=Math.max(0,sel-1);drawQ();e.preventDefault()}else if(e.key=='Enter'){run(sel);e.preventDefault()}};
Q('osres').onclick=e=>{const r=e.target.closest('.osr');r&&run(+r.dataset.i)};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();openP==Q('osq')?closeP():openQ()}
 else if(e.key=='Escape'&&openP){e.stopPropagation();closeP()}},true);
/* ===== centre de contrôle ===== */
let ccm=null;
function drawCC(){const d=new Date(),t=td();if(!ccm)ccm=new Date(d.getFullYear(),d.getMonth(),1);
 const y=ccm.getFullYear(),mo=ccm.getMonth(),first=new Date(y,mo,1),start=new Date(y,mo,1-((first.getDay()+6)%7));
 const a=ymd(start),b=ymd(new Date(start.getFullYear(),start.getMonth(),start.getDate()+41));const has=new Set();try{for(const x of occ(a,b))has.add(x.d)}catch(e){}
 let cal='';for(const j of ['L','M','M','J','V','S','D'])cal+=`<span>${j}</span>`;
 for(let i=0;i<42;i++){const x=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),k=ymd(x);cal+=`<button type="button" data-d="${k}" class="${x.getMonth()!=mo?'o':''}${k==t?' t':''}${has.has(k)?' e':''}" aria-label="${x.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}">${x.getDate()}</button>`}
 const N=notifs();
 const nh=N.length?N.map((n,i)=>`<div class="ccn${n.late?' late':''}" data-n="${i}" role="button" tabindex="0"><i style="--c:${n.c}">${n.ic}</i><div><b>${esc(n.t)}</b><small>${esc(n.s)}</small></div></div>`).join(''):'<div class="ccno">Rien d\'urgent. Profite 😌</div>';
 Q('oscc').innerHTML=`<div class="cct">${p(d.getHours())}:${p(d.getMinutes())}</div><div class="ccd">${d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</div>
 <div class="ccq"><button type="button" data-a="op"><i style="--c:#30d158">€</i>Opération</button><button type="button" data-a="ev"><i style="--c:#ff453a">📅</i>Événement</button><button type="button" data-a="rap"><i style="--c:#ff9f0a">🔔</i>Rappel</button><button type="button" data-a="h"><i style="--c:#ff375f">❤</i>Santé</button></div>
 <div class="ccbox"><div class="cch">Notifications<small>${N.length?N.length+' à voir':''}</small></div>${nh}</div>
 <div class="ccbox"><div class="cch"><span style="text-transform:capitalize">${first.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</span><span><button type="button" class="ccnav" data-m="-1" aria-label="Mois précédent" style="background:none;border:0;color:#fff;font-size:18px;cursor:pointer;padding:0 8px">‹</button><button type="button" class="ccnav" data-m="1" aria-label="Mois suivant" style="background:none;border:0;color:#fff;font-size:18px;cursor:pointer;padding:0 8px">›</button></span></div><div class="ccm">${cal}</div></div>`;
 Q('oscc')._N=N}
function openCC(){ccm=null;drawCC();show(Q('oscc'))}
Q('oscc').onclick=e=>{const nav=e.target.closest('.ccnav');if(nav){ccm=new Date(ccm.getFullYear(),ccm.getMonth()+(+nav.dataset.m),1);drawCC();return}
 const day=e.target.closest('[data-d]');if(day){const k=day.dataset.d;closeP(true);try{csel=k;ccur=new Date(+k.slice(0,4),+k.slice(5,7)-1,1)}catch(_){}location.hash='calendrier';setTimeout(()=>{try{renderCal()}catch(_){}},30);return}
 const n=e.target.closest('[data-n]');if(n){const x=Q('oscc')._N[+n.dataset.n];closeP(true);if(x.k=='r')openR(x.o);else{location.hash='calendrier';setTimeout(()=>openEv(x.o),60)}return}
 const a=e.target.closest('[data-a]');if(a){closeP(true);const k=a.dataset.a;
  if(k=='op'){location.hash='operations';setTimeout(()=>openSheet(null),60)}else if(k=='ev'){location.hash='calendrier';setTimeout(()=>openEv(null,td()),60)}else if(k=='rap')openR(null);else{location.hash='sante';setTimeout(()=>Q('addh').click(),60)}}};
Q('oscc').onkeydown=e=>{if(e.key=='Enter'&&e.target.matches('[data-n]'))e.target.click()};
})();
/* ================= EXPLORATEUR DE FICHIERS =================
   Deux sources, même interface :
   - dans l'appli PC (accès complet) : les vrais dossiers de l'ordinateur, en lecture seule ;
   - ailleurs : un espace local enregistré sur l'appareil (localStorage fx.v1), où l'on peut créer, renommer et supprimer. */
const FXK='fx.v1',FXD={home:'M3.5 11 12 4l8.500 7M5.500 9.600V20h13V9.600M10 20v-5.500h4V20',desk:'M4 5h16v11H4zM9 20h6M12 16v4',doc:'M6 3.500h8.500L18.500 8v12.500H6zM14 3.500V8.500h4.500M9 12.500h6.500M9 16h6.500',down:'M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14',img:'M4 5h16v14H4zM4 16l4.500-4.500 4 4 2.500-2.500 5 5M15.500 9.500h.01',vid:'M4 6h11v12H4zM15 10.500l5-3v9l-5-3',mus:'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',bin:'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',disk:'M4 14.500 6.500 5h11L20 14.500M4 14.500h16V19H4zM16.500 16.800h.01'};
const FXI=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
let fxT=null,fxP='~',fxH=[],fxN=-1,fxSel=null,fxView='g',fxQ='',fxHome='~',fxWin=false,fxBusy=0,fxL=[],fxSide='';
try{fxView=localStorage.getItem('fx.view')=='l'?'l':'g'}catch(e){}
const fxReal=()=>!!(typeof jdesk!='undefined'&&jdesk?.fs?.readdir&&jdesk?.os?.homedir)&&!window.GOS_DEMO;
const fxDirs=()=>['Bureau','Documents','Images','Musique','Téléchargements','Vidéos'].map(n=>({n,d:[],t:Date.now()}));
function fxLoad(){if(fxT)return fxT;try{fxT=JSON.parse(localStorage.getItem(FXK)||'null')}catch(e){}if(!fxT||!Array.isArray(fxT.d))fxT={n:'',d:window.GOS_FX||fxDirs(),bin:[]};fxT.bin=fxT.bin||[];return fxT}
const fxSave=()=>{if(fxCloud())return;try{localStorage.setItem(FXK,JSON.stringify(fxT))}catch(e){toast('Espace plein : enregistrement impossible')}};
/* iNUX : fichiers en ligne (Vercel Blob privé, api/files) — version web seulement */
const fxTok=()=>{try{return localStorage.getItem('gos.tok')||''}catch(e){return ''}};
const fxCloud=()=>typeof GOS_DESK=='undefined'&&!fxReal()&&!!fxTok();
async function fxApi(b,raw){const r=await fetch('/api/files',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+fxTok()},body:JSON.stringify(b)});
 if(raw){if(!r.ok)throw new Error(r.status);return r.blob()}const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:r.status});return j}
const fxB64=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),fxB64d=s=>{try{return decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))}catch(e){return ''}};
async function fxCloudLoad(again){const {items:i0}=await fxApi({op:'list'});
 const DF=['Bureau','Documents','Images','Musique','Téléchargements','Vidéos'];const items=i0.filter(x=>!(DF.some(n=>x.p=='files/'+n+'/')&&!i0.some(y=>y.p!=x.p&&y.p.startsWith(x.p))));
 let init=true;
 if(!again&&!init){const miss=['Bureau','Documents','Images','Musique','Téléchargements','Vidéos'].filter(n=>!items.some(x=>x.p.startsWith('files/'+n+'/')));try{localStorage.setItem('fx.cloud.init','1')}catch(e){}if(miss.length){await Promise.all(miss.map(n=>fxApi({op:'mkdir',p:n}).catch(()=>{})));return fxCloudLoad(1)}}
 const root={n:'',d:[],t:0,bk:'files/'},bin=[],B={};
 const dirOf=(segs,base)=>{let n=base;for(const s of segs){let c=n.d.find(x=>x.n==s&&x.d);if(!c){c={n:s,d:[],t:0,bk:n.bk+s+'/'};n.d.push(c)}n=c}return n};
 for(const it of items){const dir=it.p.endsWith('/');
  if(it.p.startsWith('files/')){const segs=it.p.slice(6).split('/').filter(Boolean);if(!segs.length)continue;
   if(dir){const n=dirOf(segs,root);n.t=Math.max(n.t,it.t)}else dirOf(segs.slice(0,-1),root).d.push({n:segs[segs.length-1],s:it.s,t:it.t,bk:it.p})}
  else if(it.p.startsWith('trash/')){const segs=it.p.slice(6).split('/').filter(Boolean);if(segs.length<2)continue;const id=segs[0]+'/'+segs[1],isDir=segs.length>2||dir;
   let top=B[id];if(!top){const [ts,par]=segs[0].split('__'),pp=fxB64d(par||'');top=B[id]={n:segs[1],t:+ts||it.t,bk:'trash/'+id+(isDir?'/':''),from:'~'+(pp?'/'+pp:'')};if(isDir)top.d=[];else top.s=it.s;bin.push(top)}
   if(segs.length>2){if(dir)dirOf(segs.slice(2),top);else dirOf(segs.slice(2,-1),top).d.push({n:segs[segs.length-1],s:it.s,t:it.t,bk:it.p})}}}
 fxT={n:'',d:root.d,bin,bk:'files/'};return fxT}
async function fxRe(sel){try{await fxCloudLoad(1)}catch(e){toast('Connexion impossible')}await fxGo(fxP,{h:1,sel});fxBin()}
async function fxDl(n){const x=fxL.find(y=>y.n==n);if(!x||!x.o||!x.o.bk||x.dir)return;toast('Téléchargement…');
 try{const b=await fxApi({op:'raw',p:x.o.bk},1),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}catch(e){toast('Téléchargement impossible')}}
function fxProg(n,p,i,t){const f=$('fxfoot');if(!f)return;if(n==null){fxFoot();return}f.innerHTML=`<span>Envoi ${t>1?(i+1)+'/'+t+' · ':''}${esc(n)} · ${Math.round(p||0)} %</span>`}
async function fxUpl(files){if(!fxCloud()||fxP=='~bin')return;const d=fxNode(fxP);if(!d||!d.bk)return;
 if(!window.inuxUpload)await new Promise((ok,ko)=>{const s=document.createElement('script');s.src='/blob-up.js';s.onload=ok;s.onerror=ko;document.head.appendChild(s)}).catch(()=>{});
 if(!window.inuxUpload){toast('Envoi impossible');return}
 const L=[...files],names=d.d.map(x=>({n:x.n}));let done=0,last='';
 for(const [i,f] of L.entries()){const n=fxFree(names,f.name.replace(/[\\/:*?"<>|]/g,'_'));names.push({n});fxProg(n,0,i,L.length);
  try{await window.inuxUpload(d.bk+n,f,{access:'private',handleUploadUrl:'/api/files',headers:{authorization:'Bearer '+fxTok()},contentType:f.type||undefined,multipart:f.size>40e6,onUploadProgress:e=>fxProg(n,e.percentage,i,L.length)});done++;last=n}
  catch(e){toast(`Échec de l'envoi de « ${f.name} »`)}}
 await fxRe(last||undefined);if(done)toast(done>1?done+' fichiers importés':`« ${last} » importé`)}

function fxNode(p){let n=fxLoad();if(p=='~bin')return {n:'Corbeille',d:n.bin};for(const s of p.split('/').slice(1)){n=(n.d||[]).find(x=>x.n==s&&x.d);if(!n)return null}return n}
const fxName=p=>p=='~bin'?'Corbeille':p==fxHome?'Dossier personnel':p.replace(/\/+$/,'').split('/').pop()||p;
const fxJoin=(p,n)=>p.replace(/\/+$/,'')+'/'+n;
const fxUp=p=>{if(p=='~'||p=='~bin')return null;const q=p.replace(/\/+$/,''),i=q.lastIndexOf('/');if(i<0)return null;const u=q.slice(0,i);return /^[A-Za-z]:$/.test(u)?u+'/':u||(q=='/'||q==''?null:'/')};
const fxSize=n=>n.d?n.d.reduce((a,x)=>a+fxSize(x),0):(n.s||0);
const fxO=b=>b==null?'':b<1e3?b+' o':b<1e6?Math.round(b/1e3)+' Ko':b<1e9?(b/1e6).toFixed(b<1e7?1:0).replace('.',',')+' Mo':(b/1e9).toFixed(1).replace('.',',')+' Go';
const fxWhen=t=>t?new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}).replace('.',''):'';
const fxExt=n=>(n.match(/\.([^.]+)$/)||[,''])[1].toLowerCase();
const FXC={img:['#ff375f','png jpg jpeg gif webp bmp svg heic'],vid:['#bf5af2','mp4 mov mkv avi webm'],mus:['#ff9f0a','mp3 wav flac m4a ogg'],txt:['#64d2ff','txt md log json csv ini xml html css js py'],pdf:['#ff453a','pdf'],tab:['#30d158','xlsx xls ods'],dia:['#ff9f0a','pptx ppt odp'],doc:['#0a84ff','docx doc odt'],zip:['#8e8e93','zip rar 7z tar gz iso']};
const fxKind=n=>{const e=fxExt(n);for(const k in FXC)if(FXC[k][1].split(' ').includes(e))return k;return ''};
const fxDirSvg=n=>{const d={Bureau:FXD.desk,Documents:FXD.doc,Images:FXD.img,Musique:FXD.mus,'Téléchargements':FXD.down,'Vidéos':FXD.vid}[n];
 return `<svg viewBox="0 0 88 72" aria-hidden="true"><defs><linearGradient id="fxa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8df0"/><stop offset="1" stop-color="#0b5fc4"/></linearGradient><linearGradient id="fxb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#2d8ef5"/></linearGradient></defs><path d="M6 15a8 8 0 0 1 8-8h17a8 8 0 0 1 5.700 2.400L41 14h33a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="url(#fxa)"/><path d="M6 29a8 8 0 0 1 8-8h60a8 8 0 0 1 8 8v28a9 9 0 0 1-9 9H15a9 9 0 0 1-9-9z" fill="url(#fxb)"/><path d="M14 21.800h60a7.200 7.200 0 0 1 7.200 7.200" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.500"/>${d?`<g transform="translate(31.500 31) scale(1.040)"><path d="${d}" fill="none" stroke="#06346f" stroke-opacity=".62" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`:''}</svg>`};
const fxFileSvg=n=>{const c=FXC[fxKind(n)]?.[0]||'#8e8e93',e=fxExt(n).slice(0,4).toUpperCase();return `<svg viewBox="0 0 88 72" aria-hidden="true"><path d="M24 9a6 6 0 0 1 6-6h20l15 15v45a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z" fill="#f4f1ee"/><path d="M50 3v11a4 4 0 0 0 4 4h11z" fill="#cfc9c4"/><path d="M32 27h25M32 34h25M32 41h15" stroke="#c9c3be" stroke-width="2.600" stroke-linecap="round"/><rect x="30" y="50" width="29" height="13" rx="4" fill="${c}"/><text x="44.500" y="59.800" text-anchor="middle" font-size="9" font-weight="800" font-family="Inter,sans-serif" fill="#fff">${esc(e||'?')}</text></svg>`};
async function fxList(p){if(!fxReal()||p[0]=='~'){const n=fxNode(p);if(!n)throw new Error('introuvable');return n.d.map(x=>({n:x.n,dir:!!x.d,s:fxSize(x),t:x.t,c:x.d?x.d.length:0,img:x.i||'',o:x}))}
 const L=(await jdesk.fs.readdir(p)).filter(e=>!/^(\.|\$|desktop\.ini$|ntuser|thumbs\.db$)/i.test(e.name)).slice(0,600),out=L.map(e=>({n:e.name,dir:!!e.isDirectory,s:null,t:0,c:null,img:''}));
 await Promise.all(out.slice(0,200).map(async x=>{try{const s=await jdesk.fs.stat(fxJoin(p,x.n));if(!x.dir)x.s=s.size;x.t=s.mtimeMs||0}catch(e){}}));return out}
/* navigation */
async function fxGo(p,o={}){const me=++fxBusy;let L;try{L=await fxList(p)}catch(e){toast('Impossible d\'ouvrir ce dossier');return}if(me!=fxBusy)return;
 const back=o.h=='back';if(!o.h&&p!=fxH[fxN]){fxH=fxH.slice(0,fxN+1);fxH.push(p);fxN=fxH.length-1}
 const from=fxP;fxP=p;fxL=L;fxQ='';if($('fxq'))$('fxq').value='';fxSel=o.sel||(back||o.up?fxName(from):null);fxDraw(back||o.up?-18:p==from?0:18)}
const fxBack=()=>{if(fxN>0){fxN--;fxGo(fxH[fxN],{h:'back'})}},fxFwd=()=>{if(fxN<fxH.length-1){fxN++;fxGo(fxH[fxN],{h:'fwd'})}},fxParent=()=>{const u=fxUp(fxP);if(u!=null&&(fxReal()||u[0]=='~'))fxGo(u,{up:1})};
const fxShown=()=>fxL.filter(x=>!fxQ||x.n.toLowerCase().includes(fxQ.toLowerCase())).sort((a,b)=>b.dir-a.dir||a.n.localeCompare(b.n,'fr',{numeric:true}));
function fxCrumbs(){if(fxP=='~bin')return [['Corbeille','~bin']];const h=fxP==fxHome||fxP.startsWith(fxHome+'/'),r=(h?fxP.slice(fxHome.length):fxP).split('/').filter(Boolean);let c=h?fxHome:'';const o=h?[['Dossier personnel',fxHome]]:(fxP[0]=='/'?[['/','/']]:[]);
 for(const s of r){c=c==''&&/^[A-Za-z]:$/.test(s)?s+'/':fxJoin(c||'',s);o.push([s,c])}return o}
function fxDraw(dir=0){if(!$('fxmain'))return;const L=fxShown(),ro=fxReal(),bin=fxP=='~bin';
 $('fxback').disabled=fxN<=0;$('fxfwd').disabled=fxN>=fxH.length-1;const u=fxUp(fxP);$('fxup').disabled=u==null||(!ro&&u[0]!='~');
 const C=fxCrumbs();$('fxpath').innerHTML=C.map(([n,p],i)=>`${i?'<i>›</i>':''}<button type="button" data-p="${esc(p)}"${i==C.length-1?' aria-current="page"':''}>${esc(n)}</button>`).join('');$('fxpath').scrollLeft=1e5;
 for(const b of $('fxside').querySelectorAll('button'))b.dataset.p==fxP?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
 for(const [id,v] of [['fxvg','g'],['fxvl','l']])$(id).setAttribute('aria-pressed',fxView==v);$('fxnew').hidden=ro||bin;if($('fxupl'))$('fxupl').hidden=!fxCloud()||bin;
 $('fxmain').innerHTML=L.length?`<div class="${fxView=='g'?'fxg':'fxl'}${dir?' fxin':''}" style="--fxd:${dir}px" role="listbox" aria-label="Contenu de ${esc(fxName(fxP))}">${L.map(x=>`<div class="fxi" role="option" tabindex="${x.n==fxSel?0:-1}" aria-selected="${x.n==fxSel}" data-n="${esc(x.n)}"><span class="fxt">${x.dir?fxDirSvg(x.n):x.img?`<img alt="" src="${esc(x.img)}">`:fxFileSvg(x.n)}</span><b>${esc(x.n)}</b><small class="d">${fxWhen(x.t)}</small><small>${x.dir?(x.c==null?'':x.c+' élément'+(x.c>1?'s':'')):fxO(x.s)}</small></div>`).join('')}</div>`
  :`<div class="fxempty"><b>${fxQ?'Aucun résultat':bin?'La corbeille est vide':fxCloud()?'Aucun fichier':'Ce dossier est vide'}</b></div>`;
 if(!L.some(x=>x.n==fxSel)){const f=$('fxmain').querySelector('.fxi');if(f)f.tabIndex=0}fxFoot()}
function fxFoot(){const L=fxShown(),x=L.find(y=>y.n==fxSel),ro=fxReal(),bin=fxP=='~bin',tot=L.reduce((a,y)=>a+(y.s||0),0);
 $('fxfoot').innerHTML=x?`<span>${esc(x.n)}${x.dir?'':' · '+fxO(x.s)}${x.t?' · '+fxWhen(x.t):''}</span>${bin?'<button type="button" data-a="rest">Restaurer</button><button type="button" class="r" data-a="kill">Supprimer</button>':`<button type="button" data-a="open">Ouvrir</button>${fxCloud()&&!x.dir?'<button type="button" data-a="dl">Télécharger</button>':''}${ro?'':'<button type="button" data-a="ren">Renommer</button><button type="button" class="r" data-a="del">Supprimer</button>'}`}`:`<span>${L.length} élément${L.length>1?'s':''}${tot?' · '+fxO(tot):''}${ro?' · lecture seule':fxCloud()?' · en ligne':''}</span>`}
function fxPick(n,foc){fxSel=n;for(const e of $('fxmain').querySelectorAll('.fxi')){const on=e.dataset.n==n;e.setAttribute('aria-selected',on);e.tabIndex=on?0:-1;if(on&&foc){e.focus({preventScroll:true});e.scrollIntoView({block:'nearest'})}}fxFoot()}
function fxOpen(n){const x=fxL.find(y=>y.n==n);if(!x||fxP=='~bin')return;x.dir?fxGo(fxJoin(fxP,n)):fxPeek(x)}
/* coup d'œil : image, texte, ou informations */
async function fxPeek(x){const k=fxKind(x.n);let h='';try{if(x.img)h=`<img alt="${esc(x.n)}" src="${esc(x.o?.full||x.img)}">`;else if(k=='txt'&&x.o&&!x.o.bk)h=`<pre>${esc(x.o.k||'')}</pre>`;
  else if(fxCloud()&&x.o&&x.o.bk&&(k=='img'&&x.s<25e6||k=='txt'&&x.s<4e5||k=='pdf'&&x.s<40e6||k=='vid'&&x.s<300e6||k=='mus'&&x.s<80e6)){const b=await fxApi({op:'raw',p:x.o.bk},1);if(k=='txt')h=`<pre>${esc(await b.text())}</pre>`;else{const u=URL.createObjectURL(b);h=k=='img'?`<img alt="${esc(x.n)}" src="${u}">`:k=='pdf'?`<iframe title="${esc(x.n)}" src="${u}"></iframe>`:k=='vid'?`<video controls autoplay playsinline src="${u}"></video>`:`<audio controls autoplay src="${u}"></audio>`}}
  else if(fxReal()&&x.s<12e6&&k=='img'){const e=fxExt(x.n);h=`<img alt="${esc(x.n)}" src="data:image/${e=='jpg'?'jpeg':e=='svg'?'svg+xml':e};base64,${await jdesk.fs.readFile(fxJoin(fxP,x.n),'base64')}">`}
  else if(fxReal()&&x.s<4e5&&k=='txt')h=`<pre>${esc(await jdesk.fs.readFile(fxJoin(fxP,x.n),'utf8'))}</pre>`}catch(e){}
 $('fxv').innerHTML=`<div class="fxvb" role="dialog" aria-modal="true" aria-label="${esc(x.n)}"><div class="fxvh"><b>${esc(x.n)}</b><small>${fxO(x.s)}</small><button type="button" class="fxb" id="fxvx" aria-label="Fermer">${FXI('M6 6l12 12M18 6 6 18')}</button></div><div class="fxvc">${h||'<p>Pas d\'aperçu pour ce type de fichier.</p>'}</div></div>`;$('fxv').hidden=false;$('fxvx').focus()}
function fxPeekX(){if($('fxv').hidden)return;$('fxv').hidden=true;$('fxv').innerHTML='';fxPick(fxSel,true)}
/* modifications (espace local seulement) */
const fxFree=(L,n)=>{if(!L.some(x=>x.n==n))return n;const m=n.match(/^(.*?)(\.[^.]+)?$/);for(let i=2;;i++){const c=m[1]+' '+i+(m[2]||'');if(!L.some(x=>x.n==c))return c}};
function fxNew(){if(fxReal()||fxP=='~bin')return;if(fxCloud()){const d=fxNode(fxP),n=fxFree(d.d,'Nouveau dossier');fxApi({op:'mkdir',p:(d.bk+n).slice(6)}).then(()=>fxRe(n)).then(()=>fxRen(n)).catch(()=>toast('Création impossible'));return}const d=fxNode(fxP).d,n=fxFree(d,'Nouveau dossier');d.push({n,d:[],t:Date.now()});fxSave();fxGo(fxP,{h:1,sel:n}).then(()=>fxRen(n))}
function fxRen(n){if(fxReal()||fxP=='~bin')return;const e=[...$('fxmain').querySelectorAll('.fxi')].find(x=>x.dataset.n==n);if(!e)return;const i=document.createElement('input');i.className='fxren';i.value=n;i.setAttribute('aria-label','Nouveau nom');e.querySelector('b').replaceWith(i);i.focus();const p=n.lastIndexOf('.');i.setSelectionRange(0,p>0&&!fxL.find(x=>x.n==n).dir?p:n.length);let ok=false;
 const end=s=>{if(ok)return;ok=true;const v=i.value.trim().replace(/[\\/:*?"<>|]/g,''),L=fxNode(fxP).d;let r=n;if(s&&v&&v!=n){if(L.some(x=>x.n==v))toast('Ce nom existe déjà');else if(fxCloud()){const x=L.find(x=>x.n==n);fxApi({op:'move',from:x.bk,to:fxNode(fxP).bk+v+(x.d?'/':'')}).then(()=>fxRe(v)).then(()=>fxPick(v,true)).catch(e=>{toast(e.code==409?'Ce nom existe déjà':'Renommage impossible');fxGo(fxP,{h:1,sel:n})});return}else{L.find(x=>x.n==n).n=v;r=v;fxSave()}}fxGo(fxP,{h:1,sel:r}).then(()=>fxPick(r,true))};
 i.onblur=()=>end(true);i.onkeydown=ev=>{ev.stopPropagation();if(ev.key=='Enter')end(true);if(ev.key=='Escape')end(false)};i.onclick=i.ondblclick=ev=>ev.stopPropagation()}
function fxDel(n){if(fxReal())return;if(fxCloud()){const p=fxP,d=fxNode(p),x=d&&d.d.find(y=>y.n==n);if(!x)return;const tk='trash/'+Date.now()+'__'+fxB64(d.bk.slice(6).replace(/\/$/,''))+'/'+n+(x.d?'/':'');fxSel=null;fxApi({op:'move',from:x.bk,to:tk}).then(()=>fxRe()).then(()=>{const b=fxT.bin.find(y=>y.bk==tk);toast(`« ${n} » dans la corbeille`,b?()=>fxRest(b,p):undefined)}).catch(()=>toast('Suppression impossible'));return}const L=fxNode(fxP).d,i=L.findIndex(x=>x.n==n);if(i<0)return;const x=L.splice(i,1)[0],p=fxP;x.from=p;fxT.bin.push(x);fxSave();fxSel=null;fxGo(p,{h:1});fxBin();toast(`« ${n} » dans la corbeille`,()=>fxRest(x,p))}
function fxRest(x,go){if(fxCloud()){const d=fxNode(x.from||'~')||fxNode('~'),nn=fxFree(d.d,x.n);fxApi({op:'move',from:x.bk,to:d.bk+nn+(x.d?'/':'')}).then(()=>fxCloudLoad(1)).then(()=>fxGo(go||fxP,{h:1,sel:nn})).then(fxBin).catch(()=>toast('Restauration impossible'));return}const i=fxT.bin.indexOf(x);if(i<0)return;fxT.bin.splice(i,1);const d=fxNode(x.from||'~')||fxNode('~');x.n=fxFree(d.d,x.n);delete x.from;d.d.push(x);fxSave();fxBin();fxGo(go||fxP,{h:1,sel:x.n})}
const fxBin=()=>{const e=$('fxside')?.querySelector('[data-p="~bin"] em');if(e)e.textContent=fxT?.bin.length||''};
function fxAct(a,n){if(a=='dl')fxDl(n);else if(a=='open')fxOpen(n);else if(a=='ren')fxRen(n);else if(a=='del')fxDel(n);else{const x=fxT.bin.find(y=>y.n==n);if(!x)return;if(a=='rest')fxRest(x,'~bin');else if(a=='kill'&&fxCloud()){fxSel=null;fxApi({op:'del',p:x.bk}).then(()=>fxRe()).then(()=>toast('Supprimé définitivement')).catch(()=>toast('Suppression impossible'))}else if(a=='kill'){fxT.bin.splice(fxT.bin.indexOf(x),1);fxSave();fxBin();fxSel=null;fxGo('~bin',{h:1});toast('Supprimé définitivement')}}}
async function fxSideDraw(){const it=(n,p,d,c,e='')=>`<button type="button" data-p="${esc(p)}" style="--c:${c}">${FXI(FXD[d])}<span>${n}</span><em>${e}</em></button>`;let P=n=>fxJoin(fxHome,n),names={};const real=fxReal();
 if(real){let have=[];try{have=(await jdesk.fs.readdir(fxHome)).filter(e=>e.isDirectory).map(e=>e.name)}catch(e){}for(const [k,v] of [['Bureau',['Desktop','Bureau']],['Documents',['Documents']],['Téléchargements',['Downloads','Téléchargements']],['Images',['Pictures','Images']],['Musique',['Music','Musique']],['Vidéos',['Videos','Vidéos']]])names[k]=v.find(x=>have.includes(x))}
 const row=(n,d,c)=>(real?!names[n]:fxCloud())?'':it(n,P(names[n]||n),d,c);let dr='';if(real){if(fxWin){for(const l of ['C','D','E','F'])if(await jdesk.fs.exists(l+':/').catch(()=>false))dr+=it('Disque '+l,l+':/','disk','#aeaeb2')}else dr=it('Système','/','disk','#aeaeb2')}else dr=it('Corbeille','~bin','bin','#aeaeb2',fxLoad().bin.length||'');
 $('fxside').innerHTML='<h4>Favoris</h4>'+it('Dossier personnel',fxHome,'home','#0a84ff')+row('Bureau','desk','#64d2ff')+row('Documents','doc','#0a84ff')+row('Téléchargements','down','#30d158')+row('Images','img','#ff375f')+row('Musique','mus','#ff9f0a')+row('Vidéos','vid','#bf5af2')+'<h4>Emplacements</h4>'+dr}
let fxInit=false;async function renderFx(){if(!$('fxmain'))return;if(fxReal()&&fxHome=='~'){try{fxHome=String(await jdesk.os.homedir()).replace(/\\/g,'/');fxWin=/^[A-Za-z]:/.test(fxHome);fxInit=false}catch(e){}}if(fxInit)return;fxInit=true;fxH=[];fxN=-1;if(fxCloud()){$('fxmain').innerHTML='<div class="fxempty"><b>Chargement…</b></div>';try{await fxCloudLoad()}catch(e){fxInit=false;$('fxmain').innerHTML='<div class="fxempty"><b>Connexion impossible</b></div>';return}}await fxSideDraw();await fxGo(fxHome)}
{const M=$('fxmain'),W=$('fxw'),it=e=>e.target.closest('.fxi');let tp=0;
 M.onclick=e=>{const x=it(e);if(!x){fxPick(null);return}const n=x.dataset.n;if(tp=='touch'&&!x.querySelector('input')){fxPick(n);fxOpen(n);return}fxPick(n,true)};M.onpointerdown=e=>{tp=e.pointerType};
 M.ondblclick=e=>{const x=it(e);if(x)fxOpen(x.dataset.n)};
 $('fxside').onclick=$('fxpath').onclick=e=>{const b=e.target.closest('[data-p]');if(b&&b.dataset.p!=fxP)fxGo(b.dataset.p)};
 {const nb=$('fxnew'),ub=document.createElement('button'),fi=document.createElement('input');ub.type='button';ub.className=nb.className;ub.id='fxupl';ub.title='Importer des fichiers';ub.setAttribute('aria-label','Importer des fichiers');ub.hidden=true;ub.innerHTML=FXI('M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14');fi.type='file';fi.multiple=true;fi.hidden=true;fi.id='fxfile';nb.after(ub,fi);ub.onclick=()=>fi.click();fi.onchange=()=>{if(fi.files.length)fxUpl(fi.files).finally(()=>{fi.value=''})};
 W.addEventListener('dragover',e=>{if(fxCloud()&&fxP!='~bin'&&[...(e.dataTransfer?.types||[])].includes('Files')){e.preventDefault();W.classList.add('fxdrop')}});W.addEventListener('dragleave',e=>{if(!W.contains(e.relatedTarget))W.classList.remove('fxdrop')});W.addEventListener('drop',e=>{W.classList.remove('fxdrop');if(fxCloud()&&fxP!='~bin'&&e.dataTransfer?.files?.length){e.preventDefault();fxUpl(e.dataTransfer.files)}})}
 $('fxback').onclick=fxBack;$('fxfwd').onclick=fxFwd;$('fxup').onclick=fxParent;$('fxnew').onclick=fxNew;$('fxq').oninput=e=>{fxQ=e.target.value.trim();fxDraw()};
 const v=x=>{fxView=x;try{localStorage.setItem('fx.view',x)}catch(e){}fxDraw()};$('fxvg').onclick=()=>v('g');$('fxvl').onclick=()=>v('l');
 $('fxfoot').onclick=e=>{const b=e.target.closest('[data-a]');if(b&&fxSel)fxAct(b.dataset.a,fxSel)};
 W.onmouseup=e=>{if(e.button==3){e.preventDefault();fxBack()}if(e.button==4){e.preventDefault();fxFwd()}};
 W.onkeydown=e=>{if(e.target.matches('input')){if(e.key=='Escape'){e.target.value='';fxQ='';fxDraw()}return}const L=fxShown(),i=L.findIndex(x=>x.n==fxSel),col=fxView=='l'?1:Math.max(1,getComputedStyle(M.firstElementChild||M).gridTemplateColumns.split(' ').length);
  const mv={ArrowRight:1,ArrowLeft:-1,ArrowDown:col,ArrowUp:-col}[e.key];if(e.altKey&&e.key=='ArrowLeft'||e.key=='Backspace'){e.preventDefault();fxBack()}else if(e.altKey&&e.key=='ArrowRight'){e.preventDefault();fxFwd()}else if(e.altKey&&e.key=='ArrowUp'){e.preventDefault();fxParent()}
  else if(mv&&L.length){e.preventDefault();fxPick(L[Math.max(0,Math.min(L.length-1,i<0?0:i+mv))].n,true)}else if(e.target.closest('.fxi')&&fxSel){if(e.key=='Enter'){e.preventDefault();fxOpen(fxSel)}else if(e.key==' '){e.preventDefault();const x=L[i];if(x&&!x.dir)fxPeek(x)}else if(e.key=='F2')fxRen(fxSel);else if(e.key=='Delete')fxAct(fxP=='~bin'?'kill':'del',fxSel)}};
 $('fxv').onclick=e=>{if(e.target.id=='fxv'||e.target.closest('#fxvx'))fxPeekX()};document.addEventListener('keydown',e=>{if((e.key=='Escape'||e.key==' ')&&!$('fxv').hidden){e.preventDefault();e.stopPropagation();fxPeekX()}},true)}

/* ================= LIGNE DE STATUT + ÉCRAN D'ACCUEIL ================= */
const gWeek=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);return Math.ceil(((t-Date.UTC(t.getUTCFullYear(),0,1))/864e5+1)/7)};
function gTick(){const d=new Date(),h=p2(d.getHours())+':'+p2(d.getMinutes());if($('gck'))$('gck').textContent=d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'')+'  '+h;if(!$('gosl').hidden)gLock();gHead()}
function gHead(){const h=$('hhello');if(!h)return;let l=$('ghl');if(!l){l=document.createElement('p');l.id='ghl';h.after(l)}const d=new Date(),td=ymd(d),hm=p2(d.getHours())+':'+p2(d.getMinutes()),T=occ(td,td),n=T.find(x=>!x.e.allDay&&x.e.start>hm),hr=d.getHours();
 const R=raps.filter(r=>!r.done).length,P=[];
 P.push(n?`Prochain rendez-vous : <b>${esc(n.e.title)}</b> à ${n.e.start.replace(':','h')}`:T.length?`${T.length} rendez-vous aujourd'hui, plus rien d'ici ce soir`:`Rien de prévu aujourd'hui`);
 P.push(R?`<b>${R}</b> rappel${R>1?'s':''} à faire`:'Aucun rappel en attente');
 l.innerHTML=`<span class="obhi">${hr>=18||hr<5?'Bonsoir':'Bonjour'}${(()=>{try{const n=(localStorage.getItem('inux.pub.prenom')||'').trim();return n?' '+esc(n):''}catch(e){return ''}})()}</span><span class="obsum">${P.map(x=>'<span>'+x+'</span>').join('<i>·</i>')}</span><span class="obdt"><button type="button" onclick="location.hash='calendrier'">${d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</button><span>Semaine ${gWeek(d)}</span></span>`}
function gLock(){const d=new Date(),hm=p2(d.getHours())+':'+p2(d.getMinutes()),td=ymd(d);$('glt').textContent=hm;$('gld').textContent=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 {const h=d.getHours();$('glh').textContent=h<5||h>=23?'Bonne nuit':h<12?'Bonjour':h<18?'Bon après‑midi':'Bonsoir'}
 const E=occ(td,ymd(addD(d,7))).filter(x=>x.d>td||x.e.allDay||!x.e.start||x.e.start>hm),n=E[0],today=occ(td,td).length;$('gls').textContent='Semaine '+gWeek(d)+' · '+(today?today+' rendez-vous aujourd\'hui':'rien de prévu aujourd\'hui');
 const W=[],DJ=['DIM','LUN','MAR','MER','JEU','VEN','SAM'];
 const R=raps.filter(r=>!r.done).sort((a,b)=>rkey(a)<rkey(b)?-1:1);
 W.push(['À faire'+(R.length?' · '+R.length:''),'','',R.length?'<ul class="glr">'+R.slice(0,2).map(r=>`<li><button type="button" class="glchk" data-rid="${esc(r.id)}" aria-label="Terminer : ${esc(r.title)}"></button><span>${esc(r.title)}</span>${r.date==td&&r.time?'<i>'+r.time.replace(':','h')+'</i>':r.date&&r.date<td?'<i class="late">en retard</i>':''}</li>`).join('')+'</ul>':'<div class="glr0">Rien à faire</div>','glw-r',`<div class="glri" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="5" cy="7" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="5" cy="17" r="1.6"/><path d="M9 7h10M9 12h10M9 17h10"/></svg></div>`]);
 const H=hday(td),st=hv(H,'steps')||0;W.push(['Activité',hfmt('steps',st)+' pas',hv(H,'walk')!=null?hfmt('walk',H.walk)+' km parcourus':'aujourd\'hui',`<svg class="gr" viewBox="0 0 120 120">${ringsSVG([(hv(H,'act')||0)/hgoal(H),st/HMK.steps.goal,(hv(H,'walk')||0)/HMK.walk.goal])}</svg>`]);
 {const cd=n?new Date(n.d+'T12:00:00'):d,tm=n&&!n.e.allDay&&n.e.start,mn=n&&n.d==td&&tm?(+n.e.start.slice(0,2)-d.getHours())*60+ +n.e.start.slice(3)-d.getMinutes():null;
  W.push(['Calendrier',n?n.e.title:'Rien de prévu',n?(n.d==td?'Aujourd\'hui':relDay(n.d))+(tm?' · '+n.e.start.replace(':','h'):'')+(mn!=null?' · dans '+(mn<60?mn+' min':Math.floor(mn/60)+' h'+(mn%60?' '+p2(mn%60):'')):''):'7 prochains jours',`<div class="glcal" aria-hidden="true"><i>${DJ[cd.getDay()]}</i><b>${cd.getDate()}</b></div>`,'glw-c'])}
 $('glw').innerHTML=W.map(([a,b,c,x,k,g])=>`<div class="glw ${k||''}">${g||''}<em>${a}</em>${b?`<b>${esc(b)}</b>`:''}${c?`<span>${esc(c)}</span>`:''}${x||''}</div>`).join('')}
window.gRapDone=(id,el)=>{const r=raps.find(x=>x.id==id);if(!r||r.done)return;if(el){el.classList.add('on');const li=el.closest('li');if(li)li.classList.add('going')}setTimeout(()=>{rput({...r,done:true,doneAt:Date.now()});toast('Rappel terminé',()=>rput(r));gLock()},450)};
function gOpen(){const g=$('gosl');if(g.hidden||g.classList.contains('out'))return;g.classList.add('out');try{sessionStorage.setItem('gos.in','1')}catch(e){}setTimeout(()=>{g.hidden=true;g.classList.remove('out')},600)}
function gShow(){$('gosl').hidden=false;gLock()}
{const g=$('gosl');let y0=null;g.onclick=gOpen;g.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});g.addEventListener('touchmove',e=>{if(y0!=null&&y0-e.touches[0].clientY>50)gOpen()},{passive:true});g.addEventListener('wheel',gOpen,{passive:true});document.addEventListener('keydown',e=>{if(!g.hidden&&!/^(Shift|Control|Alt|Meta|Tab|F\d+)$/.test(e.key)){e.preventDefault();e.stopPropagation();gOpen()}},true);
 $('gfind').onclick=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}));
 let seen=false;try{seen=sessionStorage.getItem('gos.in')=='1'}catch(e){}if(!seen)setTimeout(gShow,0);setInterval(gTick,10000);setTimeout(gTick,0)}

/* ================= NAVIGATEUR =================
   Onglets, adresse, historique, favoris et pages internes (gourd://) fonctionnent ici.
   Un site externe ne peut pas s'afficher dans cette version web (les sites et l'hébergeur bloquent l'intégration) :
   sa page propose de l'ouvrir à l'extérieur. Le moteur de rendu arrivera avec la version Linux. */
const WBK='web.v1',WBN='gourd://nouvel-onglet',WBF=[['Guide','gourd://guide'],['Wikipédia','https://fr.wikipedia.org/'],['YouTube','https://www.youtube.com/'],['GitHub','https://github.com/'],['OpenStreetMap','https://www.openstreetmap.org/'],['Flathub','https://flathub.org/']];
let W0=null,wbId=1;
const WBG={'':['Guide','Les bases, en quatre pages.',[['Les fichiers','gourd://guide/fichiers','Ouvrir, ranger, retrouver'],['Les raccourcis','gourd://guide/raccourcis','Aller plus vite au clavier'],['La version 0.2','gourd://guide/version','Où en est le système']]],
 fichiers:['Les fichiers','Un clic sélectionne, un double-clic ouvre. Au doigt, un seul appui suffit.',['Le chemin, en haut, est cliquable : reviens directement au dossier voulu.','Un fichier supprimé passe par la corbeille. Tu peux le restaurer.','Une image ou un texte s\'ouvre en aperçu, sans quitter le dossier.']],
 raccourcis:['Les raccourcis','Dans l\'explorateur et le navigateur.',['Ctrl + K : rechercher partout','Alt + ← et Alt + → : page ou dossier précédent, suivant','Espace : aperçu d\'un fichier','F2 : renommer','Suppr : mettre à la corbeille']],
 version:['La version 0.2.3','Alpha 0.2.3, en construction.',['L\'interface tourne aujourd\'hui dans une page web.','Les fichiers sont enregistrés en ligne, et les sites qui l\'acceptent s\'affichent dans le navigateur.','La base Linux est prévue ensuite.','Tout peut encore changer.']]};
function wbLoad(){if(W0)return W0;try{W0=JSON.parse(localStorage.getItem(WBK)||'null')}catch(e){}if(!W0||!Array.isArray(W0.tabs)||!W0.tabs.length)W0={tabs:[{h:[WBN],n:0}],a:0,fav:WBF.map(x=>[...x]),hist:[]};for(const t of W0.tabs)t.id=wbId++;W0.a=Math.min(Math.max(0,W0.a|0),W0.tabs.length-1);return W0}
const wbSave=()=>{try{localStorage.setItem(WBK,JSON.stringify(W0))}catch(e){}},wbT=()=>W0.tabs[W0.a],wbU=t=>t.h[t.n];
const wbHost=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return u}};
const wbQ=u=>{try{return decodeURIComponent(u.split('?q=')[1]||'')}catch(e){return ''}};
const wbTitle=u=>u==WBN?'Nouvel onglet':u=='gourd://favoris'?'Favoris':u=='gourd://historique'?'Historique':u.startsWith('gourd://recherche')?wbQ(u):u.startsWith('gourd://guide')?(WBG[u.slice(14)]||['Page introuvable'])[0]:u.startsWith('gourd://')?'Page introuvable':(W0.fav.find(f=>f[1]==u)||[W0.tt?.[u]||wbHost(u)])[0];
/* ce qu'on tape : une adresse, ou une recherche */
function wbParse(s){s=s.trim();if(!s)return WBN;if(/^gourd:\/\//i.test(s))return s.toLowerCase().replace(/\/+$/,'');if(/^https?:\/\/\S+$/i.test(s)){try{return new URL(s).href}catch(e){}}if(/^(localhost|[^\s/:@]+\.[a-zà-ÿ]{2,})(:\d+)?([/?#]\S*)?$/i.test(s)){try{return new URL('https://'+s).href}catch(e){}}return 'gourd://recherche?q='+encodeURIComponent(s)}
const WBC=['#0a84ff','#30d158','#ff9f0a','#ff375f','#bf5af2','#64d2ff'],wbCol=u=>u.startsWith('gourd://')?'#0a84ff':WBC[[...wbHost(u)].reduce((a,c)=>a+c.charCodeAt(0),0)%6];
const wbIco=u=>`<i class="wbf" style="--c:${wbCol(u)}" aria-hidden="true">${u.startsWith('gourd://')?'<img alt="" src="'+$('glogo').src+'">':esc((W0.fav.find(f=>f[1]==u)||[wbHost(u)])[0][0]?.toUpperCase()||'?')}</i>`;
const wbRow=(u,s)=>`<button type="button" class="wbr" data-u="${esc(u)}">${wbIco(u)}<b>${esc(wbTitle(u))}</b><small>${esc(s||(u.startsWith('gourd://')?u:wbHost(u)))}</small></button>`;
const wbExt=(h,n,c='')=>`<a class="wbx ${c}" href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(n)}${FXI('M8 16 17 7M9.500 7H17v7.500')}</a>`;
function wbPage(u){
 if(u==WBN){const H=[...new Set(W0.hist.map(h=>h[0]))].slice(0,4);return `<div class="wbn"><form class="wbs" id="wbs">${FXI('M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.400 15.400l5 5')}<input id="wbsi" placeholder="Rechercher ou saisir une adresse" aria-label="Rechercher ou saisir une adresse" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></form><div class="wbg">${W0.fav.slice(0,12).map(f=>`<button type="button" data-u="${esc(f[1])}">${wbIco(f[1])}<span>${esc(f[0])}</span></button>`).join('')}</div>${H.length?`<h4>Récents</h4><div class="wbl">${H.map(h=>wbRow(h)).join('')}</div>`:''}</div>`}
 if(u=='gourd://favoris')return `<div class="wba"><h2>Favoris</h2>${W0.fav.length?`<div class="wbl">${W0.fav.map(f=>`<div class="wbrw">${wbRow(f[1])}<button type="button" class="fxb" data-unfav="${esc(f[1])}" aria-label="Retirer ${esc(f[0])} des favoris">${FXI('M6 6l12 12M18 6 6 18')}</button></div>`).join('')}</div>`:'<p>Aucun favori. Utilise l\'étoile de la barre d\'adresse.</p>'}</div>`;
 if(u=='gourd://historique')return `<div class="wba"><h2>Historique</h2>${W0.hist.length?`<div class="wbl">${W0.hist.slice(0,60).map(h=>wbRow(h[0],new Date(h[1]).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))).join('')}</div><button type="button" class="wbx r" id="wbclr">Effacer l'historique</button>`:'<p>Aucune page visitée.</p>'}</div>`;
 if(u.startsWith('gourd://recherche')){const q=wbQ(u),e=encodeURIComponent(q),l=q.toLowerCase(),R=[...new Set([...Object.keys(WBG).filter(k=>JSON.stringify(WBG[k]).toLowerCase().includes(l)).map(k=>'gourd://guide'+(k&&'/'+k)),...W0.fav.filter(f=>(f[0]+f[1]).toLowerCase().includes(l)).map(f=>f[1])])];
  return `<div class="wba"><h2>${esc(q)}</h2><div class="wbe">${wbExt('https://duckduckgo.com/?q='+e,'Chercher sur DuckDuckGo','p')}${wbExt('https://fr.wikipedia.org/w/index.php?search='+e,'Wikipédia')}${wbExt('https://www.youtube.com/results?search_query='+e,'YouTube')}</div>${R.length?`<h4>Dans tes données</h4><div class="wbl">${R.map(x=>wbRow(x)).join('')}</div>`:''}</div>`}
 if(u.startsWith('gourd://guide')){const g=WBG[u.slice(14)];if(g)return `<article class="wba">${u!='gourd://guide'?'<button type="button" class="wbk" data-u="gourd://guide">‹ Guide</button>':''}<h2>${g[0]}</h2><p class="l">${g[1]}</p>${Array.isArray(g[2][0])?`<div class="wbc">${g[2].map(c=>`<button type="button" data-u="${c[1]}"><b>${c[0]}</b><small>${c[2]}</small></button>`).join('')}</div>`:`<ul>${g[2].map(x=>`<li>${x}</li>`).join('')}</ul>`}</article>`}
 if(/^https?:/.test(u)&&typeof GOS_DESK=='undefined')return `<div class="wbfr" data-u="${esc(u)}"><div class="wbo"><p>Chargement de ${esc(wbHost(u))}…</p></div></div>`;
 if(/^https?:/.test(u))return `<div class="wbo">${wbIco(u)}<h2>${esc(wbTitle(u))}</h2><p>${esc(wbHost(u))} s'ouvre en dehors d'iNUX pour l'instant. L'affichage des sites ici arrivera avec la version Linux.</p>${wbExt(u,'Ouvrir '+wbHost(u),'p')}</div>`;
 return `<div class="wbo"><h2>Page introuvable</h2><p>${esc(u)}</p><button type="button" class="wbx p" data-u="${WBN}">Nouvel onglet</button></div>`}
function wbDraw(dir=0){if(!$('wbm')||!W0)return;const t=wbT(),u=wbU(t),fav=W0.fav.some(f=>f[1]==u);
 $('wbt').innerHTML=W0.tabs.map((x,i)=>`<div class="wbtb${i==W0.a?' on':''}" data-i="${i}"><button type="button" role="tab" aria-selected="${i==W0.a}">${wbIco(wbU(x))}<span>${esc(wbTitle(wbU(x)))}</span></button><button type="button" class="x" aria-label="Fermer l'onglet ${esc(wbTitle(wbU(x)))}">${FXI('M7 7l10 10M17 7 7 17')}</button></div>`).join('')+`<button type="button" class="fxb" id="wbadd" aria-label="Nouvel onglet" title="Nouvel onglet">${FXI('M12 5v14M5 12h14')}</button>`;
 $('wbt').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'});
 $('wbb').disabled=t.n<=0;$('wbfw').disabled=t.n>=t.h.length-1;$('wbst').setAttribute('aria-pressed',fav);$('wbst').disabled=u==WBN||u.startsWith('gourd://recherche');
 const i=$('wbi');if(document.activeElement!=i)i.value=u==WBN?'':u.startsWith('gourd://recherche')?wbQ(u):u;
 const m=$('wbm');m.classList.remove('wbon');m.innerHTML=`<div class="${dir?'fxin':''}" style="--fxd:${dir}px">${wbPage(u)}</div>`;m.scrollTop=0;
 for(const [id,x] of [['wbfv','gourd://favoris'],['wbhi','gourd://historique']])$(id).setAttribute('aria-pressed',u==x);wbFr()}
/* iNUX : vrais sites dans le Navigateur (api/frame dit si le site accepte d'être intégré) */
const WFR={};
const wbYT=u=>{try{const x=new URL(u),h=x.hostname.replace(/^(www|m)\./,'');let id='';if(h=='youtu.be')id=x.pathname.slice(1);else if(h=='youtube.com'){if(x.pathname=='/watch')id=x.searchParams.get('v')||'';else{const m=x.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/);if(m)id=m[2]}}return /^[\w-]{6,}$/.test(id)?'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1':''}catch(e){return ''}};
async function wbFr(){const box=$('wbm')?.querySelector('.wbfr');if(!box)return;const u=box.dataset.u;
 let r=WFR[u];const yt=wbYT(u);if(yt)r={ok:true,url:yt,title:'YouTube'};
 if(!r){try{const tk=localStorage.getItem('gos.tok')||'',x=await fetch('/api/frame',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tk},body:JSON.stringify({u})});r=x.ok?await x.json():{ok:false,error:'x'}}catch(e){r={ok:false,error:'x'}}WFR[u]=r}
 if(!box.isConnected||box.dataset.u!=wbU(wbT()))return;
 if(r.title&&!W0.fav.some(f=>f[1]==u)){(W0.tt=W0.tt||{})[u]=r.title.slice(0,80);const k=Object.keys(W0.tt);if(k.length>300)delete W0.tt[k[0]];wbSave();const tb=$('wbt').querySelector('.wbtb.on span');if(tb)tb.textContent=W0.tt[u]}
 const h=esc(wbHost(u));
 if(r.ok){box.innerHTML=`<iframe class="wbif" src="${esc(r.url||u)}" title="${esc(r.title||wbHost(u))}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write" allowfullscreen></iframe>`;$('wbm').classList.add('wbon')}
 else box.innerHTML=`<div class="wbo">${wbIco(u)}<h2>${esc(r.title||wbTitle(u))}</h2><p>${r.error?h+' ne répond pas.':h+' refuse de s\'afficher à l\'intérieur d\'une autre appli. Il s\'ouvre dans sa propre fenêtre.'}</p><button type="button" class="wbx p" data-win="${esc(u)}">Ouvrir dans une fenêtre${FXI('M8 16 17 7M9.500 7H17v7.500')}</button>${wbExt(u,'Ouvrir dans un onglet')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-win]');if(!b)return;e.preventDefault();const w=Math.min(1280,screen.availWidth-80),hh=Math.min(860,screen.availHeight-80);const win=window.open(b.dataset.win,'_blank',`popup,width=${w},height=${hh},left=${(screen.availWidth-w)/2|0},top=${(screen.availHeight-hh)/2|0}`);if(!win)window.open(b.dataset.win,'_blank','noopener')});
function wbGo(u){const t=wbT();document.activeElement?.blur?.();if(u!=wbU(t)){t.h=t.h.slice(0,t.n+1);t.h.push(u);if(t.h.length>60)t.h.shift();t.n=t.h.length-1;if(u!=WBN&&u!='gourd://historique'&&u!='gourd://favoris'){W0.hist.unshift([u,Date.now()]);W0.hist.length=Math.min(W0.hist.length,200)}}wbSave();wbDraw(18)}
const wbStep=d=>{const t=wbT();if(t.h[t.n+d]==null)return;t.n+=d;wbSave();wbDraw(18*d)};
function wbNew(u=WBN){W0.tabs.push({id:wbId++,h:[u],n:0});W0.a=W0.tabs.length-1;wbSave();wbDraw(10);if(matchMedia('(hover:hover)').matches)$('wbsi')?.focus()}
function wbClose(i){W0.tabs.splice(i,1);if(!W0.tabs.length)W0.tabs.push({id:wbId++,h:[WBN],n:0});if(i<W0.a||W0.a>=W0.tabs.length)W0.a=Math.max(0,W0.a-1);wbSave();wbDraw()}
function renderWeb(){if(!W0){wbLoad();wbDraw()}}
{$('wbt').onclick=e=>{if(e.target.closest('#wbadd'))return wbNew();const b=e.target.closest('.wbtb');if(!b)return;const i=+b.dataset.i;if(e.target.closest('.x'))return wbClose(i);if(i!=W0.a){const d=i>W0.a?18:-18;W0.a=i;wbSave();wbDraw(d)}};
 $('wbt').onauxclick=e=>{const b=e.target.closest('.wbtb');if(b&&e.button==1){e.preventDefault();wbClose(+b.dataset.i)}};
 $('wbb').onclick=()=>wbStep(-1);$('wbfw').onclick=()=>wbStep(1);$('wbrl').onclick=()=>wbDraw(1);$('wbfv').onclick=()=>wbGo('gourd://favoris');$('wbhi').onclick=()=>wbGo('gourd://historique');
 $('wbst').onclick=()=>{const u=wbU(wbT()),i=W0.fav.findIndex(f=>f[1]==u);if(i<0){W0.fav.push([wbTitle(u),u]);toast('Ajouté aux favoris')}else{const f=W0.fav.splice(i,1)[0];toast('Retiré des favoris',()=>{W0.fav.splice(i,0,f);wbSave();wbDraw()})}wbSave();wbDraw()};
 const go=v=>{if(v.trim())wbGo(wbParse(v))};$('wbfm').onsubmit=e=>{e.preventDefault();go($('wbi').value)};$('wbi').onfocus=e=>e.target.select();$('wbi').onblur=()=>{const u=wbU(wbT());$('wbi').value=u==WBN?'':u.startsWith('gourd://recherche')?wbQ(u):u};
 $('wbm').addEventListener('submit',e=>{e.preventDefault();go($('wbsi').value)});
 $('wbm').onclick=e=>{const f=e.target.closest('[data-unfav]');if(f){const i=W0.fav.findIndex(x=>x[1]==f.dataset.unfav),o=W0.fav.splice(i,1)[0];wbSave();wbDraw();toast('Retiré des favoris',()=>{W0.fav.splice(i,0,o);wbSave();wbDraw()});return}
  if(e.target.closest('#wbclr')){const o=W0.hist;W0.hist=[];wbSave();wbDraw();toast('Historique effacé',()=>{W0.hist=o;wbSave();wbDraw()});return}const b=e.target.closest('[data-u]');if(b)e.ctrlKey||e.metaKey?wbNew(b.dataset.u):wbGo(b.dataset.u)};
 $('wbw').onmouseup=e=>{if(e.button==3){e.preventDefault();wbStep(-1)}if(e.button==4){e.preventDefault();wbStep(1)}};
 document.addEventListener('keydown',e=>{if(curPage!='navigateur'||!$('gosl').hidden)return;if(e.altKey&&e.key=='ArrowLeft'){e.preventDefault();wbStep(-1)}else if(e.altKey&&e.key=='ArrowRight'){e.preventDefault();wbStep(1)}else if(e.key=='Escape'&&document.activeElement==$('wbi'))$('wbi').blur()})}


let gFly=null;
function gHome(from){gFly?.();const P=$('pg-'+from),H=$('pg-accueil'),B=document.querySelector('.ab-home'),w=P.parentElement;if(!P.animate||!B)return()=>{};
 const red=matchMedia('(prefers-reduced-motion:reduce)').matches,top=scrollY,r0=P.getBoundingClientRect(),b=B.getBoundingClientRect();
 return()=>{const par=w.getBoundingClientRect(),cs=getComputedStyle(w),hgt=Math.max(200,innerHeight-Math.max(r0.top,0));
  if(red){H.animate([{opacity:0},{opacity:1}],{duration:220});return}
  if(cs.position=='static')w.style.position='relative';
  P.hidden=false;P.classList.add('gout');P.style.cssText=`position:absolute;margin:0;z-index:4;pointer-events:none;overflow:hidden;left:${r0.left-par.left-w.clientLeft}px;top:${Math.max(r0.top,0)-par.top-w.clientTop}px;width:${r0.width}px;height:${hgt}px;transform-origin:${b.left+b.width/2-r0.left}px ${b.top+b.height/2-Math.max(r0.top,0)}px`;P.scrollTop=Math.max(0,-r0.top);
  const A=[P.animate([{opacity:1,transform:'none',filter:'blur(0)'},{opacity:.96,transform:'scale(.46)',filter:'blur(.6px)',offset:.62},{opacity:0,transform:'scale(.05)',filter:'blur(7px)'}],{duration:860,easing:'cubic-bezier(.45,.05,.4,1)',fill:'forwards'}),
   B.animate([{transform:'scale(1)'},{transform:'scale(1.16)',offset:.45},{transform:'scale(1)'}],{duration:640,delay:560,easing:'cubic-bezier(.3,1.2,.4,1)'}),
   ...[...H.children].filter(e=>e.offsetHeight).map((e,i)=>e.animate([{opacity:0,transform:'translateY(46px) scale(.975)'},{opacity:1,transform:'none'}],{duration:900,delay:430+Math.min(i,5)*80,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))];
  let net=false;const fin=()=>{if(net)return;net=true;A[0].cancel();P.style.cssText='';P.classList.remove('gout');P.hidden=curPage!=from};
  A[0].onfinish=fin;window.gosA=A;const end=()=>{fin();A.forEach(a=>a.cancel());if(gFly==end)gFly=null};gFly=end;Promise.allSettled(A.map(a=>a.finished)).then(()=>{if(gFly==end)gFly=null})}}
window.gosHome=gHome;window.gosStop=()=>gFly?.();

window.gosFx=1;if(curPage=='fichiers')renderFx();if(curPage=='navigateur')renderWeb();
/* gpop : fiches pop-up (gpop-all.js) */
window.__gb={get db(){return db},get uidUser(){return uidUser},get $(){return $},get pd(){return pd},get ymd(){return ymd},get addD(){return addD},get now(){return now},get occ(){return occ},get evWhen(){return evWhen},get ECAT(){return ECAT},get evs(){return evs},get csel(){return csel},get openEv(){return openEv},get edelete(){return edelete},get eput(){return eput},get toast(){return toast},get eediting(){return eediting},get all(){return all},get real(){return real},get CAT(){return CAT},get mkey(){return mkey},get eur(){return eur},get del(){return del},get put(){return put},get openSheet(){return openSheet},get pick(){return pick},get editing(){return editing},get dshort(){return dshort},get JG(){return JG},get JSRC(){return JSRC},get JCV(){return JCV},get jdesk(){return jdesk},get JL(){return JL},get jro(){return jro},get jh(){return jh},get jago(){return jago},get jdopen(){return jdopen},get jlaunch(){return jlaunch},get vitems(){return vitems},get VCAT(){return VCAT},get vlast(){return vlast},get vmoney(){return vmoney},get vshort(){return vshort},get vedit(){return vedit},get vopen(){return vopen},get vsel(){return vsel},get renderVeille(){return renderVeille},get HM(){return HM},get hval(){return hval},get hfmt(){return hfmt},get hunit(){return hunit},get hsel(){return hsel},get openH(){return openH},get raps(){return raps},get rdelete(){return rdelete},get rput(){return rput},get openR(){return openR},get rediting(){return rediting},get hubTxClose(){return hubTxClose},set vedit(v){vedit=v},set vsel(v){vsel=v}};window.gpopInit&&gpopInit(window.__gb);
}

(()=>{for(const pg of document.querySelectorAll('.page:not(#pg-accueil)')){const h=pg.querySelector('.hd h1');if(!h)continue;
 const box=h.parentElement,ttl=box.parentElement,id=pg.id.slice(3),src=document.querySelector(`.appbar a[data-p="${id}"] svg`);
 if(src&&!ttl.querySelector('.pgico')){const t=document.createElement('span');t.className='pgico';t.setAttribute('aria-hidden','true');t.appendChild(src.cloneNode(true));ttl.insertBefore(t,box)}
 if((id=='finances'||id=='calendrier')&&!box.querySelector('.pgt')){const e=box.querySelector('.eyebrow'),t=document.createElement('h1');t.className='pgt';t.textContent=id=='finances'?'Finances':'Calendrier';h.after(t);h.classList.add('pgm');
  e&&e.removeAttribute('data-pn')}}})();

(()=>{const bar=document.querySelector('.appbar');if(!bar)return;const mq=matchMedia('(max-width:700px)');let t=0;
 const wake=()=>{bar.classList.remove('ab-idle');clearTimeout(t);if(mq.matches)t=setTimeout(()=>{if(!bar.contains(document.activeElement))bar.classList.add('ab-idle')},1500)};
 for(const ev of ['touchstart','touchmove','scroll','pointerdown','pointermove','wheel','keydown'])addEventListener(ev,wake,{passive:true,capture:true});
 mq.addEventListener?.('change',wake);wake()})();

/* pastille de sélection qui glisse dans la capsule de la barre */
(()=>{const mid=document.querySelector('.lg27 .ab-mid');if(!mid)return;const ind=mid.querySelector('.ab-ind');
 const place=()=>{const a=mid.querySelector('a[aria-current=page]');if(!a||!a.offsetWidth){ind.classList.remove('on');return}
  ind.style.width=a.offsetWidth+'px';ind.style.height=a.offsetHeight+'px';ind.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;ind.classList.add('on')};
 new MutationObserver(place).observe(mid,{subtree:true,attributes:true,attributeFilter:['aria-current']});
 addEventListener('resize',place);requestAnimationFrame(place);setTimeout(place,300)})();
