// Кира — финансы: операции, обзор, календарь денег, покупки
// ---------- деньги ----------
// не доход: вернули долг, снял со своего депозита
const NOTINC=['vozvrat','izdep'];
function calc(m){
  const ops=S.ops.filter(o=>String(o.date||'').startsWith(m));
  const sum=t=>ops.filter(o=>o.type===t).reduce((a,o)=>a+(+o.amount||0),0);
  const c={ops,inc:ops.filter(o=>o.type==='inc'&&!NOTINC.includes(o.cat)).reduce((a,o)=>a+(+o.amount||0),0),back:ops.filter(o=>o.type==='inc'&&NOTINC.includes(o.cat)).reduce((a,o)=>a+(+o.amount||0),0),exp:sum('exp'),debt:sum('debt'),save:sum('save'),carry:sum('carry')};
  c.rest=c.inc+c.back+c.carry-c.exp-c.debt-c.save;
  const f1=m+'-01';
  const recA=S.rec.filter(r=>r.cat&&(!r.from||r.from<=f1)&&(!r.to||r.to>=f1));
  c.one=S.one.filter(x=>x.month===m);c.parts={};c.plan={};c.fact={};
  for(const x of L('exp')){const rs=recA.filter(r=>r.cat===x.id),os=c.one.filter(o=>o.cat===x.id);
    const p={lim:+x.limit||0,rec:rs.reduce((a,r)=>a+(+r.amount||0),0),one:os.reduce((a,o)=>a+(+o.amount||0),0),est:rs.some(r=>r.est&&r.amount)||os.some(o=>o.est)};
    c.parts[x.id]=p;c.plan[x.id]=p.lim+p.rec+p.one}
  for(const o of ops)if(o.type==='exp')c.fact[o.cat]=(c.fact[o.cat]||0)+(+o.amount||0);
  const ids=L('exp').map(x=>x.id);
  c.cats=[...ids,...Object.keys(c.fact).filter(k=>!ids.includes(k))].filter(k=>c.plan[k]||c.fact[k]);
  c.total=ids.reduce((a,k)=>a+c.plan[k],0);
  c.remain=c.cats.reduce((a,k)=>a+Math.max(0,(c.plan[k]||0)-(c.fact[k]||0)),0);
  c.outsideCats=c.cats.filter(k=>!c.plan[k]);c.outside=c.outsideCats.reduce((a,k)=>a+c.fact[k],0);
  c.zap=c.rest-c.remain;c.spentPlan=c.total-c.remain;
  {const used=new Set(ops.filter(o=>o.pinc).map(o=>o.id));
  c.pinc=S.pinc.filter(x=>x.kind==='monthly'?((!x.from||x.from<=m)&&(!x.to||x.to>=m)):x.month===m).map(x=>{let got=ops.filter(o=>o.type==='inc'&&o.pinc===x.id).reduce((a,o)=>a+(+o.amount||0),0);
    // доход той же статьи (и того же человека) за месяц засчитывается автоматически, даже если его записали без кнопки «пришло»
    if(!got&&x.cat){const m2=ops.filter(o=>o.type==='inc'&&!used.has(o.id)&&o.cat===x.cat&&(!x.who||!o.who||o.who===x.who));for(const o of m2){used.add(o.id);got+=+o.amount||0}}
    return {...x,got}})}
  c.expect=c.pinc.filter(x=>!x.got).reduce((a,x)=>a+(+x.amount||0),0);c.expectEst=c.pinc.some(x=>!x.got&&x.est);c.zap2=c.zap+c.expect;
  c.n=mDays(m);c.left=m===CUR?c.n-Number(TODAY.slice(8))+1:(m>CUR?c.n:0);c.perDay=c.left?c.remain/c.left:0;
  c.days=[];let cum=0;const upto=m===CUR?Number(TODAY.slice(8)):(m<CUR?c.n:0);
  for(let i=1;i<=c.n;i++){const ds=`${m}-${pad(i)}`;const v=ops.filter(o=>o.type==='exp'&&o.date===ds).reduce((a,o)=>a+(+o.amount||0),0);cum+=v;c.days.push({i,v,cum:i<=upto?cum:null})}
  return c;
}
const tile=(l,v,cls)=>h('div',{class:'tile'},h('span',null,l),h('b',{class:cls||''},typeof v==='number'?money(v):v));
function prow(name,f,pl,e,fn){const over=pl&&f>pl;
  return h(fn?'button':'div',{class:'prow',on:fn?{click:fn}:null},h('div',{class:'pt'},h('span',null,name),h('b',null,money(f))),
  pl?[h('div',{class:'bar'},h('i',{style:`width:${Math.min(100,f/pl*100)}%`})),h('div',{class:'muted'},`план ${est(pl,e)} · `+(over?`больше плана на ${money(f-pl)}`:`осталось ${est(pl-f,e)}`))]:null)}
function openCatOps(c,k){
  const {box,close}=sheet();const ops=c.ops.filter(o=>o.type==='exp'&&o.cat===k).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
  rc(box,h('h3',null,cI('exp',k),nm('exp',k)+' · '+mName(M)),h('div',{class:'fsum'},h('b',null,money(c.fact[k]||0)),h('span',{class:'muted'},ops.length+' '+(ops.length===1?'трата':ops.length<5?'траты':'трат'))),
    h('div',{class:'chips',style:'margin:0 0 12px'},Object.keys(GRP).map(g=>h('button',{type:'button',class:'chip sm'+(catGrp(k)===g?' on':''),on:{click:e=>{setCatGrp(k,g);e.currentTarget.parentNode.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));e.currentTarget.classList.add('on')}}},GRP[g][0]))),
    h('div',{class:'card',style:'padding:0 16px'},ops.map(o=>h('button',{class:'li',on:{click:()=>{close();openOp(o)}}},h('div',{class:'t'},h('div',null,o.note||nm('exp',o.cat)),h('small',null,[dShort(o.date),o.who?nm('people',o.who):null].filter(Boolean).join(' · '))),h('div',{class:'num'},'−'+money(o.amount))))),
    h('button',{class:'btn',style:'width:100%;margin-top:12px',on:{click:close}},'Закрыть'));
}
// ближайшие деньги: платежи и доходы по датам
const dayOf=s=>{const m=String(s||'').match(/\d+/);return m?Math.min(31,+m[0]):null};
let SCN={off:new Set(),daily:true};
// «не учитывать»: запланированные платежи и доходы, которые исключены из расчётов (хранится на этом устройстве)
try{SCN.off=new Set(JSON.parse(localStorage.getItem('kira_off')||'[]'))}catch(e){}
const evKey=e=>e.r?'r:'+e.r.id+':'+M+'-'+e.d:e.p?'p:'+e.p.id+':'+M:e.one?'o:'+e.one.id:'';
const isOff=e=>SCN.off.has(evKey(e));
function toggleOff(e){const k=evKey(e);if(!k)return;SCN.off.has(k)?SCN.off.delete(k):SCN.off.add(k);try{localStorage.setItem('kira_off',JSON.stringify([...SCN.off]))}catch(_){}render()}
const isRecOp=o=>S.rec.some(r=>r.cat&&r.cat===o.cat&&(r.cat!=='other'||(o.note||'').toLowerCase().includes((r.name||'').split(' ')[0].toLowerCase())));
const BIG=10000;
function timeline(c,raw){
  if(M!==CUR)return null;const td=+TODAY.slice(8),n=c.n;
  const ev=[];
  for(const r of S.rec){if(!r.amount||!r.cat)continue;const f1=M+'-01';if(r.from&&r.from>M+'-31')continue;if(r.to&&r.to<f1)continue;
    const d=r.day||dayOf((r.note||'').match(/(\d+)\s*-?го/)?(r.note.match(/(\d+)\s*-?го/)[1]):null);
    const key=(r.name||'').split(' ')[0].toLowerCase();const paid=c.ops.filter(o=>o.type==='exp'&&(o.rec===r.id||(!o.rec&&o.cat===r.cat&&key&&(o.note||'').toLowerCase().includes(key)))).reduce((a,o)=>a+(+o.amount||0),0);
    if(Array.isArray(r.days)&&r.days.length>1){const each=+r.each||Math.round(r.amount/r.days.length);const np=c.ops.filter(o=>o.type==='exp'&&o.rec===r.id).length;for(const d of [...r.days].sort((a,b)=>a-b).slice(np))if(d>=td&&d<=n&&!(r.skip||[]).includes(M+'-'+pad(d)))ev.push({d,name:r.name,amt:-each,est:r.est,r,each});continue}
    if(r.each&&Array.isArray(r.dates)){const ds=r.dates.filter(x=>x.startsWith(M)&&+x.slice(8)>=td);for(const x of ds)ev.push({d:+x.slice(8),name:r.name,amt:-r.each,est:r.est,r});continue}
    if(d){if(d<td||paid>=r.amount||(r.skip||[]).includes(M+'-'+pad(d)))continue;ev.push({d,name:r.name,amt:-(r.amount-paid),est:r.est,r})}
    else{const left=r.amount-paid;if(left>0)ev.push({d:null,name:r.name,amt:-left,est:r.est,note:'дата не указана',r})}}
  for(const x of c.one){if(x.amount&&!c.ops.some(o=>o.one===x.id))ev.push({d:dayOf(x.day)||null,name:x.name,amt:-x.amount,est:x.est,one:x})}
  for(const x of c.pinc){if(x.got||!x.amount)continue;let d=x.kind==='monthly'?dayOf(x.when):dayOf(x.when);if(!d)d=n;if(d<td)d=td;ev.push({d,name:x.name,amt:+x.amount,est:x.est,inc:true,p:x})}
  if(raw)return ev;
  if(!ev.length)return null;
  ev.sort((a,b)=>(a.d??99)-(b.d??99)||(a.amt-b.amt));
  const nextInc=ev.find(e=>e.inc);
  const before=ev.filter(e=>!e.inc&&e.d!=null&&(!nextInc||e.d<=nextInc.d));
  const undated=ev.filter(e=>e.d==null);
  const free=c.rest+before.reduce((a,e)=>a+e.amt,0);
  let bal=c.rest;const rows=ev.map(e=>{bal+=e.amt;return h('div',{class:'mtr'+(e.inc?' inc':'')},h('span',{class:'mtd'},e.d?e.d+' '+mName(M).split(' ')[0].slice(0,3).toLowerCase():'—'),h('span',{class:'mtn'},e.name,e.note?h('small',null,e.note):null),h('b',{class:e.inc?'pos':''},(e.inc?'+':'−')+est(Math.abs(e.amt),e.est)),h('small',{class:'mtb'},est(bal,ev.some(x=>x.est))))});
  return [sl('Свободные деньги'),h('div',{class:'card'},
    h('div',{class:'muted'},nextInc?`до ${nextInc.d} ${mName(M).split(' ')[0].toLowerCase().slice(0,3)} (${nextInc.name.toLowerCase()})`:'до конца месяца'),
    h('div',{style:'font-size:30px;font-weight:600;margin:2px 0 4px'},money(free)),
    h('div',{class:'muted',style:'font-size:13px'},before.length?`на руках ${money(c.rest)} минус платежи до этого дня: ${before.map(e=>e.name).join(', ')}`:`на руках ${money(c.rest)}, обязательных платежей до этого дня нет`),
    undated.length?h('div',{class:'muted',style:'font-size:13px;margin-top:4px'},'Без даты: '+undated.map(e=>`${e.name} ${money(-e.amt)}`).join(', ')+' — укажите день в платеже, чтобы учесть точнее'):null,
    h('div',{class:'mtl'},h('div',{class:'mtr hd'},h('span',null,'день'),h('span',null,'что'),h('span',null,'сумма'),h('small',null,'останется')),rows))];
}
function moneyView(){
  rc(topEl,avatar(),h('div',{class:'ttl'},'Финансы'),icBtn('plus',R.mt==='buy'?'Новая покупка':'Добавить',()=>R.mt==='buy'?openBuy({prio:BF==='done'?'need':BF}):finAdd()));
  const c=calc(M);
  const segs=[['overview','Обзор'],['ops','Операции'],['plan','Платежи'],['buy','Покупки']];
  const head=[h('div',{class:'seg'},segs.map(([k,l])=>h('button',{class:R.mt===k?'on':'',on:{click:()=>{R.mt=k;setHash();render()}}},l))),
    R.mt==='buy'?null:h('div',{class:'mon'},icBtn('back','Прошлый месяц',()=>{M=shift(M,-1);render()},true),h('b',null,mName(M)),h('button',{class:'icb bg','aria-label':'Следующий месяц',on:{click:()=>{M=shift(M,1);render()}}},ic('chev')))];
  rc(app,head,(({overview:mOverview,ops:mOps,plan:mPlan,buy:()=>buyBody()})[R.mt]||mOverview)(c));
}
// ---------- обзор денег: счета, свободные деньги, сколько нужно в месяц, куда ушло ----------
const GRP={oblig:['Обязательные','рассрочки, коммуналка, подписки, связь'],base:['Базовые','нужны каждый месяц: продукты, быт, проезд'],once:['Разовые','не каждый месяц: техника, одежда, подарки'],extra:['Необязательные','кафе, такси, энергетики — можно сократить']};
const GRPDEF={kred:'oblig',ipoteka:'oblig',arenda:'oblig',kommun:'oblig',svyaz:'oblig',podp:'oblig',psih:'oblig',nalogi:'oblig',
  prod:'base',byt:'base',uhod:'base',lek:'base',proezd:'base',doroga:'base',pet:'base',benzin:'base',parking:'base',deti:'base',sem:'base',
  energ:'extra',stiki:'extra',alko:'extra',sladkoe:'extra',eda:'extra',cafe:'extra',dostavka:'extra',kofe:'extra',taxi:'extra'};
