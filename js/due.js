// Кира — сроки: что с ними бывает, когда день прошёл, и разбор накопившегося
// Срок у дела и платежа по умолчанию желательный: день прошёл — дело спокойно остаётся в списке на сегодня («с 5 дек.»).
// Просроченным становится только то, у чего включён «Крайний срок» (hard:true).
// Поля: задачи и one — hard, kept (дата, когда ответили «ещё нужно»);
// rec — hard, since (когда добавлен), и по отдельным месяцам: move {ключ: новая дата или ''}, paid, skip, kept — списки ключей.
// Ключ платежа — его дата по графику YYYY-MM-DD, у платежа без дня YYYY-MM. Трата помнит его в поле occ.
const LATE0='2026-12'; // раньше этого месяца оплату регулярных платежей отмечать не просили, поэтому не напоминаем
const hung=d=>diffD(TODAY,d); // сколько дней висит
const sinceTxt=d=>hung(d)===1?'со вчера':'с '+dShort(d);
const recDays=r=>Array.isArray(r.days)&&r.days.length>1?[...r.days].sort((a,b)=>a-b):[r.day||dayOf(((r.note||'').match(/(\d+)\s*-?го/)||[])[1])];
const recMulti=r=>Array.isArray(r.days)&&r.days.length>1;
const recEach=r=>recMulti(r)?+r.each||Math.round(r.amount/r.days.length):+r.amount||0;
// ключ сравниваем целиком, если платежей в месяце несколько; если один — достаточно месяца (день могли поменять)
const occIs=(r,x,o)=>recMulti(r)?x===o.key||x===o.date:String(x).slice(0,7)===o.key.slice(0,7);
const occIn=(r,arr,o)=>(arr||[]).some(x=>occIs(r,x,o));
// платежи месяца по графику, без убранных
function recOccs(r,m){
  if(!r.amount||!r.cat||!recOn(r,m))return [];
  return recDays(r).map(d=>d?{key:m+'-'+pad(d),date:m+'-'+pad(Math.min(d,mDays(m)))}:{key:m,date:null})
    .filter(o=>!occIn(r,r.skip,o)&&!(o.date&&((r.from&&o.date<r.from)||(r.to&&o.date>r.to))));
}
// неоплаченные платежи месяца: ключ, действующая дата, сколько осталось заплатить
function recUnpaid(r,m){
  const word=(r.name||'').split(' ')[0].toLowerCase();const each=recEach(r);
  const own=S.ops.filter(o=>o.type==='exp'&&o.rec===r.id&&o.occ);
  const inM=S.ops.filter(o=>o.type==='exp'&&!o.occ&&String(o.date||'').startsWith(m)&&(o.rec===r.id||(!recMulti(r)&&!o.rec&&o.cat===r.cat&&word&&(o.note||'').toLowerCase().includes(word))));
  const sum=a=>a.reduce((s,o)=>s+(+o.amount||0),0);
  let list=recOccs(r,m).filter(o=>!occIn(r,r.paid,o));
  if(recMulti(r))list=list.filter(o=>!own.some(x=>occIs(r,x.occ,o))).slice(inM.length).map(o=>({...o,amt:each}));
  else list=list.map(o=>{const p=sum(inM)+sum(own.filter(x=>occIs(r,x.occ,o)));return {...o,p,amt:each-p}}).filter(o=>o.amt>0);
  return list.map(o=>{const mv=Object.entries(r.move||{}).find(([k])=>occIs(r,k,o));const orig=o.date;const date=mv?(mv[1]||null):orig;
    return {...o,orig,date,open:!!mv&&!mv[1]}})
    .filter(o=>!(o.date&&o.date<TODAY&&((r.est&&o.p>0)||(o.date===o.orig&&r.since&&o.date<r.since))));
}
const monthsBack=()=>{const out=[];for(let m=[LATE0,shift(CUR,-12)].sort()[1];m<CUR;m=shift(m,1))out.push(m);return out};
// регулярные платежи к текущему месяцу: его собственные и неоплаченные из прошлых
function recNow(r){return [...monthsBack(),CUR].flatMap(m=>recUnpaid(r,m)).filter(o=>!o.date||o.date.slice(0,7)<=CUR)}
// сколько регулярный платёж добавляет в план месяца
function recPlan(r,m){
  const each=recEach(r);let v=recOccs(r,m).length*each;if(m!==CUR)return v;
  for(const o of recUnpaid(r,m))if(o.date&&o.date.slice(0,7)>m)v-=o.amt;
  for(const p of monthsBack())for(const o of recUnpaid(r,p))if(!o.date||o.date.slice(0,7)<=m)v+=o.amt;
  for(const o of S.ops)if(o.type==='exp'&&o.rec===r.id&&o.occ&&o.occ.slice(0,7)<m&&String(o.date||'').startsWith(m))v+=+o.amount||0;
  return v;
}
const onePaid=x=>!!x.paid||S.ops.some(o=>o.one===x.id);
const oneDate=x=>{const d=dayOf(x.day);return d&&x.month?x.month+'-'+pad(Math.min(d,mDays(x.month))):null};
// все неоплаченные платежи к текущему месяцу. d — день для расчётов: прошедшие считаются на сегодня
function payDue(){
  const td=+TODAY.slice(8);const ev=[];
  const add=(date,x)=>{const late=!!date&&date<TODAY;ev.push({...x,date,late,d:!date?null:late?td:+date.slice(8)})};
  for(const r of S.rec)for(const o of recNow(r))add(o.date,{r,key:o.key,open:o.open,name:r.name,amt:-o.amt,est:r.est,hard:r.hard});
  for(const x of S.one)if(x.amount&&(x.month||CUR)<=CUR&&!onePaid(x)){const d=oneDate(x);add(d,{one:x,open:!d,name:x.name,amt:-x.amount,est:x.est,hard:x.hard})}
  return ev;
}
const byDate=(a,b)=>(a.date||'9').localeCompare(b.date||'9');
const lateTasks=()=>S.tasks.filter(t=>t.status!=='done'&&t.due&&t.due<TODAY).sort((a,b)=>a.due.localeCompare(b.due));
const latePays=()=>payDue().filter(e=>e.late&&!isOff(e)).sort(byDate);

