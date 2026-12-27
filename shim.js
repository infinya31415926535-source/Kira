// Кира на Supabase: подменяет window.claude.use(...) тем же API, что было в артефакте.
(function(){
const SB_URL='https://lzqwaiukdfdelzuzvvbx.supabase.co';
const SB_KEY='sb_publishable_ZSS8p7GmvKd5WXndxhjqyQ_kLv1eoj3';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
window.__sb=sb;

// ---------- вход ----------
let me=null;            // {uid, person}
let resolveReady;const ready=new Promise(r=>resolveReady=r);

function css(){const s=document.createElement('style');s.textContent=`
#login{position:fixed;inset:0;z-index:9999;background:#0d0d0d;color:#f3f3f3;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Manrope,system-ui,sans-serif}
#login form{width:100%;max-width:360px;display:flex;flex-direction:column;gap:12px}
#login h1{font-size:28px;margin:0 0 4px}#login p{color:#9a9a9a;font-size:14px;margin:0 0 8px;line-height:1.45}
#login input{font:inherit;font-size:16px;color:#f3f3f3;background:#1a1a1a;border:1px solid #2a2a2a;border-radius:14px;padding:12px 14px}
#login button{font:inherit;font-size:16px;font-weight:700;border:0;border-radius:14px;padding:13px;background:#f3f3f3;color:#111;cursor:pointer}
#login button.alt{background:transparent;color:#bbb;border:1px solid #2a2a2a;font-weight:600}
#login .msg{min-height:1.2em;font-size:14px;color:#ff8a80}#login .ok{color:#9fd8a8}`;document.head.append(s)}

function loginScreen(text){
  css();const w=document.createElement('div');w.id='login';
  w.innerHTML=`<form><h1>Кира</h1><p>${text||'Войди своей почтой и паролем.'}</p>
  <input type="email" name="e" placeholder="Почта" autocomplete="email" required>
  <input type="password" name="p" placeholder="Пароль (от 6 символов)" autocomplete="current-password" required minlength="6">
  <div class="msg"></div><button type="submit">Войти</button><button type="button" class="alt">Создать аккаунт</button></form>`;
  document.body.append(w);
  const f=w.querySelector('form'),msg=w.querySelector('.msg');
  const go=async signup=>{msg.className='msg';msg.textContent='…';
    const email=f.e.value.trim(),password=f.p.value;
    if(!email||password.length<6){msg.textContent='Впиши почту и пароль от 6 символов';return}
    const r=signup?await sb.auth.signUp({email,password}):await sb.auth.signInWithPassword({email,password});
    if(r.error){msg.textContent=/confirm/i.test(r.error.message)?'Почта ещё не подтверждена. Напишите владельцу, он включит доступ.':/Invalid login/i.test(r.error.message)?'Неверная почта или пароль':r.error.message;return}
    if(signup&&!r.data.session){msg.className='msg ok';msg.textContent='Аккаунт создан. Напишите владельцу, чтобы он открыл доступ, потом войдите.';return}
    location.reload()};
  f.addEventListener('submit',e=>{e.preventDefault();go(false)});
  w.querySelector('.alt').addEventListener('click',()=>go(true));
}

// ---------- снимок на телефоне: быстрый старт и просмотр без сети ----------
const LS={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let snapT=0;const saveSnap=()=>{if(!me)return;clearTimeout(snapT);snapT=setTimeout(()=>LS.set('kira_snap_'+me.uid,[...cache].map(([p,v])=>[p,v.col,v.data])),800)};
const netErr=e=>!navigator.onLine||/fetch|network|load failed/i.test(String(e&&(e.message||e)));
function offBar(on){let b=document.getElementById('kira-off');
  if(!on){if(b)b.remove();return}
  if(b)return;b=document.createElement('div');b.id='kira-off';b.textContent='Нет сети · только просмотр';
  b.style.cssText='position:fixed;bottom:calc(80px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:9998;background:#3a2a10;color:#ffcf8a;font:600 12px/1 Manrope,system-ui,sans-serif;padding:7px 12px;border-radius:12px;pointer-events:none;white-space:nowrap';
  document.body.append(b)}
let live=false;
async function goLive(){ // свежие данные с сервера и подписка
  try{await refresh();if(!live){subscribe();live=true}offBar(false)}catch(e){if(netErr(e))offBar(true)}
}
async function boot(){
  let sess=null,err=null;
  try{const r=await sb.auth.getSession();sess=r.data&&r.data.session;err=r.error}catch(e){err=e}
  const cached=LS.get('kira_me');
  if(!sess&&!(cached&&netErr(err||{message:'fetch'})&&!navigator.onLine)){loginScreen();return}
  const uid=sess?sess.user.id:cached.uid;
  const snap=LS.get('kira_snap_'+uid);
  if(cached&&cached.uid===uid&&snap){ // показываем сразу из снимка
    me=cached;for(const [p,c,d] of snap)cache.set(p,{col:c,data:d});resolveReady();
    if(!navigator.onLine)offBar(true);
    try{const {data:m,error}=await sb.from('members').select('person').eq('user_id',uid).maybeSingle();
      if(error)throw error;
      if(!m){LS.del('kira_me');LS.del('kira_snap_'+uid);location.reload();return}
      if(m.person!==me.person){me={uid,person:m.person};LS.set('kira_me',me)}
      goLive()}catch(e){if(netErr(e))offBar(true)}
    addEventListener('online',goLive);addEventListener('offline',()=>offBar(true));
    return}
  if(!sess){loginScreen();return}
  const {data:m}=await sb.from('members').select('person').eq('user_id',uid).maybeSingle();
  if(!m){loginScreen('Аккаунт есть, но доступ к Кире ещё не открыт. Напишите владельцу. Почта: '+sess.user.email);
    const b=document.createElement('button');b.textContent='Выйти';b.className='alt';b.onclick=async()=>{await sb.auth.signOut();location.reload()};document.querySelector('#login form').append(b);return}
  me={uid,person:m.person};LS.set('kira_me',me);
  await loadAll();saveSnap();subscribe();live=true;resolveReady();
  addEventListener('online',goLive);addEventListener('offline',()=>offBar(true));
}

// ---------- хранилище документов ----------
const cache=new Map();          // path -> {col,data}
const colL=new Map(),docL=new Map();
const parentOf=p=>p.slice(0,p.lastIndexOf('/'));
const clone=x=>JSON.parse(JSON.stringify(x));
async function loadAll(){
  let from=0;for(;;){const {data,error}=await sb.from('docs').select('path,col,data').range(from,from+999);
    if(error)throw error;for(const r of data)cache.set(r.path,{col:r.col,data:r.data});if(data.length<1000)break;from+=1000}
}
function colSnap(col){const docs=[];for(const [p,v] of cache)if(v.col===col)docs.push({id:p.slice(col.length+1),exists:true,data:()=>clone(v.data)});return {docs,size:docs.length,empty:!docs.length}}
function docSnap(p){const v=cache.get(p);return {id:p.slice(p.lastIndexOf('/')+1),exists:!!v,data:()=>v?clone(v.data):undefined}}
function notify(p,col){saveSnap();(colL.get(col)||new Set()).forEach(f=>{try{f(colSnap(col))}catch(e){console.error(e)}});(docL.get(p)||new Set()).forEach(f=>{try{f(docSnap(p))}catch(e){console.error(e)}})}
function subscribe(){
  sb.channel('docs').on('postgres_changes',{event:'*',schema:'public',table:'docs'},ev=>{
    if(ev.eventType==='DELETE'){const p=ev.old&&ev.old.path;if(!p)return;const v=cache.get(p);cache.delete(p);notify(p,v?v.col:parentOf(p));return}
    const r=ev.new;cache.set(r.path,{col:r.col,data:r.data});notify(r.path,r.col)}).subscribe();
  // после сна телефона перечитываем всё
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh().then(()=>offBar(false),e=>{if(netErr(e))offBar(true)})});
}
async function refresh(){
  const before=new Set(cache.keys());const old=new Map(cache);cache.clear();
  try{await loadAll()}catch(e){for(const [k,v] of old)cache.set(k,v);throw e}
  saveSnap();
  const cols=new Set();for(const p of new Set([...before,...cache.keys()])){const a=old.get(p),b=cache.get(p);if(JSON.stringify(a)!==JSON.stringify(b)){cols.add((a||b).col);(docL.get(p)||new Set()).forEach(f=>f(docSnap(p)))}}
  cols.forEach(c=>(colL.get(c)||new Set()).forEach(f=>f(colSnap(c))))
}
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function write(p,data){
  const col=parentOf(p);const prev=cache.get(p);data=clone(data);
  cache.set(p,{col,data});notify(p,col);
  const {error}=await sb.from('docs').upsert({path:p,col,data});
  if(error){if(prev)cache.set(p,prev);else cache.delete(p);notify(p,col);const e=new Error(error.message);e.code=netErr(error)?'offline':'invalid_argument';if(e.code==='offline')offBar(true);throw e}
}
async function del(p){const prev=cache.get(p);const col=prev?prev.col:parentOf(p);cache.delete(p);notify(p,col);
  const {error}=await sb.from('docs').delete().eq('path',p);if(error){if(prev)cache.set(p,prev);notify(p,col);const e=new Error(error.message);if(netErr(error)){e.code='offline';offBar(true)}throw e}}
const db={
  collection:col=>({
    onSnapshot(cb){if(!colL.has(col))colL.set(col,new Set());colL.get(col).add(cb);setTimeout(()=>cb(colSnap(col)),0);return()=>colL.get(col).delete(cb)},
    async get(){return colSnap(col)},
    async add(data){const id=rid();await write(col+'/'+id,data);return {id}},
    doc:id=>db.doc(col+'/'+(id||rid()))}),
  doc:p=>({
    onSnapshot(cb){if(!docL.has(p))docL.set(p,new Set());docL.get(p).add(cb);setTimeout(()=>cb(docSnap(p)),0);return()=>docL.get(p).delete(cb)},
    async get(){return docSnap(p)},
    async fresh(){const {data,error}=await sb.from('docs').select('col,data').eq('path',p).maybeSingle();if(error)throw error; // мимо снимка, прямо с сервера
      if(data)cache.set(p,{col:data.col,data:data.data});else cache.delete(p);notify(p,parentOf(p));return docSnap(p)},
    set:data=>write(p,data),
    async update(data){const v=cache.get(p);if(!v)throw new Error('not found');return write(p,{...v.data,...data})},
    delete:()=>del(p)})
};

// ---------- фото ----------
const urls=new Map();
async function signed(id){if(urls.has(id))return urls.get(id);const pr=sb.storage.from('photos').createSignedUrl(id,60*60*24*7).then(r=>r.data&&r.data.signedUrl);urls.set(id,pr);return pr}
function fixImg(img){const s=img.getAttribute('src')||'';const i=s.indexOf('/_blob/');if(i<0||img.dataset.ph)return;const id=s.slice(i+7);img.dataset.ph=id;img.removeAttribute('src');signed(id).then(u=>{if(u)img.src=u})}
new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes'&&m.target.tagName==='IMG'){if(!m.target.dataset.ph||!(m.target.getAttribute('src')||'').includes('/_blob/'))fixImg(m.target);else{delete m.target.dataset.ph;fixImg(m.target)}continue}
  m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.tagName==='IMG')fixImg(n);n.querySelectorAll&&n.querySelectorAll('img').forEach(fixImg)})}})
  .observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
const assets={async upload(blob){const ext=(blob.type||'').includes('png')?'png':'jpg';const id=rid()+'.'+ext;
  const {error}=await sb.storage.from('photos').upload(id,blob,{contentType:blob.type||'image/jpeg'});if(error)throw error;return {id}}};

// ---------- выгрузка файла ----------
const downloads={async save({filename,data}){const b=data instanceof Blob?data:new Blob([data],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}};

// ---------- API, как в артефакте ----------
const user={id:async()=>me&&me.uid,person:()=>me&&me.person,
  signOut:async()=>{if(me){LS.del('kira_snap_'+me.uid)}LS.del('kira_me');await sb.auth.signOut();location.reload()}};
window.claude={use:async n=>{
  if(n==='db'){await ready;return db}
  if(n==='user'){await ready;return user}
  if(n==='assets')return assets;
  if(n==='downloads')return downloads;
  return null}};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
