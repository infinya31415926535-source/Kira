// Кира — настройки и «Близость»
// ---------- настройки ----------
function usage(k,id){
  if(k==='people')return S.ops.filter(o=>o.who===id).length+S.rec.filter(r=>r.who===id).length+S.sched.filter(e=>e.who===id).length+S.one.filter(x=>x.who===id).length+S.pinc.filter(x=>x.who===id).length+L('accounts').filter(a=>a.who===id).length+(planPeople().includes(id)?1:0);
  if(k==='accounts')return S.ops.filter(o=>o.acc===id).length;
  if(k==='buyCats')return S.buy.filter(b=>b.cat===id).length;
  return S.ops.filter(o=>o.type===k&&o.cat===id).length+(k==='exp'?S.rec.filter(r=>r.cat===id).length+S.one.filter(o=>o.cat===id).length+L('buyCats').filter(b=>b.exp===id).length:0)+(k==='inc'?S.pinc.filter(x=>x.cat===id).length:0)+(k==='save'?S.ops.filter(o=>o.cat==='izdep'&&(o.from||'dep')===id).length:0);
}
function setView(){
  backTop('Настройки');
  const out=[sl('Общее'),h('div',{class:'card'},h('div',{class:'f',style:'margin-top:0'},h('label',null,'Название'),h('input',{type:'text',value:C().name,on:{change:e=>{C().name=e.target.value.trim()||'Кира';saveSet()}}})),
    h('div',{class:'f',style:'margin-bottom:0'},h('label',null,'Валюта'),chips(CURS,C().currency,x=>{C().currency=x;saveSet()}))),
    sl('Здоровье'),h('div',{class:'card',style:'padding:0 16px'},h('button',{class:'li',on:{click:()=>push({v:'planset'})}},h('div',{class:'t'},h('div',null,'План тренировок и питания'),h('small',null,planPeople().length?planPeople().map(id=>nm('people',id)).join(', '):'не настроен')),h('span',{class:'chev'},ic('chev'))))];
  for(const [k,l,d] of KINDS)out.push(sl(l,h('button',{on:{click:()=>openItem(k,null)}},'+ добавить')),d?h('p',{class:'muted',style:'margin:-4px 6px 8px'},d):null,
    h('div',{class:'card',style:'padding:0 16px'},L(k).length?L(k).map(x=>h('button',{class:'li'+(x.hidden?' off':''),on:{click:()=>openItem(k,x)}},h('div',{class:'t'},h('div',null,x.name),h('small',null,[k==='exp'&&x.limit?'лимит '+money(x.limit):null,k==='buyCats'?'→ '+(x.exp?nm('exp',x.exp):'без статьи'):null,x.hidden?'скрыто':null].filter(Boolean).join(' · '))),h('span',{class:'chev'},ic('chev')))):h('p',{class:'empty',style:'padding:12px 0'},'Пусто')));
  rc(app,out);
}
function openItem(k,x){
  const arr=L(k);const v={name:x?x.name:'',limit:x?x.limit??'':'',exp:x?x.exp||'':''};
  const {box,close}=sheet();const err=h('div',{class:'err'});const used=x?usage(k,x.id):0;
  const save=()=>{if(!v.name.trim()){err.textContent='Впишите название';return}
    const t=x||{id:uid()};t.name=v.name.trim();if(k==='exp')t.limit=+v.limit||0;if(k==='buyCats')t.exp=v.exp;if(!x)arr.push(t);saveSet();close()};
  const move=d=>{const i=arr.indexOf(x),j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];saveSet()};
  const draw=()=>rc(box,h('h3',null,(x?'':'Новое: ')+KL[k]),
    field('Название',h('input',{type:'text',value:v.name,on:{input:e=>v.name=e.target.value}})),
    k==='exp'?field('Лимит в месяц',h('input',{type:'number',inputMode:'numeric',value:v.limit,placeholder:'0',on:{input:e=>v.limit=e.target.value}})):null,
    k==='buyCats'?field('Когда куплено, записывать в статью',chips(vis('exp').map(e=>e.name),nm('exp',v.exp),n=>{v.exp=(vis('exp').find(e=>e.name===n)||{}).id||'';draw()})):null,
    x?h('div',{class:'acts'},h('button',{class:'btn',on:{click:()=>move(-1)}},'↑ Выше'),h('button',{class:'btn',on:{click:()=>move(1)}},'↓ Ниже'),h('button',{class:'btn',on:{click:()=>{x.hidden=!x.hidden;saveSet();close()}}},x.hidden?'Показать':'Скрыть')):null,
    x&&used?h('p',{class:'muted'},`Используется в записях (${used}), поэтому удалить нельзя, только скрыть. Переименование поменяет название везде.`):null,err,
    actions(!!x&&!used,()=>{arr.splice(arr.indexOf(x),1);saveSet();return true},save,close));
  draw();
}
function spark(){const s=sv('svg',{viewBox:'0 0 24 24',class:'spark'});s.append(sv('path',{d:'M14 4l1.6 4.4L20 10l-4.4 1.6L14 16l-1.6-4.4L8 10l4.4-1.6z',fill:'currentColor'}),sv('path',{d:'M7 3l.8 2.2L10 6l-2.2.8L7 9l-.8-2.2L4 6l2.2-.8z',fill:'currentColor'}));return s}
function setup(){
  const v={name:'Кира',currency:'₸',people:'',accounts:'Наличные, Карта'};
  const err=h('div',{class:'err'});
  const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(name=>({id:uid(),name}));
  // номера статей из CATLIB: по ним считаются возвраты и накопления, подбираются иконки и группы
  const lib=(k,ids)=>ids.map(id=>{const x=CATLIB[k].find(c=>c[0]===id);return {id,name:x[1],...(k==='exp'?{limit:0}:{})}});
  const go=async()=>{
    const cfg={name:v.name.trim()||'Кира',currency:v.currency,people:list(v.people),accounts:list(v.accounts),cats:{exp:lib('exp',['prod','eda','kommun','proezd','svyaz','podp','byt','uhod','lek','odezhda','kino','podarki','other']),inc:lib('inc',['zp','podrab','vozvrat','izdep','inc_other']),debt:[{id:'debt_other',name:'Другое'}],save:[{id:'dep',name:'Накопления'}]},
      buyCats:[{id:uid(),name:'Дом',exp:'byt'},{id:uid(),name:'Одежда',exp:'odezhda'},{id:uid(),name:'Техника',exp:'other'},{id:uid(),name:'Другое',exp:'other'}]};
    if(!await put('app','settings',cfg))err.textContent='Не получилось сохранить. Нужен доступ «Участник» или выше.'};
  const draw=()=>rc(app,h('div',{class:'setup'},spark(),h('h2',null,'Новый план'),h('p',{class:'muted'},'Дела, расписание и деньги в одном месте. Всё потом меняется в настройках.'),
    field('Название',h('input',{type:'text',value:v.name,on:{input:e=>v.name=e.target.value}})),
    field('Валюта',chips(CURS,v.currency,x=>{v.currency=x;draw()})),
    field('Кто будет вести (через запятую)',h('input',{type:'text',value:v.people,placeholder:'например: Аня, Саша, Общие',on:{input:e=>v.people=e.target.value}})),
    field('Счета (через запятую)',h('input',{type:'text',value:v.accounts,on:{input:e=>v.accounts=e.target.value}})),err,
    h('button',{class:'btn pri add',on:{click:go}},'Начать')));
  draw();
}