// ---------- действия ----------
// записать изменение и дать его отменить
async function change(col,id,old,data,msg){if(await put(col,id,data))undoToast(msg,()=>put(col,id,old))}
const dayMsg=d=>!d?'Теперь без срока':d===TODAY?'Перенесено на сегодня':d===addD(TODAY,1)?'Перенесено на завтра':'Перенесено на '+dShort(d);
const moveTask=(t,d)=>change(pc('tasks'),t.id,clean(t),{...clean(t),due:d,...(d?{}:{hard:false})},dayMsg(d));
function movePay(e,d){
  if(e.one){const x=e.one;return change('one',x.id,clean(x),{...clean(x),month:d?d.slice(0,7):CUR,day:d?String(+d.slice(8)):''},dayMsg(d))}
  const r=e.r;return change('rec',r.id,clean(r),{...clean(r),move:{...(r.move||{}),[e.key]:d}},dayMsg(d));
}
const markRec=(e,f,msg)=>change('rec',e.r.id,clean(e.r),{...clean(e.r),[f]:[...new Set([...(e.r[f]||[]),e.key])]},msg);
const payLink=e=>e.r?{rec:e.r.id,occ:e.key}:{one:e.one.id};
function payForm(e){const x=e.r||e.one;openOp({type:'exp',cat:x.cat||'',amount:Math.abs(e.amt),who:x.who||'',note:e.name,date:TODAY,...payLink(e)},'Оплачено')}
// точная сумма записывается сразу, примерную сначала уточняем
async function payNow(e){const x=e.r||e.one;if(e.est||!x.cat){payForm(e);return}
  const id=uid(),who=x.who||'';
  if(await put('ops',id,{type:'exp',cat:x.cat,amount:Math.abs(e.amt),who,date:TODAY,note:e.name,acc:accOf({who})||'',createdAt:Date.now(),...payLink(e)}))undoToast('Оплачено, трата записана',()=>remove('ops',id,true))}