const catGrp=id=>{const x=L('exp').find(y=>y.id===id);return (x&&x.grp)||GRPDEF[id]||'once'};
function setCatGrp(id,g){const x=L('exp').find(y=>y.id===id);if(!x)return;x.grp=g;saveSet()}
// счета: остаток, который ты указал, плюс всё, что записано после этого
const ACCS=()=>vis('accounts');
const defAcc=()=>{const a=ACCS();if(S.set.defAcc&&a.some(x=>x.id===S.set.defAcc))return S.set.defAcc;return (a.find(x=>/общ/i.test(x.name||''))||a[0]||{}).id};
const SIGN={inc:1,exp:-1,debt:-1,save:-1};
const debtGot=o=>S.ops.filter(x=>x.type==='inc'&&x.debt===o.id).reduce((a,x)=>a+(+x.amount||0),0);
const openDebts=()=>S.ops.filter(o=>o.type==='debt').map(o=>{const got=debtGot(o);return {o,got,left:(+o.amount||0)-got}}).filter(d=>d.left>0).sort((a,b)=>(a.o.date||'').localeCompare(b.o.date||''));
const debtName=o=>{if(o.to)return cap(o.to);if(o.cat&&o.cat!=='other'&&o.cat!=='debt_other')return nm('debt',o.cat);const t=(o.note||'').split(/[—,(]/)[0].replace(/^в долг\s*/i,'').trim();return t?cap(t):'Долг'};
// счёт записи: указанный, иначе счёт того, чья запись, иначе основной
const accOf=o=>o.acc||((ACCS().find(x=>x.who&&x.who===o.who)||{}).id)||defAcc();
function accBal(a){let b=+a.balance||0;if(!a.at)return {b,set:false};
  for(const o of S.ops){const s=SIGN[o.type];if(!s||accOf(o)!==a.id)continue;
    if((o.date||'')>a.date||(o.date===a.date&&(o.createdAt||0)>a.at))b+=s*(+o.amount||0)}
  return {b,set:true}}
const cumBy=t=>{const r={};for(const o of S.ops)if(o.type===t)r[o.cat||'']=(r[o.cat||'']||0)+(+o.amount||0);return r};
// снятия с депозита (доход «Снял с депозита») уменьшают отложенное
const savedNow=()=>{const r={};const add=(k,v)=>r[k]=(r[k]||0)+v;
  for(const o of S.ops){if(o.type==='save')add((o.cat||'')+'|'+(o.who||''),+o.amount||0);else if(o.type==='inc'&&o.cat==='izdep')add((o.from||'dep')+'|'+(o.who||''),-(+o.amount||0))}
  for(const k in r)if(Math.abs(r[k])<1)delete r[k];return r};
const sumV=o=>Object.values(o).reduce((a,v)=>a+v,0);
function openAcc(a){
  const {box,close}=sheet();const cur=accBal(a);const v={name:a.name||'',who:a.who||'',bal:cur.set?String(Math.round(cur.b*100)/100):(a.balance?String(a.balance):''),def:defAcc()===a.id};
  const save=()=>{const n=+String(v.bal).replace(/\s/g,'').replace(',','.');if(!(n>=0)&&!(n<0)){return}if(!v.name.trim()){toast('Впишите название');return}
    if(!(S.set.accounts||[]).includes(a))S.set.accounts=[...(S.set.accounts||[]),a];a.name=v.name.trim();if(v.who)a.who=v.who;else delete a.who;a.balance=n;a.at=Date.now();a.date=TODAY;if(v.def)S.set.defAcc=a.id;else if(S.set.defAcc===a.id)delete S.set.defAcc;saveSet();close()};
  const draw=()=>{const inp=h('input',{class:'amt',type:'number',inputMode:'decimal',value:v.bal,placeholder:'0','aria-label':'Сколько сейчас',on:{input:e=>v.bal=e.target.value}});
    rc(box,h('h3',null,'Счёт'),
      field('Название',h('input',{type:'text',value:v.name,placeholder:'например, Kaspi Gold',on:{input:e=>v.name=e.target.value}})),
      field('Остаток сейчас',inp),
      h('p',{class:'muted',style:'font-size:12px;margin:-6px 0 12px'},'Сверьте с приложением банка или кошельком. Дальше остаток будет меняться сам по записям с этим счётом.'),
      vis('people').length?field('Владелец',pick('people',v.who,id=>{v.who=v.who===id?'':id;draw()})):null,
      h('p',{class:'muted',style:'font-size:12px;margin:-6px 0 10px'},'Записи этого человека без указанного счёта будут списываться отсюда.'),
      h('button',{type:'button',class:'chip'+(v.def?' on':''),style:'margin:4px 0 14px',on:{click:()=>{v.def=!v.def;draw()}}},'Основной счёт для общих записей'),
      h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Отмена'),h('button',{class:'btn pri',on:{click:save}},'Сохранить')));
    setTimeout(()=>inp.focus(),60)};
  draw();
}
const mrow=(label,val,o={})=>h(o.fn?'button':'div',{class:'mr'+(o.cls?' '+o.cls:''),on:o.fn?{click:o.fn}:null},h('span',null,o.ico?ici(o.ico):null,label,o.sub?h('small',null,o.sub):null),h('b',{class:o.vcls||''},val));
// средние траты за месяц по статье (текущий месяц — с пересчётом на полный месяц)
function monthAvg(){
  const ms=[...new Set(S.ops.filter(o=>o.type==='exp'&&o.date).map(o=>o.date.slice(0,7)))].filter(m=>m<=CUR).sort();
  if(!ms.length)return {avg:{},n:0,partial:false};
  const full=ms.filter(m=>m<CUR&&S.ops.filter(o=>o.type==='exp'&&(o.date||'').startsWith(m)).length>=20),use=full.length?full:[CUR],partial=!full.length,tot={};let w=0;
  for(const m of use){const c=calc(m);w++;for(const id in c.fact)tot[id]=(tot[id]||0)+c.fact[id]}
  const avg={};for(const id in tot)avg[id]=tot[id]/Math.max(1,w);return {avg,n:w,partial};
}
function needCard(){
  const f1=CUR+'-01';const rec=S.rec.filter(r=>r.amount&&(!r.from||r.from<=CUR+'-31')&&(!r.to||r.to>=f1));
  const R=rec.reduce((a,r)=>a+(+r.amount||0),0);
  const {avg,partial,n}=monthAvg();const base=Object.keys(avg).filter(k=>catGrp(k)==='base'&&avg[k]>0).sort((a,b)=>avg[b]-avg[a]);
  const B=base.reduce((a,k)=>a+avg[k],0);const E=Object.keys(avg).filter(k=>catGrp(k)==='extra').reduce((a,k)=>a+avg[k],0);
  const r=x=>Math.round(x/100)*100;
  return [sl('Ежемесячные расходы'),h('div',{class:'card mcard'},
    h('div',{class:'mbig',style:'font-size:26px'},(partial?'от ':'≈ ')+money(r(R+B))),
    h('div',{class:'muted',style:'font-size:13px;margin-bottom:6px'},'обязательные платежи и базовые траты, без разовых и необязательных'),
    h('details',{class:'mfold'},h('summary',null,h('span',null,'Обязательные платежи'),h('b',null,money(R))),
      rec.sort((a,b)=>b.amount-a.amount).map(x=>mrow(x.name,est(x.amount,x.est),{sub:[x.who?nm('people',x.who):'',x.day?x.day+'-го':''].filter(Boolean).join(' · ')}))),
    h('details',{class:'mfold'},h('summary',null,h('span',null,'Базовые траты'),h('b',null,'≈ '+money(r(B)))),
      base.map(k=>mrow(nm('exp',k),'≈ '+money(r(avg[k])),{ico:catIco('exp',k),fn:()=>openCatOps(calc(M),k)})),
      h('p',{class:'muted',style:'font-size:12px;margin:6px 0 0'},partial?`Пока есть только этот месяц, поэтому это траты с 1 по ${+TODAY.slice(8)} ${mName(CUR).split(' ')[0].toLowerCase().slice(0,3)}. За полный месяц выйдет больше. Со следующего месяца будет считаться среднее по прошлым месяцам.`:`Средние траты за ${n} ${n===1?'месяц':n<5?'месяца':'месяцев'}.`)),
    E?mrow('Необязательные в среднем','≈ '+money(r(E))+' в месяц',{cls:'warn'}):null)];
}
// продукты: из чего складываются (по заметкам к тратам)
const FOOD=[['Мясо и рыба','мяс конин говяд говяж баран куриц курин окороч филе фарш рыб колбас сосис сардел бекон ветчин печень'],
  ['Крупы и макароны','рис гречк макарон лапш круп мука муки овсян перлов пшен булгур спагет'],
  ['Молочка и яйца','молок кефир сыр творог сметан йогурт сливк айран яйц запеканк'],
  ['Овощи и фрукты','овощ картош картоф морков лук капуст помидор томат огур мандарин банан яблок фрукт зелен чеснок свёкл свекл перец лимон апельсин груш'],
  ['Хлеб и выпечка','хлеб каравай батон лепёш лепеш булк багет'],
  ['Масло, соусы, специи','подсолнеч масл кетчуп майонез соус специ соль сахар какао уксус'],
  ['Сладкое и снеки','торт шоколад конфет печенье чипс семечк сухарик морожен пончик вафл пирожн снек'],
  ['Напитки','вода воды сок кола пепси чай кофе пиво газиров лимонад'],
  ['Полуфабрикаты','пельмен вареник манты полуфабр наггет']].map(([n,w])=>[n,w.split(' ')]);
function foodSplit(ops){
  const res=FOOD.map(([n])=>({n,v:0,ops:[]}));const none={n:'Без описания',v:0,ops:[]};
  for(const o of ops){const t=' '+(o.note||'').toLowerCase().replace(/ё/g,'е')+' ';const hit=[];
    FOOD.forEach(([n,ws],i)=>{if(ws.some(w=>new RegExp('[^а-я]'+w.replace(/ё/g,'е')).test(t)))hit.push(i)});
    if(!hit.length){none.v+=+o.amount||0;none.ops.push(o);continue}
    for(const i of hit){res[i].v+=(+o.amount||0)/hit.length;res[i].ops.push(o)}}
  return [...res.filter(x=>x.v),none].filter(x=>x.v).sort((a,b)=>(a===none)-(b===none)||b.v-a.v);
}
// ---------- обзор: крупные плитки → подробности → отдельные записи (всё нажимается и меняется) ----------
const SUBS={
  prod:FOOD,
  kommun:[['Свет','свет электр'],['Отопление','отоплен тепл'],['Вода','вод канал'],['Мусор','мусор'],['Подъезд','подъезд'],['Газ','газ'],['Интернет','интернет']].map(([n,w])=>[n,w.split(' ')]),
  dom:[['Свет','свет электр'],['Отопление','отоплен тепл'],['Вода','водоканал канал'],['Мусор','мусор'],['Подъезд','подъезд'],['Для дома','гирлянд штор тряп посуд полот лампоч']].map(([n,w])=>[n,w.split(' ')]),
  eda:[['Кафе и рестораны','кафе ресторан'],['Кофе','кофе'],['Выпечка и перекус','пирож самс пончик круассан выпеч'],['Фастфуд и пицца','пицц бургер шаурм донер суп'],['Доставка','доставк']].map(([n,w])=>[n,w.split(' ')]),
  energ:[['Энергетики','энергет горилл'],['Пиво','пиво'],['Снеки','чипс шоколад']].map(([n,w])=>[n,w.split(' ')])
};
function splitOps(ops,dict){
  const res=dict.map(([n])=>({n,v:0,ops:[]}));const none={n:'Без описания',v:0,ops:[]};
  for(const o of ops){const t=' '+(o.note||'').toLowerCase().replace(/ё/g,'е')+' ';const hit=[];
    dict.forEach(([n,ws],i)=>{if(ws.some(w=>new RegExp('[^а-яa-z]'+w.replace(/ё/g,'е')).test(t)))hit.push(i)});
    if(!hit.length){none.v+=+o.amount||0;none.ops.push(o);continue}
    for(const i of hit){res[i].v+=(+o.amount||0)/hit.length;res[i].ops.push(o)}}
  return [...res.filter(x=>x.v),none].filter(x=>x.v).sort((a,b)=>(a===none)-(b===none)||b.v-a.v);
}
const opSort=(a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0);
const opLi=o=>{const plus=o.type==='inc'||o.type==='carry';if(o.type==='carry')return h('button',{class:'li',on:{click:()=>openOp(o)}},h('div',{class:'t'},h('div',null,'Остаток на начало месяца'),h('small',null,[dShort(o.date),o.note].filter(Boolean).join(' · '))),h('div',{class:'num pos'},'+'+money(o.amount)));return h('button',{class:'li',on:{click:()=>openOp(o)}},h('div',{class:'t'},h('div',null,o.note||nm(o.type,o.cat)),h('small',null,[dShort(o.date),o.note?nm(o.type,o.cat):null,o.who?nm('people',o.who):null].filter(Boolean).join(' · '))),h('div',{class:'num'+(plus?' pos':'')},(plus?'+':'−')+money(o.amount)))};
const opList=ops=>ops.length?h('div',{class:'card',style:'padding:0 16px'},[...ops].sort(opSort).map(opLi)):h('p',{class:'empty'},'Записей нет');
const mbars=(items,mx)=>h('div',{class:'card mcard'},items.map(x=>h('button',{class:'mbar',on:{click:x.fn}},h('span',null,x.ico?ici(x.ico):null,x.n),h('i',null,h('em',{style:`width:${Math.max(2,x.v/Math.max(1,mx)*100)}%`})),h('b',null,money(Math.round(x.v))))));
const tileB=(lbl,val,sub,fn,cls)=>h('button',{class:'card mtile'+(cls?' '+cls:''),on:{click:fn}},h('div',{class:'mtl1'},h('span',null,lbl),ic('chev')),h('div',{class:'mbig'+(String(val).startsWith('−')?' w':'')},val),sub?h('div',{class:'mtsub'},sub):null);
const mgo=(k,x={})=>push({v:'mdet',k,m:M,...x});

function moneyNow(c){
  const bals=ACCS().map(a=>({a,...accBal(a)}));const anySet=bals.some(x=>x.set);
  const cash=anySet?bals.reduce((s,x)=>s+x.b,0):c.rest;const sv=savedNow();const svT=sumV(sv);
  const debts=openDebts();const back=S.ops.filter(o=>o.type==='inc'&&o.cat==='vozvrat'&&!o.debt).reduce((a,o)=>a+(+o.amount||0),0);
  const dtT=Math.max(0,debts.reduce((a,d)=>a+d.left,0)-back);
  return {bals,anySet,cash,sv,svT,debts,dtT};
}
function freeNow(c,cash){
  const ev=(timeline(c,true)||[]).filter(e=>!isOff(e)).sort((a,b)=>(a.d??99)-(b.d??99)||(a.amt-b.amt));
  const offN=(timeline(c,true)||[]).filter(isOff);
  const nextInc=ev.find(e=>e.inc);const before=ev.filter(e=>!e.inc&&e.d!=null&&(!nextInc||e.d<=nextInc.d));
  const pay=-before.reduce((a,e)=>a+e.amt,0);return {ev,nextInc,pay,free:cash-pay,offN};
}
function mOverview(c){
  const mon=mName(M).split(' ')[0].toLowerCase();const out=[];
  const cats=Object.keys(c.fact).filter(k=>c.fact[k]>0).sort((a,b)=>c.fact[b]-c.fact[a]);
  if(M===CUR){
    const n=moneyNow(c),f=freeNow(c,n.cash);
    out.push(tileB('Баланс',money(n.cash+n.svT),[`на счетах ${money(n.cash)}`,n.svT?`накопления ${money(n.svT)}`:null,n.dtT?`вам должны ${money(n.dtT)}`:null].filter(Boolean).join(' · '),()=>mgo('money')));
    out.push(tileB(f.nextInc?`Можно потратить до ${f.nextInc.d}-го`:'Можно потратить до конца месяца',(f.free<0?'−':'')+money(Math.abs(f.free)),[f.pay?`после платежей на ${money(f.pay)}`:'платежей до этого дня нет',f.offN.length?`без учёта: ${f.offN.map(e=>e.name).join(', ')}`:null].filter(Boolean).join(' · '),()=>mgo('cal')));
  }else out.push(tileB('Осталось за месяц',money(c.rest),`было ${money(c.carry)} · пришло ${money(c.inc)} · ушло ${money(c.exp+c.debt+c.save)}`,()=>mgo('ops')));
  out.push(h('div',{class:'mgr2'},
    tileB('Потрачено',money(c.exp),cats.slice(0,3).map(k=>nm('exp',k)).join(', ')||'расходов нет',()=>mgo('exp')),
    tileB('Пришло',money(c.inc),c.expect?`ещё ожидается ${est(c.expect,c.expectEst)}`:(c.back?`+ возвраты ${money(c.back)}`:'доходы за месяц'),()=>mgo('inc'))));
  if(cats.length)out.push(sl(`Траты за ${mon}`,h('button',{on:{click:()=>mgo('exp')}},'подробнее')),mbars(cats.slice(0,6).map(k=>({n:nm('exp',k),v:c.fact[k],ico:catIco('exp',k),fn:()=>mgo('cat',{cat:k})})),c.fact[cats[0]]));
  if(M===CUR){const f1=CUR+'-01';const R_=S.rec.filter(r=>r.amount&&(!r.from||r.from<=CUR+'-31')&&(!r.to||r.to>=f1)).reduce((a,r)=>a+(+r.amount||0),0);
    out.push(tileB('Ежемесячные расходы',(needBase().partial?'от ':'≈ ')+money(Math.round((R_+needBase().B)/100)*100),'обязательные платежи и базовые траты',()=>mgo('need')))}
  return out;
}
function needBase(){const {avg,partial,n}=monthAvg();const base=Object.keys(avg).filter(k=>catGrp(k)==='base'&&avg[k]>0).sort((a,b)=>avg[b]-avg[a]);return {avg,partial,n,base,B:base.reduce((a,k)=>a+avg[k],0)}}

function mDetView(p){
  const m=p.m||M,c=calc(m),mon=mName(m).split(' ')[0].toLowerCase();
  const T={money:'Баланс',pay:'Платежи до конца месяца',cal:'Движение средств · '+mon,exp:'Траты · '+mon,inc:'Доходы · '+mon,need:'Ежемесячные расходы',ops:'Записи · '+mon,
    cat:nm('exp',p.cat)+' · '+mon,icat:nm('inc',p.cat)+' · '+mon,sub:(p.sub||'')+' · '+mon,save:'Накопления',who:(p.who?nm('people',p.who):'Не указано')+' · '+mon}[p.k]||'Деньги';
  const add=p.k==='cat'?()=>openOp({type:'exp',cat:p.cat,date:m===CUR?TODAY:m+'-01'}):p.k==='icat'?()=>openOp({type:'inc',cat:p.cat}):p.k==='money'?null:()=>openOp({});
  backTop(T,...(add?[icBtn('plus','Новая запись',add)]:[]));
  const body=({money:dMoney,pay:dCal,cal:dCal,exp:dExp,inc:dInc,need:dNeed,ops:dOps,cat:dCat,icat:dICat,sub:dSub,save:dSave,who:dWho})[p.k];
  rc(app,body?body(c,p,m):h('p',{class:'empty'},'Нет данных'));
}
function dMoney(c){
  const n=moneyNow(c);const out=[h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},'Всего средств'),h('div',{class:'mbig'},money(n.cash+n.svT)),h('div',{class:'muted',style:'font-size:13px'},'на счетах и в накоплениях. Нажмите на строку, чтобы изменить.'))];
  out.push(sl('На счетах',h('span',null,money(n.cash))),h('div',{class:'card mcard'},n.bals.map(x=>mrow(x.a.name,x.set||x.b?money(x.b):'указать',{fn:()=>openAcc(x.a),sub:x.set?(x.a.date===TODAY?'сверено сегодня':'сверено '+dShort(x.a.date)):'нажмите и укажите остаток',vcls:x.set?'':'mute'})),
    !n.anySet?mrow('По записям',money(c.rest),{sub:'пока счета не сверены, считаю по записям'}):null,
    n.anySet&&Math.abs(n.cash-c.rest)>=1000?h('p',{class:'muted',style:'font-size:12px;margin:8px 0 0'},`По записям за месяц выходит ${money(c.rest)}. Разница ${money(Math.abs(n.cash-c.rest))} — возможно, что-то не записано или счёт давно не сверяли.`):null));
  out.push(h('button',{class:'btn',style:'width:100%',on:{click:()=>openAcc({id:'a'+Date.now().toString(36),name:''})}},'+ Добавить счёт'));
  if(n.svT)out.push(sl('Накопления',h('span',null,money(n.svT))),h('div',{class:'card mcard'},Object.keys(n.sv).map(k=>{const [ct,w]=k.split('|');return mrow((ct?nm('save',ct):'Без статьи')+(w&&w!=='common'?' · '+nm('people',w):''),money(n.sv[k]),{fn:()=>mgo('save',{cat:ct,who:w})})})));
  const backOps=S.ops.filter(o=>o.type==='inc'&&o.cat==='vozvrat'&&!o.debt);const back=backOps.reduce((a,o)=>a+(+o.amount||0),0);
  if(n.dtT||n.debts.length)out.push(sl('Вам должны',h('span',null,money(n.dtT))),h('div',{class:'card mcard'},n.debts.map(d=>mrow(debtName(d.o),money(d.left),{fn:()=>openOp(d.o),sub:[d.o.who?nm('people',d.o.who):'',dShort(d.o.date),d.got?'вернули '+money(d.got):''].filter(Boolean).join(' · ')})),
    back?mrow('Возвраты без указания долга','−'+money(back),{vcls:'mute',sub:'нажмите на возврат и выберите, за какой он долг',fn:()=>backOps.length===1?openOp(backOps[0]):mgo('icat',{cat:'vozvrat',m:M})}):null));
  out.push(h('button',{class:'btn',style:'width:100%;margin-top:14px',on:{click:()=>openOp({type:'save',cat:'dep'})}},'Пополнить накопления'),
    h('button',{class:'btn',style:'width:100%;margin-top:8px',on:{click:()=>openOp({type:'inc',cat:'izdep'})}},'Снять с накоплений'));
  return out;
}
function dSave(c,p){
  const ops=S.ops.filter(o=>((o.type==='save'&&(o.cat||'')===(p.cat||''))||(o.type==='inc'&&o.cat==='izdep'&&(o.from||'dep')===(p.cat||'dep')))&&(o.who||'')===(p.who||''));
  const tot=ops.reduce((a,o)=>a+(o.type==='save'?1:-1)*(+o.amount||0),0);
  return [h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},(p.cat?nm('save',p.cat):'Накопления')+(p.who&&p.who!=='common'?' · '+nm('people',p.who):'')),h('div',{class:'mbig'},money(tot)),h('div',{class:'muted',style:'font-size:13px'},'«−» — снятия. Нажмите на запись, чтобы изменить.')),
    h('div',{class:'acts',style:'margin:0 0 4px'},h('button',{class:'btn',on:{click:()=>openOp({type:'inc',cat:'izdep',who:p.who||'',note:'Снятие с накоплений'},'Снять с накоплений')}},'Снять на счёт'),h('button',{class:'btn',on:{click:()=>openOp({type:'save',cat:p.cat||'dep',who:p.who||'',note:'Пополнение накоплений'},'Пополнить накопления')}},'Пополнить')),
    sl('Пополнения и снятия'),h('div',{class:'card',style:'padding:0 16px'},[...ops].sort(opSort).map(o=>h('button',{class:'li',on:{click:()=>openOp(o)}},h('div',{class:'t'},h('div',null,o.note||(o.type==='save'?'Пополнение':'Снятие')),h('small',null,dShort(o.date))),h('div',{class:'num'+(o.type==='save'?' pos':'')},(o.type==='save'?'+':'−')+money(o.amount)))))];
}
// нажатие на запланированное: отметить оплаченным/полученным или изменить
function planAct(e){
  const {box,close}=sheet();const go=fn=>()=>{close();fn()};
  const pay=e.inc?go(()=>e.p?gotPinc(e.p):null):go(()=>openOp({type:'exp',cat:(e.r||e.one||{}).cat||'',amount:Math.abs(e.amt),who:(e.r||e.one||{}).who||'',note:e.name,date:TODAY,...(e.r?{rec:e.r.id}:{}),...(e.one?{one:e.one.id}:{})},'Оплачено'));
  rc(box,h('h3',null,e.name),h('p',{class:'muted',style:'margin:-4px 0 12px'},(e.d?e.d+'-го · ':'')+(e.inc?'+':'−')+est(Math.abs(e.amt),e.est)),
    h('button',{class:'btn pri',style:'width:100%',on:{click:pay}},e.inc?'Пришло — записать доход':'Оплачено — записать расход'),
    h('button',{class:'btn',style:'width:100%;margin-top:8px',on:{click:go(()=>e.r?openRec(e.r):e.p?openPinc(e.p):e.one?openOne(e.one):null)}},e.inc?'Изменить ожидаемый доход':'Изменить платёж'),
    h('button',{class:'btn',style:'width:100%;margin-top:8px',on:{click:go(()=>toggleOff(e))}},isOff(e)?'Снова учитывать в расчётах':'Не учитывать в расчётах'),
    e.r&&e.d?h('button',{class:'btn',style:'width:100%;margin-top:8px',on:{click:go(async()=>{const r=e.r;const sk=[...new Set([...(r.skip||[]),M+'-'+pad(e.d)])];const {id,...rest}=r;if(await put('rec',r.id,{...rest,skip:sk}))toast('Убрано: '+e.d+'-го в этом месяце')})}},'Убрать только '+e.d+'-го в этом месяце'):null,
    e.r||e.one?h('button',{class:'btn del',style:'width:100%;margin-top:8px',on:{click:go(()=>e.r?openRec(e.r):openOne(e.one))}},'Удалить совсем…'):null,
    h('button',{class:'btn ghost',style:'width:100%;margin-top:8px',on:{click:close}},'Закрыть'));
}
// календарь месяца: что пришло и ушло по дням и сколько осталось после каждого
function dCal(c,p,m){
  const n=c.n,td=m===CUR?+TODAY.slice(8):(m<CUR?n+1:0),mon=mName(m).split(' ')[0].toLowerCase().slice(0,3);
  const now=m===CUR?moneyNow(c):null;const plan=m===CUR?(timeline(c,true)||[]):[];
  const days={};const add=(d,row)=>(days[d]=days[d]||[]).push(row);
  for(const o of c.ops){if(o.type==='carry')continue;const d=+String(o.date).slice(8);if(!(d>=1&&d<=n))continue;
    const a=+o.amount||0;
    if(o.type==='inc')add(d,{name:o.note||nm('inc',o.cat),sub:NOTINC.includes(o.cat)?nm('inc',o.cat)+' · не входит в доходы':nm('inc',o.cat),amt:a,inc:true,muted:NOTINC.includes(o.cat),fn:()=>openOp(o)});
    else if(o.type==='save')add(d,{name:o.note||'Пополнение накоплений',sub:'в накопления · не входит в расходы',amt:-a,muted:true,fn:()=>openOp(o)});
    else if(o.type==='debt')add(d,{name:debtName(o),sub:'выдан долг',amt:-a,muted:true,fn:()=>openOp(o)});
    else if(o.type==='exp'&&catGrp(o.cat)==='oblig')add(d,{name:o.note||nm('exp',o.cat),sub:nm('exp',o.cat),amt:-a,fn:()=>openOp(o)});
    else if(o.type==='exp'){days[d]=days[d]||[];let g=days[d].find(x=>x.misc);if(!g){g={misc:true,name:'Прочие траты',amt:0,ops:[]};days[d].push(g)}g.amt-=a;g.ops.push(o)}}
  for(const e of plan){if(e.d==null||e.d<td)continue;const off=isOff(e);add(e.d,{name:e.name,sub:off?'не учитывается':e.inc?'ожидается':e.r?'каждый месяц':'по плану',amt:e.amt,inc:e.inc,plan:true,est:e.est,off,ev:e,fn:()=>planAct(e)})}
  const dayOps=(d,ops)=>{const {box,close}=sheet();rc(box,h('h3',null,'Траты · '+d+' '+mon),h('div',{class:'card',style:'padding:0 16px'},[...ops].sort(opSort).map(o=>h('button',{class:'li',on:{click:()=>{close();openOp(o)}}},h('div',{class:'t'},h('div',null,o.note||nm('exp',o.cat)),h('small',null,nm('exp',o.cat))),h('div',{class:'num'},'−'+money(o.amount))))),h('button',{class:'btn',style:'width:100%;margin-top:12px',on:{click:close}},'Закрыть'))};
  let bal=c.carry;const out=[h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},'Было на 1-е'),h('div',{class:'mbig'},money(c.carry)),
    h('div',{class:'muted',style:'font-size:13px'},'По дням: что пришло, что ушло и сколько осталось после этого. Курсивом — то, что ещё впереди. Снимите галочку слева, чтобы посчитать без этого платежа или дохода: например, если деньги могут не прийти.'))];
  const rowEl=(x,d)=>{if(!x.off)bal+=x.amt;const fn=x.misc?()=>dayOps(d,x.ops):x.fn;
    if(x.ev)return h('div',{class:'cr tg'+(x.plan?' plan':'')+(x.off?' off':'')},
      h('button',{class:'crt'+(x.off?'':' on'),'aria-label':x.off?'Учитывать в расчётах':'Не учитывать в расчётах',on:{click:()=>toggleOff(x.ev)}},x.off?'':ic('check')),
      h('button',{class:'crn',on:{click:fn}},x.name,h('small',null,x.sub)),
      h('b',{class:x.inc?'pos':''},(x.amt>=0?'+':'−')+est(Math.abs(x.amt),x.est)),h('small',{class:'crb'+(bal<0?' neg':'')},x.off?'—':money(bal)));
    return h(fn?'button':'div',{class:'cr'+(x.plan?' plan':'')+(x.muted?' mut':''),on:fn?{click:fn}:null},
      h('span',{class:'crn'},x.name,x.misc?h('small',null,x.ops.length+' '+(x.ops.length===1?'трата':x.ops.length<5?'траты':'трат')):x.sub?h('small',null,x.sub):null),
      h('b',{class:x.inc?'pos':''},(x.amt>=0?'+':'−')+est(Math.abs(x.amt),x.est)),h('small',{class:'crb'+(bal<0?' neg':'')},money(bal)))};
  const nowEl=()=>{const diff=now.cash-bal;bal=now.cash;return h('div',{class:'cnow'},h('span',null,'Сейчас на счетах'),h('b',null,money(now.cash)),Math.abs(diff)>=1?h('small',null,'на '+money(Math.abs(diff))+(diff>0?' больше':' меньше')+', чем по записям'):null)};
  let shownNow=false;
  for(let d=1;d<=n;d++){
    if(now&&!shownNow&&d>td){shownNow=true;out.push(nowEl())}
    const rs=days[d];if(!rs||!rs.length)continue;
    rs.sort((a,b)=>(b.inc?1:0)-(a.inc?1:0)||(a.misc?1:0)-(b.misc?1:0));
    out.push(h('div',{class:'cday'+(d===td?' today':'')},dName(`${m}-${pad(d)}`)+(d===td?' · сегодня':'')),h('div',{class:'card',style:'padding:2px 16px'},rs.map(x=>rowEl(x,d))));
  }
  if(now&&!shownNow)out.push(nowEl());
  const und=plan.filter(e=>e.d==null);
  if(und.length)out.push(h('div',{class:'cday'},'Без даты'),h('div',{class:'card',style:'padding:2px 16px'},und.map(e=>rowEl({name:e.name,sub:'укажите день в платеже',amt:e.amt,plan:true,est:e.est,fn:e.r?()=>openRec(e.r):null},0))));
  out.push(h('div',{class:'cnow'},h('span',null,m===CUR?'Останется к концу месяца':'Осталось'),h('b',{class:bal<0?'neg':''},(bal<0?'−':'')+money(Math.abs(bal)))));
  out.push(h('button',{class:'btn',style:'width:100%;margin-top:12px',on:{click:()=>openPay({})}},'+ Платёж на будущее'));
  return out;
}
function dExp(c,p,m){
  const cats=Object.keys(c.fact).filter(k=>c.fact[k]>0).sort((a,b)=>c.fact[b]-c.fact[a]);
  const out=[h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},'Потрачено за '+mName(m).toLowerCase()),h('div',{class:'mbig'},money(c.exp)),h('div',{class:'muted',style:'font-size:13px'},cats.length+' '+(cats.length===1?'статья':cats.length<5?'статьи':'статей')+'. Нажмите на статью, чтобы увидеть, из чего она сложилась.'))];
  if(!cats.length)return [...out,h('p',{class:'empty'},'Трат нет')];
  out.push(sl('По статьям'),mbars(cats.map(k=>({n:nm('exp',k),v:c.fact[k],ico:catIco('exp',k),fn:()=>mgo('cat',{cat:k,m})})),c.fact[cats[0]]));
  const g={};for(const k of cats)(g[catGrp(k)]=g[catGrp(k)]||[]).push(k);
  out.push(sl('По группам'),h('div',{class:'card mcard'},Object.keys(GRP).filter(k=>g[k]).map(k=>{const s=g[k].reduce((a,x)=>a+c.fact[x],0);return mrow(GRP[k][0],money(s),{sub:g[k].map(x=>nm('exp',x)).join(', '),cls:k==='extra'?'warn':''})}),h('p',{class:'muted',style:'font-size:12px;margin:8px 0 0'},'Группу статьи можно поменять внутри статьи.')));
  const who={};for(const o of c.ops)if(o.type==='exp')who[o.who||'']=(who[o.who||'']||0)+(+o.amount||0);
  const wk=Object.keys(who).filter(k=>who[k]).sort((a,b)=>who[b]-who[a]);
  if(wk.length)out.push(sl('Чьи траты'),mbars(wk.map(k=>({n:k?nm('people',k):'Не указано',v:who[k],fn:()=>mgo('who',{who:k,m})})),who[wk[0]]));
  return out;
}
function dCat(c,p,m){
  const k=p.cat;const ops=c.ops.filter(o=>o.type==='exp'&&o.cat===k);const tot=c.fact[k]||0;
  const out=[h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},nm('exp',k)),h('div',{class:'mbig'},money(tot)),
    h('div',{class:'muted',style:'font-size:13px'},ops.length+' '+(ops.length===1?'трата':ops.length<5?'траты':'трат')+(c.plan[k]?` · план ${money(c.plan[k])}`:'')+(c.exp?` · ${Math.round(tot/c.exp*100)}% всех трат`:'')))];
  const dict=SUBS[k];
  if(dict&&ops.length){const parts=splitOps(ops,dict);if(parts.length>1||parts[0].n!=='Без описания'){
    out.push(sl('Из чего сложилось'),mbars(parts.map(x=>({n:x.n,v:x.v,fn:()=>mgo('sub',{cat:k,sub:x.n,m})})),parts[0].v),
      h('p',{class:'muted',style:'font-size:12px;margin:6px 4px 0'},'Считаю по заметкам к тратам. Если в одной покупке несколько товаров, сумма делится между ними поровну. Чем подробнее заметка («мясо», «свет»), тем точнее разбивка.'))}}
  out.push(sl('Все траты',h('button',{on:{click:()=>openOp({type:'exp',cat:k,date:m===CUR?TODAY:m+'-01'})}},'+ добавить')),opList(ops));
  out.push(sl('Группа статьи'),h('div',{class:'chips'},Object.keys(GRP).map(g=>h('button',{type:'button',class:'chip sm'+(catGrp(k)===g?' on':''),on:{click:()=>{setCatGrp(k,g);render()}}},GRP[g][0]))));
  return out;
}
function dSub(c,p){const ops=c.ops.filter(o=>o.type==='exp'&&o.cat===p.cat);const part=splitOps(ops,SUBS[p.cat]||[]).find(x=>x.n===p.sub)||{v:0,ops:[]};
  return [h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},nm('exp',p.cat)+' → '+p.sub),h('div',{class:'mbig'},'≈ '+money(Math.round(part.v))),h('div',{class:'muted',style:'font-size:13px'},part.ops.length+' покуп. Нажмите, чтобы изменить сумму, статью или заметку.')),sl('Покупки'),opList(part.ops)]}
