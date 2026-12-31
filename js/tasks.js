// Кира — дела, проекты, дневник
// ---------- дела ----------
const byProj=t=>{const p=S.proj.find(x=>x.id===t.proj);return p?(p.order||0):1e15};
function toggleTask(t){const done=t.status==='done';put(pc('tasks'),t.id,{...clean(t),status:done?'todo':'done',doneAt:done?null:TODAY})}
// дата выполнения задачи: строка YYYY-MM-DD (бывает записана числом — переводим)
const doneDay=t=>{const v=t.doneAt;if(v==null||v==='')return '';if(typeof v==='number'||/^\d{11,}$/.test(String(v))){const d=new Date(+v);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}return String(v).slice(0,10)};
// все выполненные задачи, по дням
function doneView(){
  backTop('Сделано');
  const ds=S.tasks.filter(t=>t.status==='done').sort((a,b)=>doneDay(b).localeCompare(doneDay(a))||(+b.created||0)-(+a.created||0));
  if(!ds.length){rc(app,h('p',{class:'empty'},'Выполненных задач пока нет'));return}
  const wk=addD(TODAY,-6),mo=TODAY.slice(0,7);
  const y=addD(TODAY,-1);const g=[['Сегодня',t=>doneDay(t)===TODAY],['Вчера',t=>doneDay(t)===y],['На этой неделе',t=>{const d=doneDay(t);return d&&d>=wk&&d<y}],['В этом месяце',t=>{const d=doneDay(t);return d&&d<wk&&d.startsWith(mo)}],['Раньше',t=>{const d=doneDay(t);return !d||(d<wk&&!d.startsWith(mo))}]];
  rc(app,h('p',{class:'muted',style:'margin:4px 6px 4px;font-size:13px'},'Всего сделано: '+ds.length+'. Нажмите на кружок, чтобы вернуть задачу в работу.'),
    ...g.map(([n,f])=>{const ts=ds.filter(f);return ts.length?[sl(n+' · '+ts.length),list(ts.map(t=>taskCard(t,{proj:true,parent:true})))]:null}));
}
function taskCard(t,o={}){
  const kids=S.tasks.filter(x=>x.parent===t.id);const done=t.status==='done';const past=!!t.due&&!done&&t.due<TODAY,late=past&&t.hard;
  const meta=[];
  if(o.proj&&!o.sub){const p=S.proj.find(p=>p.id===t.proj);meta.push(h('span',null,ic('proj'),p?p.name:'Входящие'))}
  if(o.parent&&t.parent){const pt=S.tasks.find(x=>x.id===t.parent);if(pt)meta.push(h('span',null,'↳ '+pt.title))}
  if(t.status==='wait')meta.push(h('span',null,'жду ответа'));
  if(t.due&&!o.noDue)meta.push(h('span',{class:late?'late':''},late?'срок прошёл '+dShort(t.due):past?sinceTxt(t.due):fmtDue(t.due)));if(t.hard&&t.due&&!done&&!past)meta.push(h('span',null,'крайний срок'));
  if(kids.length)meta.push(h('span',null,`${kids.filter(k=>k.status==='done').length}/${kids.length}`));
  if(t.note)meta.push(h('span',null,t.note));
  return h('div',{class:'tr'+(o.sub?' sub':'')+(done?' isdone':'')},
    h('button',{class:'ck '+(t.status||'todo'),'aria-label':done?'Вернуть в работу':'Отметить сделанным',on:{click:()=>toggleTask(t)}},done?ic('check'):null),
    h('button',{class:'tx',on:{click:()=>openTask(t)}},h('b',null,t.title),meta.length?h('span',{class:'meta'},meta):null),past?taskActs(t,o.all):null);
}
const list=(...c)=>{const k=c.flat(3).filter(x=>x!=null&&x!==false);return k.length?h('div',{class:'list'},k):null};
const lrow=(icon,title,metaKids,right,fn)=>h(fn?'button':'div',{class:'lr',on:fn?{click:fn}:null},icon?h('span',{class:'li2'},ic(icon)):null,h('span',{class:'t'},h('b',null,title),metaKids&&[].concat(metaKids).filter(Boolean).length?h('span',{class:'meta'},metaKids):null),right||null);
function projAdd(){
  const {box,close}=sheet();
  const it=(i,t,sub,fn)=>h('button',{class:'lr',on:{click:()=>{close();fn()}}},h('span',{class:'li2'},ic(i)),h('span',{class:'t'},h('b',null,t),h('span',{class:'meta'},sub)));
  rc(box,h('h3',null,'Добавить'),h('div',{class:'list'},
    it('check','Задача','во входящие или в проект',()=>openTask({})),
    it('pfolder','Проект','несколько задач с одной целью',()=>openProj({})),
    it('repeat','Событие','в расписание',()=>openEv({date:TODAY})),
    it('note','Заметка','идея, черновик, наработка',()=>openNote({}))));
}
function projectsView(){
  rc(topEl,avatar(),h('div',{class:'ttl'},'Дела'),icBtn('plus','Добавить',projAdd));
  const cnt=n=>n?h('span',{class:'cnt'},String(n)):null;
  const projs=[...S.proj].sort((a,b)=>(a.order||0)-(b.order||0));
  const wait=S.tasks.filter(t=>t.status==='wait');
  const soon=S.tasks.filter(t=>t.status!=='done'&&t.status!=='wait'&&t.due&&t.due<=addD(TODAY,7)).sort((a,b)=>a.due.localeCompare(b.due));
  rc(app,
    list(lrow('inbox','Входящие',[h('span',null,'задачи без проекта')],cnt(S.tasks.filter(t=>!t.proj&&t.status!=='done').length),()=>push({v:'project',id:''})),
      lrow('repeat','Расписание',(()=>{const nm_=new Date();const now=pad(nm_.getHours())+':'+pad(nm_.getMinutes());const srt=a=>[...a].filter(x=>!x.tail).sort((a,b)=>(a.from||'').localeCompare(b.from||''));const t=srt(dayItems(TODAY)).filter(x=>(x.e||x).start&&((x.e||x).end||(x.e||x).start)>=now)[0];const tm=srt(dayItems(addD(TODAY,1)))[0];const e=t?(t.e||t):tm?(tm.e||tm):null;return e?[h('span',null,(t?'сегодня ':'завтра ')+(e.start||'')+' · '+e.title)]:[h('span',null,'на сегодня и завтра пусто')]})(),null,()=>push({v:'sched'})),
      lrow('note','Заметки',[h('span',null,'идеи, черновики, наработки')],cnt(S.notes.length),()=>push({v:'notes'})),
      lrow('check','Сделано',[h('span',null,(()=>{const n=S.tasks.filter(t=>t.status==='done'&&doneDay(t)>=addD(TODAY,-6)).length;return n?'за 7 дней: '+n:'выполненные задачи'})())],null,()=>push({v:'done'})),lrow('pstar','План на год',[h('span',null,(yearDoc()||{}).period||'цели и шаги по порядку')],null,()=>{YR.open=null;push({v:'year'})})),
    soon.length?(()=>{const g=[['Просрочено',t=>t.due<TODAY&&t.hard,'warn'],['Сегодня',t=>t.due===TODAY||(t.due<TODAY&&!t.hard)],['Завтра',t=>t.due===addD(TODAY,1)],['На неделе',t=>t.due>addD(TODAY,1)]];
      return g.map(([n,f,c])=>{const ts=soon.filter(f);return ts.length?[sl(h('span',{class:c||''},n+' · '+ts.length)),list(ts.map(t=>taskCard(t,{proj:true,parent:true,noDue:t.due===TODAY||n==='Завтра'})))]:null})})():null,
    wait.length?[sl('Жду ответа'),list(wait.map(t=>taskCard(t,{proj:true,parent:true})))]:null,
    sl('Проекты',h('button',{on:{click:()=>openProj({})}},'+ проект')),
    h('div',{class:'list'},projs.map(p=>{const all=S.tasks.filter(t=>t.proj===p.id);const d=all.filter(t=>t.status==='done').length;const open=all.filter(t=>t.status!=='done');const nx=open.filter(t=>!S.tasks.some(k=>k.parent===t.id&&k.status!=='done')).sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1)[0];
      return h('button',{class:'prj',on:{click:()=>push({v:'project',id:p.id})}},h('span',{class:'li2'},ic(p.icon&&ICONS[p.icon]?p.icon:projIco(p.name))),h('span',{class:'t'},h('span',{class:'prh'},h('b',null,p.name),h('small',null,open.length?String(open.length):'✓')),nx?h('span',{class:'meta'},h('span',null,'дальше: '+nx.title)):null,all.length?h('span',{class:'pbar'},h('i',{style:`width:${d/all.length*100}%`})):null))})));
}
const projIco=n=>{n=(n||'').toLowerCase();const m=[['уч','pgrad'],['клуб','pgame'],['заказ','pruler'],['дом','phouse'],['здоров','pheart'],['продвиж','pmega'],['документ','pdoc'],['музык','pnote'],['работ','pbag']];for(const [k,i] of m)if(n.includes(k))return i;return 'pfolder'};
function projectView(cur){
  const id=cur.id||'';const p=S.proj.find(x=>x.id===id);
  backTop(id?(p?p.name:'Проект'):'Входящие',id&&p?icBtn('more','Изменить проект',()=>openProj(p),true):null,icBtn('plus','Новая задача',()=>openTask({proj:id}),true));
  const all=S.tasks.filter(t=>(t.proj||'')===id);
  // шаги по порядку (поле order, иначе по созданию); сделанные остаются на своём месте, зачёркнутыми
  const ord=(a,b)=>((a.order??1e9)-(b.order??1e9))||((+a.created||0)-(+b.created||0));
  const hide=!!cur.hideDone;const vis_=t=>!hide||t.status!=='done';
  const tops=all.filter(t=>!t.parent).sort(ord);
  const blk=t=>{const ks=S.tasks.filter(k=>k.parent===t.id).sort(ord);const kd=ks.filter(k=>k.status==='done').length;
    return [taskCard(t),ks.length?h('div',{class:'stbar'},h('i',{style:`width:${kd/ks.length*100}%`})):null,ks.filter(vis_).map(k=>taskCard(k,{sub:true}))]};
  const d=all.filter(t=>t.status==='done').length;
  const shown=tops.filter(t=>vis_(t)||S.tasks.some(k=>k.parent===t.id&&k.status!=='done'));
  rc(app,
    all.length?h('div',{class:'muted',style:'margin:0 6px 4px;display:flex;align-items:center;gap:10px'},h('div',{class:'bar',style:'flex:1'},h('i',{style:`width:${all.length?d/all.length*100:0}%`})),`${d} из ${all.length}`):null,
    d?h('div',{class:'sl'},h('span',null,'Шаги'),h('button',{on:{click:()=>{cur.hideDone=!hide;render()}}},hide?`Показать сделанные · ${d}`:'Скрыть сделанные')):null,
    shown.length?list(shown.map(blk)):h('p',{class:'empty',style:'margin:14px 6px'},'Активных задач нет'),
    h('button',{class:'btn ghost add',on:{click:()=>openTask({proj:id})}},'+ Задача'));
}
function openProj(p){
  const v={name:p.name||'',icon:p.icon||''};const {box,close}=sheet();const err=h('div',{class:'err'});
  const used=p.id?S.tasks.filter(t=>t.proj===p.id).length:0;
  const projs=[...S.proj].sort((a,b)=>(a.order||0)-(b.order||0));const i=projs.findIndex(x=>x.id===p.id);
  const move=async d=>{const o=projs[i+d];if(!o)return;const a=p.order||0,b=o.order||0;await put(pc('proj'),p.id,{...clean(p),order:b===a?b+d:b});await put(pc('proj'),o.id,{...clean(o),order:a});close()};
  rc(box,h('h3',null,p.id?'Проект':'Новый проект'),field('Название',h('input',{type:'text',value:v.name,placeholder:'например, Учёба',on:{input:x=>v.name=x.target.value}})),
    field('Иконка',h('div',{class:'chips'},['pfolder','pgrad','pgame','pruler','phouse','pheart','pmega','pdoc','pmoon','pnote','pbag','pstar'].map(i=>h('button',{type:'button',class:'chip'+((v.icon||projIco(v.name))===i?' on':''),style:'padding:8px','aria-label':i,on:{click:e=>{v.icon=i;e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));e.currentTarget.classList.add('on')}}},ic(i))))),
    p.id?h('div',{class:'acts'},h('button',{class:'btn',on:{click:()=>move(-1)}},'↑ Выше'),h('button',{class:'btn',on:{click:()=>move(1)}},'↓ Ниже')):null,
    used?h('p',{class:'muted'},`В проекте задач: ${used}. При удалении они перейдут во «Входящие».`):null,err,
    actions(!!p.id,async()=>{for(const t of S.tasks.filter(t=>t.proj===p.id))await put(pc('tasks'),t.id,{...clean(t),proj:''});const ok=await remove(pc('proj'),p.id);if(ok&&R.stack.length)back();return ok},async()=>{if(!v.name.trim()){err.textContent='Впишите название';return}
      if(await put(pc('proj'),p.id,{...clean(p),name:v.name.trim(),icon:v.icon.trim(),order:p.order??Date.now()})){close();toast('Сохранено')}},close));
}
function openTask(t){
  const v={title:t.title||'',proj:t.proj??'',parent:t.parent||'',status:t.status||'todo',due:t.due||'',hard:!!t.hard,note:t.note||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const kids=t.id?S.tasks.filter(x=>x.parent===t.id):[];
  let inp;
  const save=async()=>{if(!v.title.trim()){err.textContent='Впишите задачу';return}
    const data={...clean(t),title:v.title.trim(),proj:v.proj,parent:v.parent,status:v.status,due:v.due,hard:v.hard&&!!v.due,note:v.note.trim(),created:t.created||Date.now(),doneAt:v.status==='done'?(t.doneAt||TODAY):null,...(t.order!=null?{order:t.order}:{})};
    if(await put(pc('tasks'),t.id,data)){if(t.id&&v.proj!==(t.proj||''))for(const k of kids)await put(pc('tasks'),k.id,{...clean(k),proj:v.proj});close();toast('Сохранено')}};
  const draw=()=>{const parents=S.tasks.filter(x=>(x.proj||'')===v.proj&&!x.parent&&x.id!==t.id&&x.status!=='done');
    inp=h('input',{type:'text',value:v.title,placeholder:'Что сделать',on:{input:x=>v.title=x.target.value}});
    rc(box,h('h3',null,t.id?'Задача':'Новая задача'),field('Задача',inp),
      field('Статус',chips(TS.map(x=>x[1]),TSL[v.status],l=>{v.status=TS.find(x=>x[1]===l)[0];draw()})),
      field('Проект',h('div',{class:'chips'},[{id:'',name:'Входящие'},...[...S.proj].sort((a,b)=>(a.order||0)-(b.order||0))].map(p=>h('button',{type:'button',class:'chip'+(v.proj===p.id?' on':''),on:{click:()=>{v.proj=p.id;v.parent='';draw()}}},p.name)))),
      !kids.length&&parents.length?field('Это подзадача для',h('div',{class:'chips'},[{id:'',title:'нет, отдельная'},...parents].map(p=>h('button',{type:'button',class:'chip'+(v.parent===p.id?' on':''),on:{click:()=>{v.parent=p.id;draw()}}},p.title)))):null,
      field('День (необязательно)',h('input',{type:'date',value:v.due,on:{input:x=>v.due=x.target.value}})),hardChip(v),
      field('Заметка',h('input',{type:'text',value:v.note,placeholder:'необязательно',on:{input:x=>v.note=x.target.value}})),err,
      t.id&&!t.parent?h('button',{class:'btn add',on:{click:()=>{close();openTask({proj:t.proj||'',parent:t.id})}}},'+ Подзадача'):null,
      actions(!!t.id,async()=>{const more=kids.map(k=>[pc('tasks'),k.id,clean(k)]);for(const k of kids)await remove(pc('tasks'),k.id,true);return remove(pc('tasks'),t.id,false,more)},save,close))};
  draw();if(!t.id)setTimeout(()=>inp&&inp.focus(),60);
}

// ---------- дневник (только владелец) ----------
const J={sub:null,blocks:[],open:{}};
function jInit(){if(J.sub||!db||!ME.PB)return;J.sub=db.collection(pc('journal')).onSnapshot(s=>{J.blocks=s.docs.map(d=>({...JSON.parse(JSON.stringify(d.data())),id:d.id}));render()},loadErr)}
async function jSave(b){const data={...b};delete data.id;
  try{if(b.id)await db.doc(pc('journal')+'/'+b.id).set(data);else{const r=await db.collection(pc('journal')).add(data);b.id=r.id}return true}
  catch(e){toast('Не сохранилось');return false}}
async function shorten(raw){
  try{const cl=window.claude;const sm=cl&&cl.use?await cl.use('sample'):null;if(!sm)return null;
    const r=await sm('Ты сокращаешь запись из личного дневника. Перепиши её короче, от первого лица и словами автора: сохрани все факты, имена, цифры и чувства, убери повторы и слова-паразиты. Ничего не добавляй от себя, не оценивай, без вступлений и кавычек. Если запись и так короткая (до 15 слов), верни её почти как есть, только поправь опечатки. Ответь только текстом записи.\n\nЗапись:\n'+raw,{modelTier:'quick'});
    const t=(r&&r.text||'').trim();return t||null}catch(e){return null}}
async function addEntry(b,raw){
  const e={id:uid(),t:nowT(),raw:raw.trim(),short:'',ts:Date.now()};b.entries=[...(b.entries||[]),e];
  if(!await jSave(b))return;toast('Записано');
  const sh=await shorten(e.raw);const cur=J.blocks.find(x=>x.id===b.id)||b;const ce=(cur.entries||[]).find(x=>x.id===e.id);
  if(ce){ce.short=sh||e.raw;await jSave(cur)}
}
function diaryFor(ds){
  jInit();
  const first=b=>((b.entries||[])[0]||{}).t||'';
  const bl=J.blocks.filter(b=>b.date===ds).sort((a,b)=>first(a).localeCompare(first(b)));
  return [sl('Дневник',h('button',{on:{click:()=>openWrite(null,ds)}},'+ блок')),
    bl.length?bl.map(b=>{const es=b.entries||[];return h('div',{class:'blk'},
      h('button',{class:'bh',on:{click:()=>openBlock(b)}},h('b',null,b.title||'Без названия'),h('small',null,es.length?`${es[0].t}${es.length>1?'–'+es[es.length-1].t:''}`:'')),
      es.map(e=>{const full=J.open[e.id];return h('button',{class:'en',on:{click:()=>{J.open[e.id]=!full;render()}}},h('div',{class:'tt'},e.t),
        h('div',null,h('p',null,full||!e.short?e.raw:e.short),!e.short?h('div',{class:'wait'},'сокращаю…'):(e.short!==e.raw?h('div',{class:'wait'},full?'оригинал · нажмите, чтобы свернуть':'нажмите, чтобы увидеть оригинал'):null),
          full?h('span',{class:'lnk',style:'display:inline-block',on:{click:x=>{x.stopPropagation();openEntry(b,e)}}},'Изменить или удалить'):null))}),
      h('button',{class:'lnk',on:{click:()=>openWrite(b)}},'+ Дописать'))}):h('p',{class:'empty'},'Записей нет. Видно только вам.')];
}
function openWrite(b,ds){
  const v={title:'',text:''};const {box,close}=sheet();const err=h('div',{class:'err'});
  const ta=h('textarea',{placeholder:'Что происходит, как день, что чувствуете…',on:{input:x=>v.text=x.target.value}});
  const save=async()=>{if(!v.text.trim()){err.textContent='Напишите хоть пару слов';return}close();
    if(b)await addEntry(b,v.text);else await addEntry({date:ds||SD,title:v.title.trim(),entries:[],created:Date.now()},v.text)};
  rc(box,h('h3',null,b?'Дописать: '+(b.title||'блок'):'Новый блок'),
    b?null:field('Название блока',h('input',{type:'text',placeholder:'например, Тренировка',on:{input:x=>v.title=x.target.value}})),
    field(`Запись · ${nowT()}`,ta),h('p',{class:'muted'},AI_OK?'Пишите как удобно, рядом сохранится сокращённая версия вашими словами.':'Видно только вам.'),err,
    actions(false,null,save,close));
  setTimeout(()=>ta.focus(),60);
}
function openBlock(b){
  const v={title:b.title||'',date:b.date};const {box,close}=sheet();
  rc(box,h('h3',null,'Блок'),field('Название',h('input',{type:'text',value:v.title,on:{input:x=>v.title=x.target.value}})),
    field('День',h('input',{type:'date',value:v.date,on:{input:x=>v.date=x.target.value}})),
    actions(true,async()=>{try{await db.doc(pc('journal')+'/'+b.id).delete();return true}catch(e){toast('Не удалилось');return false}},async()=>{b.title=v.title.trim();b.date=v.date||b.date;if(await jSave(b)){close();toast('Сохранено')}},close));
}
function openEntry(b,e){
  const v={raw:e.raw,t:e.t};const {box,close}=sheet();
  rc(box,h('h3',null,'Запись'),field('Время',h('input',{type:'time',value:v.t,on:{input:x=>v.t=x.target.value}})),
    field('Текст',h('textarea',{value:v.raw,on:{input:x=>v.raw=x.target.value}})),
    AI_OK?h('p',{class:'muted'},'Сокращённая версия пересчитается после сохранения.'):null,
    actions(true,async()=>{b.entries=(b.entries||[]).filter(x=>x.id!==e.id);return jSave(b)},async()=>{const ch=v.raw.trim()!==e.raw;e.raw=v.raw.trim();e.t=v.t||e.t;if(ch)e.short='';if(!await jSave(b))return;close();toast('Сохранено');
      if(ch){const s=await shorten(e.raw);e.short=s||e.raw;await jSave(b)}},close));
}

