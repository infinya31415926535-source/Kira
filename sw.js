// Кира без сети: хранит оболочку приложения, шрифты и библиотеку. Данные — в shim.js (снимок в localStorage).
const C='kira-2';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim())));
const put=(r,res)=>{if(res&&(res.ok||res.type==='opaque')){const c=res.clone();caches.open(C).then(x=>x.put(r,c))}return res};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.hostname.endsWith('supabase.co')||u.pathname.endsWith('version.txt'))return; // данные и проверка версии — только сеть
  if(u.origin===location.origin){ // сначала сеть, без сети — сохранённое
    e.respondWith(fetch(r).then(res=>put(r,res)).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./',{ignoreSearch:true}))));
    return}
  if(/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname))
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res))));
});