function dWho(c,p){const ops=c.ops.filter(o=>o.type==='exp'&&(o.who||'')===(p.who||''));
  return [h('div',{class:'card mcard'},h('div',{class:'mbig'},money(ops.reduce((a,o)=>a+(+o.amount||0),0))),h('div',{class:'muted',style:'font-size:13px'},ops.length+' трат')),sl('Траты'),opList(ops)]}
function dInc(c,p,m){
  const by={},nb={};for(const o of c.ops)if(o.type==='inc'){const t=NOTINC.includes(o.cat)?nb:by;t[o.cat||'']=(t[o.cat||'']||0)+(+o.amount||0)}const nk=Object.keys(nb);
  const ks=Object.keys(by).sort((a,b)=>by[b]-by[a]);
  return [h('div',{class:'card mcard'},h('div',{class:'muted',style:'font-size:13px'},'Пришло за '+mName(m).toLowerCase()),h('div',{class:'mbig'},money(c.inc)),c.carry?h('div',{class:'muted',style:'font-size:13px'},'плюс было на 1-е '+money(c.carry)):null),
    ks.length?sl('По статьям'):null,ks.length?mbars(ks.map(k=>({n:nm('inc',k),v:by[k],ico:catIco('inc',k),fn:()=>mgo('icat',{cat:k,m})})),by[ks[0]]):h('p',{class:'empty'},'Доходов нет'),
    c.pinc.length?sl('Ожидается',h('button',{on:{click:()=>openPinc({})}},'+ добавить')):null,c.pinc.length?h('div',{class:'card',style:'padding:0 16px'},c.pinc.map(pincRow)):null,
    nk.length?sl('Переводы и возвраты',h('span',null,money(c.back))):null,nk.length?mbars(nk.map(k=>({n:nm('inc',k),v:nb[k],ico:catIco('inc',k),fn:()=>mgo('icat',{cat:k,m})})),Math.max(...nk.map(k=>nb[k]))):null,
    nk.length?h('p',{class:'muted',style:'font-size:12px;margin:6px 4px 0'},'Возвраты долгов и снятия с накоплений не входят в доходы: это ваши же средства.'):null,
    sl('Было на 1-е'),opList(c.ops.filter(o=>o.type==='carry'))];
}
function dICat(c,p){const ops=c.ops.filter(o=>o.type==='inc'&&(o.cat||'')===p.cat);
  return [h('div',{class:'card mcard'},h('div',{class:'mbig'},money(ops.reduce((a,o)=>a+(+o.amount||0),0))),h('div',{class:'muted',style:'font-size:13px'},ops.length+' поступл.')),sl('Поступления',h('button',{on:{click:()=>openOp({type:'inc',cat:p.cat})}},'+ добавить')),opList(ops)]}
