// Кира — здоровье: еда, вес, тренировки, план тренировок и питания, быстрые дела
// ---------- здоровье (только владелец) ----------
const HM=[['breakfast','Завтрак'],['lunch','Обед'],['dinner','Ужин'],['snack','Перекус']];const HML=Object.fromEntries(HM);
const H={on:false,food:[],wo:[],days:{},goal:{kcal:2100,p:140,f:65,c:220},ready:false};
function hInit(){if(H.on||!db||!ME.PB)return;H.on=true;
  db.collection(pc('food')).onSnapshot(s=>{H.food=s.docs.map(d=>({...d.data(),id:d.id}));H.ready=true;rerender()},loadErr);
  db.collection(pc('workouts')).onSnapshot(s=>{H.wo=s.docs.map(d=>({...JSON.parse(JSON.stringify(d.data())),id:d.id}));rerender()},loadErr);
  db.collection(pc('days')).onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=JSON.parse(JSON.stringify(d.data()));H.days=o;rerender()},loadErr);
  db.doc(ME.PB).onSnapshot(d=>{const x=d.exists&&d.data();H.me=x?JSON.parse(JSON.stringify(x)):{};if(x&&x.goal)H.goal={...H.goal,...x.goal};rerender()},loadErr);
}
const foodOf=ds=>H.food.filter(f=>f.date===ds).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const sumF=arr=>arr.reduce((a,f)=>({kcal:a.kcal+(+f.kcal||0),p:a.p+(+f.p||0),f:a.f+(+f.f||0),c:a.c+(+f.c||0)}),{kcal:0,p:0,f:0,c:0});
const woOf=ds=>H.wo.filter(w=>w.date===ds).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const lastWeight=ds=>{const ks=Object.keys(H.days).filter(k=>k<=ds&&H.days[k].weight).sort();return ks.length?{d:ks[ks.length-1],w:H.days[ks[ks.length-1]].weight}:null};
const woSum=w=>(w.items||[]).map(x=>{const n=(w.items.length===1&&x.name===w.title)?'':x.name+' ';const sr=x.sets&&x.reps?`${x.sets}×${x.reps}`:x.sets?`${x.sets} подх.`:x.reps?`${x.reps} раз`:'';return (n+sr+(x.w?' · '+x.w+' кг':'')).trim()}).filter(Boolean).join(', ');
function pickPhoto(){return new Promise(res=>{const i=h('input',{type:'file',accept:'image/*'});i.addEventListener('change',()=>res(i.files[0]||null));i.click()})}
async function shrink(file,max=1600){try{const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.85));return b||file}catch(e){return file}}
async function upPhoto(file){if(!file)return null;const cl=window.claude;const as=cl&&cl.use?await cl.use('assets'):null;if(!as){toast('Загрузка фото здесь недоступна');return null}
  try{toast('Загружаю фото…');const r=await as.upload(await shrink(file));return r.id}catch(e){toast('Фото не загрузилось');return null}}
async function addDayPhoto(ds,label){const file=await pickPhoto();const id=await upPhoto(file);if(!id)return;const d=H.days[ds]||{};
  if(await put(pc('days'),ds,{...d,photos:[...(d.photos||[]),{id,label:label||'',t:nowT()}]}))toast('Фото добавлено')}
function viewPhoto(ds,p){
  const ov=h('div',{class:'viewer'});const close=()=>ov.remove();
  rc(ov,h('img',{src:'/_blob/'+p.id,alt:p.label||'Фото'}),h('div',{class:'vb'},h('div',{style:'flex:1;align-self:center;color:var(--mute);font-size:13px'},[dShort(ds),p.t,p.label].filter(Boolean).join(' · ')),
    ds?h('button',{class:'btn del',on:{click:async e=>{if(e.currentTarget.dataset.a!=='1'){e.currentTarget.dataset.a='1';e.currentTarget.textContent='Точно удалить?';return}const d=H.days[ds]||{};await put(pc('days'),ds,{...d,photos:(d.photos||[]).filter(x=>x.id!==p.id)});close()}}},'Удалить'):null,
    h('button',{class:'btn',style:'width:auto;padding:0 20px',on:{click:close}},'Закрыть')));
  document.body.append(ov);
}
function photoGrid(items){return h('div',{class:'ph'},items.map(({ds,p})=>h('button',{'aria-label':'Открыть фото',on:{click:()=>viewPhoto(ds,p)}},h('img',{src:'/_blob/'+p.id,alt:p.label||'',loading:'lazy'}),p.label||ds!==SD?h('small',null,p.label||dShort(ds)):null)))}
function openFood(f){
  const v={meal:f.meal||(()=>{const hh=new Date().getHours();return hh<11?'breakfast':hh<16?'lunch':hh<21?'dinner':'snack'})(),name:f.name||'',kcal:f.kcal??'',p:f.p??'',fa:f.f??'',c:f.c??'',time:f.time||nowT(),date:f.date||TODAY,photo:f.photo||'',file:null,note:f.note||''};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{if(!v.name.trim()&&!v.photo&&!v.file){err.textContent='Напиши, что съел';return}if(!(+v.kcal>=0)||v.kcal===''){err.textContent='Впиши калории или нажми «Оценить»';return}
    let ph=v.photo;if(v.file&&!ph)ph=await upPhoto(v.file)||'';
    if(await put(pc('food'),f.id,{date:v.date,time:v.time,meal:v.meal,name:v.name.trim()||'Еда',kcal:+v.kcal||0,p:+v.p||0,f:+v.fa||0,c:+v.c||0,photo:ph,note:v.note.trim()})){close();toast('Записано')}};
  const estimate=async btn=>{const cl=window.claude;const sm=cl&&cl.use?await cl.use('sample'):null;if(!sm){toast('Оценка здесь недоступна');return}
    btn.textContent='Считаю…';btn.disabled=true;
    try{const opts={};if(v.file)opts.images=[await shrink(v.file,1024)];
      const r=await sm('Оцени калорийность и БЖУ еды для дневника питания. Описание: "'+(v.name||'см. фото')+'". Если есть сомнения или диапазон, бери верхнюю границу (наихудший сценарий). Ответь только JSON без пояснений: {"name":"короткое название по-русски","kcal":число,"p":число,"f":число,"c":число}',opts);
      const m=((r&&r.text)||'').match(/\{[\s\S]*\}/);const j=JSON.parse(m[0]);if(!v.name)v.name=j.name||'';v.kcal=Math.round(+j.kcal||0);v.p=Math.round(+j.p||0);v.fa=Math.round(+j.f||0);v.c=Math.round(+j.c||0);draw();toast('Оценка готова, проверь цифры')}
    catch(e){btn.textContent='Оценить калории';btn.disabled=false;toast('Не получилось оценить')}};
  let prev=null;
  const draw=()=>{const ph=v.file?(prev=prev||URL.createObjectURL(v.file)):v.photo?'/_blob/'+v.photo:null;
    const eb=AI_OK?h('button',{class:'btn',on:{click:e=>estimate(e.currentTarget)}},ici('spark'),'Оценить калории'+(v.file?' по фото':'')):null;
    rc(box,h('h3',null,f.id?'Еда':'Что съел'),
      field('Приём',chips(HM.map(m=>m[1]),HML[v.meal],l=>{v.meal=HM.find(m=>m[1]===l)[0];draw()})),
      field('Что',h('input',{type:'text',value:v.name,placeholder:'например, плов, 1 тарелка',on:{input:x=>v.name=x.target.value}})),
      h('div',{style:'display:flex;gap:10px;align-items:center;margin:8px 0'},ph?h('img',{class:'thumb',src:ph,alt:'Фото еды'}):null,
        h('button',{class:'btn',style:'flex:1',on:{click:async()=>{const fl=await pickPhoto();if(fl){v.file=fl;v.photo='';prev=null;draw()}}}},ph?'Другое фото':'+ Фото еды')),
      eb,
      field('Калории',h('input',{class:'amt',type:'number',inputMode:'numeric',value:v.kcal,placeholder:'0',on:{input:x=>v.kcal=x.target.value}})),
      field('Белки · Жиры · Углеводы, г',h('div',{class:'mac'},h('input',{type:'number',inputMode:'numeric',value:v.p,placeholder:'Б','aria-label':'Белки',on:{input:x=>v.p=x.target.value}}),h('input',{type:'number',inputMode:'numeric',value:v.fa,placeholder:'Ж','aria-label':'Жиры',on:{input:x=>v.fa=x.target.value}}),h('input',{type:'number',inputMode:'numeric',value:v.c,placeholder:'У','aria-label':'Углеводы',on:{input:x=>v.c=x.target.value}}))),
      h('div',{class:'cash'},field('Время',h('input',{type:'time',value:v.time,on:{input:x=>v.time=x.target.value}})),field('День',h('input',{type:'date',value:v.date,on:{input:x=>v.date=x.target.value}}))),err,
      actions(!!f.id,()=>remove(pc('food'),f.id),save,close))};
  draw();
}
function openWo(w){
  const v={title:w.title||'',date:w.date||TODAY,time:w.time||nowT(),items:(w.items||[{name:'',sets:'',reps:'',w:''}]).map(x=>({...x})),note:w.note||'',photos:[...(w.photos||[])]};
  const {box,close}=sheet();const err=h('div',{class:'err'});
  const save=async()=>{const items=v.items.filter(x=>x.name.trim()).map(x=>({name:x.name.trim(),sets:+x.sets||null,reps:+x.reps||null,w:+x.w||null}));
    if(!items.length&&!v.title.trim()){err.textContent='Добавь хотя бы одно упражнение';return}
    if(await put(pc('workouts'),w.id,{title:v.title.trim()||items.map(x=>x.name).join(', '),date:v.date,time:v.time,items,note:v.note.trim(),photos:v.photos})){close();toast('Тренировка записана')}};
  const draw=()=>rc(box,h('h3',null,w.id?'Тренировка':'Новая тренировка'),
    field('Название (необязательно)',h('input',{type:'text',value:v.title,placeholder:'например, Грудь и спина',on:{input:x=>v.title=x.target.value}})),
    h('div',{class:'f'},h('label',null,'Упражнения'),h('div',{class:'ex'},['Упражнение','Подх.','Повт.','Вес, кг',''].map(t=>h('span',{class:'hd'},t))),
      v.items.map((x,i)=>h('div',{class:'ex'},h('input',{type:'text',value:x.name,placeholder:'Отжимания','aria-label':'Упражнение',on:{input:e=>x.name=e.target.value}}),
        h('input',{type:'number',inputMode:'numeric',value:x.sets??'','aria-label':'Подходы',on:{input:e=>x.sets=e.target.value}}),h('input',{type:'number',inputMode:'numeric',value:x.reps??'','aria-label':'Повторы',on:{input:e=>x.reps=e.target.value}}),
        h('input',{type:'number',inputMode:'decimal',value:x.w??'','aria-label':'Вес',on:{input:e=>x.w=e.target.value}}),h('button',{class:'icb','aria-label':'Убрать',style:'width:28px;height:28px',on:{click:()=>{v.items.splice(i,1);draw()}}},ic('x')))),
      h('button',{class:'lnk',on:{click:()=>{v.items.push({name:'',sets:'',reps:'',w:''});draw()}}},'+ упражнение')),
    v.photos.length?h('div',{class:'ph',style:'margin:6px 0'},v.photos.map(id=>h('button',{on:{click:()=>viewPhoto('',{id})}},h('img',{src:'/_blob/'+id,alt:'Фото тренировки'})))):null,
    h('button',{class:'btn',on:{click:async()=>{const id=await upPhoto(await pickPhoto());if(id){v.photos.push(id);draw()}}}},'+ Фото (до или после)'),
    h('div',{class:'cash'},field('Время',h('input',{type:'time',value:v.time,on:{input:x=>v.time=x.target.value}})),field('День',h('input',{type:'date',value:v.date,on:{input:x=>v.date=x.target.value}}))),
    field('Заметка',h('input',{type:'text',value:v.note,placeholder:'самочувствие, что тяжело шло…',on:{input:x=>v.note=x.target.value}})),err,
    actions(!!w.id,()=>remove(pc('workouts'),w.id),save,close));
  draw();
}
const fmtMed=s=>{s=+s||0;const m=Math.floor(s/60),r=s%60;return r?`${m}:${String(r).padStart(2,'0')}`:`${m} мин`};
function openMed(ds){
  const d=H.days[ds]||{};const cur=+d.med||0;let m=cur?Math.floor(cur/60):'',sec=cur?cur%60:'';
  const {box,close}=sheet();
  rc(box,h('h3',null,'Медитация · '+(ds===TODAY?'сегодня':dShort(ds))),
    field('Минуты · секунды',h('div',{class:'cash'},h('input',{class:'amt',type:'number',inputMode:'numeric',value:m,placeholder:'мин',on:{input:x=>m=x.target.value}}),h('input',{class:'amt',type:'number',inputMode:'numeric',value:sec,placeholder:'сек',on:{input:x=>sec=x.target.value}}))),
    actions(!!cur,async()=>{const n={...d};delete n.med;return put(pc('days'),ds,n)},async()=>{const t=(+m||0)*60+(+sec||0);if(!(t>0&&t<6*3600)){toast('Проверь время');return}if(await put(pc('days'),ds,{...d,med:t})){close();toast('Записано')}},close));
}
const QLIB=[
  {id:'shower',name:'Душ',icon:'shower',since:1,chips:['холодный','контрастный','горячий']},
  {id:'wc',name:'Туалет',icon:'wc',chips:['норма','жидкий','твёрдый','тёмный','красный']},
  {id:'teeth',name:'Зубы',icon:'teeth',chips:['утро','вечер','нить']},
  {id:'bath',name:'Ванна',icon:'bath',since:1,chips:['с солью','с пеной']},
  {id:'stretch',name:'Зарядка',icon:'stretch',chips:['5 мин','10 мин','15 мин']},
  {id:'walk',name:'Прогулка',icon:'walk',chips:['15 мин','30 мин','1 час']},
  {id:'run',name:'Пробежка',icon:'run',chips:['2 км','5 км']},
  {id:'pill',name:'Витамины',icon:'pill',chips:[]},
  {id:'eng',name:'Английский',icon:'chat',chips:['20 мин','Anki','видео','разговор']},
  {id:'chess',name:'Шахматы',icon:'chess',chips:['партия','задачи']},
  {id:'music',name:'Музыка',icon:'music',chips:['вокал','гитара','пианино','барабаны']},
  {id:'face',name:'Уход за лицом',icon:'face',chips:['умывание','крем','маска']},
  {id:'razor',name:'Бритьё',icon:'razor',since:1,chips:[]},
  {id:'coffee',name:'Кофе',icon:'coffee',chips:['эспрессо','с молоком']},
  {id:'smoke',name:'Стик',icon:'smoke',chips:[]},
  {id:'dish',name:'Посуда',icon:'dish',chips:[]},
  {id:'broom',name:'Уборка',icon:'broom',since:1,chips:['кухня','комната','пол']},
  {id:'laundry',name:'Стирка',icon:'laundry',since:1,chips:['белое','цветное']},
  {id:'plant',name:'Полить цветы',icon:'plant',since:1,chips:[]},
  {id:'paw',name:'Питомец',icon:'paw',chips:['покормить','выгулять']},
  {id:'book',name:'Чтение',icon:'book',chips:['15 мин','30 мин']},
  {id:'phone',name:'Звонок родным',icon:'phone',since:1,chips:['маме','папе','сестре']},
  {id:'moon',name:'Сон днём',icon:'moon',chips:['20 мин','1 час']}];
