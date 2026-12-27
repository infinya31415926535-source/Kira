// Кира — расписание и календарь
// ---------- расписание ----------
function occurs(e,ds){
  if(!e.date||ds<e.date||(e.until&&ds>e.until))return false;
  if(e.rep==='once')return ds===e.date;
  if(e.skip&&e.skip.includes(ds))return false;
  if(e.rep==='cycle')return diffD(ds,e.date)%Math.max(1,+e.every||1)===0;
  return (e.days||[]).includes(wdi(ds));
}
const overnight=e=>e.end&&e.start&&e.end<=e.start;
function dayItems(ds){
  const out=[];
  for(const e of S.sched){
    if(occurs(e,ds))out.push({e,from:e.start||'',to:e.end||'',tail:false});
    if(overnight(e)&&occurs(e,addD(ds,-1)))out.push({e,from:'',to:e.end,tail:true});
  }
  return out.sort((a,b)=>(a.tail?'':a.from||'99').localeCompare(b.tail?'':b.from||'99'));
}
const evRow=({e,from,to,tail})=>h('button',{class:'evr',on:{click:()=>openEv(e)}},
  h('div',{class:'tm'},tail?'до '+to:(from||'весь'),h('small',null,tail?'с вечера':from?(to?(overnight(e)?['до '+to,h('br'),'утра']:'до '+to):''):'день')),
  h('div',{class:'ln2 '+(e.kind||'other')}),
  h('div',null,h('b',null,e.title),h('small',null,e.who?h('span',{class:'who'},nm('people',e.who)):null,[e.place,e.note].filter(Boolean).join(' · '))));