function dOps(c){return mOps(c)}
function dNeed(){return needCard().slice(1)}
function mOps(c){
  const q=(OQ||'').trim().toLowerCase();const list=c.ops.filter(o=>(OF==='all'||o.type===OF)&&(!q||[o.note,nm(o.type,o.cat),String(o.amount)].join(' ').toLowerCase().includes(q))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));
  const out=[h('input',{type:'search',class:'opq',value:OQ,placeholder:'Поиск: заметка, статья или сумма',on:{input:e=>{OQ=e.target.value;const p=e.target.selectionStart;render();const i=app.querySelector('.opq');if(i){i.focus();try{i.setSelectionRange(p,p)}catch(_){}}}}}),h('div',{class:'chips',style:'margin-bottom:6px'},[['all','Все'],...TYPES.slice(0,4)].map(([k,l])=>h('button',{class:'chip sm'+(OF===k?' on':''),on:{click:()=>{OF=k;render()}}},l)))];
  if(!list.length)out.push(h('p',{class:'empty',style:'margin-top:14px'},'Записей нет. Добавьте через карандаш сверху.'));
  let last='',grp=null;
  for(const o of list){
    if(o.date!==last){last=o.date;const dsum=list.filter(x=>x.date===o.date&&x.type==='exp').reduce((a,x)=>a+(+x.amount||0),0);out.push(h('div',{class:'day',style:'display:flex;justify-content:space-between'},h('span',null,o.date?dName(o.date):'без даты'),dsum?h('span',null,'−'+money(dsum)):null));grp=h('div',{class:'card',style:'padding:0 16px'});out.push(grp)}
    const plus=o.type==='inc'||o.type==='carry';
    grp.append(h('button',{class:'li',on:{click:()=>openOp(o)}},h('div',{class:'t'},h('div',null,o.type==='carry'?'Остаток на начало месяца':[CATLIB[o.type]?cI(o.type,o.cat):null,o.note||nm(o.type,o.cat)]),h('small',null,[o.type==='carry'?null:(o.type!=='exp'?TL[o.type]+' · ':'')+nm(o.type,o.cat),o.who?nm('people',o.who):null].filter(Boolean).join(' · '))),h('div',{class:'num'+(plus?' pos':'')},(plus?'+':'−')+money(o.amount))));
  }
  return out;
}
// «Платежи»: все будущие и прошедшие платежи и ожидаемые доходы, не только этого месяца
const MSH=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const ymLbl=ym=>ym?MSH[+ym.slice(5,7)-1]+(ym.slice(0,4)!==CUR.slice(0,4)?' '+ym.slice(2,4):''):'';
const PF={tab:'rec',past:false};
function recGroups(){const g={};for(const r of S.rec){const k=(r.name||'')+'|'+(r.who||'');(g[k]=g[k]||[]).push(r)}
  return Object.values(g).map(rs=>{rs.sort((a,b)=>(a.from||'').localeCompare(b.from||''));const f1=CUR+'-01';
    const cur=rs.find(r=>(!r.from||r.from<=CUR+'-31')&&(!r.to||r.to>=f1));const next=rs.find(r=>r.from&&r.from>CUR+'-31');
    const end=rs.some(r=>!r.to)?'':rs.map(r=>r.to).sort().pop();const done=!!end&&end<f1;
    return {rs,cur,next,end,done,name:rs[0].name,who:rs[0].who,day:(cur||next||rs[rs.length-1]).day}})
  .sort((a,b)=>(a.done-b.done)||(+((b.cur||b.next||{}).amount)||0)-(+((a.cur||a.next||{}).amount)||0))}
