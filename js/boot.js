// Кира — запуск: подписки на данные
// ---------- запуск ----------
const hv=location.hash.slice(1);
if(hv==='projects'||hv==='proj')R.tab='proj';else if(hv.startsWith('money')){R.tab='money';R.mt=hv==='money-ops'?'ops':hv==='money-plan'?'plan':'overview'}
if(hv==='health')R.tab='health';
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(['day','proj','health','money'].includes(v)&&v!==R.tab)tab(v)});
render();
(async()=>{
  const tmr=setTimeout(()=>{if(S.got.size<COLS.length+1)app.prepend(h('p',{class:'note'},'Данные пока не загрузились. Проверь интернет — страница подхватит их сама.'))},10000);
  const cl=window.claude;db=cl&&cl.use?await cl.use('db'):null;
  if(!db){clearTimeout(tmr);rc(app,h('p',{class:'note'},'Хранилище недоступно. Обнови страницу.'));return}
  let t=0;const later=()=>{clearTimeout(t);t=setTimeout(render,60)};
  const onErr=()=>{clearTimeout(tmr);app.prepend(h('p',{class:'note'},'Не получилось загрузить данные. Обнови страницу позже.'))};
  const done=()=>{if(S.got.size>=COLS.length+1)clearTimeout(tmr);later()};
  for(const k of COLS)db.collection(k).onSnapshot(s=>{S[k]=s.docs.map(d=>({...d.data(),id:d.id}));S.got.add(k);done()},onErr);
  meInit();
  db.doc('app/settings').onSnapshot(d=>{S.set=d.exists?norm(JSON.parse(JSON.stringify(d.data()))):null;S.got.add('set');done();if(typeof migratePlan==='function')migratePlan()},onErr);
})();