const QICONS=['chat','chess','music','shower','wc','teeth','bath','stretch','walk','run','pill','face','razor','coffee','smoke','dish','broom','laundry','plant','paw','book','phone','moon','heart','star','drop','dice','med'];
const qList=()=>{const m=H.me||{};return Array.isArray(m.quick)?m.quick:QLIB.filter(q=>['shower','wc','teeth'].includes(q.id))};
const qDef=id=>qList().find(q=>q.id===id)||QLIB.find(q=>q.id===id)||{id,name:id,icon:'star',chips:[]};
const saveQ=async arr=>{try{await db.doc(ME.PB).set({...(H.me||{}),quick:arr});return true}catch(e){toast('Не сохранилось');return false}};
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(Math.floor(d.getMinutes()/5)*5)};
function openLog(k,ds){
  const K=qDef(k);let t=ds===TODAY?nowHM():'',note='';
  const {box,close}=sheet();
  const draw=()=>{const d=H.days[ds]||{};const arr=d[k]||[];
    const inp=h('input',{type:'text',value:note,placeholder:'комментарий, если нужно',on:{input:x=>note=x.target.value}});
    rc(box,h('h3',null,K.name+' · '+(ds===TODAY?'сегодня':dShort(ds))),
      arr.length?list(arr.map((e,i)=>h('div',{class:'li'},h('div',{class:'t'},h('div',null,e.t||'—'),e.note?h('small',null,e.note):null),h('button',{class:'muted',on:{click:async ev=>{const b=ev.currentTarget;if(b.dataset.a!=='1'){b.dataset.a='1';b.textContent='точно?';return}const n=[...arr];n.splice(i,1);await put(pc('days'),ds,{...d,[k]:n});draw()}}},'удалить')))):h('p',{class:'empty'},'Пока не было'),
      field('Время',h('input',{type:'time',value:t,on:{input:x=>t=x.target.value}})),
      field('Комментарий',inp),
      (K.chips||[]).length?h('div',{class:'chips',style:'margin:-4px 0 12px'},K.chips.map(c=>h('button',{type:'button',class:'chip'+(note===c?' on':''),on:{click:()=>{note=note===c?'':c;draw()}}},c))):null,
      h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:async()=>{const e={t:t||'',note:note.trim()};const n=[...arr,e].sort((a,b)=>(a.t||'').localeCompare(b.t||''));if(await put(pc('days'),ds,{...d,[k]:n})){close();toast('Записано')}}}},'Записать')))};
  draw();
}
const lastLog=(k,ds)=>{for(let i=0;i<60;i++){const d=addD(ds,-i);if(((H.days[d]||{})[k]||[]).length)return i}return null};
const logPill=(k,ds)=>{const K=qDef(k);const n=((H.days[ds]||{})[k]||[]).length;let lbl;
  if(K.since){const l=lastLog(k,ds);lbl=l===0?(n>1?n+' раз':'сегодня'):l===1?'вчера':l!=null?l+' дн. назад':''}else lbl=n?(n>1?n+' раза':'сделано'):'';
  const t=qtile(K.icon,K.name,lbl,()=>H.ready&&openLog(k,ds));if(!n)t.classList.remove('on');return t};