const segTxt=r=>{const f=(r.from||'').slice(0,7),t=(r.to||'').slice(0,7);return !f&&!t?'всегда':f===t?ymLbl(f):(f?ymLbl(f):'…')+' – '+(t?ymLbl(t):'без конца')};
function openRecGroup(g){const {box,close}=sheet();
  rc(box,h('h3',null,g.name),h('p',{class:'muted',style:'margin:-4px 0 12px'},[g.who?nm('people',g.who):null,g.day?'до '+g.day+'-го':null].filter(Boolean).join(' · ')),
    h('div',{class:'card',style:'padding:0 16px'},g.rs.map(r=>h('button',{class:'li',on:{click:()=>{close();openRec(r)}}},h('div',{class:'t'},h('div',null,segTxt(r)),r.note?h('small',null,r.note):null),h('div',{class:'num'},money(r.amount||0))))),
    h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:()=>{close();const l=g.rs[g.rs.length-1];const {id,...rest}=l;openRec({...rest,from:'',to:''})}}},'+ другая сумма')));
}
const onePaid=x=>S.ops.some(o=>o.one===x.id);
const oneDate=x=>(x.month||'')+'-'+pad(dayOf(x.day)||1);
function payOne(x){openOp({type:'exp',cat:x.cat||'',amount:x.amount,who:x.who||'',note:x.name,date:TODAY,one:x.id},'Оплачено')}
function mPlan(c){
  const pickCat=()=>{const {box,close}=sheet();rc(box,h('h3',null,'Лимит на категорию'),h('p',{class:'muted'},'Выберите статью, на которую хотите поставить лимит в месяц.'),h('div',{class:'card',style:'padding:0 16px'},vis('exp').filter(x=>!(+x.limit>0)).map(x=>h('button',{class:'li',on:{click:()=>{close();openLimit(x)}}},h('div',{class:'t'},h('div',null,x.name),c.fact[x.id]?h('small',null,`в этом месяце ${money(c.fact[x.id])}`):null)))),h('button',{class:'btn',style:'width:100%;margin-top:12px',on:{click:close}},'Закрыть'))};
  const withL=vis('exp').filter(x=>+x.limit>0);
  const tabs=[['rec','Регулярные'],['one','Разовые'],['inc','Доходы'],['lim','Лимиты']];
  const add={rec:()=>openRec({}),one:()=>openOne({}),inc:()=>openPinc({}),lim:pickCat}[PF.tab];
  let body;
  if(PF.tab==='rec'){const gs=recGroups();const act=gs.filter(g=>!g.done),old=gs.filter(g=>g.done);
    const row=g=>{const r=g.cur||g.next;const sub=[g.who?nm('people',g.who):null,g.day?'до '+g.day+'-го':null,g.cur?null:g.next?'с '+ymLbl(g.next.from.slice(0,7)):'закончился',g.end?'до '+ymLbl(g.end.slice(0,7)):null,g.rs.length>1?'сумма меняется':null].filter(Boolean).join(' · ');
      return h('button',{class:'li',on:{click:()=>g.rs.length>1?openRecGroup(g):openRec(g.rs[0])}},h('div',{class:'t'},h('div',null,g.name),h('small',null,sub)),h('div',{class:'num'+(r&&r.est?' approx':'')},r&&r.amount?est(r.amount,r.est):'—'))};
    const tot=act.reduce((a,g)=>a+(g.cur?+g.cur.amount||0:0),0);
    body=[h('p',{class:'muted',style:'margin:0 6px 8px'},act.length?`В этом месяце регулярные платежи — ${money(tot)}. Нажмите на платёж, чтобы увидеть суммы по месяцам.`:'Кредиты, рассрочки, подписки, связь, аренда — то, что повторяется каждый месяц.'),
      act.length?h('div',{class:'card',style:'padding:0 16px'},act.map(row)):h('p',{class:'empty'},'Пока нет.'),
      old.length?[h('button',{class:'btn ghost',style:'width:100%;margin-top:6px',on:{click:()=>{PF.past=!PF.past;render()}}},PF.past?'Скрыть закончившиеся':'Закончившиеся ('+old.length+')'),PF.past?h('div',{class:'card',style:'padding:0 16px;margin-top:8px'},old.map(row)):null]:null]}
  else if(PF.tab==='one'){const all=[...S.one].sort((a,b)=>oneDate(a).localeCompare(oneDate(b)));
    const wait=all.filter(x=>!onePaid(x)),paid=all.filter(onePaid).reverse();
    const row=x=>{const late=!onePaid(x)&&oneDate(x)<TODAY;return h('div',{class:'pir'},h('button',{class:'pit',on:{click:()=>openOne(x)}},h('b',null,x.name),h('small',{class:late?'warn':''},[dayOf(x.day)?dayOf(x.day)+' '+ymLbl(x.month):ymLbl(x.month),x.who?nm('people',x.who):null,nm('exp',x.cat),late?'срок прошёл':null].filter(Boolean).join(' · '))),
      h('div',{class:'pia'},h('b',{class:x.est?'approx':''},est(x.amount,x.est)),onePaid(x)?h('small',{class:'pos'},'оплачено ✓'):h('button',{class:'pib',on:{click:()=>payOne(x)}},'Отметить оплату')))};
    body=[h('p',{class:'muted',style:'margin:0 6px 8px'},'Платежи один раз: сеанс, оплата курса, ремонт. Когда заплатите, нажмите «Отметить оплату» — запишется расход. Если платёж перенесли, откройте его и поменяйте дату.'),
      sl('Предстоят'),wait.length?h('div',{class:'card',style:'padding:4px 16px'},wait.map(row)):h('p',{class:'empty'},'Ничего не запланировано.'),
      paid.length?[sl('Оплачено'),h('div',{class:'card',style:'padding:4px 16px'},paid.slice(0,PF.past?99:5).map(row)),paid.length>5?h('button',{class:'btn ghost',style:'width:100%;margin-top:6px',on:{click:()=>{PF.past=!PF.past;render()}}},PF.past?'Свернуть':'Показать все ('+paid.length+')'):null]:null]}
  else if(PF.tab==='inc'){const cc=calc(CUR);const mon=S.pinc.filter(x=>x.kind==='monthly'),once=S.pinc.filter(x=>x.kind!=='monthly').sort((a,b)=>(a.month||'').localeCompare(b.month||''));
    const st=x=>{if(x.kind==='monthly'?((!x.from||x.from<=CUR)&&(!x.to||x.to>=CUR)):x.month===CUR){const y=cc.pinc.find(p=>p.id===x.id);return y&&y.got?{got:y.got}:{wait:true}}return {}};
    const row=x=>{const s2=st(x);const when=x.kind==='monthly'?[x.when?x.when+'-го':null,x.from?'с '+ymLbl(x.from):null,x.to?'по '+ymLbl(x.to):null].filter(Boolean).join(' · '):[x.when?x.when:null,ymLbl(x.month)].filter(Boolean).join(' ');
      return h('div',{class:'pir'},h('button',{class:'pit',on:{click:()=>openPinc(x)}},h('b',null,x.name),h('small',null,[x.who?nm('people',x.who):null,when].filter(Boolean).join(' · '))),
        h('div',{class:'pia'},h('b',{class:x.est&&!s2.got?'approx':''},s2.got?money(s2.got):est(x.amount,x.est)),s2.got?h('small',{class:'pos'},'в этом месяце пришло ✓'):s2.wait?h('button',{class:'pib',on:{click:()=>gotPinc(x)}},'Отметить приход'):x.kind!=='monthly'&&x.month<CUR?h('small',{class:'muted'},'прошло'):null))};
    body=[h('p',{class:'muted',style:'margin:0 6px 8px'},'Что должно прийти. Если доход той же статьи уже записан в этом месяце, он засчитывается сам.'),
      sl('Каждый месяц'),mon.length?h('div',{class:'card',style:'padding:4px 16px'},mon.map(row)):h('p',{class:'empty'},'Зарплата, стипендия — пока нет.'),
      sl('Один раз'),once.length?h('div',{class:'card',style:'padding:4px 16px'},once.filter(x=>PF.past||!(x.month<CUR)).map(row),!PF.past&&once.some(x=>x.month<CUR)?h('button',{class:'btn ghost',style:'width:100%;margin:6px 0',on:{click:()=>{PF.past=true;render()}}},'Показать прошедшие'):null):h('p',{class:'empty'},'Оплата заказа, возврат долга — пока нет.')]}
  else body=[h('p',{class:'muted',style:'margin:0 6px 8px'},'Лимит — сколько можно потратить на статью за месяц. Показан расход за '+mName(M).toLowerCase()+'.'),
    withL.length?h('div',{class:'card',style:'padding:4px 16px'},withL.map(x=>{const p=c.parts[x.id];return prow(x.name,c.fact[x.id]||0,c.plan[x.id],p&&p.est,()=>openLimit(x))})):h('p',{class:'empty'},'Лимитов нет. Например, можно ограничить такси.')];
  return [
    c.total?h('div',{class:'hero',style:'text-align:left'},h('div',{class:'lbl'},'Запланировано на '+mName(M).toLowerCase()),h('div',{class:'big',style:'margin-bottom:8px'},money(c.total)),
      h('div',{class:'lines'},h('div',{class:'ln'},h('span',null,'Из этого уже ушло'),h('b',null,money(c.spentPlan))),h('div',{class:'ln'},h('span',null,'Ещё уйдёт по плану'),h('b',null,money(c.remain))),h('div',{class:'ln'},h('span',null,c.zap<0?'На план не хватает':'После плана останется'),h('b',null,money(Math.abs(c.zap)))))):null,
    h('div',{class:'seg sm',style:'margin-top:12px'},tabs.map(([k,l])=>h('button',{class:PF.tab===k?'on':'',on:{click:()=>{PF.tab=k;PF.past=false;render()}}},l))),
    sl({rec:'Регулярные платежи',one:'Разовые платежи',inc:'Ожидаемые доходы',lim:'Лимиты на статьи'}[PF.tab],h('button',{on:{click:add}},'+ добавить')),
    body];
}
function openLimit(x){
  const c=calc(M);const p=c.parts[x.id]||{lim:0,rec:0,one:0};let v=p.lim;
  const {box,close}=sheet();const step=()=>v>=20000?5000:1000;
  const inp=h('input',{type:'number',inputMode:'numeric',class:'amt',value:v||'',placeholder:'0',on:{input:e=>{v=+e.target.value||0;upd()}}});
  const info=h('div',{class:'muted'});
  const upd=()=>{const pl=v+p.rec+p.one,f=c.fact[x.id]||0;rc(info,h('div',null,'Итого план на месяц: ',h('b',{style:'color:var(--ink)'},money(pl)),p.rec||p.one?` (лимит ${money(v)}${p.rec?' + регулярные '+money(p.rec):''}${p.one?' + разовые '+money(p.one):''})`:''),h('div',null,`Потрачено ${money(f)}, `+(f>pl?`перерасход ${money(f-pl)}`:`останется ${money(pl-f)}`)))};
  rc(box,h('h3',null,x.name),h('p',{class:'muted'},'Сколько всего можно потратить на эту статью за месяц. Каждый месяц одинаково.'),
    field('Лимит в месяц',h('div',{class:'step'},h('button',{class:'icb','aria-label':'Меньше',on:{click:()=>{v=Math.max(0,v-step());inp.value=v||'';upd()}}},'−'),inp,h('button',{class:'icb','aria-label':'Больше',on:{click:()=>{v+=step();inp.value=v;upd()}}},'+'))),
    info,actions(false,null,()=>{x.limit=Math.max(0,Math.round(v));saveSet();close()},close));
  upd();
}
// сумма с калькулятором: «650+650», «3*90»
function calcAmt(t){t=String(t||'').replace(/\s/g,'').replace(/,/g,'.');if(!t)return 0;if(!/^[0-9.+\-*\/()]+$/.test(t))return NaN;
  try{const r=Function('"use strict";return ('+t.replace(/[+\-*\/]+$/,'')+')')();return isFinite(r)?Math.round(r*100)/100:NaN}catch(e){return NaN}}
