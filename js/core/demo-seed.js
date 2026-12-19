/* iNUX version publique (A4 bloc 2, 17/12/2026) : données d'EXEMPLE pour Calendrier, Tâches et Notes.
   Personnage fictif, dates calculées par rapport à aujourd'hui. Chaque exemple porte demo:1.
   Semé UNE seule fois (clé inux.pub.demo), seulement si les 4 collections sont vides.
   Le bouton « Effacer les exemples » passe par la base (window.claude.use('db')) : les pages se mettent à jour toutes seules. */
(function(){
var FLAG='inux.pub.demo',PRE='inux.pub:',C=['lists/ev','lists/rp','lists/nt','lists/hl'];
function p2(n){return String(n).padStart(2,'0')}
function ymd(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function jour(n){var d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return ymd(d)}
function lire(c){try{var o=JSON.parse(localStorage.getItem(PRE+c)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}}
var ls=null;try{ls=window.localStorage;ls.getItem(FLAG)}catch(e){return}
function graine(){
  var t=Date.now(),ev={},rp={},nt={},hl={};
  function E(i,o){o.id='dm-e'+i;o.demo=1;o.ts=t;o.place=o.place||'';o.note=o.note||'';o.repeat=o.repeat||'none';o.end=o.end||'';ev[o.id]=o}
  function R(i,o){o.id='dm-r'+i;o.demo=1;o.ts=t-i;o.time=o.time||'';o.note=o.note||'';o.flag=!!o.flag;o.done=!!o.done;rp[o.id]=o}
  function N(i,o){o.id='dm-n'+i;o.demo=1;o.ts=t-i*3600000;o.up=o.ts;o.pin=!!o.pin;nt[o.id]=o}
  /* Calendrier : un mois d'une vie ordinaire */
  E(1,{title:'Cours de maths',date:jour(0),allDay:false,start:'09:00',end:'10:30',place:'Salle B12',cat:'cours',repeat:'week'});
  E(2,{title:'Footing avec Sam',date:jour(0),allDay:false,start:'18:30',end:'19:30',cat:'sport'});
  E(3,{title:'Rendez-vous dentiste',date:jour(2),allDay:false,start:'14:15',end:'15:00',place:'Cabinet du Dr Martin',cat:'sante',note:'Apporter la carte vitale.'});
  E(4,{title:'Rendre le dossier de stage',date:jour(4),allDay:true,start:'',cat:'travail'});
  E(5,{title:'Dîner chez Mamie',date:jour(6),allDay:false,start:'19:30',end:'22:00',cat:'famille'});
  E(6,{title:'Ciné avec Inès',date:jour(9),allDay:false,start:'20:45',end:'23:00',place:'Cinéma Le Rex',cat:'sorties'});
  E(7,{title:'Anniversaire de Camille',date:jour(12),allDay:true,start:'',cat:'anniv',repeat:'year'});
  E(8,{title:'Match de basket',date:jour(-3),allDay:false,start:'16:00',end:'18:00',cat:'sport'});
  E(9,{title:'Réunion de groupe (projet)',date:jour(1),allDay:false,start:'11:00',end:'12:00',cat:'travail',place:'En visio'});
  /* Tâches */
  R(1,{title:'Rendre le dossier de stage',date:jour(4),flag:true,note:'Relire la conclusion avant.'});
  R(2,{title:'Acheter du lait et des pâtes',date:jour(0)});
  R(3,{title:'Réviser le chapitre 4',date:jour(0),time:'17:00'});
  R(4,{title:'Appeler le dentiste pour confirmer',date:jour(1),flag:true});
  R(5,{title:'Préparer le cadeau de Camille',date:jour(10)});
  R(6,{title:'Ranger le bureau',date:''});
  R(7,{title:'Envoyer le devis',date:jour(-2),done:true,doneAt:t-86400000});
  /* Notes (la plus récente en haut) */
  N(1,{pin:true,body:"Bienvenue dans iNUX\nCes notes, ces tâches et ces rendez-vous sont des EXEMPLES. Modifie-les, supprime-les, ou efface-les tous avec le bouton « Effacer les exemples ».\nTes données restent dans ton navigateur : rien n'est envoyé nulle part. Vider les données du navigateur les supprime."});
  N(2,{body:"Idées de cadeaux pour Camille\n- un carnet de croquis\n- le casque qu'elle a vu en vitrine\n- une place de concert"});
  N(3,{body:"Liste de courses\nlait, pâtes, citrons, pain, yaourts, café"});
  N(4,{body:"Recette : pâtes au citron\nCuire les pâtes. Faire fondre du beurre, ajouter le jus et le zeste d'un citron, du parmesan, du poivre. Mélanger hors du feu."});
  /* Santé : 45 jours, valeurs vraisemblables, pseudo-aléatoire fixe (mêmes courbes chez tout le monde) */
  var a=11;function r(){a=(a*9301+49297)%233280;return a/233280}
  for(var i=44;i>=0;i--){var d=jour(-i),pas=Math.round(3500+r()*9500+(i%7==5?2500:0)),poids=Math.round((72.4-i*0.012+(r()-.5)*.5)*10)/10;
    var o={id:d,date:d,steps:pas,walk:Math.round(pas*0.00074*10)/10,act:Math.round(pas*0.045+r()*60),fl:Math.round(2+r()*11),sleep:Math.round((5.6+r()*2.8)*10)/10,weight:poids,spd:Math.round((4.7+r()*1)*10)/10,aud:Math.round(58+r()*22)};
    if(i==0){o.steps=Math.round(o.steps*0.55);o.walk=Math.round(o.steps*0.00074*10)/10;o.act=Math.round(o.steps*0.045)}
    o.demo=1;o.ts=t-i*1000;hl[d]=o}
  Object.keys(ev).concat(Object.keys(rp),Object.keys(nt)).forEach(function(k){var x=ev[k]||rp[k]||nt[k];x.dts=x.ts;if(x.up!=null)x.dup=x.up});
  Object.keys(hl).forEach(function(k){hl[k].dts=hl[k].ts});
  return{'lists/ev':ev,'lists/rp':rp,'lists/nt':nt,'lists/hl':hl}
}
/* semis : une seule fois, seulement si l'utilisateur n'a encore rien */
try{
  if(!ls.getItem(FLAG)){
    var vide=C.every(function(c){return !Object.keys(lire(c)).length});
    if(vide){var g=graine();C.forEach(function(c){ls.setItem(PRE+c,JSON.stringify(g[c]))})}
    ls.setItem(FLAG,'1')
  }
}catch(e){}
/* bouton « Effacer les exemples » (pages Calendrier, Tâches, Notes) */
/* un exemple que l'utilisateur a modifié (ts ou up changés) n'est plus un exemple : il reste */
function intact(x){return !!x&&x.demo&&(x.dts==null||x.ts===x.dts)&&(x.dup==null||x.up===x.dup)}
function nbDemo(){var n=0;C.forEach(function(c){var d=lire(c);Object.keys(d).forEach(function(k){if(intact(d[k]))n++})});return n}
var barre=null,bEx=null;
function maj(){
  if(!barre)return;
  var h=(location.hash||'').replace('#',''),v=document.getElementById('gosl');
  barre.hidden=!!(v&&!v.hidden);            /* rien sur l'écran verrouillé */
  var ex=['calendrier','taches','notes','sante'].indexOf(h)>=0&&nbDemo()>0;
  bEx.hidden=!ex
}
function effacer(){
  window.claude.use('db').then(function(db){
    var pr=[];C.forEach(function(c){var d=lire(c);Object.keys(d).forEach(function(k){if(intact(d[k]))pr.push(db.doc(c+'/'+k).delete())})});
    return Promise.all(pr)
  }).then(function(){maj();try{window.dispatchEvent(new Event('gos:data'))}catch(e){}}).catch(function(){})
}
function monte(){
  var s=document.createElement('style');
  s.textContent='#inuxbar{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 8px);z-index:60;display:flex;align-items:center;gap:8px;padding:6px;border-radius:20px;background:rgba(40,40,44,.6);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);border:1px solid rgba(255,255,255,.1);color:#c7c7cc;font:13px/1.2 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif}#inuxbar[hidden]{display:none}#inuxbar span{padding-left:8px}#inuxbar button{border:0;border-radius:14px;padding:6px 12px;background:rgba(255,255,255,.12);color:#fff;font:600 13px/1 inherit;cursor:pointer}#inuxbar button:hover{background:rgba(255,255,255,.22)}#inuxbar [hidden]{display:none}';
  document.head.appendChild(s);
  barre=document.createElement('div');barre.id='inuxbar';barre.hidden=true;
  barre.innerHTML='<span id="inuxex">Données d\u2019exemple</span><button type="button" id="inuxef">Effacer les exemples</button><button type="button" id="inuxmd">Mes données</button>';
  var sp=barre.querySelector('#inuxex'),bf=barre.querySelector('#inuxef');
  bEx={get hidden(){return sp.hidden},set hidden(v){sp.hidden=v;bf.hidden=v}};
  bf.onclick=effacer;
  barre.querySelector('#inuxmd').onclick=function(){if(window.inuxDonnees)window.inuxDonnees.ouvre()};
  document.body.appendChild(barre);
  setInterval(maj,700);window.addEventListener('hashchange',maj);window.addEventListener('gos:data',maj);maj()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',monte);else monte();
})();
