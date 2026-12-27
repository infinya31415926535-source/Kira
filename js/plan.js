// Кира — настройка плана тренировок и питания (хранится в app/settings, поле plan)
const planBlank=()=>({mode:'week',anchor:TODAY,cycle:['Рабочий день','Рабочий день','Выходной','Выходной'],users:{},people:{},
  food:{meals:[{t:'Завтрак',o:[]},{t:'Обед и ужин',o:[]},{t:'Перекус',o:[]}],cook:[],limit:'',shop:[]}});
function savePlan(fn){const p=JSON.parse(JSON.stringify(PLAN()||planBlank()));p.people=p.people||{};p.food=p.food||{};fn(p);S.set.plan=p;saveSet()}
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);
const num0=v=>{const n=Math.round(+String(v).replace(',','.'));return n>0?n:0};
const psRow=(t,s,fn)=>h('button',{class:'li',on:{click:fn}},h('div',{class:'t'},h('div',null,t),s?h('small',null,s):null),h('span',{class:'chev'},ic('chev')));
const psCard=(...r)=>h('div',{class:'card',style:'padding:0 16px'},r);
const psIn=(o,k,a={})=>h('input',{type:'text',value:o[k]??'',...a,on:{input:e=>o[k]=e.target.value}});
const psNum=(o,k,a)=>psIn(o,k,{type:'number',inputMode:'numeric',...a});
const psArea=(o,k,a)=>h('textarea',{value:o[k]||'',...a,on:{input:e=>o[k]=e.target.value}});
const normText=f=>[f.kcal?f.kcal+' ккал':null,f.p?'белок '+f.p+' г':null].filter(Boolean).join(' · ');

function planSetView(cur){
  if(cur.who&&planPeople().includes(cur.who)){planPersonView(cur.who);return}
  backTop('Настройка плана');
  const p=PLAN()||planBlank(),f=p.food||{},ids=planPeople(),me=planWho();
  const rest=vis('people').filter(x=>!ids.includes(x.id));
  const addP=id=>{savePlan(p=>{p.people[id]={wd:{},days:{},w:{},goal:'',off:'',rules:[]};if(vis('people').length===1&&ME.uid)p.users={...p.users,[ME.uid]:id}});push({v:'planset',who:id})};
  rc(app,
    sl('Кто в плане'),
    ids.length?psCard(ids.map(id=>{const n=Object.keys(p.people[id].w||{}).length;return psRow(nm('people',id)+(id===me?' (вы)':''),[n?'тренировок: '+n:'тренировок пока нет',normText(f[id]||{})||'норма не задана'].join(' · '),()=>push({v:'planset',who:id}))})):h('p',{class:'muted',style:'margin:-4px 6px 8px'},'Выберите, кто тренируется или следит за питанием.'),
    h('div',{class:'chips',style:'margin:10px 0'},rest.map(x=>h('button',{class:'chip',on:{click:()=>addP(x.id)}},'+ '+x.name)),h('button',{class:'chip',style:'border-style:dashed',on:{click:()=>openItem('people',null)}},'Новый человек')),
    ids.length&&ME.uid?[sl('Кто из них вы'),h('div',{class:'chips'},ids.map(id=>h('button',{class:'chip'+(id===me?' on':''),on:{click:()=>savePlan(p=>{p.users={...p.users,[ME.uid]:id}})}},nm('people',id))))]:null,
    sl('График'),psCard(psRow(planSched(p),p.mode==='week'?'тренировки повторяются каждую неделю':`цикл ${planLen(p)} дн.: ${(p.cycle||[]).join(', ')}`,openPlanSched)),
    sl('Блюда по приёмам пищи',h('button',{on:{click:()=>openPlanDish('meals',-1)}},'+ добавить')),
    psCard((f.meals||[]).map((m,i)=>psRow(m.t,dishText(m),()=>openPlanDish('meals',i)))),
    sl('Что готовить заранее',h('button',{on:{click:()=>openPlanDish('cook',-1)}},'+ добавить')),
    (f.cook||[]).length?psCard(f.cook.map((m,i)=>psRow(m.t,dishText(m),()=>openPlanDish('cook',i)))):h('p',{class:'empty'},'Пусто'),
    sl('Продукты'),psCard(psRow('Список покупок и напоминание',(f.shop||[]).length?'продуктов: '+f.shop.length:'список пуст',openPlanShop)));
}
const dishText=m=>(m.o||[]).filter(id=>RC[id]).map(id=>RC[id].n).join(', ')||'не выбрано';

