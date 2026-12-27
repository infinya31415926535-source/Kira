// Тестовая заглушка вместо shim.js: выдуманные данные в localStorage браузера.
// Ничего никуда не отправляется. Сбросить демо: localStorage.removeItem('kira_test').
(function(){
const KEY='kira_test';const CASE=localStorage.getItem('kira_case')||'';
let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
const cache=new Map((raw||window.__DEMO()).map(x=>[x.p,{col:x.c,data:x.d}]));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...cache].map(([p,v])=>({p,c:v.col,d:v.data}))))}catch(e){}};
save();
const clone=v=>JSON.parse(JSON.stringify(v));
const colSnap=col=>{const docs=[];for(const [p,v] of cache)if(v.col===col)docs.push({id:p.slice(col.length+1),exists:true,data:()=>clone(v.data)});return {docs,size:docs.length,empty:!docs.length}};
const docSnap=p=>{const v=cache.get(p);return {id:p.slice(p.lastIndexOf('/')+1),exists:!!v,data:()=>v?clone(v.data):undefined}};
const L=new Map(),DL=new Map();const par=p=>p.slice(0,p.lastIndexOf('/'));
const notify=(p,c)=>{save();(L.get(c)||[]).forEach(f=>f(colSnap(c)));(DL.get(p)||[]).forEach(f=>f(docSnap(p)))};
const write=async(p,d)=>{cache.set(p,{col:par(p),data:d});notify(p,par(p))};
const db={collection:col=>({onSnapshot(cb){(L.get(col)||L.set(col,[]).get(col)).push(cb);setTimeout(()=>cb(colSnap(col)),0);return()=>{}},async get(){return colSnap(col)},async add(d){const id='x'+Date.now()+Math.random().toString(36).slice(2,6);await write(col+'/'+id,d);return{id}},doc:id=>db.doc(col+'/'+id)}),
 doc:p=>({onSnapshot(cb){(DL.get(p)||DL.set(p,[]).get(p)).push(cb);setTimeout(()=>cb(docSnap(p)),0);return()=>{}},async get(){return docSnap(p)},async fresh(){if(CASE==='offline'&&!window.__online)throw new Error('offline');return docSnap(p)},set:d=>write(p,d),async update(d){return write(p,{...(cache.get(p)||{}).data,...d})},delete:async()=>{cache.delete(p);notify(p,par(p))}})};
const user={id:async()=>'demo-user',person:()=>CASE==='legacy'||CASE==='offline'?'rajan':'alex',signOut:async()=>{localStorage.removeItem(KEY);location.reload()}};
window.claude={use:async n=>n==='db'?db:n==='user'?user:null};
})();