function openQuick(){
  const {box,close}=sheet();let cust={name:'',icon:'star',chips:'',since:false};
  const draw=()=>{const cur=qList();const ids=cur.map(q=>q.id);
    const toggle=async q=>{const n=ids.includes(q.id)?cur.filter(x=>x.id!==q.id):[...cur,q];if(await saveQ(n))setTimeout(draw,50)};
    const row=(q,on)=>h('button',{class:'qrow',style:'display:flex;align-items:center;gap:12px;width:100%;padding:10px 4px;text-align:left',on:{click:()=>toggle(q)}},ic(q.icon),h('span',{style:'flex:1'},q.name),h('b',{class:on?'':'muted'},on?'убрать':'добавить'));
    const customs=cur.filter(q=>!QLIB.some(l=>l.id===q.id));
    rc(box,h('h3',null,'Быстрые дела'),h('p',{class:'muted'},'Нажатие на плашку — записать с временем и комментарием. Здесь выбираешь, какие плашки показывать.'),
      sl('На экране'),cur.length?h('div',{class:'card',style:'padding:4px 12px'},cur.map(q=>row(q,true))):h('p',{class:'empty'},'Пока ничего'),
      sl('Шаблоны'),h('div',{class:'card',style:'padding:4px 12px'},QLIB.filter(q=>!ids.includes(q.id)).map(q=>row(q,false))),
      sl('Своё дело'),
      field('Название',h('input',{type:'text',value:cust.name,placeholder:'например, Растяжка',on:{input:x=>cust.name=x.target.value}})),
      field('Иконка',h('div',{class:'chips'},QICONS.map(i=>h('button',{type:'button',class:'chip'+(cust.icon===i?' on':''),style:'padding:8px','aria-label':i,on:{click:()=>{cust.icon=i;draw()}}},ic(i))))),
      field('Быстрые комментарии через запятую',h('input',{type:'text',value:cust.chips,placeholder:'необязательно',on:{input:x=>cust.chips=x.target.value}})),
      h('label',{style:'display:flex;gap:10px;align-items:center;margin:4px 0 12px'},h('input',{type:'checkbox',checked:cust.since,on:{change:x=>cust.since=x.target.checked}}),h('span',null,'Показывать «сколько дней назад»')),
      h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Готово'),h('button',{class:'btn pri',on:{click:async()=>{const nm=cust.name.trim();if(!nm){toast('Впиши название');return}const q={id:'q'+Date.now().toString(36),name:nm,icon:cust.icon,since:cust.since?1:0,chips:cust.chips.split(',').map(x=>x.trim()).filter(Boolean)};if(await saveQ([...cur,q])){cust={name:'',icon:'star',chips:'',since:false};toast('Добавлено');setTimeout(draw,50)}}}},'Добавить своё')))};
  draw();
}
const quickRow=ds=>[...qList().map(q=>logPill(q.id,ds)),h('button',{class:'qt qset','aria-label':'Настроить быстрые дела',on:{click:()=>H.ready&&openQuick()}},ic('edit'))];
const fmtL=ml=>(Math.round((+ml||0)/50)*50/1000).toLocaleString('ru-RU',{maximumFractionDigits:2})+' л';
function openWater(ds){
  const {box,close}=sheet();
  const draw=()=>{const d=H.days[ds]||{};const w=+d.water||0;
    const add=async n=>{const v=Math.max(0,w+n);await put(pc('days'),ds,{...d,water:v,...(n>0?{wlast:n}:{})});draw()};
    rc(box,h('h3',null,'Вода · '+(ds===TODAY?'сегодня':dShort(ds))),
      h('div',{class:'fsum'},h('b',null,fmtL(w)),h('span',{class:'muted'},'ориентир — около 2 л в день, больше при спорте и жаре')),
      h('div',{class:'chips',style:'margin:6px 0 14px'},[150,250,300,500].map(n=>h('button',{type:'button',class:'chip',on:{click:()=>add(n)}},'+'+n+' мл'))),
      w?h('button',{class:'btn ghost',style:'margin-bottom:10px',on:{click:()=>add(-(+(d.wlast||250)))}},'Отменить последний'):null,
      h('button',{class:'btn',on:{click:close}},'Готово'))};
  draw();
}
const waterPill=ds=>{const w=+((H.days[ds]||{}).water)||0;return qtile('water','Вода',w?fmtL(w):'',()=>H.ready&&openWater(ds))};
function sleepParts(ds){return (S.time||[]).filter(x=>isSleep(x)&&x.start&&x.end&&(x.end<=x.start?addD(x.date,1):x.date)===ds).sort((a,b)=>(a.end<=a.start?-1:0)-(b.end<=b.start?-1:0)||a.start.localeCompare(b.start))}
function openSleep(ds){
  const {box,close}=sheet();let lay='23:00',wake='07:00';
  const draw=()=>{const ps=sleepParts(ds);const tot=ps.reduce((a,x)=>a+durOf(x),0);
    rc(box,h('h3',null,'Сон · '+(ds===TODAY?'этой ночью':'в ночь на '+dShort(ds))),
      h('div',{class:'fsum'},h('b',null,tot?fmtMin(tot):'—'),h('span',{class:'muted'},'цель — около 8 часов')),
      ps.length?h('div',{class:'card',style:'padding:4px 12px;margin-bottom:12px'},ps.map(x=>h('button',{class:'qrow',style:'display:flex;justify-content:space-between;width:100%;padding:10px 2px;text-align:left',on:{click:()=>{close();openTime(x)}}},h('span',null,`${x.start}–${x.end}`,x.note?h('small',{class:'muted'},' · '+x.note):null),h('b',null,fmtMin(durOf(x)))))):null,
      sl(ps.length?'Добавить ещё часть':'Записать сон'),
      h('div',{class:'cash'},field('Лёг',h('input',{type:'time',value:lay,on:{input:e=>lay=e.target.value}})),field('Встал',h('input',{type:'time',value:wake,on:{input:e=>wake=e.target.value}}))),
      h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Готово'),h('button',{class:'btn pri',on:{click:async()=>{if(!lay||!wake){toast('Укажи время');return}const date=lay>=wake?addD(ds,-1):ds;if(await put(pc('time'),uid(),{title:'Сон',cat:'rest',start:lay,end:wake,mins:null,date,note:''})){toast('Записано');setTimeout(draw,80)}}}},'Записать')))};
  draw();
}
// плитка быстрого дела: значок, название, значение (или «—»)
const qtile=(icon,label,val,fn)=>h('button',{class:'qt'+(val?' on':''),'aria-label':label,on:{click:fn}},h('small',null,label),h('b',null,val||'—'));
const sleepPill=ds=>{const m=sleepParts(ds).reduce((a,x)=>a+durOf(x),0);return qtile('moon','Сон',m?(Math.floor(m/60)+' ч'+(m%60?' '+(m%60)+' м':'')):'',()=>openSleep(ds))};
const medPill=ds=>{const v=(H.days[ds]||{}).med;return qtile('med','Медитация',v?fmtMed(v):'',()=>H.ready&&openMed(ds))};
function openWeight(ds){
  const d=H.days[ds]||{};const lw=lastWeight(ds);let v=d.weight??'';
  const {box,close}=sheet();
  rc(box,h('h3',null,'Вес · '+(ds===TODAY?'сегодня':dShort(ds))),lw&&lw.d!==ds?h('p',{class:'muted'},`Прошлый раз: ${lw.w} кг (${dShort(lw.d)})`):null,
    field('Вес, кг',h('input',{class:'amt',type:'number',inputMode:'decimal',step:'0.1',value:v,placeholder:lw?String(lw.w):'0',on:{input:x=>v=x.target.value}})),
    actions(!!d.weight,async()=>{const n={...d};delete n.weight;return put(pc('days'),ds,n)},async()=>{const n=+String(v).replace(',','.');if(!(n>20&&n<300)){toast('Проверь вес');return}if(await put(pc('days'),ds,{...d,weight:n})){close();toast('Записано')}},close));
}
function openGoal(){
  const v={...H.goal};const {box,close}=sheet();
  rc(box,h('h3',null,'Цель на день'),h('p',{class:'muted'},'Для сушки при твоём росте и весе обычно берут около 2000–2200 ккал и 1,8–2 г белка на кг. Поставь свои цифры.'),
    field('Калории',h('input',{class:'amt',type:'number',inputMode:'numeric',value:v.kcal,on:{input:x=>v.kcal=+x.target.value||0}})),
    field('Белки · Жиры · Углеводы, г',h('div',{class:'mac'},['p','f','c'].map(k=>h('input',{type:'number',inputMode:'numeric',value:v[k],'aria-label':k,on:{input:x=>v[k]=+x.target.value||0}})))),
    actions(false,null,async()=>{try{await db.doc(ME.PB).set({...(H.me||{}),goal:v});close();toast('Сохранено')}catch(e){toast('Не сохранилось')}},close));
}
function openDaySpend(ds){
  const {box,close}=sheet();
  const ops=S.ops.filter(o=>o.date===ds&&(o.type==='exp'||o.type==='inc')).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
  const ex=ops.filter(o=>o.type==='exp'),inc=ops.filter(o=>o.type==='inc');const tot=ex.reduce((a,o)=>a+(+o.amount||0),0);
  const row=o=>h('button',{class:'li',on:{click:()=>{close();openOp(o)}}},h('div',{class:'t'},h('div',null,o.note||nm(o.type,o.cat)),h('small',null,[o.note?nm(o.type,o.cat):null,o.who?nm('people',o.who):null].filter(Boolean).join(' · '))),h('div',{class:'num'+(o.type==='inc'?' pos':'')},(o.type==='inc'?'+':'−')+money(o.amount)));
  const byWho=[...new Set(ex.map(o=>o.who||''))].map(w=>[w,ex.filter(o=>(o.who||'')===w)]);
  rc(box,h('h3',null,'Траты · '+(ds===TODAY?'сегодня':dLong(ds))),
    h('div',{class:'fsum'},h('b',null,money(tot)),h('span',{class:'muted'},byWho.map(([w,a])=>`${w?nm('people',w):'без пометки'} ${money(a.reduce((x,o)=>x+(+o.amount||0),0))}`).join(' · '))),
    ex.length?list(ex.map(row)):h('p',{class:'empty'},'Трат нет'),
    inc.length?[sl('Поступления'),list(inc.map(row))]:null,
    h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:()=>{close();openOp({date:ds})}}},'+ запись')));
}
function openDayFood(ds){
  const {box,close}=sheet();
  const draw=()=>{const fd=foodOf(ds),t=sumF(fd),g=H.goal||{};
    const left=g.kcal?g.kcal-t.kcal:null;
    const groups=HM.map(([k,l])=>[l,fd.filter(f=>f.meal===k)]).concat([['Другое',fd.filter(f=>!HML[f.meal])]]).filter(x=>x[1].length);
    rc(box,h('h3',null,'Еда · '+(ds===TODAY?'сегодня':dLong(ds))),
      h('div',{class:'fsum'},h('b',null,`${t.kcal} ккал`),g.kcal?h('span',{class:'muted'},left>=0?`из ${g.kcal} · осталось ${left}`:`из ${g.kcal} · перебор ${-left}`):null,
        h('span',{class:'muted'},`Б ${Math.round(t.p)} · Ж ${Math.round(t.f)} · У ${Math.round(t.c)}`)),
      groups.length?groups.map(([l,a])=>[sl(`${l} · ${sumF(a).kcal} ккал`),list(a.map(f=>lrow(null,f.name,[h('span',null,f.time||''),f.p||f.f||f.c?h('span',null,`Б${f.p} Ж${f.f} У${f.c}`):null],h('span',{class:'num'},`${f.kcal} ккал`),()=>{close();openFood(f)})))]):h('p',{class:'empty'},'Ничего не записано'),
      h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:()=>{close();openFood({date:ds})}}},'+ еда')))};
  draw();
}
const foodRow=f=>lrow(null,f.name,[h('span',null,`${f.time||''} ${HML[f.meal]||''}`.trim()),f.p||f.f||f.c?h('span',null,`Б${f.p} Ж${f.f} У${f.c}`):null,f.photo?h('span',null,ic('cam')):null],h('span',{class:'num'},`${f.kcal} ккал`),()=>openFood(f));
const woRow=w=>lrow('dumb',w.title,[h('span',null,[w.time,woSum(w)].filter(Boolean).join(' · ')),w.photos&&w.photos.length?h('span',null,ic('cam'),String(w.photos.length)):null],null,()=>openWo(w));
function healthForDay(ds){
  hInit();if(!H.ready)return null;
  const fd=foodOf(ds),s=sumF(fd),wo=woOf(ds),d=H.days[ds]||{},ph=(d.photos||[]).map(p=>({ds,p}));
  for(const w of wo)for(const id of (w.photos||[]))ph.push({ds,p:{id,label:'тренировка'}});
  return [sl(`Еда · ${s.kcal} из ${H.goal.kcal} ккал`,h('button',{on:{click:()=>openFood({date:ds})}},'+ еда')),
    fd.length?list(fd.map(foodRow)):h('p',{class:'empty'},'Ничего не записано'),
    sl('Тренировки',h('button',{on:{click:()=>openWo({date:ds})}},'+ тренировка')),wo.length?list(wo.map(woRow)):h('p',{class:'empty'},'Не было'),
    sl('Фото',h('button',{on:{click:()=>addDayPhoto(ds)}},'+ фото')),ph.length?photoGrid(ph):h('p',{class:'empty'},'Нет фото')];
}
function niceStep(max){const raw=max/3;const p=Math.pow(10,Math.floor(Math.log10(raw||1)));for(const m of [1,2,2.5,5,10])if(m*p>=raw)return m*p;return 10*p}
const WD1=['пн','вт','ср','чт','пт','сб','вс'];
function bars(box,data,goal,unit,onPick,lowBad){
  const W=box.clientWidth,Ht=box.clientHeight;if(!W)return;
  const s=sv('svg',{viewBox:`0 0 ${W} ${Ht}`,role:'img'});const Lp=44,T=10,B=34,w=W-Lp-4,hh=Ht-T-B;
  const vals=data.map(d=>d.v).filter(x=>x!=null);const top=Math.max(1,goal||0,...vals);const st=niceStep(top);const most=Math.ceil(top*1.05/st)*st;const y=v=>T+hh-hh*v/most;const band=w/data.length;
  const fmt=v=>(unit==='ч'?v+' ч':String(v));
  for(let t=0;t<=most+1e-9;t+=st){s.append(sv('line',{x1:Lp,x2:W-4,y1:y(t),y2:y(t),stroke:'currentColor',opacity:.08}));s.append(sv('text',{x:Lp-8,y:y(t)+4,'text-anchor':'end','font-size':11,fill:'#8c8c8c'},fmt(Math.round(t*10)/10)))}
  data.forEach((d,i)=>{const cx=Lp+(i+.5)*band;const sel=d.d===SD,td=d.d===TODAY;
    if(d.v)s.append(sv('rect',{x:Lp+i*band+band*.18,y:y(d.v),width:band*.64,height:Math.max(1,y(0)-y(d.v)),rx:3,fill:goal&&(lowBad?d.v<goal-1:d.v>goal)?'#ef6a5f':'currentColor',opacity:sel||td?1:.7}));
    const wd=wdi(d.d);s.append(sv('text',{x:cx,y:Ht-19,'text-anchor':'middle','font-size':10,fill:sel?'currentColor':'#8c8c8c','font-weight':sel?700:400},WD1[wd]));
    s.append(sv('text',{x:cx,y:Ht-5,'text-anchor':'middle','font-size':10,fill:sel?'currentColor':td?'currentColor':'#8c8c8c','font-weight':sel?700:400},String(toD(d.d).getDate())))});
  if(goal){s.append(sv('line',{x1:Lp,x2:W-4,y1:y(goal),y2:y(goal),stroke:'#8b6cf0','stroke-width':1.5,'stroke-dasharray':'4 3'}));s.append(sv('text',{x:Lp+4,y:y(goal)-5,'text-anchor':'start','font-size':10,fill:'#a891f5'},'цель '+fmt(goal)))}
  if(onPick)data.forEach((d,i)=>{const r=sv('rect',{x:Lp+i*band,y:0,width:band,height:Ht,fill:'transparent',style:'cursor:pointer'});r.addEventListener('click',()=>onPick(d.d));s.append(r)});
  box.replaceChildren(s);
}
function wline(box,pts){
  const W=box.clientWidth,Ht=box.clientHeight;if(!W||!pts.length)return;
  const s=sv('svg',{viewBox:`0 0 ${W} ${Ht}`,role:'img'});const Lp=58,T=10,B=20,w=W-Lp-8,hh=Ht-T-B;
  const vs=pts.map(p=>p.w);const lo=Math.min(...vs)-0.5,hi=Math.max(...vs)+0.5;const d0=pts[0].d,span=Math.max(1,diffD(pts[pts.length-1].d,d0));
  const x=d=>Lp+w*diffD(d,d0)/span,y=v=>T+hh-hh*(v-lo)/(hi-lo);
  for(const v of [lo+.5,hi-.5])s.append(sv('text',{x:Lp-6,y:y(v)+4,'text-anchor':'end','font-size':10,fill:'#8c8c8c'},v.toFixed(1)+' кг'));
  if(pts.length>1)s.append(sv('path',{d:'M'+pts.map(p=>`${x(p.d)} ${y(p.w)}`).join(' L'),stroke:'currentColor',fill:'none','stroke-width':2}));
  for(const p of pts)s.append(sv('circle',{cx:x(p.d),cy:y(p.w),r:3,fill:'currentColor'}));
  s.append(sv('text',{x:Lp,y:Ht-5,'font-size':10,fill:'#8c8c8c'},dShort(d0)),sv('text',{x:W-8,y:Ht-5,'text-anchor':'end','font-size':10,fill:'#8c8c8c'},dShort(pts[pts.length-1].d)));
  box.replaceChildren(s);
}
const isSleep=x=>x.cat==='sleep'||/^сон(?![а-яё])/i.test((x.title||'').trim());
function sleepOf(ds){let m=0,from='',to='';for(const x of S.time||[]){if(!isSleep(x)||!x.start||!x.end)continue;const wake=x.end<=x.start?addD(x.date,1):x.date;if(wake!==ds)continue;const d=durOf(x);if(d>=180&&(!from||d>=m-0)){from=x.start;to=x.end}m+=d}return{m,from,to}}
const SLEEP_GOAL=8;
// ================= ПЛАН: тренировки и питание (вкладка «Здоровье») =================
// Рисунки упражнений — простые схемы человечка
const FIG=(()=>{const P='fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';const H=(x,y)=>`<circle cx="${x}" cy="${y}" r="4.2" ${P}/>`;const L=p=>`<path d="${p}" ${P}/>`;const G=`stroke="currentColor" stroke-width="1.4" opacity=".35"`;
 return {
  bar:`<line x1="10" y1="8" x2="54" y2="8" ${G} stroke-width="3"/>`+L('M24 8v6M40 8v6M24 14l8 8 8-8M32 22v16M32 38l-5 14M32 38l5 14')+H(32,25),
  dips:`<line x1="12" y1="34" x2="12" y2="58" ${G}/><line x1="52" y1="34" x2="52" y2="58" ${G}/>`+L('M14 34h8M50 34h-8M22 34l4-12M42 34l-4-12M26 22h12M32 22v14M32 36l-4 10 2 6M32 36l4 10-2 6')+H(32,15),
  push:`<line x1="4" y1="54" x2="60" y2="54" ${G}/>`+L('M12 40l40 10M16 41v13M16 41l-4-3M52 50l2 4')+H(10,35),
  squat:`<line x1="4" y1="58" x2="60" y2="58" ${G}/>`+L('M30 20v14M30 34l12 4M42 38l-6 20M30 34l-10 2M20 36l4 22M30 24l14 0')+H(30,13),
  lunge:`<line x1="4" y1="58" x2="60" y2="58" ${G}/>`+L('M30 20v18M30 38l12 8v12M30 38l-12 10-8 10M30 26l-8 6M30 26l8 6')+H(30,13),
  run:L('M32 20l-4 18M28 38l12 6-4 12M28 38l-10 8-8-2M31 25l10 6M31 25l-10 2')+H(34,13),
  walk:L('M32 20v18M32 38l8 20M32 38l-6 20M32 26l7 9M32 26l-6 9')+H(32,13),
  bridge:`<line x1="4" y1="54" x2="60" y2="54" ${G}/>`+L('M14 52l18-12 10 0M42 40l6 14M14 52h-4')+H(8,48),
  plank:`<line x1="4" y1="54" x2="60" y2="54" ${G}/>`+L('M14 42l38 8M18 43l-2 11M16 54h-6')+H(10,38),
  kplank:`<line x1="4" y1="54" x2="60" y2="54" ${G}/>`+L('M14 42l26 6 0 6M40 54h14M18 43l-2 11')+H(10,38),
  row:`<line x1="4" y1="58" x2="60" y2="58" ${G}/>`+L('M18 22l20 6M38 28l-2 30M38 28l6 30M22 23l0 14M28 25l0 9M24 34h8')+H(13,20),
  raise:L('M32 20v20M32 40l-6 18M32 40l6 18M32 25l-16-2M32 25l16-2')+`<rect x="10" y="20" width="5" height="6" rx="1" ${G}/><rect x="49" y="20" width="5" height="6" rx="1" ${G}/>`+H(32,13),
  bird:`<line x1="4" y1="54" x2="60" y2="54" ${G}/>`+L('M18 36h20M18 36v18M38 36v18M18 36l-12-6M38 36l14 0')+H(14,30),
  legs:`<line x1="10" y1="8" x2="54" y2="8" ${G} stroke-width="3"/>`+L('M26 8v6M38 8v6M26 14l6 6 6-6M32 20v14M32 34l14-4M32 34l14 0')+H(32,23)
 }})();