const repText=e=>e.rep==='week'?(e.days||[]).map(d=>WD[d]).join(', '):e.rep==='cycle'?`каждые ${e.every} дн.`:dShort(e.date);
// ---------- календарь ----------
const CAL={mode:'3',at:null,who:'all',list:false};
// цвет человека в календаре: по порядку в списке людей
const CALC=['#ef9a8f','#7cc7e8','#f0c674','#8fd3c0','#d59be0','#b5c46b'];
const calW=id=>{if(!id)return '#bdb4f5';if(id==='common')return '#9fd8a8';const i=L('people').filter(p=>p.id!=='common').findIndex(p=>p.id===id);return i<0?null:CALC[i%CALC.length]};
function calItems(ds){return dayItems(ds).filter(x=>CAL.who==='all'||(x.e.who||'')===CAL.who)}
function calLanes(items){
  const ev=items.filter(x=>x.from||x.tail).map(x=>{const a=x.tail?0:tmin(x.from);let b=x.to?tmin(x.to):a+60;if(!x.tail&&x.to&&b<=a)b=1440;return {...x,a,b:Math.max(b,a+30)}}).sort((p,q)=>p.a-q.a||q.b-p.b);
  const lanes=[];for(const x of ev){let i=lanes.findIndex(end=>end<=x.a);if(i<0){i=lanes.length;lanes.push(0)}lanes[i]=x.b;x.lane=i}
  // ширина: сколько дорожек занято в группе пересечений
  for(const x of ev)x.n=Math.max(...ev.filter(y=>y.a<x.b&&y.b>x.a).map(y=>y.lane))+1;
  return {timed:ev,allday:items.filter(x=>!x.from&&!x.tail)};
}
function calGrid(days){
  const H=44;const wrap=h('div',{class:'cg'+(days.length>3?' w7':'')});
  const head=h('div',{class:'cgh',style:`grid-template-columns:40px repeat(${days.length},1fr)`},h('div'),
    days.map(ds=>h('button',{class:'cgd'+(ds===TODAY?' now':''),on:{click:()=>{CAL.mode='day';CAL.at=ds;render()}}},h('small',null,WD[wdi(ds)]),h('b',null,String(toD(ds).getDate())))));
  const all=days.map(ds=>calLanes(calItems(ds)));
  const ad=all.some(x=>x.allday.length)?h('div',{class:'cga',style:`grid-template-columns:40px repeat(${days.length},1fr)`},h('small',null,'весь день'),
    all.map(x=>h('div',null,x.allday.map(it=>h('button',{class:'cgev ad',style:`--c:${calW(it.e.who||'')||'#888'}`,on:{click:()=>openEv(it.e)}},it.e.title))))):null;
  const body=h('div',{class:'cgb',style:`grid-template-columns:40px repeat(${days.length},1fr);height:${24*H}px`});
  body.append(h('div',{class:'cgt'},Array.from({length:24},(_,i)=>h('span',{style:`top:${i*H}px`},i?pad(i)+':00':''))));
  all.forEach((x,di)=>{const col=h('div',{class:'cgc'+(days[di]===TODAY?' now':''),on:{click:ev=>{if(ev.target!==col)return;const y=ev.offsetY;const hh=Math.floor(y/H);openEv({date:days[di],rep:'once',start:pad(hh)+':00',end:pad(Math.min(23,hh+1))+':00'})}}});
    for(const it of x.timed){const off=Math.min(it.lane*(days.length>3?22:16),60);col.append(h('button',{class:'cgev',style:`top:${it.a/60*H}px;height:${Math.max(18,(it.b-it.a)/60*H-2)}px;left:calc(${off}% + 1px);right:1px;z-index:${1+it.lane};--c:${calW(it.e.who||'')||'#888'}`,on:{click:()=>openEv(it.e,days[di])}},
      h('b',null,it.e.title),(it.b-it.a)>=45&&days.length<4?h('small',null,(it.tail?'… ':it.from)+(it.to?'–'+it.to:'')):null))}
    if(days[di]===TODAY){const d=new Date();col.append(h('i',{class:'cgn',style:`top:${(d.getHours()*60+d.getMinutes())/60*H}px`}))}
    body.append(col)});
  wrap.append(head);if(ad)wrap.append(ad);const sc=h('div',{class:'cgs'},body);wrap.append(sc);
  setTimeout(()=>{sc.scrollTop=7.5*H},0);
  return wrap;
}
function calMonth(ds){
  const d=toD(ds);const first=fromD(new Date(d.getFullYear(),d.getMonth(),1));const start=addD(first,-wdi(first));const m=d.getMonth();
  const cells=[];for(let i=0;i<42;i++){const x=addD(start,i);if(i>=35&&toD(x).getMonth()!==m)break;cells.push(x)}
  return h('div',{class:'cm'},WD.map(w=>h('small',{class:'cmw'},w)),cells.map(x=>{const its=calItems(x).sort((a,b)=>(a.from||'').localeCompare(b.from||''));
    return h('button',{class:'cmc'+(toD(x).getMonth()!==m?' out':'')+(x===TODAY?' now':''),on:{click:()=>{CAL.mode='day';CAL.at=x;render()}}},h('b',null,String(toD(x).getDate())),
      its.slice(0,3).map(it=>h('span',{style:`--c:${calW(it.e.who||'')||'#888'}`},it.e.title)),its.length>3?h('em',null,'+'+(its.length-3)):null)}));
}
function openDayTL(ds){
  const {box,close}=sheet();box.classList.add('tlsheet');const H=76;
  const draw=()=>{
    const {timed,allday}=calLanes(dayItems(ds));
    // факт: чем занимался (из «Время»), отдельной колонкой справа
    const tm=t=>{const [a,b]=String(t).split(':').map(Number);return a*60+(b||0)};const facts=[];
    for(const x of (S.time||[])){if(!x.start||!x.end)continue;const ov=x.end<=x.start;
      if(x.date===ds){if(ov&&isSleep(x))facts.push({x,a:0,b:tm(x.end)});else facts.push({x,a:tm(x.start),b:ov?1440:tm(x.end)})}
      else if(isSleep(x)&&ov&&x.date===addD(ds,1))facts.push({x,a:tm(x.start),b:1440})}
    const allA=[...timed.map(x=>x.a),...facts.map(f=>f.a)];
    const first=allA.length?Math.min(...allA.map(a=>Math.floor(a/60))):8;const from=Math.max(0,Math.min(first,8));const hasF=facts.length>0;
    const hrs=[];for(let i=from;i<24;i++)hrs.push(i);
    const grid=h('div',{class:'tl',style:`height:${(24-from)*H+20}px`},
      hrs.map(i=>h('div',{class:'tlh',style:`top:${(i-from)*H}px`},h('span',null,pad(i)+':00'),h('i'))),
      hrs.map(i=>h('button',{class:'tlslot',style:`top:${(i-from)*H}px;height:${H}px`,'aria-label':'Добавить в '+pad(i)+':00',on:{click:()=>{close();openEv({date:ds,rep:'once',start:pad(i)+':00',end:pad(Math.min(23,i+1))+':00'})}}})),
      timed.map(it=>{const top=(it.a/60-from)*H+6,ht=Math.max(34,(it.b-it.a)/60*H-12);const off=Math.min(it.lane*18,54);
        return h('button',{class:'tle'+(ht<48?' one':'')+(hasF?' nar':''),style:`top:${top}px;height:${ht}px;left:calc(64px + ${off}%);${hasF?'right:34%;':''}z-index:${2+it.lane};--c:${calW(it.e.who||'')||'var(--ink)'}`,on:{click:()=>{close();openEv(it.e,ds)}}},
          h('b',null,it.e.title),h('small',null,it.tail?'до '+it.to:(it.from+(it.to?'–'+it.to:''))))}),
      facts.filter(f=>f.b>from*60).map(f=>{const a=Math.max(f.a,from*60);const top=(a/60-from)*H+3,ht=Math.max(22,(f.b-a)/60*H-6);
        return h('button',{class:'tlf',style:`top:${top}px;height:${ht}px;--c:${TCC[f.x.cat]||'#5a5a5a'}`,on:{click:()=>{close();openTime(f.x)}}},h('b',null,f.x.title),ht>40?h('small',null,f.x.start+'–'+f.x.end):null)}),
      ds===TODAY?(()=>{const d=new Date();const m=d.getHours()*60+d.getMinutes();return m>=from*60?h('i',{class:'tln',style:`top:${(m/60-from)*H}px`}):null})():null);
    rc(box,h('div',{class:'tlhd'},h('button',{class:'icb','aria-label':'Предыдущий день',on:{click:()=>{ds=addD(ds,-1);draw()}}},ic('back')),
        h('b',null,toD(ds).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'long'})),
        h('button',{class:'icb','aria-label':'Следующий день',on:{click:()=>{ds=addD(ds,1);draw()}}},ic('chev'))),
      allday.length?h('div',{class:'tlad'},allday.map(it=>h('button',{class:'tle ad',style:`--c:${calW(it.e.who||'')||'var(--ink)'}`,on:{click:()=>{close();openEv(it.e,ds)}}},h('b',null,it.e.title),h('small',null,'весь день')))):null,
      hasF?h('div',{class:'tllg'},h('span',null,'План'),h('span',null,'Что делал')):null,
      grid,h('button',{class:'btn ghost',style:'width:100%;margin-top:10px',on:{click:()=>{close();CAL.list=false;CAL.mode='3';CAL.at=ds;push({v:'sched'})}}},'Открыть календарь'));
    const n=(ds===TODAY?new Date().getHours():(timed[0]?Math.floor(timed[0].a/60):from))-from;setTimeout(()=>{box.scrollTop=Math.max(0,n-1)*H},0)};
  draw();
}
function calView(){
  const at=CAL.at||TODAY;const md=CAL.mode;
  const days=md==='day'?[at]:md==='3'?[at,addD(at,1),addD(at,2)]:md==='week'?Array.from({length:7},(_,i)=>addD(at,i-wdi(at))):[];
  const step=md==='day'?1:md==='3'?3:md==='week'?7:0;
  const go=n=>{if(md==='month'){const d=toD(at);CAL.at=fromD(new Date(d.getFullYear(),d.getMonth()+n,1))}else CAL.at=addD(at,n*step);render()};
  const title=md==='month'?toD(at).toLocaleDateString('ru-RU',{month:'long',year:'numeric'}):md==='day'?toD(at).toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}):dShort(days[0])+' – '+dShort(days[days.length-1]);
  const who=[['all','Все'],...vis('people').map(p=>[p.id,p.name])];
  return [h('div',{class:'seg'},[['day','День'],['3','3 дня'],['week','Неделя'],['month','Месяц']].map(([k,l])=>h('button',{class:md===k?'on':'',on:{click:()=>{CAL.mode=k;render()}}},l))),
    h('div',{class:'mon'},icBtn('back','Назад',()=>go(-1),true),h('button',{class:'cgtt',on:{click:()=>{CAL.at=TODAY;render()}}},title),h('button',{class:'icb bg','aria-label':'Вперёд',on:{click:()=>go(1)}},ic('chev'))),
    h('div',{class:'chips',style:'margin:0 0 10px'},who.map(([k,l])=>h('button',{type:'button',class:'chip'+(CAL.who===k?' on':''),style:k!=='all'?`--c:${calW(k)||'#888'}`:'',on:{click:()=>{CAL.who=k;render()}}},l))),
    md==='month'?calMonth(at):calGrid(days)];
}
function schedListView(){
  backTop('Расписание',icBtn('plus','Добавить событие',()=>openEv({date:CAL.at||TODAY}),true));
  const sw=h('div',{class:'seg',style:'margin-bottom:8px'},[[false,'Календарь'],[true,'Список']].map(([k,l])=>h('button',{class:CAL.list===k?'on':'',on:{click:()=>{CAL.list=k;render()}}},l)));
  if(!CAL.list){rc(app,sw,calView());return}
  const groups=[...vis('people').map(p=>[p.id,p.name]),['','Без человека']];
  const out=[sw,h('p',{class:'muted',style:'margin:0 6px'},'Всё повторяющееся. Нажми, чтобы изменить.')];
  for(const [id,name] of groups){const es=S.sched.filter(e=>(e.who||'')===id).sort((a,b)=>((a.days||[])[0]??9)-((b.days||[])[0]??9)||(a.start||'').localeCompare(b.start||''));if(!es.length)continue;
    out.push(sl(name),h('div',{class:'evl'},es.map(e=>h('button',{class:'evr',on:{click:()=>openEv(e)}},h('div',{class:'tm'},e.start||'—',h('small',null,e.end?'до '+e.end:'')),h('div',{class:'ln2 '+(e.kind||'other')}),h('div',null,h('b',null,e.title),h('small',null,[repText(e),e.until?'до '+dShort(e.until):null,e.place].filter(Boolean).join(' · ')))))))}
  out.push(h('button',{class:'btn ghost add',on:{click:()=>openEv({date:TODAY})}},'+ Добавить в расписание'));
  rc(app,out);
}
function openEv(e,day){day=day||SD;
  const v={title:e.title||'',who:e.who??'',kind:e.kind||'other',rep:e.rep||(e.id?'week':'once'),days:[...(e.days||[wdi(e.date||SD)])],every:e.every||2,date:e.date||SD,until:e.until||'',start:e.start||'',end:e.end||'',place:e.place||'',note:e.note||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.title.trim()){err.textContent='Впиши название';return}if(v.rep==='week'&&!v.days.length){err.textContent='Выбери дни недели';return}if(!v.date){err.textContent='Укажи дату';return}
    if(await put('sched',e.id,{title:v.title.trim(),who:v.who,kind:v.kind,rep:v.rep,days:v.rep==='week'?[...v.days].sort():[],every:v.rep==='cycle'?Math.max(1,+v.every||1):null,date:v.date,until:v.rep==='once'?'':v.until,start:v.start,end:v.end,place:v.place.trim(),note:v.note.trim(),skip:(e.skip||[]).filter(d=>d>=addD(TODAY,-60))})){close();toast('Сохранено')}};
  const draw=()=>rc(box,h('h3',null,e.id?'Событие':'Новое событие'),
    field('Название',h('input',{type:'text',value:v.title,placeholder:'например, Эргономика',on:{input:x=>v.title=x.target.value}})),
    vis('people').length?field('Чьё',pick('people',v.who,id=>{v.who=v.who===id?'':id;draw()})):null,
    field('Тип',chips(KIND.map(k=>k[1]),KDL[v.kind],l=>{v.kind=KIND.find(k=>k[1]===l)[0];draw()})),
    h('div',{class:'cash'},field('Начало',h('input',{type:'time',value:v.start,on:{input:x=>v.start=x.target.value}})),field('Конец',h('input',{type:'time',value:v.end,on:{input:x=>v.end=x.target.value}}))),
    h('p',{class:'muted',style:'margin-top:-4px'},'Если конец раньше начала, событие идёт до утра следующего дня.'),
    field('Повтор',chips(REP.map(r=>r[1]),RPL[v.rep],l=>{v.rep=REP.find(r=>r[1]===l)[0];draw()})),
    v.rep==='week'?field('Дни недели',h('div',{class:'chips'},WD.map((d,i)=>h('button',{type:'button',class:'chip'+(v.days.includes(i)?' on':''),on:{click:()=>{v.days=v.days.includes(i)?v.days.filter(x=>x!==i):[...v.days,i];draw()}}},d)))):null,
    v.rep==='cycle'?field('Каждые сколько дней',h('input',{type:'number',inputMode:'numeric',value:v.every,on:{input:x=>v.every=x.target.value}})):null,
    h('div',{class:'cash'},field(v.rep==='once'?'Дата':v.rep==='cycle'?'Первый день':'С какого',h('input',{type:'date',value:v.date,on:{input:x=>v.date=x.target.value}})),v.rep!=='once'?field('По какое',h('input',{type:'date',value:v.until,on:{input:x=>v.until=x.target.value}})):null),
    field('Место',h('input',{type:'text',value:v.place,placeholder:'необязательно',on:{input:x=>v.place=x.target.value}})),
    field('Заметка',h('input',{type:'text',value:v.note,placeholder:'преподаватель, что взять…',on:{input:x=>v.note=x.target.value}})),err,
    e.id&&e.rep!=='once'&&occurs(e,day)?h('button',{class:'btn ghost',style:'width:100%;margin:4px 0 8px',on:{click:async()=>{if(await put('sched',e.id,{...clean(e),skip:[...(e.skip||[]),day]})){close();toast('Убрал на '+dShort(day))}}}},'Убрать только на '+dShort(day)):null,
    actions(!!e.id,()=>remove('sched',e.id),save,close));
  draw();
}

