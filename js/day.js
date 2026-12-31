// Кира — «на что ушло время» и вкладка «День»
// ---------- на что ушло время ----------
const TC=[['work','Работа','var(--ink)'],['study','Учёба','#bdb4f5'],['home','Дом и быт','#e6c27a'],['sport','Спорт','#9fd8a8'],['self','Уход за собой','#7cc7e8'],['rest','Отдых','#8c8c8c'],['people','Люди','#ef9a8f'],['other','Другое','#5a5a5a']];
const TCL=Object.fromEntries(TC.map(c=>[c[0],c[1]])),TCC=Object.fromEntries(TC.map(c=>[c[0],c[2]]));
const tmin=t=>{if(!t)return null;const[a,b]=t.split(':').map(Number);return a*60+b};
const durOf=x=>{if(x.mins)return +x.mins;const a=tmin(x.start),b=tmin(x.end);if(a==null||b==null)return 0;return b>=a?b-a:b+1440-a};
const fmtMin=m=>{m=Math.round(m);const hh=Math.floor(m/60),mm=m%60;return hh?`${hh} ч${mm?' '+mm+' мин':''}`:`${mm} мин`};
function timeFor(ds){
  const it=S.time.filter(x=>x.date===ds).sort((a,b)=>(a.start||'99').localeCompare(b.start||'99'));
  const by={};for(const x of it)by[x.cat||'other']=(by[x.cat||'other']||0)+durOf(x);
  const tot=Object.values(by).reduce((a,b)=>a+b,0);
  const bar=tot?h('div',{style:'display:flex;height:10px;border-radius:5px;overflow:hidden;margin:2px 0 8px;background:var(--card2)'},Object.keys(by).filter(k=>by[k]).map(k=>h('i',{style:`flex:${by[k]};background:${TCC[k]||'#5a5a5a'}`,title:TCL[k]}))):null;
  const leg=tot?h('div',{class:'legend',style:'margin:0 4px 8px'},Object.keys(by).filter(k=>by[k]).sort((a,b)=>by[b]-by[a]).map(k=>h('span',null,h('i',{style:`background:${TCC[k]}`}),`${TCL[k]} ${fmtMin(by[k])}`))):null;
  return [sl(tot?`На что ушло время · ${fmtMin(tot)}`:'На что ушло время',h('button',{on:{click:()=>openTime({date:ds})}},'+ запись')),bar,leg,
    it.length?list(it.map(x=>lrow(null,x.title,[h('span',null,x.start?`${x.start}${x.end?'–'+x.end:''}`:'без времени'),h('span',{style:`color:${TCC[x.cat]||'#8c8c8c'}`},TCL[x.cat]||'Другое'),x.note?h('span',null,x.note):null],durOf(x)?h('span',{class:'num'},fmtMin(durOf(x))):null,()=>openTime(x)))):h('p',{class:'empty'},'Записывайте, чем занимались: работа, уборка, душ, отдых — вечером будет видно, куда ушёл день')];
}
function openTime(x){
  const v={title:x.title||'',cat:x.cat||'other',start:x.start||'',end:x.end||'',mins:x.mins||'',date:x.date||TODAY,note:x.note||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});let inp;
  const save=async()=>{if(!v.title.trim()){err.textContent='Напишите, что делали';return}
    if(await put(pc('time'),x.id,{title:v.title.trim(),cat:v.cat,start:v.start,end:v.end,mins:v.start&&v.end?null:(+v.mins||null),date:v.date,note:v.note.trim()})){close();toast('Записано')}};
  const draw=()=>{inp=h('input',{type:'text',value:v.title,placeholder:'например, уборка, душ, работа',on:{input:e=>v.title=e.target.value}});
    rc(box,h('h3',null,x.id?'Запись':'Новая запись'),field('Что',inp),
    field('Категория',chips(TC.map(c=>c[1]),TCL[v.cat],l=>{v.cat=TC.find(c=>c[1]===l)[0];draw()})),
    h('div',{class:'cash'},field('С',h('input',{type:'time',value:v.start,on:{input:e=>v.start=e.target.value}})),field('До',h('input',{type:'time',value:v.end,on:{input:e=>v.end=e.target.value}})),field('Или минут',h('input',{type:'number',inputMode:'numeric',value:v.mins,on:{input:e=>v.mins=e.target.value}}))),
    field('День',h('input',{type:'date',value:v.date,on:{input:e=>v.date=e.target.value}})),
    field('Заметка',h('input',{type:'text',value:v.note,placeholder:'необязательно',on:{input:e=>v.note=e.target.value}})),err,
    actions(!!x.id,()=>remove(pc('time'),x.id),save,close))};
  draw();if(!x.id)setTimeout(()=>inp&&inp.focus(),60);
}