const fig=(k,s=64)=>{const e=h('span',{class:'fig1',style:`width:${s}px;height:${s}px`});e.innerHTML=`<svg viewBox="0 0 64 64" width="${s}" height="${s}">${FIG[k]||FIG.walk}</svg>`;return e};
// Библиотека упражнений
const EX={
 pullup:{n:'Подтягивания',f:'bar',m:'спина, бицепс',how:['Хват сверху чуть шире плеч, вис на прямых руках.','Сведите лопатки и тянитесь, пока подбородок не окажется выше перекладины.','Без раскачки и рывков ногами.','Опускайтесь медленно до полностью прямых рук.'],tip:'Засчитывается только повтор с прямыми руками внизу и подбородком над перекладиной.'},
 pullup_light:{n:'Подтягивания — техника',f:'bar',m:'спина, бицепс',how:['Те же подтягивания, но легко: 5 повторов с идеальной техникой.','Пауза 1 секунду наверху.','Не до усталости — это отработка движения.'],tip:'Цель — чтобы каждый повтор был «зачётным».'},
 grease:{n:'«Смазка»: подтягивания в течение дня',f:'bar',m:'навык подтягиваний',how:['В дни без тренировки 3–4 раза за день подойти к турнику.','Сделать 4–5 строгих подтягиваний — далеко от отказа.','Между подходами несколько часов.'],tip:'Подтягивание — навык: частые лёгкие подходы растят его быстрее редких тяжёлых.'},
 aus:{n:'Австралийские подтягивания',f:'row',m:'спина',how:['Низкая перекладина на уровне пояса, вы под ней, тело прямое, пятки на полу.','Тянитесь грудью к перекладине.','Медленно опускайтесь.'],tip:'Чем ниже перекладина и ровнее тело — тем тяжелее.'},
 hang_leg:{n:'Подъёмы ног в висе',f:'legs',m:'пресс',how:['Вис на турнике.','Поднимите прямые или согнутые ноги до уровня пояса.','Опускайте медленно, без раскачки.'],tip:'Тяжело — начните с согнутых коленей.'},
 dips:{n:'Отжимания на брусьях',f:'dips',m:'грудь, трицепс, плечи',how:['Упор на прямых руках, ноги скрещены.','Опускайтесь, пока локти не согнутся до 90°.','Выжмите себя вверх до прямых рук.'],tip:'Зачётный повтор — до 90° в локтях и полное выпрямление наверху.'},
 pushup:{n:'Отжимания',f:'push',m:'грудь, трицепс',how:['Ладони чуть шире плеч, тело прямое от головы до пяток.','Опуститесь, пока грудь почти не коснётся пола.','Выжмитесь вверх, не прогибая поясницу.'],tip:'Локти под углом ~45° к телу, а не в стороны.'},
 squat:{n:'Приседания',f:'squat',m:'ноги, ягодицы',how:['Стопы на ширине плеч, носки чуть врозь.','Таз назад и вниз, как будто садитесь на стул.','Бёдра до параллели с полом, пятки не отрываются.','Встаньте, выталкивая пол.'],tip:'Колени смотрят туда же, куда носки.'},
 lunge:{n:'Выпады',f:'lunge',m:'ноги, ягодицы',how:['Широкий шаг вперёд.','Опуститесь, пока заднее колено почти не коснётся пола.','Оттолкнитесь передней ногой назад в стойку.'],tip:'Корпус прямо, переднее колено не уходит далеко за носок.'},
 run:{n:'Бег',f:'run',m:'выносливость',how:['5 минут быстрой ходьбы для разминки.','Бег в темпе, при котором можно говорить.','Интервальный день: 6 раз по 1 минуте быстро + 1 минуте шагом.','В конце 5 минут шагом.'],tip:'Зимой: бафф на лицо, дышать носом, в мороз ниже −20 перенести.'},
 plank:{n:'Планка',f:'plank',m:'пресс, корпус',how:['Упор на предплечьях, локти под плечами.','Тело — прямая линия, живот подтянут.','Держите заданное время, дышите ровно.'],tip:'Поясница не провисает, таз не задран.'},
 chair_squat:{n:'Приседания на стул',f:'squat',m:'ноги, ягодицы',how:['Встаньте перед стулом, стопы на ширине плеч.','Медленно садитесь, касаясь стула, руки вперёд.','Сразу встаньте, не плюхаясь.'],tip:'Когда станет легко — приседайте без стула.'},
 bridge:{n:'Ягодичный мост',f:'bridge',m:'ягодицы, спина',how:['Лёжа на спине, колени согнуты, стопы на полу.','Поднимите таз, сжимая ягодицы.','Пауза 1 секунда наверху, медленно вниз.'],tip:'Потом можно с гантелью на бёдрах или на одной ноге.'},
 wall_pushup:{n:'Отжимания от стены',f:'push',m:'грудь, руки',how:['Ладони на стене на уровне плеч, шаг назад.','Тело прямое, сгибайте руки, приближая грудь к стене.','Оттолкнитесь обратно.'],tip:'Дальше: от стола, потом с колен.'},
 db_row:{n:'Тяга гантели в наклоне',f:'row',m:'спина',how:['Одна рука и колено на стуле, спина прямая.','Тяните гантель к поясу, локоть вдоль тела.','Медленно опустите.'],tip:'Двигается рука, корпус неподвижен.'},
 lat_raise:{n:'Махи гантелями в стороны',f:'raise',m:'плечи',how:['Стоя, гантели в опущенных руках.','Поднимите руки через стороны до уровня плеч.','Медленно опустите.'],tip:'Лёгкий вес, без рывков.'},
 bird_dog:{n:'«Птица-собака»',f:'bird',m:'спина, корпус',how:['На четвереньках, спина прямая.','Вытяните вперёд руку и назад противоположную ногу.','Задержитесь на 2 секунды, вернитесь, смените сторону.'],tip:'Таз не перекашивается, движение медленное.'},
 knee_plank:{n:'Планка с колен',f:'kplank',m:'пресс, корпус',how:['Упор на предплечьях и коленях.','Тело от головы до колен — прямая.','Держите время, дышите.'],tip:'Когда 40 секунд легко — переходите на планку с ног.'},
 walk:{n:'Быстрая ходьба',f:'walk',m:'выносливость',how:['20–30 минут бодрым шагом, чуть быстрее обычного.','Можно вместе на улице.'],tip:'Через 1–2 месяца можно пробовать 1 мин лёгкого бега + 2 мин ходьбы.'}
};
const ytLink=n=>'https://www.youtube.com/results?search_query='+encodeURIComponent(n+' техника выполнения');
function openEx(id,it){const e=EX[id]||{n:id,how:[]};const {box,close}=sheet();
  rc(box,h('div',{class:'exhd'},fig(e.f,88),h('div',null,h('h3',{style:'margin:0'},e.n),h('div',{class:'muted',style:'font-size:13px;margin-top:4px'},e.m||''),it?h('div',{style:'margin-top:8px;font-weight:600'},exDose(it)):null)),
    h('div',{class:'card',style:'padding:12px 16px;margin-top:12px'},h('b',null,'Как делать'),h('ol',{class:'exhow'},e.how.map(x=>h('li',null,x)))),
    e.tip?h('p',{class:'note',style:'color:var(--ink)'},e.tip):null,
    h('a',{class:'btn',style:'display:flex;justify-content:center;width:100%;box-sizing:border-box;text-decoration:none;color:var(--ink)',href:ytLink(e.n),target:'_blank',rel:'noopener'},'Посмотреть видео техники'),
    h('button',{class:'btn ghost',style:'width:100%;margin-top:8px',on:{click:close}},'Закрыть'))}