// оплачено, а трату уже записали отдельно
const payDone=e=>e.one?change('one',e.one.id,clean(e.one),{...clean(e.one),paid:TODAY},'Отмечено оплаченным'):markRec(e,'paid','Отмечено оплаченным');
const dropPay=e=>e.one?remove('one',e.one.id):markRec(e,'skip','Убрано, следующий платёж останется');
const dropTask=async t=>{const kids=S.tasks.filter(x=>x.parent===t.id);for(const k of kids)await remove(pc('tasks'),k.id,true);return remove(pc('tasks'),t.id,false,kids.map(k=>[pc('tasks'),k.id,clean(k)]))};
function openMove(name,set){
  let v=addD(TODAY,2);const {box,close}=sheet();const go=d=>{close();set(d)};
  rc(box,h('h3',null,'Перенести'),h('p',{class:'muted',style:'margin:-4px 0 12px'},name),
    h('div',{class:'chips',style:'margin-bottom:12px'},[['Послезавтра',addD(TODAY,2)],['Через неделю',addD(TODAY,7)],['Через месяц',shiftDate(TODAY,1)]].map(([l,d])=>h('button',{type:'button',class:'chip',on:{click:()=>go(d)}},l))),
    field('Или выберите день',h('input',{type:'date',value:v,on:{input:e=>v=e.target.value}})),
    h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Отмена'),h('button',{class:'btn pri',on:{click:()=>v?go(v):toast('Выберите день')}},'Перенести')));
}
// переключатель в окнах задачи и платежа
const hardChip=v=>{const b=h('button',{type:'button',class:'chip'+(v.hard?' on':''),'aria-pressed':String(!!v.hard),on:{click:()=>{v.hard=!v.hard;b.classList.toggle('on',v.hard);b.setAttribute('aria-pressed',String(v.hard))}}},'Крайний срок');
  return h('div',{style:'margin:-2px 0 14px'},b,h('p',{class:'muted',style:'font-size:12px;margin:6px 0 0'},'Включите, если после этого дня будет поздно: штраф, кредит, сдача работы. Иначе день желательный, и дело просто останется в списке на сегодня.'))};
const lactBtns=a=>h('div',{class:'lact'},a.filter(Boolean).map(([l,fn,c])=>h('button',{type:'button',class:c||'',on:{click:fn}},l)));
const askTxt=d=>`Висит ${hung(d)} ${plur(hung(d),'день','дня','дней')}. Ещё нужно?`;
function lateActs({date,done,doneL,rec,move,kept,keep,drop,name,all}){
  if(date&&hung(date)>7&&!kept)return [h('div',{class:'lask'},askTxt(date)),lactBtns([[doneL,done,'pri'],rec,['Ещё нужно',keep],['Убрать',drop]])];
  return lactBtns([[doneL,done,'pri'],['Завтра',()=>move(addD(TODAY,1))],['Другой день',()=>openMove(name,move)],date?['Без срока',()=>move('')]:null,all?rec:null,all?['Убрать',drop]:null]);
}
const taskActs=(t,all)=>lateActs({date:t.due,done:()=>toggleTask(t),doneL:'Готово',move:d=>moveTask(t,d),kept:t.kept,keep:()=>put(pc('tasks'),t.id,{...clean(t),kept:TODAY}),drop:()=>dropTask(t),name:t.title,all});
const payKept=e=>e.one?e.one.kept:occIn(e.r,e.r.kept,{key:e.key,date:e.key});
const payActs=(e,all)=>lateActs({date:e.date,done:()=>payNow(e),doneL:'Оплачено',rec:['Уже записано',()=>payDone(e)],move:d=>movePay(e,d),kept:payKept(e),
  keep:()=>e.one?put('one',e.one.id,{...clean(e.one),kept:TODAY}):put('rec',e.r.id,{...clean(e.r),kept:[...(e.r.kept||[]),e.key]}),drop:()=>dropPay(e),name:e.name,all});
const payWhen=e=>!e.date?'без срока':!e.late?fmtDue(e.date):e.hard?'срок прошёл '+dShort(e.date):sinceTxt(e.date);
const payRow=(e,all)=>{const x=e.r||e.one;return h('div',{class:'tr'},ici(catIco('exp',x.cat)),
  h('button',{class:'tx',on:{click:()=>planAct(e)}},h('b',{class:'payn'},h('span',null,e.name),h('span',{class:'num'+(e.est?' approx':'')},est(-e.amt,e.est))),h('span',{class:'meta'},h('span',{class:e.late&&e.hard?'late':''},payWhen(e)),x.who?h('span',null,nm('people',x.who)):null)),payActs(e,all))};
// платежи на вкладке «День»: сегодняшние и оставшиеся с прошлых дней
function dayPays(){
  const ps=payDue().filter(e=>e.date&&e.date<=TODAY&&!isOff(e)).sort(byDate);if(!ps.length)return null;
  return [sl('Платежи'+(ps.length>1?' · '+ps.length:''),h('button',{on:{click:()=>{R.mt='plan';tab('money')}}},'все платежи')),list(ps.slice(0,3).map(e=>payRow(e))),
    ps.length>3?h('button',{class:'btn ghost add',on:{click:()=>push({v:'triage'})}},`Ещё ${ps.length-3} · разобрать`):null];
}
function triageBar(){const n=lateTasks().length+latePays().length;
  return n>=4?h('button',{class:'card trg',on:{click:()=>push({v:'triage'})}},h('span',null,`С прошлых дней: ${n}`),h('b',null,'Разобрать'),ic('chev')):null}

// ---------- разбор накопившегося ----------
function triageView(cur){
  backTop(cur.gap?'С возвращением':'Разобрать');
  const ts=lateTasks(),ps=latePays(),n=ts.length+ps.length;const g=cur.gap;
  const btn=l=>h('button',{class:'btn pri',style:'width:100%;margin-top:16px',on:{click:()=>{R.stack=[];R.tab='day';SD=TODAY;setHash();render();scrollTo(0,0)}}},l);
  if(!n){rc(app,h('div',{class:'hero',style:'margin-top:8px'},h('div',{class:'big'},'Всё разобрано'),h('div',{class:'lbl'},'Можно продолжать с сегодняшнего дня.')),btn('К сегодняшнему дню'));return}
  rc(app,h('div',{class:'hero',style:'text-align:left;margin-top:8px'},h('div',{style:'font-size:20px;font-weight:600;margin-bottom:4px'},g?`Вас не было ${g} ${plur(g,'день','дня','дней')}`:'Осталось с прошлых дней: '+n),
      h('div',{class:'lbl'},(g?'Пропущенные дни заполнять не нужно. ':'')+'Отметьте, что сделано, а что перенести. Остальное само останется на сегодня.')),
    ts.length?[sl('Дела · '+ts.length),list(ts.map(t=>taskCard(t,{proj:true,parent:true,all:true})))]:null,
    ps.length?[sl('Платежи · '+ps.length),list(ps.map(e=>payRow(e,true)))]:null,
    btn('Остальное оставить на сегодня'));
}
// после перерыва в два пропущенных дня и больше разбор открывается сам, один раз
let seenOk=false;
function seenChk(){
  if(seenOk||!S.set||!ME.ready||[...COLS,...(ME.PB?['tasks']:[])].some(k=>!S.got.has(k)))return;
  seenOk=true;let was='';try{was=localStorage.getItem('kira_seen')||'';localStorage.setItem('kira_seen',TODAY)}catch(e){}
  if(!/^\d{4}-\d\d-\d\d$/.test(was)||R.stack.length||document.querySelector('.ov'))return;
  const gap=diffD(TODAY,was)-1;if(gap>=2&&lateTasks().length+latePays().length)R.stack.push({v:'triage',gap});
}