// недавние разные записи — для повтора в одно касание
function recentOps(type){const seen=new Set(),out=[];for(const x of [...S.ops].filter(o=>o.type===type&&o.amount).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))){const k=x.cat+'|'+(x.note||'').toLowerCase()+'|'+x.amount;if(seen.has(k))continue;seen.add(k);out.push(x);if(out.length>=6)break}return out}
const shiftDate=(d,k)=>{const [y,m,dd]=d.split('-').map(Number);const t=new Date(y,m-1+k,1);const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(Math.min(dd,last))};
function openOp(o,title){
  const ppl=vis('people');
  const v={type:o.type||'exp',cat:o.cat||'',amount:o.amount??'',who:o.who??(ppl[0]?ppl[0].id:''),date:o.date||(M===CUR?TODAY:M+'-01'),note:o.note||'',debt:o.debt||'',to:o.to||(o.type==='debt'&&o.cat&&o.cat!=='debt_other'?nm('debt',o.cat):''),acc:o.acc||accOf({who:o.who??(ppl[0]?ppl[0].id:'')})};
  const {box,close}=sheet();const err=h('div',{class:'err'});let first=true;
  const save=async()=>{const a=calcAmt(v.amount);if(!(a>0)){err.textContent='Укажите сумму';return}if(v.type==='debt'){if(!v.to.trim()){err.textContent='Укажите, кому дали';return}v.cat=v.cat||'debt_other'}else if(v.type!=='carry'&&!v.cat){err.textContent='Выберите статью';return}if(!v.date){err.textContent='Выберите дату';return}
    if(await put('ops',o.id,{type:v.type,cat:v.type==='carry'?'':v.cat,amount:a,who:v.who,date:v.date,note:v.note.trim(),...(v.type!=='carry'&&v.acc?{acc:v.acc}:{}),...(v.type==='inc'&&v.cat==='vozvrat'&&v.debt?{debt:v.debt}:{}),...(v.type==='debt'?{to:v.to.trim()}:{}),createdAt:o.createdAt||Date.now(),...(o.pinc?{pinc:o.pinc}:{}),...(o.rec?{rec:o.rec}:{}),...(o.one?{one:o.one}:{})})){S.lastAcc=v.acc;close();toast('Записано')}};
  let allCats=false;
  const freq=k=>{const f={},lim=addD(TODAY,-60);for(const x of S.ops)if(x.type===k&&(x.date||'')>=lim)f[x.cat]=(f[x.cat]||0)+1;return f};
  const catPick=()=>{const all=vis(v.type);if(all.length<=9||allCats)return pick(v.type,v.cat,id=>{v.cat=id;draw()});
    const f=freq(v.type);const top=[...all].sort((a,b)=>(f[b.id]||0)-(f[a.id]||0)).slice(0,8);if(v.cat&&!top.some(x=>x.id===v.cat)){const c=all.find(x=>x.id===v.cat);if(c)top.push(c)}
    return h('div',{class:'chips'},top.map(x=>h('button',{type:'button',class:'chip'+(v.cat===x.id?' on':''),on:{click:()=>{v.cat=x.id;draw()}}},cI(v.type,x.id),x.name)),h('button',{type:'button',class:'chip',style:'border-style:dashed',on:{click:()=>{allCats=true;draw()}}},'Все статьи ('+all.length+')'))};
  const yest=addD(TODAY,-1);
  const draw=()=>{const hint=h('div',{class:'amth'});const showHint=()=>{const t=String(v.amount);hint.textContent=/[+\-*\/]/.test(t.replace(/^-/,''))&&calcAmt(t)>0?'= '+money(calcAmt(t)):''};
    const amt=h('input',{class:'amt',type:'text',inputMode:'decimal',value:v.amount,placeholder:'0','aria-label':'Сумма',on:{input:e=>{v.amount=e.target.value;showHint()}}});setTimeout(showHint,0);
    const amtBox=h('div',{class:'amtw'},amt,h('button',{type:'button',class:'chip sm amtp',on:{click:()=>{v.amount=String(v.amount||'')+'+';amt.value=v.amount;amt.focus();showHint()}}},'+'));
    const rec=o.id?[]:recentOps(v.type);
    const types=TYPES.filter(t=>t[0]!=='carry'||v.type==='carry');
    rc(box,h('h3',null,title||(o.id?'Запись':'Новая запись')),
      rec.length&&!title?field('Повторить недавнюю',h('div',{class:'chips rec'},rec.map(x=>h('button',{type:'button',class:'chip sm',on:{click:()=>{Object.assign(v,{cat:x.cat,amount:String(x.amount),note:x.note||'',who:x.who??v.who});if(!v.accSet)v.acc=x.acc||accOf({who:v.who});draw()}}},(x.note||nm(x.type,x.cat))+' · '+money(x.amount))))):null,
      field('Сумма',h('div',null,amtBox,hint)),
      field('Тип',chips(types.map(t=>t[1]),TL[v.type],l=>{const k=TYPES.find(t=>t[1]===l)[0];if(k!==v.type){v.type=k;allCats=false;v.cat=k!=='carry'&&vis(k).length===1?vis(k)[0].id:''}draw()})),
      v.type==='debt'?field('Кому',h('div',null,h('input',{type:'text',value:v.to,placeholder:'имя или кто это',on:{input:e=>v.to=e.target.value}}),
        (()=>{const ns=[...new Set(S.ops.filter(x=>x.type==='debt').map(debtName).filter(n=>n&&n!=='Долг'))].slice(0,8);return ns.length?h('div',{class:'chips',style:'margin-top:8px'},ns.map(n=>h('button',{type:'button',class:'chip sm'+(v.to===n?' on':''),on:{click:()=>{v.to=n;draw()}}},n))):null})())):
      v.type==='carry'?null:field('Статья',vis(v.type).length||v.cat?catPick():h('p',{class:'muted'},'Нет статей — добавьте их в настройках.')),
      ppl.length?field('Кто',pick('people',v.who,id=>{v.who=v.who===id?'':id;if(!v.accSet&&!o.acc)v.acc=accOf({who:v.who});draw()})):null,
      v.type==='inc'&&v.cat==='vozvrat'?field('За какой долг',(()=>{const ds=S.ops.filter(x=>x.type==='debt'&&(x.id===v.debt||(+x.amount||0)-debtGot(x)>0));return ds.length?h('div',{class:'chips'},ds.map(x=>h('button',{type:'button',class:'chip sm'+(v.debt===x.id?' on':''),on:{click:()=>{v.debt=v.debt===x.id?'':x.id;draw()}}},debtName(x)+' · '+money((+x.amount||0)-debtGot(x)+(x.id===o.debt?+o.amount||0:0))))):h('p',{class:'muted'},'Открытых долгов нет.')})()):null,
      v.type!=='carry'&&ACCS().length>1?field('Счёт',pick('accounts',v.acc,id=>{v.acc=id;v.accSet=true;draw()})):null,
      field('Дата',h('div',null,h('div',{class:'chips',style:'margin-bottom:8px'},[['Сегодня',TODAY],['Вчера',yest]].map(([l,d])=>h('button',{type:'button',class:'chip sm'+(v.date===d?' on':''),on:{click:()=>{v.date=d;draw()}}},l)),o.id?[['← месяц',-1],['месяц →',1]].map(([l,k])=>h('button',{type:'button',class:'chip sm',on:{click:()=>{v.date=shiftDate(v.date,k);draw()}}},l)):null),h('input',{type:'date',value:v.date,on:{input:e=>{v.date=e.target.value;draw()}}}))),
      field('Заметка',h('input',{type:'text',value:v.note,placeholder:'что именно, например «мясо» или «свет»',on:{input:e=>v.note=e.target.value}})),err,
      o.id&&o.type!=='carry'?h('button',{type:'button',class:'btn ghost',style:'width:100%;margin-top:10px',on:{click:()=>{close();openOp({type:o.type,cat:o.cat,amount:o.amount,who:o.who,note:o.note,acc:o.acc,date:TODAY},'Повторить запись')}}},'Повторить сегодня'):null,
      actions(!!o.id,()=>remove('ops',o.id),save,close));
    if(first&&!o.id){first=false;setTimeout(()=>amt.focus(),60)}};
  draw();
}
function openRec(r){return openPay({...r,_k:'rec'})}
function openRecOld(r){
  const ds0=Array.isArray(r.days)&&r.days.length?r.days:(r.day?[r.day]:[]);
  const v={name:r.name||'',amount:(ds0.length>1?(r.each??''):(r.amount??'')),est:!!r.est,cat:r.cat||'',who:r.who||'',from:r.from||'',to:r.to||'',note:r.note||'',day:ds0.join(', ')};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.name.trim()){err.textContent='Укажите название';return}
    const ds=[...new Set(String(v.day).split(/[^0-9]+/).filter(Boolean).map(x=>Math.min(31,Math.max(1,+x))))].sort((a,b)=>a-b);const one=v.amount===''?null:+v.amount;
    if(await put('rec',r.id,{name:v.name.trim(),amount:one==null?null:one*Math.max(1,ds.length),each:ds.length>1?one:null,days:ds.length>1?ds:null,est:v.est,cat:v.cat,who:v.who,from:v.from,to:v.to,note:v.note.trim(),day:ds.length?ds[0]:null})){close();toast('Сохранено')}};
  const draw=()=>rc(box,h('h3',null,r.id?'Регулярный платёж':'Новый регулярный платёж'),h('p',{class:'muted',style:'margin:-4px 0 12px;font-size:13px'},'Повторяется каждый месяц в указанные дни. Срок «по какое» можно не заполнять — тогда без конца.'),
    field('Название',h('input',{type:'text',value:v.name,on:{input:x=>v.name=x.target.value}})),
    field('Сумма одного платежа',h('input',{type:'number',inputMode:'numeric',value:v.amount,on:{input:x=>v.amount=x.target.value}})),
    field('Дни списания',h('input',{type:'text',inputMode:'numeric',value:v.day,placeholder:'например, 10 или 1, 10, 20',on:{input:x=>v.day=x.target.value}})),
    h('p',{class:'muted',style:'font-size:12px;margin:-6px 0 10px'},'Если платёж несколько раз в месяц (например, сеансы), укажите все числа через запятую — за месяц выйдет сумма × количество дней.'),
    field('Сумма',chips(['Точная','Примерная'],v.est?'Примерная':'Точная',x=>{v.est=x==='Примерная';draw()})),
    field('Статья в плане',pick('exp',v.cat,id=>{v.cat=id;draw()},[{id:'',name:'Не учитывать'}])),
    vis('people').length?field('Кто платит',pick('people',v.who,id=>{v.who=v.who===id?'':id;draw()})):null,
    h('div',{class:'cash'},field('С какого',h('input',{type:'date',value:v.from,on:{input:x=>v.from=x.target.value}})),field('По какое',h('input',{type:'date',value:v.to,on:{input:x=>v.to=x.target.value}}))),
    field('Заметка',h('input',{type:'text',value:v.note,on:{input:x=>v.note=x.target.value}})),err,
    actions(!!r.id,()=>remove('rec',r.id),save,close));
  draw();
}
function openExpect(c){
  const {box,close}=sheet();
  const wait=c.pinc.filter(x=>!x.got),got=c.pinc.filter(x=>x.got);
  rc(box,h('h3',null,'Ожидаемые доходы · '+mName(M)),
    h('div',{class:'fsum'},h('b',null,est(c.expect,c.expectEst)),h('span',{class:'muted'},'ещё не пришло'+(c.expectEst?' · ~ — примерная сумма':''))),
    wait.length?h('div',{class:'card',style:'padding:4px 14px'},wait.map(x=>{const r=pincRow(x);r.addEventListener('click',()=>close(),true);return r})):h('p',{class:'empty'},'Всё пришло'),
    got.length?[sl('Уже пришло'),h('div',{class:'card',style:'padding:4px 14px'},got.map(x=>{const r=pincRow(x);r.addEventListener('click',()=>close(),true);return r}))]:null,
    h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:()=>{close();openPinc({})}}},'+ доход')));
}
function pincRow(x){
  const when=x.kind==='monthly'?(x.when?x.when+' числа каждый месяц':'каждый месяц'):(x.when?x.when+' '+mName(x.month).split(' ')[0].toLowerCase():mName(x.month));
  return h('div',{class:'pir'},h('button',{class:'pit',on:{click:()=>openPinc(x)}},h('b',null,x.name),h('small',null,[x.who?nm('people',x.who):null,when].filter(Boolean).join(' · '))),
    h('div',{class:'pia'},h('b',{class:x.est&&!x.got?'approx':''},x.got?money(x.got):est(x.amount,x.est)),
      x.got?h('small',{class:'pos'},'пришло ✓'):h('button',{class:'pib',on:{click:()=>gotPinc(x)}},'Отметить приход')))}