const exDose=it=>[it.sets?it.sets+' × '+(it.reps||'макс'):it.reps,it.note].filter(Boolean).join(' · ');
// Рецепты для плана питания. por: [Раджан, Адеми]; kc: примерно ккал / белок на порцию
const RC={
 omlet:{n:'Яичница с хлебом и овощами',min:10,por:['3 яйца, 2 ломтика хлеба, огурец и помидор','2 яйца, 1 ломтик хлеба, огурец или помидор'],kc:[[450,25],[300,17]],
  ing:['Яйца','Хлеб (лучше ржаной или цельнозерновой)','Огурец, помидор','Масло — 1 ч. л.','Соль, перец; по желанию сыр 20 г или зелень'],
  how:['Разогрейте сковороду на среднем огне, добавьте масло.','Разбейте яйца. Для омлета взбейте их вилкой с ложкой молока и щепоткой соли.','Жарьте под крышкой 3–4 минуты, пока белок не схватится. Омлет — 4–5 минут.','Пока жарится, нарежьте огурец и помидор, подсушите хлеб в тостере или на сухой сковороде.'],
  tip:'Можно сварить яйца с вечера на 2–3 дня (8–9 минут после закипания) — утром просто почистить.'},
 oat:{n:'Овсянка на молоке + яйца',min:10,por:['овсянка 80 г, молоко 250 мл, 2 яйца, банан','овсянка 60 г, молоко 200 мл, 1 яйцо, фрукт'],kc:[[620,32],[420,20]],
  ing:['Овсяные хлопья (не быстрые пакетики)','Молоко','Яйца','Банан, яблоко или мандарин','Щепотка соли, по желанию ложка мёда или орехи'],
  how:['Налейте молоко в кастрюлю, доведите почти до кипения.','Всыпьте хлопья и соль, варите 5–7 минут на слабом огне, помешивая.','Параллельно сварите яйца: 8–9 минут после закипания, затем в холодную воду.','Нарежьте в кашу банан или фрукт.'],
  tip:'Быстрый вариант: с вечера залить хлопья молоком в банке и поставить в холодильник — утром готово.'},
 kur_ris:{n:'Курица с рисом и овощами',min:40,batch:'8 порций — на 4 дня для двоих',por:['курица 200 г + рис 200 г (готовые) + овощи','курица 130 г + рис 150 г (готовые) + овощи'],kc:[[680,58],[470,40]],
  ing:['Куриное филе или бедро без кожи — 1,2 кг','Рис — 500 г','Замороженные овощи — 800 г','Лук — 1, морковь — 1','Масло — 2 ст. л.','Соль, перец, паприка; по желанию соевый соус и чеснок'],
  how:['Промойте рис, залейте водой 1 : 2, посолите. Варите под крышкой на слабом огне 15 минут, потом 10 минут не открывайте.','Нарежьте курицу кубиками 2–3 см, посолите и поперчите.','В большой сковороде на масле обжарьте лук и морковь 3–4 минуты.','Добавьте курицу, жарьте 8–10 минут, пока не станет белой внутри.','Добавьте замороженные овощи, тушите под крышкой 7–8 минут. В конце — соевый соус и чеснок.','Разложите по контейнерам: рис + курица с овощами.'],
  tip:'Холодильник — до 4 дней. Если готовите больше, часть контейнеров уберите в морозилку.'},
 grecha:{n:'Гречка с говядиной (или кониной)',min:100,batch:'6–8 порций',por:['мясо 180 г + гречка 200 г (готовые)','мясо 120 г + гречка 150 г (готовые)'],kc:[[700,55],[480,38]],
  ing:['Говядина или конина — 800 г','Гречка — 400 г','Лук — 2, морковь — 1','Масло — 1 ст. л.','Лавровый лист, соль, перец'],
  how:['Нарежьте мясо кусочками 2–3 см.','Обжарьте в казане или кастрюле с толстым дном 5–7 минут до корочки.','Добавьте лук и морковь, жарьте ещё 5 минут.','Залейте водой, чтобы покрыло мясо, добавьте лавровый лист. Тушите под крышкой на слабом огне 1–1,5 часа, пока мясо не станет мягким.','Промойте гречку, высыпьте к мясу, долейте воды (на 400 г гречки нужно 800 мл жидкости вместе с бульоном), посолите.','Варите под крышкой 20 минут, потом 10 минут не открывайте.'],
  tip:'Мясо можно тушить, пока делаете другие дела, — стоять рядом не нужно.'},
 plov:{n:'Плов',min:90,batch:'6–8 порций',por:['тарелка 400 г','тарелка 280 г'],kc:[[750,40],[520,28]],
  ing:['Говядина или курица — 1 кг','Рис (лучше длиннозёрный) — 600 г','Морковь — 600 г','Лук — 2','Чеснок — 1 головка','Масло — 4 ст. л. (меньше классики)','Зира, соль, перец'],
  how:['Нарежьте мясо кусками 3–4 см, лук полукольцами, морковь соломкой. Рис промойте до прозрачной воды.','Разогрейте масло в казане, обжарьте мясо 7–8 минут до корочки.','Добавьте лук — 5 минут, затем морковь — ещё 5 минут.','Залейте водой так, чтобы покрыло, добавьте соль и зиру. Тушите 30 минут (говядину — 40).','Выложите рис ровным слоем, не мешая. Залейте водой на 1,5 см выше риса, вставьте целую головку чеснока.','Варите на сильном огне, пока вода не впитается. Соберите рис горкой, сделайте несколько проколов, закройте крышкой.','Томите на самом слабом огне 20 минут, потом перемешайте.'],
  tip:'Порция без добавки — плов калорийный. Хорошо идёт с салатом из помидоров и лука.'},
 sup:{n:'Суп с курицей (или с чечевицей)',min:50,batch:'на 3 дня, кастрюля 3 л',por:['2 тарелки или тарелка + хлеб','1 тарелка + хлеб'],kc:[[450,35],[300,22]],
  ing:['Курица (бедро или голень) — 600 г','Картошка — 4 шт.','Морковь — 1, лук — 1','Вермишель — 80 г или красная чечевица — 200 г','Вода — 3 л','Соль, перец, лавровый лист, зелень'],
  how:['Залейте курицу холодной водой, доведите до кипения, снимите пену.','Варите на слабом огне 30 минут, посолите.','Выньте курицу, отделите мясо от костей и верните в кастрюлю.','Добавьте нарезанную картошку, морковь и лук — 10 минут.','Добавьте вермишель (5 минут) или чечевицу (15 минут). В конце — лавровый лист и зелень.'],
  tip:'Для сытости и белка можно положить в тарелку варёное яйцо.'},
 makarony:{n:'Макароны с фаршем',min:30,batch:'5–6 порций',por:['тарелка 400 г + сыр','тарелка 280 г + сыр'],kc:[[720,40],[500,28]],
  ing:['Макароны (лучше из твёрдых сортов) — 500 г','Фарш (говядина или курица) — 500 г','Лук — 1, морковь — 1','Томатная паста — 2 ст. л.','Сыр — 80 г','Соль, перец, чеснок, сушёные травы'],
  how:['Поставьте воду для макарон.','Обжарьте мелко нарезанный лук и тёртую морковь 4 минуты.','Добавьте фарш, разбивайте лопаткой, жарьте 8–10 минут.','Добавьте томатную пасту и 100 мл воды, посолите, тушите 5 минут.','Сварите макароны по пакету, слейте воду, смешайте с соусом.','При подаче посыпьте тёртым сыром.']},
 ryba:{n:'Рыба с картошкой в духовке',min:50,batch:'4 порции',por:['рыба 200 г + картошка 250 г','рыба 150 г + картошка 180 г'],kc:[[520,42],[380,31]],
  ing:['Белая рыба (минтай, хек, судак) — 600 г','Картошка — 1 кг','Лук — 1','Масло — 2 ст. л.','Лимон, соль, перец, паприка; по желанию сметана 2 ст. л.'],
  how:['Разогрейте духовку до 200 °C.','Картошку нарежьте дольками, смешайте с маслом, солью и паприкой, выложите на противень. Запекайте 20 минут.','Рыбу посолите, поперчите, сбрызните лимоном. Можно смазать сметаной.','Выложите рыбу и кольца лука поверх картошки, запекайте ещё 20 минут.']},
 salat:{n:'Салат из свежих овощей',min:5,por:['большая миска','миска'],kc:[[100,2],[80,2]],
  ing:['Огурцы, помидоры','Лук или зелёный лук','Масло — 1 ч. л. или сметана — 1 ст. л.','Соль, перец'],
  how:['Нарежьте овощи, посолите, заправьте маслом или сметаной.'],
  tip:'Зимой можно заменить на тёртую морковь с чесноком или квашеную капусту.'},
 shake:{n:'Протеин на молоке + банан',min:2,por:['1 мерная ложка (30 г) на 300 мл молока + банан','Адеми протеин не нужен — лучше бутерброд или фрукты с орехами'],kc:[[400,35],[0,0]],
  ing:['Протеин — 30 г','Молоко — 300 мл','Банан'],
  how:['Налейте молоко в шейкер, потом протеин, закройте и встряхните 15 секунд.','Банан съешьте отдельно или взбейте вместе в блендере.']},
 buter:{n:'Бутерброд с курицей',min:5,por:['2 бутерброда','1 бутерброд'],kc:[[400,30],[220,16]],
  ing:['Хлеб','Курица из готовки (или варёное яйцо)','Сыр — 1 ломтик','Огурец, лист салата'],
  how:['Выложите на хлеб курицу, сыр и огурец.','Можно подогреть 30 секунд в микроволновке, чтобы расплавился сыр.']},
 kurt:{n:'Курт, фрукты, орехи',min:0,por:['курт 50 г + фрукт','фрукт + горсть орехов (30 г)'],kc:[[250,20],[250,6]],
  ing:['Курт','Яблоко, банан или мандарины','Орехи'],how:['Без готовки — взять с собой.']}};