// ---------- вкладка «День» ----------
let WK=null,LSD=null,DAYANIM=0,PICK=null;
const monOf=d=>addD(d,-wdi(d));
function weekRow(mon){return h('div',{class:'wstrip wk'},[...Array(7)].map((_,i)=>{const d=addD(mon,i);const has=dayItems(d).length||S.tasks.some(t=>t.due===d&&t.status!=='done');
  return h('button',{class:(d===SD?'on':'')+(d===TODAY?' td':''),'aria-label':dName(d),on:{click:()=>{if(d===SD)return;DAYANIM=d>SD?1:-1;SD=d;LSD=d;render()}}},h('small',null,WD[i]),h('b',null,String(toD(d).getDate())),h('i',{class:has?'d':''}))}))}
function weekScroller(){
  const sc=h('div',{class:'wscroll'});let busy=false,tm=0;
  const fill=()=>{busy=true;rc(sc,weekRow(addD(WK,-7)),weekRow(WK),weekRow(addD(WK,7)));sc.scrollLeft=sc.clientWidth;requestAnimationFrame(()=>{sc.scrollLeft=sc.clientWidth;busy=false})};
  sc.addEventListener('scroll',()=>{if(busy)return;clearTimeout(tm);tm=setTimeout(()=>{const w=sc.clientWidth;if(!w)return;const i=Math.round(sc.scrollLeft/w);if(i!==1&&Math.abs(sc.scrollLeft-i*w)<2){WK=addD(WK,(i-1)*7);fill();const ml=document.getElementById('wkm');if(ml)ml.textContent=wkLabel()}},90)},{passive:true});
  rc(sc,weekRow(addD(WK,-7)),weekRow(WK),weekRow(addD(WK,7)));
  const ctr=()=>{if(!sc.clientWidth)return;busy=true;sc.scrollLeft=sc.clientWidth;requestAnimationFrame(()=>busy=false)};
  requestAnimationFrame(ctr);if(window.ResizeObserver)new ResizeObserver(ctr).observe(sc);
  return sc}
const MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const wkLabel=()=>{const a=toD(WK),b=toD(addD(WK,6));const cur=monOf(TODAY)===WK?'эта неделя · ':'';return cur+(a.getMonth()===b.getMonth()?`${a.getDate()}–${b.getDate()} ${MON[b.getMonth()]}`:`${a.getDate()} ${MON[a.getMonth()]} – ${b.getDate()} ${MON[b.getMonth()]}`)};
function dayView(){
  if(SD!==LSD){WK=monOf(SD);LSD=SD}
  hInit();
  rc(topEl,avatar(),weekScroller(),
    icBtn('plus','Добавить',()=>quickAdd('day')));
  const ev=dayItems(SD);const isT=SD===TODAY;
  const dueT=S.tasks.filter(t=>t.status!=='done'&&t.due&&(t.due===SD||(isT&&t.due<TODAY))).sort((a,b)=>a.due.localeCompare(b.due)||byProj(a)-byProj(b));
  const doneT=S.tasks.filter(t=>t.status==='done'&&doneDay(t)===SD);
  const sugg=isT?S.tasks.filter(t=>t.status==='todo'&&!t.due&&!S.tasks.some(k=>k.parent===t.id&&k.status!=='done')).sort((a,b)=>byProj(a)-byProj(b)||(a.created||0)-(b.created||0)):[];
  const spent=S.ops.filter(o=>o.type==='exp'&&o.date===SD).reduce((a,o)=>a+(+o.amount||0),0);
  const kc=H.ready?sumF(foodOf(SD)).kcal:null;const wt=H.ready?(H.days[SD]||{}).weight:null;
  const out=[h('div',{class:'wkm',id:'wkm'},wkLabel()),h('div',{class:'dh'},h('h2',null,dLong(SD)),isT?h('span',{class:'muted'},'сегодня'):h('button',{class:'chip sm',on:{click:()=>{DAYANIM=TODAY>SD?1:-1;SD=TODAY;render()}}},'Сегодня')),
    h('div',{class:'qgrid'},
      qtile('food','Еда, ккал',kc?String(kc):'',()=>H.ready&&openDayFood(SD)),
      qtile('scale','Вес',wt?wt+' кг':'',()=>H.ready&&openWeight(SD)),
      qtile('money','Потрачено',spent?money(spent):'',()=>openDaySpend(SD)),
      qtile('check','Задачи',doneT.length+dueT.length?`${doneT.length} из ${doneT.length+dueT.length}`:'',()=>{const e=document.getElementById('dtasks');e&&e.scrollIntoView({behavior:'smooth',block:'start'})}),
      sleepPill(SD),medPill(SD),waterPill(SD),...quickRow(SD)),isT?triageBar():null];
  const left=[],right=[];
  left.push(sl('Расписание',h('span',{style:'display:flex;gap:14px'},h('button',{on:{click:()=>openDayTL(SD)}},'по часам'),h('button',{on:{click:()=>openEv({date:SD})}},'+ событие'))),ev.length?h('div',{class:'evl'},ev.map(evRow)):h('p',{class:'empty'},'Ничего по расписанию'));
  left.push(Object.assign(sl(isT?'Задачи на сегодня':'Задачи на день',h('button',{on:{click:()=>openTask({due:SD})}},'+ задача')),{id:'dtasks'}),
    dueT.length||doneT.length?list(dueT.map(t=>taskCard(t,{proj:true,parent:true,noDue:t.due===SD})),doneT.map(t=>taskCard(t,{proj:true,parent:true,noDue:true}))):h('p',{class:'empty'},'На этот день задач нет'));
  if(isT)left.push(dayPays());
  if(sugg.length){if(!sugg.some(t=>t.id===PICK))PICK=sugg[0].id;const pk=sugg.find(t=>t.id===PICK);
    const roll=e=>{const o=sugg.filter(t=>t.id!==PICK);if(!o.length)return;PICK=o[Math.floor(Math.random()*o.length)].id;const b=e.currentTarget;b.classList.remove('roll');void b.offsetWidth;b.classList.add('roll');setTimeout(render,160)};
    left.push(sl([ici('spark'),'Можно сделать'],h('span',{style:'display:flex;gap:14px;align-items:center'},sugg.length>1?h('button',{class:'dice','aria-label':'Другая задача',on:{click:roll}},ic('dice')):null,h('button',{on:{click:()=>tab('proj')}},'все дела'))),list(taskCard(pk,{proj:true,parent:true})));}
  if(ME.PB)left.push(timeFor(SD));
  right.push(healthForDay(SD),diaryFor(SD));
  out.push(h('div',{class:'cols'},h('div',null,left),h('div',null,right)));
  if(DAYANIM){const d=DAYANIM;DAYANIM=0;out.forEach(n=>n&&n.classList&&n.classList.add(d>0?'dIn':'dInL'))}
  rc(app,out);
}