function gotPinc(x){openOp({type:'inc',cat:x.cat||'',amount:x.amount||'',who:x.who||'',note:x.name,pinc:x.id,date:M===CUR?TODAY:M+'-01'},'Пришёл доход')}
function openPinc(x){
  const v={name:x.name||'',amount:x.amount??'',est:x.est??true,who:x.who??'',cat:x.cat||'',kind:x.kind||'once',month:x.month||M,when:x.when||'',from:x.from||M,to:x.to||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.name.trim()){err.textContent='Впиши, что за доход';return}if(!(+v.amount>0)){err.textContent='Впиши сумму';return}
    const d={name:v.name.trim(),amount:+v.amount,est:v.est,who:v.who,cat:v.cat,kind:v.kind,when:v.when.trim()};
    if(v.kind==='monthly'){d.from=v.from;d.to=v.to}else d.month=v.month;
    if(await put('pinc',x.id,d)){close();toast('Сохранено')}};
  const mstep=(k)=>h('div',{class:'step'},h('button',{class:'icb','aria-label':'Раньше',on:{click:()=>{v[k]=shift(v[k]||M,-1);draw()}}},'‹'),h('b',{style:'flex:1;text-align:center'},v[k]?mName(v[k]):'без конца'),h('button',{class:'icb','aria-label':'Позже',on:{click:()=>{v[k]=shift(v[k]||M,1);draw()}}},'›'));
  const draw=()=>rc(box,h('h3',null,x.id?'Ожидаемый доход':'Новый ожидаемый доход'),
    field('Что',h('input',{type:'text',value:v.name,placeholder:'например, стипендия',on:{input:e=>v.name=e.target.value}})),
    field('Сумма',h('input',{type:'number',inputMode:'numeric',value:v.amount,on:{input:e=>v.amount=e.target.value}})),
    field('Сумма',chips(['Точная','Примерная'],v.est?'Примерная':'Точная',y=>{v.est=y==='Примерная';draw()})),
    vis('people').length?field('Чей',pick('people',v.who,id=>{v.who=v.who===id?'':id;draw()})):null,
    vis('inc').length?field('Статья',pick('inc',v.cat,id=>{v.cat=v.cat===id?'':id;draw()})):null,
    field('Как часто',chips(['Один раз','Каждый месяц'],v.kind==='monthly'?'Каждый месяц':'Один раз',y=>{v.kind=y==='Каждый месяц'?'monthly':'once';draw()})),
    field('Какого числа',h('input',{type:'text',value:v.when,placeholder:'например, 10 или 20–25',on:{input:e=>v.when=e.target.value}})),
    v.kind==='monthly'?[field('С какого месяца',mstep('from')),field('По какой',h('div',null,mstep('to'),v.to?h('button',{class:'btn ghost',style:'margin-top:6px;width:100%',on:{click:()=>{v.to='';draw()}}},'Без конца'):null))]:field('Месяц',mstep('month')),err,
    actions(!!x.id,()=>remove('pinc',x.id),save,close));
  draw();
}
// ---------- «+» в финансах: что добавить ----------
function finAdd(){
  const {box,close}=sheet();
  const it=(i,t,s,fn)=>h('button',{class:'lr',on:{click:()=>{close();fn()}}},h('span',{class:'li2'},ic(i)),h('span',{class:'t'},h('b',null,t),h('span',{class:'meta'},s)));
  rc(box,h('h3',null,'Добавить'),h('div',{class:'list'},
    it('money','Расход или доход','деньги уже потрачены или пришли',()=>openOp({})),
    it('repeat','Платёж на будущее','один раз или каждый месяц: рассрочка, подписка, сеанс',()=>openPay({})),
    it('pbag','Ожидаемый доход','зарплата, стипендия, оплата заказа',()=>openPinc({})),
    it('cart','Покупка на потом','список того, что хочется купить',()=>openBuy({prio:'need'})),
    it('bank','Счёт','карта, наличные, кошелёк',()=>openAcc({id:'a'+Date.now().toString(36),name:''}))));
}
// платёж на будущее: один раз (S.one) или каждый месяц (S.rec) — в одном окне
function openPay(x){
  const isRec=x._k?x._k==='rec':!!(x.id&&S.rec.some(r=>r.id===x.id));const ds0=Array.isArray(x.days)&&x.days.length?x.days:(x.day?[x.day]:[]);
  const v={rep:x._k?x._k==='rec':(x.id?isRec:false),name:x.name||'',amount:(ds0.length>1?(x.each??''):(x.amount??'')),est:!!x.est,cat:x.cat||'',who:x.who||'',
    date:x.month?(x.month+'-'+pad(dayOf(x.day)||1)):(M===CUR?TODAY:M+'-01'),day:ds0.join(', '),from:x.from||'',to:x.to||'',note:x.note||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.name.trim()){err.textContent='Укажите, за что платёж';return}const one=+String(v.amount).replace(',','.');if(!(one>0)){err.textContent='Укажите сумму';return}if(!v.cat){err.textContent='Выберите статью';return}
    let ok;if(v.rep){const ds=[...new Set(String(v.day).split(/[^0-9]+/).filter(Boolean).map(z=>Math.min(31,Math.max(1,+z))))].sort((a,b)=>a-b);if(!ds.length){err.textContent='Укажите день месяца';return}
      ok=await put('rec',isRec?x.id:null,{name:v.name.trim(),amount:one*ds.length,each:ds.length>1?one:null,days:ds.length>1?ds:null,day:ds[0],est:v.est,cat:v.cat,who:v.who,from:v.from,to:v.to,note:v.note.trim()})}
    else{if(!v.date){err.textContent='Выберите дату';return}ok=await put('one',!isRec?x.id:null,{name:v.name.trim(),amount:one,est:v.est,cat:v.cat,who:v.who,month:v.date.slice(0,7),day:String(+v.date.slice(8)),note:v.note.trim()})}
    if(ok&&x.id&&isRec!==v.rep)await remove(isRec?'rec':'one',x.id);
    if(ok){close();toast('Сохранено')}};
  const draw=()=>rc(box,h('h3',null,x.id?'Платёж':'Платёж на будущее'),
    field('Как часто',chips(['Один раз','Каждый месяц'],v.rep?'Каждый месяц':'Один раз',y=>{v.rep=y==='Каждый месяц';if(v.rep&&!v.day)v.day=String(+v.date.slice(8)||1);draw()})),
    field('За что',h('input',{type:'text',value:v.name,placeholder:v.rep?'например, рассрочка или подписка':'например, оплата курса',on:{input:e=>v.name=e.target.value}})),
    field(v.rep?'Сумма одного платежа':'Сумма',h('input',{type:'number',inputMode:'decimal',value:v.amount,on:{input:e=>v.amount=e.target.value}})),
    chips(['Точная','Примерная'],v.est?'Примерная':'Точная',y=>{v.est=y==='Примерная';draw()}),
    v.rep?field('Дни месяца',h('input',{type:'text',inputMode:'numeric',value:v.day,placeholder:'например, 17 или 1, 10, 20',on:{input:e=>v.day=e.target.value}})):field('Дата',h('input',{type:'date',value:v.date,on:{input:e=>v.date=e.target.value}})),
    v.rep?h('p',{class:'muted',style:'font-size:12px;margin:-6px 0 10px'},'Несколько платежей в месяц — укажите числа через запятую.'):null,
    v.rep?h('div',{class:'cash'},field('С какого',h('input',{type:'date',value:v.from,on:{input:e=>v.from=e.target.value}})),field('По какое (необязательно)',h('input',{type:'date',value:v.to,on:{input:e=>v.to=e.target.value}}))):null,
    field('Статья',pick('exp',v.cat,id=>{v.cat=id;draw()})),
    vis('people').length?field('Кто платит',pick('people',v.who,id=>{v.who=v.who===id?'':id;draw()})):null,
    field('Заметка',h('input',{type:'text',value:v.note,placeholder:'необязательно',on:{input:e=>v.note=e.target.value}})),err,
    actions(!!x.id,()=>remove(isRec?'rec':'one',x.id),save,close));
  draw();
}
function openOne(x){return openPay({...x,_k:'one'})}
function openOneOld(x){
  const v={name:x.name||'',amount:x.amount??'',est:!!x.est,cat:x.cat||'',month:x.month||M};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.name.trim()){err.textContent='Впиши, на что';return}if(!(+v.amount>0)){err.textContent='Впиши сумму';return}if(!v.cat){err.textContent='Выбери статью';return}
    if(await put('one',x.id,{name:v.name.trim(),amount:+v.amount,est:v.est,cat:v.cat,month:v.month})){close();toast('Сохранено')}};
  const draw=()=>rc(box,h('h3',null,x.id?'Разовая трата':'Новая разовая трата'),
    field('На что',h('input',{type:'text',value:v.name,placeholder:'например, жёсткий диск',on:{input:e=>v.name=e.target.value}})),
    field('Сумма',h('input',{type:'number',inputMode:'numeric',value:v.amount,on:{input:e=>v.amount=e.target.value}})),
    field('Сумма',chips(['Точная','Примерная'],v.est?'Примерная':'Точная',y=>{v.est=y==='Примерная';draw()})),
    field('Статья',pick('exp',v.cat,id=>{v.cat=id;draw()})),
    field('Месяц',h('div',{class:'step'},h('button',{class:'icb','aria-label':'Раньше',on:{click:()=>{v.month=shift(v.month,-1);draw()}}},'‹'),h('b',{style:'flex:1;text-align:center'},mName(v.month)),h('button',{class:'icb','aria-label':'Позже',on:{click:()=>{v.month=shift(v.month,1);draw()}}},'›'))),err,
    actions(!!x.id,()=>remove('one',x.id),save,close));
  draw();
}

