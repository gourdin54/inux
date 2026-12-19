/* iNUX version publique (A4 bloc 3, 17/12/2026) : « Mes données » = exporter, importer, tout effacer.
   Les données vivent dans le navigateur (localStorage, clés inux.pub:<collection>) ; ce fichier ne contacte aucun serveur.
   Import = fichier JSON {app:'iNUX', version:1, collections:{ 'lists/nt':{id:{...}} }} ; tout passe par la base (db) pour que les pages se mettent à jour. */
(function(){
var PRE='inux.pub:',MAX=4*1024*1024;
var NOMS={'lists/ev':['événement','événements'],'lists/rp':['tâche','tâches'],'lists/nt':['note','notes'],'lists/hl':['jour de santé','jours de santé'],'lists/hx':['mois de santé importé','mois de santé importés'],'lists/hb':['habitude','habitudes'],'lists/hw':['suivi','suivis'],'':['réglage','réglages']};
function lire(c){try{var o=JSON.parse(localStorage.getItem(PRE+c)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return{}}}
function noms(){var o=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(PRE)===0)o.push(k.slice(PRE.length))}return o}
function tout(){var o={};noms().forEach(function(c){var d=lire(c);if(Object.keys(d).length)o[c]=d});return o}
function compte(cols){var n=0;Object.keys(cols).forEach(function(c){n+=Object.keys(cols[c]).length});return n}
function p2(n){return String(n).padStart(2,'0')}
/* ---- export ---- */
function exporter(){
  var cols=tout(),d=new Date();
  var blob=new Blob([JSON.stringify({app:'iNUX',version:1,exporte:d.toISOString(),collections:cols},null,1)],{type:'application/json'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='inux-donnees-'+d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'.json';
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);
  return compte(cols)
}
/* ---- validation d'un fichier importé (contenu NON fiable) ---- */
var INTERDIT={'__proto__':1,'constructor':1,'prototype':1};
function valider(txt){
  if(txt.length>MAX)throw new Error('Fichier trop gros (4 Mo maximum).');
  var j;try{j=JSON.parse(txt)}catch(e){throw new Error('Ce fichier n\u2019est pas un JSON valide.')}
  if(!j||j.app!=='iNUX'||j.version!==1||!j.collections||typeof j.collections!=='object'||Array.isArray(j.collections))throw new Error('Ce n\u2019est pas un export iNUX.');
  var out={};
  Object.keys(j.collections).forEach(function(c){
    if(!/^(lists\/[a-z]{2}|)$/.test(c)||INTERDIT[c])return;                 /* seules les collections connues de l'app */
    var src=j.collections[c];if(!src||typeof src!=='object'||Array.isArray(src))return;
    var dst={};
    Object.keys(src).forEach(function(id){var v=src[id];
      if(INTERDIT[id]||id.length>80||!v||typeof v!=='object'||Array.isArray(v))return;
      dst[id]=v});
    if(Object.keys(dst).length)out[c]=dst});
  if(!compte(out))throw new Error('Aucune donnée utilisable dans ce fichier.');
  return out
}
/* ---- écritures par la base : les pages se mettent à jour toutes seules ---- */
function ecrire(cols,remplacer){
  return window.claude.use('db').then(function(db){
    var pr=[];
    if(remplacer){noms().forEach(function(c){var d=lire(c);Object.keys(d).forEach(function(id){if(!(cols[c]&&id in cols[c]))pr.push(db.doc(c+'/'+id).delete())})})}
    Object.keys(cols).forEach(function(c){Object.keys(cols[c]).forEach(function(id){pr.push(db.doc(c+'/'+id).set(cols[c][id]))})});
    return Promise.all(pr)})
}
function toutEffacer(){
  return window.claude.use('db').then(function(db){var pr=[];noms().forEach(function(c){Object.keys(lire(c)).forEach(function(id){pr.push(db.doc(c+'/'+id).delete())})});return Promise.all(pr)})
}
/* ---- fenêtre ---- */
var fen=null,corps=null,pend=null;
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function resume(cols){var o=[];Object.keys(cols).forEach(function(c){var n=Object.keys(cols[c]).length,m=NOMS[c]||['élément','éléments'];o.push(n+' '+(n>1?m[1]:m[0]))});return o.join(', ')}
function vue(){
  var cols=tout(),n=compte(cols);pend=null;
  var pn='';try{pn=localStorage.getItem('inux.pub.prenom')||''}catch(e){}
  corps.innerHTML='<h2>Mes données</h2>'
  +'<p>Ton prénom (facultatif, pour le « Bonjour » de l\u2019Accueil) :</p><div class="ib" style="margin-bottom:14px"><input id="idpn" type="text" maxlength="30" autocomplete="off" placeholder="Prénom" value="'+esc(pn)+'" style="flex:1;min-width:0;padding:9px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:inherit;font:inherit"><button type="button" id="idpb">Enregistrer</button></div>'
  +'<p>Tout reste dans <b>ce navigateur</b> : rien n\u2019est envoyé sur Internet. Si tu vides les données du navigateur, elles disparaissent. Exporte régulièrement un fichier pour avoir une copie.</p>'
  +'<p class="nm">'+(n?esc(resume(cols)):'Aucune donnée pour le moment.')+'</p>'
  +'<div class="ib"><button type="button" id="idex"'+(n?'':' disabled')+'>Exporter un fichier</button><button type="button" id="idim">Importer un fichier</button><input type="file" id="idfi" accept=".json,application/json" hidden></div>'
  +'<div class="ib dg"><button type="button" id="idtt"'+(n?'':' disabled')+'>Tout effacer</button><button type="button" id="idfm">Fermer</button></div><p class="er" id="iderr" role="status"></p>';
  var $=function(i){return corps.querySelector('#'+i)},er=$('iderr');
  $('idpb').onclick=function(){var v=$('idpn').value.trim().slice(0,30);try{if(v)localStorage.setItem('inux.pub.prenom',v);else localStorage.removeItem('inux.pub.prenom')}catch(e){}
    try{window.dispatchEvent(new Event('gos:data'))}catch(e){}er.className='er ok';er.textContent=v?'Bonjour '+v+' !':'Prénom retiré.'};
  $('idex').onclick=function(){var k=exporter();er.className='er ok';er.textContent='Fichier enregistré ('+k+' éléments).'};
  $('idim').onclick=function(){$('idfi').value='';$('idfi').click()};
  $('idfm').onclick=ferme;
  $('idfi').onchange=function(){var f=this.files&&this.files[0];if(!f)return;
    if(f.size>MAX){er.className='er';er.textContent='Fichier trop gros (4 Mo maximum).';return}
    var r=new FileReader();r.onload=function(){try{pend=valider(String(r.result));choix()}catch(e){er.className='er';er.textContent=e.message}};
    r.onerror=function(){er.className='er';er.textContent='Lecture du fichier impossible.'};r.readAsText(f)};
  $('idtt').onclick=function(){
    corps.innerHTML='<h2>Tout effacer ?</h2><p>Tous tes événements, tâches, notes et données de santé seront supprimés de ce navigateur. Pense à exporter d\u2019abord.</p><div class="ib dg"><button type="button" id="idoui">Oui, tout effacer</button><button type="button" id="idnon">Annuler</button></div>';
    corps.querySelector('#idnon').onclick=vue;
    corps.querySelector('#idoui').onclick=function(){toutEffacer().then(vue).catch(vue)}}
}
function choix(){
  var cols=pend;
  corps.innerHTML='<h2>Importer ce fichier ?</h2><p class="nm">'+esc(resume(cols))+'</p><p><b>Fusionner</b> ajoute ces éléments à tes données (un élément qui existe déjà est remplacé). <b>Remplacer</b> supprime d\u2019abord tout ce que tu as.</p>'
   +'<div class="ib"><button type="button" id="idmg">Fusionner</button><button type="button" id="idrp" class="dg1">Remplacer tout</button><button type="button" id="idan">Annuler</button></div><p class="er" id="iderr"></p>';
  var go=function(rem){ecrire(cols,rem).then(function(){/* une fois importé, on ne ressème plus d'exemples */try{localStorage.setItem('inux.pub.demo','1')}catch(e){}vue();var er=corps.querySelector('#iderr');er.className='er ok';er.textContent='Import terminé.'}).catch(function(){var er=corps.querySelector('#iderr');er.className='er';er.textContent='Import impossible (stockage du navigateur plein ?).'})};
  corps.querySelector('#idmg').onclick=function(){go(false)};
  corps.querySelector('#idrp').onclick=function(){go(true)};
  corps.querySelector('#idan').onclick=vue
}
function ferme(){if(fen){fen.remove();fen=null}document.removeEventListener('keydown',touche)}
function touche(e){if(e.key==='Escape')ferme()}
function ouvre(){
  if(fen)return;
  if(!document.getElementById('inuxdstyle')){var s=document.createElement('style');s.id='inuxdstyle';
    s.textContent='#inuxdon{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font:15px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif;color:#e5e5ea}#inuxdon>div{width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:22px;border-radius:24px;background:rgba(36,36,40,.92);border:1px solid rgba(255,255,255,.12);box-shadow:0 20px 60px rgba(0,0,0,.5)}#inuxdon h2{margin:0 0 8px;font-size:22px;color:#fff}#inuxdon p{margin:0 0 12px;color:#aeaeb2}#inuxdon .nm{color:#fff}#inuxdon .ib{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#inuxdon button{border:0;border-radius:14px;padding:10px 16px;background:#0a84ff;color:#fff;font:600 14px/1 inherit;cursor:pointer}#inuxdon button:disabled{opacity:.35;cursor:default}#inuxdon .dg button,#inuxdon .dg1{background:rgba(255,255,255,.12)}#inuxdon #idtt,#inuxdon #idoui,#inuxdon .dg1{color:#ff6961}#inuxdon .er{min-height:1.4em;margin:12px 0 0;color:#ff6961}#inuxdon .er.ok{color:#30d158}';
    document.head.appendChild(s)}
  fen=document.createElement('div');fen.id='inuxdon';fen.setAttribute('role','dialog');fen.setAttribute('aria-modal','true');
  corps=document.createElement('div');fen.appendChild(corps);document.body.appendChild(fen);
  fen.addEventListener('mousedown',function(e){if(e.target===fen)ferme()});document.addEventListener('keydown',touche);
  vue()
}
window.inuxDonnees={ouvre:ouvre,exporter:exporter,valider:valider};
})();