function openRc(id,who){const r=RC[id];if(!r)return;const i=who==='ademi'?1:0,nm=i?'Адеми':'Раджан';const {box,close}=sheet();
  rc(box,h('h3',{style:'margin:0'},r.n),
    h('div',{class:'muted',style:'font-size:13px;margin-top:4px'},[r.min?r.min+' мин':null,r.batch].filter(Boolean).join(' · ')),
    h('div',{class:'card',style:'padding:12px 16px;margin-top:12px'},h('b',null,'Порция — '+nm),h('div',{style:'margin-top:4px'},r.por[i]),r.kc[i][0]?h('div',{class:'muted',style:'font-size:13px;margin-top:4px'},`≈ ${r.kc[i][0]} ккал · белок ${r.kc[i][1]} г`):null),
    h('div',{class:'card',style:'padding:12px 16px'},h('b',null,r.batch?'Продукты на всю готовку':'Продукты'),h('ul',{class:'exhow'},r.ing.map(x=>h('li',null,x)))),
    h('div',{class:'card',style:'padding:12px 16px'},h('b',null,'Как готовить'),h('ol',{class:'exhow'},r.how.map(x=>h('li',null,x)))),
    r.tip?h('p',{class:'note',style:'color:var(--ink)'},r.tip):null,
    h('button',{class:'btn ghost',style:'width:100%;margin-top:8px',on:{click:close}},'Закрыть'))}
const rcRow=(id,who)=>{const r=RC[id];if(!r)return null;const i=who==='ademi'?1:0;
  return h('button',{class:'li',style:'width:100%;text-align:left;background:none;border:0;color:var(--ink);font:inherit',on:{click:()=>openRc(id,who)}},h('div',{class:'t'},h('div',null,r.n),h('small',null,r.por[i])),ic('chev'))};