// ---------- личное (только владелец) ----------
const P={doc:null,data:null,unlocked:false,cm:CUR,pinIn:''};
const IK=[['close','Близость'],['pstart','Месячные начались'],['pend','Месячные закончились']];const IKL=Object.fromEntries(IK);
async function hash(t){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bud:'+t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let x=0;for(const ch of 'bud:'+t)x=(x*31+ch.charCodeAt(0))|0;return 'h'+x}}
function privInit(){if(P.doc||!db)return;P.doc=db.doc('shared/intim');P.doc.onSnapshot(d=>{P.data=d.exists?JSON.parse(JSON.stringify(d.data())):{entries:[]};P.data.entries=P.data.entries||[];render()},loadErr)}
async function privSave(){try{await P.doc.set(P.data);return true}catch(e){toast('Не сохранилось');return false}}
function cycleInfo(){
  const E=(P.data&&P.data.entries)||[];
  const starts=[...new Set(E.filter(e=>e.kind==='pstart').map(e=>e.date))].sort();
  const ends=E.filter(e=>e.kind==='pend').map(e=>e.date).sort();
  const gaps=[];for(let i=1;i<starts.length;i++){const g=diffD(starts[i],starts[i-1]);if(g>=18&&g<=45)gaps.push(g)}
  const cyc=gaps.length?Math.round(gaps.slice(-6).reduce((a,b)=>a+b,0)/Math.min(gaps.length,6)):28;
  const lens=starts.map(s=>{const e=ends.find(x=>x>=s&&diffD(x,s)<=10);return e?diffD(e,s)+1:null}).filter(Boolean);
  const plen=lens.length?Math.round(lens.reduce((a,b)=>a+b,0)/lens.length):5;
  const last=starts[starts.length-1]||null;const per=new Set();
  for(const s of starts){const e=ends.find(x=>x>=s&&diffD(x,s)<=10);const n=e?diffD(e,s)+1:(s===last?Math.min(plen,diffD(TODAY,s)+1):plen);for(let i=0;i<n;i++)per.add(addD(s,i))}
  const pred=new Set();if(last)for(let k=1;k<=3;k++){const st=addD(last,cyc*k);for(let i=0;i<plen;i++)pred.add(addD(st,i))}
  const lastEnd=last?ends.find(x=>x>=last&&diffD(x,last)<=10):null;
  return{cyc,plen,last,next:last?addD(last,cyc):null,per,pred,day:last?diffD(TODAY,last)+1:null,onNow:last&&!lastEnd&&TODAY>=last&&diffD(TODAY,last)<plen+3,gaps:gaps.length};
}
function pinPad(title,onDone){
  P.pinIn='';const dots=h('div',{class:'pin'});
  const draw=()=>rc(dots,[0,1,2,3].map(i=>h('span',{class:i<P.pinIn.length?'f':''})));
  const key=k=>{if(k==='⌫')P.pinIn=P.pinIn.slice(0,-1);else if(P.pinIn.length<4)P.pinIn+=k;draw();if(P.pinIn.length===4)setTimeout(()=>onDone(P.pinIn),120)};
  draw();
  return h('div',null,spark(),h('p',{class:'muted',style:'text-align:center;font-size:15px'},title),dots,h('div',{class:'kp'},['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?h('button',{on:{click:()=>key(k)}},k):h('span'))));
}
function intimView(){
  backTop('Близость и цикл');
  privInit();
  if(!P.data){rc(app,h('p',{class:'muted',style:'margin:20px 6px'},'Открываю…'));return}
  if(P.data.pin&&!P.unlocked){rc(app,pinPad('Введите код',async v=>{if(await hash(v)===P.data.pin)P.unlocked=true;else toast('Неверный код');render()}));return}
  const ci=cycleInfo();const E=[...P.data.entries].sort((a,b)=>b.date.localeCompare(a.date)||(b.t||0)-(a.t||0));
  const m=P.cm;const off=wdi(m+'-01');const n=mDays(m);
  const cells=WD.map(d=>h('div',{class:'hd'},d));for(let i=0;i<off;i++)cells.push(h('div'));
  for(let d=1;d<=n;d++){const ds=`${m}-${pad(d)}`;const cl=E.filter(e=>e.date===ds&&e.kind==='close').length;
    cells.push(h('button',{class:'c'+(ci.per.has(ds)?' per':ci.pred.has(ds)?' pred':'')+(ds===TODAY?' td':''),on:{click:()=>openIn({date:ds})}},String(d),h('span',{class:'dts'},Array.from({length:Math.min(cl,4)},()=>h('i')))))}
  const thisM=E.filter(e=>e.date.startsWith(CUR)&&e.kind==='close').length;
  rc(app,
    h('div',{class:'hero',style:'text-align:left'},h('div',{class:'lbl'},'Видят все, кому открыт доступ'),h('div',{class:'big',style:'white-space:normal;font-size:clamp(28px,8vw,40px);margin-bottom:8px'},ci.last?(ci.onNow?`Месячные, день ${ci.day}`:`День цикла ${ci.day}`):'Цикл не отмечен'),
      h('div',{class:'lines'},ci.next?h('div',{class:'ln'},h('span',null,'Следующие примерно'),h('b',null,`${dShort(ci.next)} · ${diffD(ci.next,TODAY)>=0?'через '+diffD(ci.next,TODAY)+' дн.':'задержка '+(-diffD(ci.next,TODAY))+' дн.'}`)):null,
        h('div',{class:'ln'},h('span',null,'Длина цикла'),h('b',null,`${ci.cyc} дн.`+(ci.gaps?'':' (по умолчанию)'))),
        h('div',{class:'ln'},h('span',null,'Близость в этом месяце'),h('b',null,String(thisM))))),
    h('div',{class:'qa'},IK.map(([k,l])=>h('button',{class:'btn'+(k==='close'?' pri':''),on:{click:()=>openIn({kind:k,date:TODAY})}},l))),
    sl('Календарь'),h('div',{class:'card'},h('div',{class:'mon'},h('button',{class:'icb bg','aria-label':'Назад',on:{click:()=>{P.cm=shift(P.cm,-1);render()}}},ic('back')),h('b',null,mName(m)),h('button',{class:'icb bg','aria-label':'Вперёд',on:{click:()=>{P.cm=shift(P.cm,1);render()}}},ic('chev'))),
      h('div',{class:'cal'},cells),h('div',{class:'legend'},h('span',null,h('i',{style:'background:#ef6a5f90'}),'месячные'),h('span',null,h('i',{style:'background:#ef6a5f30'}),'прогноз'),h('span',null,h('i',{style:'background:var(--ink)'}),'близость'))),
    h('p',{class:'muted',style:'margin:8px 6px'},'Прогноз примерный, по средней длине прошлых циклов. Как защита от беременности не подходит.'),
    sl('Записи'),E.length?h('div',{class:'card',style:'padding:0 16px'},E.slice(0,40).map(e=>h('button',{class:'li',on:{click:()=>openIn(e)}},h('div',{class:'t'},h('div',null,IKL[e.kind]||e.kind),h('small',null,[dName(e.date),e.note].filter(Boolean).join(' · ')))))):h('p',{class:'empty'},'Пока пусто'),
    sl('Защита'),h('button',{class:'btn',on:{click:()=>{if(P.data.pin){delete P.data.pin;privSave().then(()=>toast('Код убран'))}else rc(app,pinPad('Придумайте код из 4 цифр',async v=>{P.data.pin=await hash(v);P.unlocked=true;await privSave();toast('Код поставлен');render()}))}}},P.data.pin?'Убрать код':'Поставить код на вход'));
}
function openIn(e){
  const isNew=!e.t;const v={kind:e.kind||'close',date:e.date||TODAY,note:e.note||''};const {box,close}=sheet();
  const save=async()=>{const E=P.data.entries;if(isNew)E.push({kind:v.kind,date:v.date,note:v.note.trim(),t:Date.now()});else{const x=E.find(y=>y.t===e.t);if(x){x.kind=v.kind;x.date=v.date;x.note=v.note.trim()}}if(await privSave()){close();toast('Записано')}};
  const draw=()=>rc(box,h('h3',null,isNew?'Новая запись':'Запись'),
    field('Что',chips(IK.map(k=>k[1]),IKL[v.kind],l=>{v.kind=IK.find(k=>k[1]===l)[0];draw()})),
    field('Дата',h('input',{type:'date',value:v.date,on:{input:x=>v.date=x.target.value}})),
    field('Заметка',h('input',{type:'text',value:v.note,placeholder:'по желанию',on:{input:x=>v.note=x.target.value}})),
    actions(!isNew,async()=>{P.data.entries=P.data.entries.filter(y=>y.t!==e.t);return privSave()},save,close));
  draw();
}