function planPersonView(who){
  const p=PLAN(),pp=p.people[who],w=pp.w||{},f=planFood()[who]||{};
  backTop(nm('people',who));
  rc(app,
    sl('Норма на день'),psCard(psRow(normText(f)||'Указать норму',[f.f?'жиры '+f.f+' г':null,f.c?'углеводы '+f.c+' г':null].filter(Boolean).join(' · ')||(f.kcal?'':'калории и белок'),()=>openPlanNorm(who))),
    sl('Тренировки',h('button',{on:{click:()=>openPlanWo(who,null)}},'+ добавить')),
    Object.keys(w).length?psCard(Object.keys(w).map(k=>psRow(w[k].t,(w[k].items||[]).map(it=>(EX[it.ex]||{n:it.ex}).n).join(', '),()=>openPlanWo(who,k)))):h('p',{class:'empty'},'Добавьте первую тренировку, потом выберите для неё дни.'),
    sl('Дни',h('button',{on:{click:openPlanSched}},'изменить график')),
    h('p',{class:'muted',style:'margin:-4px 6px 8px;font-size:13px'},planSched(p)+'. Нажмите на день, чтобы выбрать тренировку.'),
    planCells(p,pp,i=>openPlanDay(who,i)),
    sl('Подробнее'),psCard(psRow('Цель, отдых и правила',[pp.goal,OFFS[pp.off]?'в дни отдыха: '+OFFS[pp.off].s:null].filter(Boolean).join(' · ')||'по желанию',()=>openPlanAbout(who))));
}