// План по умолчанию (если в настройках нет своего)
const PLAN0={anchor:'2026-12-03',len:8,
 cycle:['Дневная смена','Дневная смена','Выходной','Ночная смена','Ночная смена','Отсыпной','Выходной','Выходной'],
 users:{'8be69732-b729-4b48-803f-d53961205868':'rajan','2546590a-b24d-4e52-a765-b3e0d8023ae6':'ademi'},
 people:{
  rajan:{days:{2:'A',6:'B',7:'C'},off:'grease',goal:'Подтягивания и брусья с весом на 10 повторов, бег, приседания — спор до 15 июля',
   w:{A:{t:'Тяга',items:[{ex:'pullup',sets:5,reps:'макс',note:'1 повтор в запасе, отдых 2–3 мин'},{ex:'aus',sets:3,reps:12},{ex:'hang_leg',sets:3,reps:10}]},
      B:{t:'Ноги и бег',items:[{ex:'squat',sets:4,reps:'макс',note:'1 в запасе; 30+ легко — с рюкзаком'},{ex:'lunge',sets:3,reps:'10 на ногу'},{ex:'run',reps:'2–3 км',note:'раз в 2 цикла — интервалы'}]},
      C:{t:'Жим',items:[{ex:'dips',sets:5,reps:'макс',note:'1 повтор в запасе'},{ex:'pushup',sets:3,reps:'макс'},{ex:'pullup_light',sets:3,reps:5},{ex:'plank',sets:3,reps:'45 сек'}]}},
   rules:['Переход к весу: когда выходит 4 × 10 строгих — +2,5 кг на поясе.','Каждый раз, когда снова 4 × 10 — ещё +2,5 кг.','Зачётный вес проверять не чаще раза в 2–3 недели и только тот, с которым уже делал 10 на тренировке.','Зимой: разминка дома 5–10 мин, перчатки с резиной, отдых между подходами в движении.']},
  ademi:{days:{2:'F',7:'F'},off:'walk',goal:'Тонус и сила, без похудения',
   w:{F:{t:'Всё тело',items:[{ex:'chair_squat',sets:2,reps:8},{ex:'bridge',sets:2,reps:10},{ex:'wall_pushup',sets:2,reps:8},{ex:'db_row',sets:2,reps:'10 на руку',note:'гантель 1 кг'},{ex:'lat_raise',sets:2,reps:10},{ex:'bird_dog',sets:2,reps:'6 на сторону'},{ex:'knee_plank',sets:2,reps:'15 сек'},{ex:'walk',reps:'20–30 мин',note:'по желанию'}]}},
   rules:['Все подходы легко — в следующий раз +2 повтора; 15 повторов легко — +1 подход.','Мышцы ноют на следующий день первые 1–2 недели — нормально; боль в суставах — упражнение заменить.','Худеть не нужно: есть достаточно, белок в каждом приёме пищи.']}},
 food:{
  rajan:{kcal:2200,p:150,f:70,c:220,note:'Сушка без потери силы: −0,3–0,5 кг в месяц. Быстрее — добавить еды.'},
  ademi:{kcal:1950,p:90,f:65,c:230,note:'Питание на поддержание, без дефицита: вес стоит или чуть растёт, пока растёт сила.'},
  meals:[{t:'Завтрак',o:['omlet','oat']},{t:'Обед и ужин',o:['kur_ris','grecha','plov','sup','makarony','ryba','salat'],hint:'Одно блюдо из готовки + овощи или салат. Что именно — зависит от того, что сейчас приготовлено.'},{t:'Перекус',o:['shake','buter','kurt']}],
  cook:[{t:'Готовка 1 — на 4 рабочих дня Адеми',o:['kur_ris','grecha']},{t:'Готовка 2 — на выходные (по очереди)',o:['plov','sup','makarony','ryba'],hint:'Цикл А: плов + суп. Цикл Б: макароны с фаршем + рыба с картошкой.'}],
  limit:'Энергетики, пиво, чипсы, рамэн — не больше 2 раз в неделю.',
  shop:['Курица 2–2,5 кг','Говядина или конина 800 г','Фарш 500 г','Рыба 600 г','Яйца 30 шт.','Курт','Рис','Гречка','Макароны','Картошка','Овсянка','Хлеб','Замороженные овощи','Огурцы и помидоры','Морковь и лук','Бананы','Яблоки или мандарины','Молоко','Сыр','Томатная паста','Орехи','Протеин (Раджан)','Креатин (Раджан)']}
};
const PLAN=()=>({...PLAN0,...(S.set&&S.set.plan||{})});
const planWho=()=>{const p=PLAN();return (ME.uid&&p.users[ME.uid])||'rajan'};
const cycOf=ds=>{const p=PLAN();const n=Math.round((new Date(ds+'T12:00')-new Date(p.anchor+'T12:00'))/864e5);return ((n%p.len)+p.len)%p.len};
const woFor=(who,ds)=>{const p=PLAN();const pp=p.people[who];if(!pp)return null;const k=pp.days[cycOf(ds)];return k?{k,...pp.w[k]}:null};
const nextWo=(who,ds)=>{for(let i=1;i<=8;i++){const d=addD(ds,i);const w=woFor(who,d);if(w)return {d,...w}}return null};
const exRow=it=>{const e=EX[it.ex]||{n:it.ex,f:'walk'};return h('button',{class:'exr',on:{click:()=>openEx(it.ex,it)}},fig(e.f,40),h('span',{class:'t'},h('b',null,e.n),h('small',null,exDose(it))),ic('chev'))};
const woToLog=(w,ds)=>openWo({title:w.t,date:ds,items:w.items.filter(it=>EX[it.ex]&&it.sets).map(it=>({name:EX[it.ex].n,sets:it.sets,reps:typeof it.reps==='number'?it.reps:'',w:''}))});
function planCard(ds){const who=planWho(),p=PLAN();const w=woFor(who,ds),c=cycOf(ds);const pp=p.people[who];if(!pp)return null;
  const done=H.wo.some(x=>x.date===ds);
  if(w)return h('div',{class:'card',style:'padding:12px 16px'},
    h('div',{style:'display:flex;justify-content:space-between;align-items:baseline'},h('b',null,(ds===TODAY?'Сегодня: ':'В этот день: ')+w.t),h('small',{class:'muted'},p.cycle[c])),
    w.items.map(exRow),
    h('div',{class:'acts',style:'margin-top:10px'},h('button',{class:'btn',on:{click:()=>push({v:'plan',k:'train'})}},'Вся программа'),h('button',{class:'btn pri',on:{click:()=>woToLog(w,ds)}},done?'Записать ещё':'Записать тренировку')));
  const nx=nextWo(who,ds);const off=pp.off?EX[pp.off]:null;
  return h('div',{class:'card',style:'padding:12px 16px'},
    h('div',{style:'display:flex;justify-content:space-between;align-items:baseline'},h('b',null,'Тренировки сегодня нет'),h('small',{class:'muted'},p.cycle[c])),
    off?exRow({ex:pp.off,reps:pp.off==='grease'?'3–4 подхода × 4–5':'20–30 мин'}):null,
    nx?h('p',{class:'muted',style:'margin:8px 0 0;font-size:13px'},`Следующая: ${nx.t} — ${dShort(nx.d)}`):null,
    h('button',{class:'btn',style:'width:100%;margin-top:10px',on:{click:()=>push({v:'plan',k:'train'})}},'Вся программа'))}
function foodPlanCard(ds){const who=planWho(),f=PLAN().food[who];if(!f)return null;const t=sumF(foodOf(ds));
  return h('button',{class:'card',style:'display:block;width:100%;text-align:left;padding:12px 16px;color:var(--ink)',on:{click:()=>push({v:'plan',k:'food'})}},
    h('div',{style:'display:flex;justify-content:space-between'},h('b',null,'План питания'),ic('chev')),
    h('div',{class:'muted',style:'font-size:13px;margin-top:4px'},`Норма: ${f.kcal} ккал · белок ${f.p} г. Сегодня белка: ${t.p} г${t.p>=f.p?' ✓':' — ещё '+(f.p-t.p)+' г'}`))}
