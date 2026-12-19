// Garde-fou d affichage + chemin du logo extrait

setTimeout(function(){document.documentElement.classList.add("inxr")},8000);

window.__LOGO = "assets/icons/inux-logo.svg";

/* iNUX version publique (A4, 17/12/2026) : remplace shim-inux.js.
   Même interface que shim-inux.js (window.claude.use('db'|'user'), gosPost, gosSync, gosLogout),
   mais TOUT reste dans le navigateur du testeur (localStorage) :
   pas de mot de passe, pas de base distante, pas de service worker, pas de service Windows.
   Stockage : une clé par collection, "inux.pub:<collection>" = {id: données}. Réglages = collection "". */
(function(){
var PRE='inux.pub:', UID='local';
window.INUX_PUBLIC=true;
try{localStorage.removeItem('gos.tok')}catch(e){}            // jamais de jeton : l'explorateur reste en mode local
/* --- garde-fou réseau : aucune requête vers une API iNUX (/api/...) ni vers le service Windows (port 47811) --- */
var BLOQ=/^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/|\/api\/)/i;
function bloque(u){try{var x=new URL(String(u&&u.url||u),location.href);
  if(/^(localhost|127\.0\.0\.1)$/.test(x.hostname)&&x.port==='47811')return true;
  return x.origin===location.origin&&/^\/api\//.test(x.pathname)}catch(e){return BLOQ.test(String(u))}}
var f0=window.fetch&&window.fetch.bind(window);
if(f0)window.fetch=function(u,o){if(bloque(u))return Promise.reject(new TypeError('iNUX public : pas de serveur'));return f0(u,o)};
/* --- base locale --- */
var cache={},subs={},dsubs={};
function norm(p){p=String(p||'').replace(/^\/+|\/+$/g,'');var m=p.match(/^data\/users\/[^/]+\/?(.*)$/);return m?m[1]:p}
function lire(c){try{var o=JSON.parse(localStorage.getItem(PRE+c)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return{}}}
function col(c){return cache[c]||(cache[c]={docs:lire(c)})}
var plein=false;
function ecrire(c){try{localStorage.setItem(PRE+c,JSON.stringify(col(c).docs));plein=false}catch(e){
  if(!plein){plein=true;console.warn('iNUX : stockage du navigateur plein, la dernière modification n\'est pas enregistrée')}throw e}}
function clone(o){return o==null?o:JSON.parse(JSON.stringify(o))}
function dsnap(id,d){return{id:id,exists:d!==undefined,data:function(){return d===undefined?undefined:clone(d)},get:function(f){return d&&d[f]},ref:null}}
function csnap(c){var C=col(c),docs=Object.keys(C.docs).map(function(id){return dsnap(id,C.docs[id])});
  return{docs:docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},forEach:function(f){docs.forEach(f)},docChanges:function(){return docs.map(function(d){return{type:'added',doc:d}})}}}
var evt=null;
function emit(c){clearTimeout(evt);evt=setTimeout(function(){try{window.dispatchEvent(new Event('gos:data'))}catch(e){}},120);
  (subs[c]||[]).slice().forEach(function(s){try{s.cb(csnap(c))}catch(e){console.error(e)}});
  Object.keys(dsubs).forEach(function(k){var p=k.split('\u0001');if(p[0]!==c)return;dsubs[k].slice().forEach(function(cb){try{cb(dsnap(p[1],col(c).docs[p[1]]))}catch(e){console.error(e)}})})}
function ok(f){try{f();return Promise.resolve()}catch(e){return Promise.reject(e)}}
function docRef(c,id){
  return{id:id,path:c+'/'+id,
    get:function(){return Promise.resolve(dsnap(id,col(c).docs[id]))},
    set:function(data,opt){var C=col(c),d=clone(data);if(opt&&opt.merge&&C.docs[id])d=Object.assign({},C.docs[id],d);C.docs[id]=d;emit(c);return ok(function(){ecrire(c)})},
    update:function(data){return this.set(data,{merge:true})},
    delete:function(){delete col(c).docs[id];emit(c);return ok(function(){ecrire(c)})},
    onSnapshot:function(cb){var k=c+'\u0001'+id;(dsubs[k]=dsubs[k]||[]).push(cb);
      setTimeout(function(){cb(dsnap(id,col(c).docs[id]))},0);
      return function(){dsubs[k]=(dsubs[k]||[]).filter(function(x){return x!==cb})}}}}
function colRef(c){var q={path:c,id:c.split('/').pop(),
    doc:function(id){return docRef(c,id||('a'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)))},
    add:function(d){var r=this.doc();return r.set(d).then(function(){return r})},
    get:function(){return Promise.resolve(csnap(c))},
    onSnapshot:function(cb,err){var s={cb:cb,err:err};(subs[c]=subs[c]||[]).push(s);
      setTimeout(function(){cb(csnap(c))},0);
      return function(){subs[c]=(subs[c]||[]).filter(function(x){return x!==s})}},
    where:function(){return q},orderBy:function(){return q},limit:function(){return q}};return q}
var db={collection:function(p){return colRef(norm(p))},
  doc:function(p){p=norm(p);var i=p.lastIndexOf('/');return docRef(i<0?'':p.slice(0,i),i<0?p:p.slice(i+1))}};
var user={id:function(){return Promise.resolve(UID)},name:function(){return Promise.resolve('')}};
window.claude={use:function(n){if(n==='db')return Promise.resolve(db);if(n==='user')return Promise.resolve(user);return Promise.resolve(null)}};
window.gosPost=function(){return Promise.resolve({status:503,json:{}})};   // ex. /api/claude : pas de serveur dans la version publique
window.gosSync=function(){return Promise.resolve()};
window.gosLogout=function(){location.reload()};
/* autre onglet ouvert sur iNUX : on recharge la collection modifiée */
window.addEventListener('storage',function(e){if(!e.key||e.key.indexOf(PRE)!==0)return;var c=e.key.slice(PRE.length);if(!cache[c])return;cache[c].docs=lire(c);emit(c)});
/* outils pour l'export/import (bloc 3) : liste et contenu de toutes les collections locales */
window.inuxLocal={prefixe:PRE,collections:function(){var r=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(PRE)===0)r.push(k.slice(PRE.length))}return r}};
})();