// ---------- покупки ----------
const YR={open:null};const YCOL=['#e8a65a','#8b6cf0','#5aa9e6','#bb6bd9','#f2c94c','#6fcf97','#ef6a5f','#f28fb3','#56ccf2','#a0d468'];
const YPOS=[0,1,2,3,5,6,7,8];const YICONS=['pruler','pmoon','pgame','pgrad','dumb','heart','pheart','car','pnote','pmega','money','star','book','plant','run','phouse'];
function yearDoc(){return (S.year||[]).find(x=>x.id==='2027')}
async function saveYear(d){const {id,...r}=d;return put(pc('year'),'2027',r)}
function yearView(){
  const Y=yearDoc();
  backTop('План на год',icBtn('edit','Главная цель',()=>editCenter(Y),true));
  if(!Y){rc(app,h('p',{class:'empty'},S.got.has('year')?'Плана пока нет.':'Загружаю…'),S.got.has('year')?h('button',{class:'btn ghost add',on:{click:()=>saveYear({id:'2027',center:'',period:'',themes:[]})}},'+ Создать план'):null);return}
  const th=Y.themes||[];
  const all=th.flatMap(t=>t.items||[]).filter(x=>!x.ai);const done=all.filter(x=>x.done).length;
  const upd=fn=>{const n=JSON.parse(JSON.stringify(Y));fn(n);return saveYear(n)};
  const branch=(t,k)=>{const col=YCOL[k%YCOL.length];const it=t.items||[];const real=it.filter(x=>!x.ai);const dn=real.filter(x=>x.done).length;
    const nextI=it.findIndex(x=>!x.done&&!x.ai);
    return h('div',{class:'tbr',style:`--tc:${col}`},
      h('button',{class:'tbh',on:{click:()=>editTheme(Y,k)}},h('span',{class:'tbi'},ic(t.icon||'star')),h('span',{class:'tbn'},h('b',null,t.name),h('small',null,`${dn} из ${real.length}`)),h('span',{class:'tpb'},h('i',{style:`width:${real.length?dn/real.length*100:0}%`}))),
      h('div',{class:'tch'},it.map((x,j)=>{const st=x.done?'ok':x.ai?'ai':j===nextI?'nx':'lk';
        return h('button',{class:'tnd '+st,on:{click:()=>openStep(Y,k,j)}},h('span',{class:'tdot'},x.done?ic('check'):x.ai?'?':j===nextI?'':ic('lock')),h('span',{class:'ttx'},x.t,x.ai?h('small',null,'предложение — оставить или убрать'):j===nextI?h('small',null,'следующий шаг'):null))}),
        h('button',{class:'tnd add',on:{click:()=>openStep(Y,k,-1)}},h('span',{class:'tdot'},'+'),h('span',{class:'ttx'},'Добавить шаг'))))};
  rc(app,
    h('div',{class:'troot'},h('small',null,Y.period||'план на год'),h('b',null,Y.center||'Главная цель — нажми на карандаш сверху'),h('span',null,`выполнено ${done} из ${all.length}`)),
    h('div',{class:'ttree'},th.map(branch)),
    h('button',{class:'btn ghost add',on:{click:()=>editTheme(Y,-1)}},'+ Новая ветка'),
    h('p',{class:'muted',style:'font-size:12px;margin:10px 0 0'},'Шаги идут по порядку: сделал один — открывается следующий. Нажми на шаг, чтобы отметить, изменить, переставить или удалить. Нажми на название ветки, чтобы её изменить.'));
}
function openStep(Y,k,j){
  const n=JSON.parse(JSON.stringify(Y));const t=n.themes[k];t.items=t.items||[];const isNew=j<0;const x=isNew?{t:'',done:false}:t.items[j];
  const {box,close}=sheet();const save=async()=>{if(!x.t.trim()){toast('Напиши шаг');return}x.t=x.t.trim();if(isNew)t.items.push(x);if(await saveYear(n)){close()}};
  const mv=async d=>{const i2=j+d;if(i2<0||i2>=t.items.length)return;[t.items[j],t.items[i2]]=[t.items[i2],t.items[j]];if(await saveYear(n))close()};
  rc(box,h('h3',null,isNew?'Новый шаг':t.name),
    field('Шаг',h('input',{type:'text',value:x.t,placeholder:'например, сдать на права',on:{input:e=>x.t=e.target.value}})),
    field('Заметка',h('input',{type:'text',value:x.note||'',placeholder:'необязательно',on:{input:e=>x.note=e.target.value}})),
    !isNew?h('div',{class:'chips',style:'margin:4px 0 12px'},
      x.ai?h('button',{class:'chip on',on:{click:async()=>{delete x.ai;if(await saveYear(n))close()}}},'Оставить в плане'):h('button',{class:'chip'+(x.done?' on':''),on:{click:async()=>{x.done=!x.done;if(await saveYear(n))close()}}},x.done?'✓ Сделано':'Отметить сделанным'),
      h('button',{class:'chip',on:{click:()=>mv(-1)}},'↑ Выше'),h('button',{class:'chip',on:{click:()=>mv(1)}},'↓ Ниже')):null,
    actions(!isNew,async()=>{t.items.splice(j,1);return saveYear(n)},save,close));
}
function editTheme(Y,k){
  const n=JSON.parse(JSON.stringify(Y));n.themes=n.themes||[];const isNew=k<0;const t=isNew?{name:'',icon:'star',items:[]}:n.themes[k];
  const {box,close}=sheet();
  rc(box,h('h3',null,isNew?'Новая ветка':'Ветка'),field('Название',h('input',{type:'text',value:t.name||'',placeholder:'например, Здоровье',on:{input:x=>t.name=x.target.value}})),
    field('Иконка',h('div',{class:'chips'},YICONS.map(i=>h('button',{type:'button',class:'chip'+(t.icon===i?' on':''),style:'padding:8px','aria-label':i,on:{click:e=>{t.icon=i;e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));e.currentTarget.classList.add('on')}}},ic(i))))),
    !isNew?h('div',{class:'chips',style:'margin:4px 0 12px'},h('button',{class:'chip',on:{click:async()=>{if(k>0){[n.themes[k-1],n.themes[k]]=[n.themes[k],n.themes[k-1]];if(await saveYear(n))close()}}}},'↑ Выше'),h('button',{class:'chip',on:{click:async()=>{if(k<n.themes.length-1){[n.themes[k+1],n.themes[k]]=[n.themes[k],n.themes[k+1]];if(await saveYear(n))close()}}}},'↓ Ниже')):null,
    actions(!isNew,async()=>{n.themes.splice(k,1);return saveYear(n)},async()=>{if(!t.name.trim()){toast('Назови ветку');return}t.name=t.name.trim();if(isNew)n.themes.push(t);if(await saveYear(n))close()},close));
}
function editCenter(Y){
  const n=JSON.parse(JSON.stringify(Y||{id:'2027',themes:[]}));const {box,close}=sheet();
  rc(box,h('h3',null,'Главная цель'),field('Цель',h('input',{type:'text',value:n.center||'',on:{input:x=>n.center=x.target.value}})),field('Период',h('input',{type:'text',value:n.period||'',placeholder:'например, декабрь 2026 – лето 2027',on:{input:x=>n.period=x.target.value}})),
    actions(false,null,async()=>{if(await saveYear(n)){close();toast('Сохранено')}},close));
}
function notesView(){
  backTop('Заметки',icBtn('plus','Новая заметка',()=>openNote({}),true));
  const ns=[...S.notes].sort((a,b)=>(b.updated||0)-(a.updated||0));
  rc(app,ns.length?list(ns.map(n=>lrow('note',n.title||'Без названия',[n.tags?h('span',null,n.tags):null,h('span',null,(n.body||'').split('\n').find(x=>x.trim())||'')].filter(Boolean),null,()=>openNote(n)))):h('p',{class:'empty'},'Пока пусто. Сюда — идеи для роликов, черновики, мысли.'),
    h('button',{class:'btn ghost add',on:{click:()=>openNote({})}},'+ Новая заметка'));
}
function openNote(n){
  const v={title:n.title||'',tags:n.tags||'',body:n.body||''};
  const {box,close}=sheet();
  const ta=h('textarea',{class:'notebody',placeholder:'текст',on:{input:x=>v.body=x.target.value}});ta.value=v.body;
  rc(box,h('h3',null,n.id?'Заметка':'Новая заметка'),
    field('Название',h('input',{type:'text',value:v.title,on:{input:x=>v.title=x.target.value}})),
    field('Метки',h('input',{type:'text',value:v.tags,placeholder:'например: ролик, идея',on:{input:x=>v.tags=x.target.value}})),
    field('Текст',ta),
    actions(!!n.id,()=>remove(pc('notes'),n.id),async()=>{if(!v.title.trim()&&!v.body.trim()){toast('Пусто');return}if(await put(pc('notes'),n.id,{title:v.title.trim(),tags:v.tags.trim(),body:v.body,created:n.created||Date.now(),updated:Date.now()})){close();toast('Сохранено')}},close));
}
function buyView(){
  backTop('Покупки',icBtn('plus','Новая покупка',()=>openBuy({prio:BF==='done'?'need':BF}),true));
  rc(app,...buyBody());
}
function buyBody(){
  const lst=S.buy.filter(b=>BF==='done'?b.status==='done':(b.prio===BF&&b.status!=='done')).sort((a,b)=>(+a.price||0)-(+b.price||0));
  const total=lst.reduce((s,b)=>s+(+b.price||0),0),ae=lst.some(b=>b.est&&b.price);
  return [h('div',{class:'chips',style:'margin:2px 0 8px'},[...PRIO,['done','Куплено']].map(([k,l])=>h('button',{class:'chip sm'+(BF===k?' on':''),on:{click:()=>{BF=k;render()}}},l))),
    h('p',{class:'muted',style:'margin:0 6px 6px'},`${lst.length} поз. на ${est(total,ae)}`+(ae?' · ≈ — часть цен примерные':'')),
    lst.length?h('div',{class:'list'},lst.map(b=>h('div',{class:'lr'},h('button',{class:'t',style:'text-align:left',on:{click:()=>openBuy(b)}},h('b',null,b.name),h('span',{class:'meta'},b.price?h('span',{class:b.est?'approx':''},est(b.price,b.est)):null,b.cat?h('span',null,nm('buyCats',b.cat)):null,b.note?h('span',null,b.note):null)),
      h('button',{class:'pill '+(b.status||'todo'),on:{click:()=>cycle(b)}},SL[b.status]||SL.todo)))):h('p',{class:'empty'},'Пусто'),
    h('button',{class:'btn ghost add',on:{click:()=>openBuy({prio:BF==='done'?'need':BF})}},'+ Покупка')];
}
function cycle(b){
  const {box,close}=sheet();const cur=b.status||'todo';
  const set=async(st,withOp)=>{if(st!==cur&&!await put('buy',b.id,{...clean(b),status:st}))return;close();
    if(withOp){const bc=L('buyCats').find(x=>x.id===b.cat);openOp({type:'exp',cat:bc&&bc.exp||'',amount:b.price||'',note:b.name},'Трата за покупку')}else if(st!==cur)toast(SL[st])};
  rc(box,h('h3',null,b.name),h('p',{class:'muted'},'Сейчас: '+SL[cur]),
    h('div',{style:'display:flex;flex-direction:column;gap:8px'},
      cur!=='todo'?h('button',{class:'btn',on:{click:()=>set('todo')}},'Не куплено'):null,
      cur!=='chosen'?h('button',{class:'btn',on:{click:()=>set('chosen')}},'Выбрано — присмотрел, ещё не купил'):null,
      cur!=='done'?h('button',{class:'btn pri',on:{click:()=>set('done',true)}},'Куплено и записать трату'):null,
      cur!=='done'?h('button',{class:'btn',on:{click:()=>set('done',false)}},'Куплено, трату не записывать'):null,
      h('button',{class:'btn ghost',on:{click:close}},'Отмена')));
}
function openBuy(b){
  const v={name:b.name||'',cat:b.cat||(vis('buyCats')[0]||{}).id||'',prio:b.prio||'need',price:b.price??'',est:!!b.est,status:b.status||'todo',note:b.note||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.name.trim()){err.textContent='Впиши, что купить';return}
    if(await put('buy',b.id,{name:v.name.trim(),cat:v.cat,prio:v.prio,price:v.price===''?null:+v.price,est:v.est,status:v.status,note:v.note.trim()})){close();toast('Сохранено')}};
  const draw=()=>rc(box,h('h3',null,b.id?'Покупка':'Новая покупка'),
    field('Что купить',h('input',{type:'text',value:v.name,on:{input:x=>v.name=x.target.value}})),
    field('Цена',h('input',{type:'number',inputMode:'numeric',value:v.price,on:{input:x=>v.price=x.target.value}})),
    field('Цена',chips(['Точная','Примерная'],v.est?'Примерная':'Точная',x=>{v.est=x==='Примерная';draw()})),
    field('Приоритет',chips(PRIO.map(p=>p[1]),PL[v.prio],l=>{v.prio=PRIO.find(p=>p[1]===l)[0];draw()})),
    vis('buyCats').length?field('Категория',pick('buyCats',v.cat,id=>{v.cat=id;draw()})):null,
    field('Статус',chips(ST.map(s=>s[1]),SL[v.status],l=>{v.status=ST.find(s=>s[1]===l)[0];draw()})),
    field('Заметка',h('input',{type:'text',value:v.note,on:{input:x=>v.note=x.target.value}})),err,
    b.id&&v.price?h('button',{class:'btn add',on:{click:()=>{close();const bc=L('buyCats').find(x=>x.id===v.cat);openOne({name:v.name,amount:+v.price,est:v.est,cat:bc&&bc.exp||''})}}},'Запланировать на этот месяц'):null,
    actions(!!b.id,()=>remove('buy',b.id),save,close));
  draw();
}