function planView(cur){const p=PLAN();const me=planWho();const who=cur.who||me;const nm2=x=>x==='rajan'?'Раджан':x==='ademi'?'Адеми':x;
  backTop(cur.k==='food'?'План питания':'Программа тренировок');
  const sw=h('div',{class:'seg',style:'margin-bottom:10px'},Object.keys(p.people).map(x=>h('button',{class:x===who?'on':'',on:{click:()=>{cur.who=x;render()}}},nm2(x)+(x===me?' (я)':''))));
  if(cur.k==='food'){const f=p.food,mine=f[who]||{};
    rc(app,sw,h('div',{class:'card mcard'},h('div',{class:'mbig'},mine.kcal+' ккал'),h('div',{class:'muted',style:'font-size:13px'},`белок ${mine.p} г · жиры ${mine.f} г · углеводы ${mine.c} г`),h('p',{class:'muted',style:'font-size:13px;margin:6px 0 0'},mine.note)),
      who===me&&H.goal&&H.goal.kcal!==mine.kcal?h('button',{class:'btn',style:'width:100%;margin-bottom:10px',on:{click:async()=>{await put(ME.PB.split('/').slice(0,-1).join('/'),'me',{...(H.me||{}),goal:{kcal:mine.kcal,p:mine.p,f:mine.f,c:mine.c}});toast('Норма обновлена')}}},'Сделать это моей нормой в «Здоровье»'):null,
      h('p',{class:'muted',style:'font-size:13px;margin:0 6px 4px'},'Порции показаны для: '+nm2(who)+'. Нажмите на блюдо — откроется рецепт.'),
      ...f.meals.map(m=>[sl(m.t+(m.o.length>1?' — на выбор':'')),m.hint?h('p',{class:'muted',style:'font-size:12px;margin:-4px 6px 6px'},m.hint):null,h('div',{class:'card',style:'padding:2px 16px'},m.o.map(id=>rcRow(id,who)))]),
      sl('Что готовить заранее'),...f.cook.map(m=>h('div',{class:'card',style:'padding:10px 16px 2px'},h('b',null,m.t),m.hint?h('div',{class:'muted',style:'font-size:12px;margin-top:2px'},m.hint):null,h('div',{class:'chips',style:'margin:6px 0 8px'},m.o.map(id=>h('button',{class:'chip sm',on:{click:()=>openRc(id,who)}},RC[id].n))))),
      h('p',{class:'note'},f.limit),
      sl('Покупки на цикл (8 дней)',h('button',{on:{click:async()=>{let n=0;const have=new Set(S.buy.map(b=>(b.name||'').toLowerCase()));for(const x of f.shop)if(!have.has(x.toLowerCase())){await put('buy',null,{name:x,cat:'bc_dom',prio:'need',price:null,est:true,status:'todo',note:'из плана питания'});n++}toast(n?'Добавлено в покупки: '+n:'Всё уже в покупках')}}},'в покупки')),
      h('div',{class:'card',style:'padding:10px 16px'},h('div',{class:'chips'},f.shop.map(x=>h('span',{class:'chip sm'},x)))));return}
  const pp=p.people[who];const cyc=p.cycle.map((c,i)=>{const k=pp.days[i];return h('div',{class:'cyc'+(i===cycOf(TODAY)?' now':'')},h('small',null,'день '+(i+1)),h('b',null,c),h('span',null,k?pp.w[k].t:(pp.off==='grease'?'смазка':pp.off==='walk'?'ходьба':'—')))});
  rc(app,sw,h('p',{class:'muted',style:'margin:0 6px 10px;font-size:13px'},'Цель: '+pp.goal),
    sl('Цикл смен Адеми'),h('div',{class:'cycg'},cyc),
    ...Object.keys(pp.w).map(k=>[sl(pp.w[k].t),h('div',{class:'card',style:'padding:4px 16px'},pp.w[k].items.map(exRow))]),
    sl('Правила'),h('div',{class:'card',style:'padding:10px 16px'},h('ul',{class:'exhow'},pp.rules.map(r=>h('li',null,r)))),
    h('p',{class:'muted',style:'font-size:12px;margin:8px 6px'},'Нажмите на упражнение — покажу, как его делать, и дам ссылку на видео.'));
}
function healthAdd(){
  const {box,close}=sheet();const ds=SD;
  const it=(i,t,sub,fn)=>h('button',{class:'lr',on:{click:()=>{close();fn()}}},h('span',{class:'li2'},ic(i)),h('span',{class:'t'},h('b',null,t),h('span',{class:'meta'},sub)));
  rc(box,h('h3',null,'Добавить · '+(ds===TODAY?'сегодня':dShort(ds))),h('div',{class:'list'},
    it('food','Еда','калории и БЖУ',()=>openFood({date:ds})),
    it('scale','Вес','утренний вес',()=>openWeight(ds)),
    it('moon','Сон','когда лёг и встал',()=>openSleep(ds)),
    it('dumb','Тренировка','упражнения, подходы, повторы',()=>openWo({date:ds})),
    it('water','Вода','стаканы и бутылки',()=>openWater(ds)),
    it('med','Медитация','сколько минут',()=>openMed(ds)),
    it('cam','Фото','в день, до/после тренировки',()=>addDayPhoto(ds))));
}
function healthView(){
  if(SD!==LSD){WK=monOf(SD);LSD=SD}
  rc(topEl,avatar(),weekScroller(),icBtn('plus','Добавить',healthAdd));
  hInit();
  if(!H.ready){rc(app,h('p',{class:'muted',style:'margin:20px 6px'},'Загружаю…'));return}
  const t=sumF(foodOf(SD)),g=H.goal;const lw=lastWeight(SD);const isT=SD===TODAY;
  const d14=[...Array(14)].map((_,i)=>{const d=addD(TODAY,i-13);const k=sumF(foodOf(d)).kcal;return{d,v:k||null}});
  const logged=d14.filter(x=>x.v);const avg=logged.length?Math.round(logged.reduce((a,x)=>a+x.v,0)/logged.length):0;
  const wpts=Object.keys(H.days).filter(k=>H.days[k].weight&&k>=addD(TODAY,-90)).sort().map(k=>({d:k,w:H.days[k].weight}));
  const wk=addD(TODAY,-wdi(TODAY));const woW=H.wo.filter(w=>w.date>=wk).length,woM=H.wo.filter(w=>w.date.startsWith(CUR)).length;
  const recent=[...H.wo].sort((a,b)=>b.date.localeCompare(a.date)||(b.time||'').localeCompare(a.time||'')).slice(0,8);
  const photos=[];for(const k of Object.keys(H.days))for(const p of (H.days[k].photos||[]))photos.push({ds:k,p});for(const w of H.wo)for(const id of (w.photos||[]))photos.push({ds:w.date,p:{id,label:'тренировка'}});
  photos.sort((a,b)=>b.ds.localeCompare(a.ds));
  const kf=h('div',{class:'fig',style:'height:180px'}),wf=h('div',{class:'fig',style:'height:150px'});
  const sf=h('div',{class:'fig',style:'height:160px'});const s14=[...Array(14)].map((_,i)=>{const d=addD(TODAY,i-13);const m=sleepOf(d).m;return{d,v:m?Math.round(m/6)/10:null}});const sl7=s14.slice(-7).filter(x=>x.v);const sAvg=sl7.length?sl7.reduce((a,x)=>a+x.v,0)/sl7.length:0;const sn=sleepOf(SD);
  const pct=(a,b)=>Math.min(100,b?a/b*100:0);
  rc(app,
    h('div',{class:'wkm',id:'wkm'},wkLabel()),h('div',{class:'dh'},h('h2',null,dLong(SD)),isT?h('span',{class:'muted'},'сегодня'):h('button',{class:'chip sm',on:{click:()=>{SD=TODAY;render()}}},'Сегодня')),
    h('div',{class:'qgrid',style:'margin-bottom:10px'},
      qtile('scale','Вес',lw?lw.w+' кг':'',()=>openWeight(SD)),
      qtile('moon','Сон, ср. 7 дн.',sAvg?fmtMin(sAvg*60).replace(' мин',' м'):'',()=>openSleep(SD)),
      qtile('food','Ккал, ср.',avg?String(avg):'',()=>openDayFood(SD)),
      qtile('water','Вода',(+((H.days[SD]||{}).water)||0)?fmtL(H.days[SD].water):'',()=>openWater(SD)),
      qtile('dumb','Трен. за нед.',woW?String(woW):'',()=>openWo({date:SD})),
      qtile('dumb','Трен. за мес.',woM?String(woM):'',()=>openWo({date:SD})),
      (()=>{const ks=[...Array(7)].map((_,i)=>addD(SD,-i)).filter(k=>(H.days[k]||{}).med);const tot=ks.reduce((a,k)=>a+(+H.days[k].med||0),0);return qtile('med','Медит., 7 дн.',ks.length?Math.round(tot/60)+' мин':'',()=>openMed(SD))})(),
      qtile('cam','Фото',photos.length?String(photos.length):'',()=>addDayPhoto(SD))),
    sl('Тренировка по плану'),planCard(SD),
    h('div',{class:'hero',style:'text-align:left;cursor:pointer',on:{click:e=>{if(e.target.closest('.lnk'))return;openDayFood(SD)}}},h('div',{class:'lbl'},isT?'Сегодня съедено':'Съедено за день'),h('div',{class:'big',style:'margin:4px 0 10px'},`${t.kcal} `,h('span',{style:'font-size:18px;color:var(--mute)'},`из ${g.kcal} ккал`)),
      h('div',{class:'bar',style:'height:8px'},h('i',{class:t.kcal>g.kcal?'over':'',style:`width:${pct(t.kcal,g.kcal)}%`})),
      h('div',{class:'mac',style:'margin-top:12px'},[['Белки','p'],['Жиры','f'],['Углеводы','c']].map(([l,k])=>h('div',null,h('div',{class:'muted'},l),h('b',null,`${t[k]} / ${g[k]} г`),h('div',{class:'bar',style:'margin-top:4px'},h('i',{style:`width:${pct(t[k],g[k])}%`}))))),
      h('button',{class:'lnk',on:{click:openGoal}},'Изменить цель')),
    foodPlanCard(SD),
    sl('Калории за 2 недели',h('span',null,'нажмите на день')),h('div',{class:'card'},kf),
    sl('Сон',h('button',{on:{click:()=>openTime({title:'Сон',cat:'rest',date:addD(SD,-1),start:'23:00',end:'07:00'})}},'+ сон')),
    h('div',{class:'card'},h('div',{style:'display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px'},
      h('div',null,h('small',{class:'muted'},isT?'Этой ночью':'В ночь на этот день'),h('div',{style:'font-size:24px;font-weight:700'},sn.m?fmtMin(sn.m):'—'),sn.from?h('small',{class:'muted'},`${sn.from}–${sn.to}`):null),
      h('div',{style:'text-align:right'},h('small',{class:'muted'},'В среднем за 7 дней'),h('div',{style:'font-size:18px;font-weight:700'},sAvg?fmtMin(sAvg*60):'—'))),
      s14.some(x=>x.v)?sf:h('p',{class:'empty',style:'margin:6px 0 0'},'Пока нет записей сна')),
    sl('Вес',h('button',{on:{click:()=>openWeight(TODAY)}},'+ вес')),wpts.length>1?h('div',{class:'card'},wf):h('p',{class:'empty'},wpts.length?`Пока одна запись: ${wpts[0].w} кг. После второй появится график.`:'Запишите вес хотя бы дважды — появится график'),
    sl('Тренировки',h('button',{on:{click:()=>openWo({date:TODAY})}},'+ тренировка')),recent.length?list(recent.map(w=>lrow('dumb',w.title,[h('span',null,dShort(w.date)),h('span',null,woSum(w))],null,()=>openWo(w)))):h('p',{class:'empty'},'Пока нет'),
    sl('Фото',h('button',{on:{click:()=>addDayPhoto(TODAY)}},'+ фото')),photos.length?photoGrid(photos.slice(0,24)):h('p',{class:'empty'},'Пока нет'));
  if(DAYANIM){const dd=DAYANIM;DAYANIM=0;[...app.children].forEach(n=>n.classList.add(dd>0?'dIn':'dInL'))}
  const dr=()=>{bars(kf,d14,g.kcal,null,d=>{if(d===SD)return openDayFood(d);DAYANIM=d>SD?1:-1;SD=d;render()});wline(wf,wpts);bars(sf,s14,SLEEP_GOAL,'ч',d=>{DAYANIM=d>SD?1:-1;SD=d;render()},true)};dr();new ResizeObserver(dr).observe(kf);
}