function openPlanNorm(who){
  const f=planFood()[who]||{},v={kcal:f.kcal||'',p:f.p||'',f:f.f||'',c:f.c||'',note:f.note||''};const {box,close}=sheet();const err=h('div',{class:'err'});
  rc(box,h('h3',null,'Норма — '+nm('people',who)),
    field('Калории в день',psNum(v,'kcal',{class:'amt',placeholder:'например, 2000'})),
    field('Белок, г',psNum(v,'p',{placeholder:'например, 100'})),
    field('Жиры, г (можно не указывать)',psNum(v,'f')),field('Углеводы, г (можно не указывать)',psNum(v,'c')),
    field('Заметка',psIn(v,'note')),err,
    actions(false,null,()=>{const n={kcal:num0(v.kcal),p:num0(v.p),f:num0(v.f),c:num0(v.c),note:v.note.trim()};if(!n.kcal&&!n.p){err.textContent='Укажите калории или белок';return}
      savePlan(p=>{p.food[who]={...p.food[who],...n}});close()},close));
}
function openPlanAbout(who){
  const pp=PLAN().people[who],v={goal:pp.goal||'',off:pp.off||'',rules:(pp.rules||[]).join('\n')};const {box,close}=sheet();const OL=[['','Ничего'],...Object.entries(OFFS).map(([k,o])=>[k,o.n])];
  const draw=()=>rc(box,h('h3',null,nm('people',who)),
    field('Цель',psIn(v,'goal',{placeholder:'например: 10 подтягиваний'})),
    field('В дни без тренировки',chips(OL.map(x=>x[1]),(OL.find(x=>x[0]===v.off)||OL[0])[1],l=>{v.off=OL.find(x=>x[1]===l)[0];draw()})),
    field('Правила, каждое с новой строки',psArea(v,'rules')),
    h('p',{class:'muted',style:'font-size:13px'},'«Удалить» убирает человека из плана вместе с его тренировками и нормой. Записи в «Здоровье» останутся.'),
    actions(true,()=>{R.stack.pop();savePlan(p=>{delete p.people[who];delete p.food[who];if(p.food.por)delete p.food.por[who]});return true},
      ()=>{savePlan(p=>{Object.assign(p.people[who],{goal:v.goal.trim(),off:v.off,rules:lines(v.rules)})});close()},close));
  draw();
}
function openPlanDay(who,i){
  const p=PLAN(),pp=p.people[who],k0=planDays(p,pp)[i]||'',w=pp.w||{};const {box,close}=sheet();
  const set=k=>{savePlan(p=>{const pp=p.people[who],f=p.mode==='week'?'wd':'days';pp[f]={...pp[f]};if(k)pp[f][i]=k;else delete pp[f][i]});close()};
  const row=(k,t,s)=>h('button',{class:'qrow'+(k0===k?' on':''),on:{click:()=>set(k)}},h('span',{class:'qi'},ic(k0===k?'check':k?'dumb':'moon')),h('span',null,h('b',null,t),s?h('small',null,s):null));
  rc(box,h('h3',null,p.mode==='week'?WD[i]:`День ${i+1} · ${planDayName(p,i)}`),
    row('','Без тренировки'),Object.keys(w).map(k=>row(k,w[k].t,(w[k].items||[]).length+' упр.')),
    h('button',{class:'btn',style:'width:100%;margin-top:10px',on:{click:()=>{close();openPlanWo(who,null,i)}}},'+ новая тренировка'));
}
function openPlanWo(who,key,day){
  const src=key?PLAN().people[who].w[key]:{t:'',items:[]};const v={t:src.t,items:JSON.parse(JSON.stringify(src.items||[])),pick:!key,own:''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const add=ex=>{v.items.push({ex,sets:3,reps:10,note:''});v.own='';v.pick=false;draw()};
  const save=()=>{if(!v.t.trim()){err.textContent='Впишите название';return}if(!v.items.length){err.textContent='Добавьте хотя бы одно упражнение';return}
    const items=v.items.map(it=>{const r=String(it.reps??'').trim(),o={...it,sets:num0(it.sets),reps:/^\d+$/.test(r)?+r:r,note:String(it.note||'').trim()};if(!o.sets)delete o.sets;if(!o.note)delete o.note;return o});
    const k=key||uid();savePlan(p=>{const pp=p.people[who];pp.w={...pp.w,[k]:{...(pp.w||{})[k],t:v.t.trim(),items}};if(day!=null){const f=p.mode==='week'?'wd':'days';pp[f]={...pp[f],[day]:k}}});close()};
  const del=()=>{savePlan(p=>{const pp=p.people[who];delete pp.w[key];for(const f of ['wd','days'])for(const i in pp[f]||{})if(pp[f][i]===key)delete pp[f][i]});return true};
  const draw=()=>rc(box,h('h3',null,key?'Тренировка':'Новая тренировка'),
    field('Название',psIn(v,'t',{placeholder:'например: Ноги'})),
    v.items.map((it,i)=>h('div',{class:'card psx'},
      h('div',{class:'psh'},h('b',null,(EX[it.ex]||{n:it.ex}).n),i?h('button',{class:'icb','aria-label':'Переместить выше',on:{click:()=>{[v.items[i-1],v.items[i]]=[v.items[i],v.items[i-1]];draw()}}},'↑'):null,icBtn('x','Убрать упражнение',()=>{v.items.splice(i,1);draw()})),
      h('div',{class:'ps2'},h('label',null,'Подходы',psNum(it,'sets')),h('label',null,'Повторы или время',psIn(it,'reps',{placeholder:'10 или 30 сек'}))),
      psIn(it,'note',{placeholder:'заметка',style:'margin-top:8px'}))),
    v.pick?field('Добавить упражнение',h('div',null,h('div',{class:'chips'},Object.keys(EX).filter(id=>!v.items.some(x=>x.ex===id)).map(id=>h('button',{type:'button',class:'chip',on:{click:()=>add(id)}},EX[id].n))),
      h('div',{class:'psown'},psIn(v,'own',{placeholder:'или своё упражнение'}),h('button',{class:'btn',on:{click:()=>v.own.trim()&&add(v.own.trim())}},'Добавить'))))
      :h('button',{class:'btn',style:'width:100%',on:{click:()=>{v.pick=true;draw()}}},'+ упражнение'),
    err,actions(!!key,del,save,close));
  draw();
}
function openPlanSched(){
  const p=PLAN()||planBlank();const v={mode:p.mode==='week'?'week':'cycle',name:p.cycleName||'',anchor:p.anchor||TODAY,days:(p.cycle||[]).map((t,old)=>({t,old}))};
  const {box,close}=sheet();const err=h('div',{class:'err'});const ML=[['week','По дням недели'],['cycle','По циклу']];
  const save=()=>{if(v.mode==='cycle'){if(!v.days.length){err.textContent='Добавьте хотя бы один день';return}if(!v.anchor){err.textContent='Укажите дату первого дня';return}}
    savePlan(p=>{p.mode=v.mode;p.cycleName=v.name.trim();if(v.anchor)p.anchor=v.anchor;
      if(v.days.length){p.cycle=v.days.map((d,i)=>d.t.trim()||'День '+(i+1));
        for(const pp of Object.values(p.people)){const o=pp.days||{},n={};v.days.forEach((d,i)=>{if(d.old!=null&&o[d.old])n[i]=o[d.old]});pp.days=n}}});close()}; // тренировки остаются на своих днях
  const draw=()=>rc(box,h('h3',null,'График'),
    chips(ML.map(x=>x[1]),ML.find(x=>x[0]===v.mode)[1],l=>{v.mode=ML.find(x=>x[1]===l)[0];draw()}),
    v.mode==='week'?h('p',{class:'muted'},'Тренировки привязаны к дням недели.'):[
      h('p',{class:'muted'},'Подходит для сменной работы, например «2 через 2»: дни идут по кругу независимо от дней недели.'),
      field('Название',psIn(v,'name',{placeholder:'например: Смены'})),
      field('Когда был или будет первый день цикла',psIn(v,'anchor',{type:'date'})),
      field('Дни цикла по порядку',h('div',null,v.days.map((d,i)=>h('div',{class:'psown'},h('span',{class:'muted psn'},String(i+1)),psIn(d,'t',{placeholder:'например: Дневная смена'}),icBtn('x','Убрать день',()=>{v.days.splice(i,1);draw()}))),
        v.days.length<31?h('button',{class:'btn',style:'width:100%;margin-top:8px',on:{click:()=>{v.days.push({t:'',old:null});draw()}}},'+ день'):null))],
    err,actions(false,null,save,close));
  draw();
}
function openPlanDish(kind,i){
  const m=((planFood()[kind])||[])[i]||{t:'',o:[],hint:''};const v={t:m.t,hint:m.hint||'',o:[...(m.o||[])]};const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=()=>{if(!v.t.trim()){err.textContent='Впишите название';return}
    savePlan(p=>{const a=p.food[kind]=p.food[kind]||[];const x={...a[i],t:v.t.trim(),o:v.o,hint:v.hint.trim()};if(i<0)a.push(x);else a[i]=x});close()};
  const draw=()=>rc(box,h('h3',null,kind==='cook'?'Готовка заранее':'Приём пищи'),
    field('Название',psIn(v,'t',{placeholder:kind==='cook'?'например: Готовка на неделю':'например: Завтрак'})),
    field('Блюда',h('div',{class:'chips'},Object.keys(RC).map(id=>h('button',{type:'button',class:'chip'+(v.o.includes(id)?' on':''),on:{click:()=>{v.o=v.o.includes(id)?v.o.filter(x=>x!==id):[...v.o,id];draw()}}},RC[id].n)))),
    field('Подсказка',psIn(v,'hint',{placeholder:'по желанию'})),err,
    actions(i>=0,()=>{savePlan(p=>p.food[kind].splice(i,1));return true},save,close));
  draw();
}
function openPlanShop(){
  const f=planFood(),v={shop:(f.shop||[]).join('\n'),limit:f.limit||''};const {box,close}=sheet();
  rc(box,h('h3',null,'Продукты'),field('Что покупать, каждый продукт с новой строки',psArea(v,'shop',{placeholder:'Яйца 10 шт.\nКрупа',style:'min-height:220px'})),
    field('Напоминание под планом питания',psIn(v,'limit',{placeholder:'например: сладкое не чаще 2 раз в неделю'})),
    actions(false,null,()=>{savePlan(p=>{p.food.shop=lines(v.shop);p.food.limit=v.limit.trim()});close()},close));
}
function openPlanPor(id,who){
  const q=rcPor(id,who),v={t:q.t,kcal:q.kcal||'',p:q.p||''};const {box,close}=sheet();
  const has=!!((planFood().por||{})[who]||{})[id];
  rc(box,h('h3',null,RC[id].n),h('p',{class:'muted'},'Порция — '+nm('people',who)),
    field('Сколько',psArea(v,'t',{style:'min-height:80px'})),field('Калории, примерно',psNum(v,'kcal')),field('Белок, г',psNum(v,'p')),
    has?h('button',{class:'btn',style:'width:100%',on:{click:()=>{savePlan(p=>{delete p.food.por[who][id]});close()}}},'Вернуть обычную порцию'):null,
    actions(false,null,()=>{savePlan(p=>{const a=p.food.por=p.food.por||{};a[who]={...a[who],[id]:{t:v.t.trim()||RC[id].por,kcal:num0(v.kcal),p:num0(v.p)}}});close()},close));
}
