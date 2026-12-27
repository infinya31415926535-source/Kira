// Выдуманные данные для демо. Даты считаются от сегодняшнего дня.
// Случай выбирается в localStorage.kira_case: '' с планом, 'noplan' без плана, 'legacy' и 'offline' — старая база для переноса.
window.__DEMO=function(){
const CASE=localStorage.getItem('kira_case')||'';
const C={"cats": {"exp": [{"id": "prod", "name": "Продукты", "limit": 0}, {"id": "eda", "name": "Еда вне дома", "limit": 0}, {"id": "dom", "name": "Для дома", "limit": 0}, {"id": "byt", "name": "Бытовое", "limit": 0}, {"id": "uhod", "name": "Уход и гигиена", "limit": 0}, {"id": "taxi", "name": "Такси", "limit": 0}, {"id": "svyaz", "name": "Связь", "limit": 0}, {"id": "podp", "name": "Подписки", "limit": 0}, {"id": "odezhda", "name": "Одежда", "limit": 0}, {"id": "other", "name": "Другое", "limit": 0}], "inc": [{"id": "zp", "name": "Зарплата"}, {"id": "podrab", "name": "Подработка"}, {"id": "vozvrat", "name": "Возврат долга"}, {"id": "izdep", "name": "Снятие с накоплений"}, {"id": "inc_other", "name": "Другое"}], "debt": [{"id": "debt_other", "name": "Другое"}], "save": [{"id": "dep", "name": "Депозит"}]}, "buyCats": [], "currency": "₸"};
const U='u/demo-user/me';
const pad=n=>String(n).padStart(2,'0');
const d=k=>{const t=new Date();t.setDate(t.getDate()+k);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())};
const now=new Date(),M=now.getFullYear()+'-'+pad(now.getMonth()+1);
const out=[];let n=0;const add=(col,data,id)=>out.push({p:col+'/'+(id||('d'+(++n))),c:col,d:data});
out.push({p:'app/settings',c:'app',d:{name:'Кира',currency:C.currency||'₸',cats:C.cats,buyCats:C.buyCats,
 people:[{id:'common',name:'Общие'},{id:'mira',name:'Мира'},{id:'alex',name:'Алекс'}],
 accounts:[{id:'nal',name:'Наличные',balance:12000,date:d(-3)},{id:'card',name:'Карта Миры',who:'mira',balance:184500,date:d(-3)},{id:'cardA',name:'Карта Алекса',who:'alex',balance:46200,date:d(-3)}],defAcc:'card'}});
const SET=out[0].d;
out.push({p:'app/ai_guide',c:'app',d:{text:'Демо-версия. Здесь была бы инструкция для ИИ-помощника: как записывать траты, дела и еду в базу.'}});
const ts=k=>new Date(d(k)+'T12:00:00').getTime();
[[-12,'exp','prod',8400,'common','Магнум, неделя'],[-11,'exp','eda',3200,'alex','кофе и обед'],[-10,'inc','zp',320000,'mira','зарплата'],[-9,'exp','taxi',1800,'mira',''],[-9,'exp','svyaz',4500,'common','интернет'],
 [-8,'exp','prod',5600,'common','овощи, курица'],[-7,'exp','odezhda',18900,'alex','куртка'],[-6,'inc','podrab',85000,'alex','визуализация, предоплата'],[-5,'exp','uhod',6700,'mira','косметика'],
 [-4,'exp','eda',7400,'common','ужин в кафе'],[-3,'exp','prod',9100,'common','закуп на неделю'],[-3,'save','dep',50000,'common','отложили'],[-2,'exp','byt',2300,'common','порошок, губки'],
 [-1,'exp','podp',2990,'alex','подписка'],[0,'exp','prod',1700,'common','хлеб, молоко']].forEach(([k,type,cat,amount,who,note])=>add('ops',{type,cat,amount,who,date:d(k),note,createdAt:ts(k)}));
add('rec',{name:'Аренда',cat:'dom',amount:150000,each:'month',day:5,days:[],from:M,to:'',who:'common'});
add('rec',{name:'Интернет',cat:'svyaz',amount:4500,each:'month',day:10,days:[],from:M,to:'',who:'common'});
add('rec',{name:'Спортзал',cat:'other',amount:12000,each:'month',day:20,days:[],from:M,to:'',who:'alex'});
add('pinc',{cat:'podrab',name:'Остаток за визуализацию',month:M,kind:'once',amount:85000,est:true});
add('one',{name:'Оплата курса',cat:'other',amount:30000,who:'alex',month:M,day:'28',est:false,note:''});
add('ops',{type:'debt',cat:'debt_other',to:'Коллега',amount:10000,who:'alex',date:d(-5),note:'',createdAt:ts(-5)});
add('buy',{name:'Робот-пылесос',cat:'bc_dom',prio:'want',price:120000,est:true,status:'todo',note:''});
add('buy',{name:'Зимние ботинки',cat:'bc_odezhda',prio:'need',price:45000,est:true,status:'todo',note:''});
add('buy',{name:'Монитор',cat:'bc_tech',prio:'big',price:160000,est:true,status:'chosen',note:''});
add('sched',{title:'Работа',who:'alex',kind:'work',rep:'week',days:[0,1,2,3,4],date:d(-30),until:'',start:'10:00',end:'18:00',place:'офис',note:''});
add('sched',{title:'Английский',who:'alex',kind:'study',rep:'week',days:[1,3],date:d(-30),until:'',start:'19:00',end:'20:00',place:'',note:''});
add('sched',{title:'Смена',who:'mira',kind:'work',rep:'cycle',days:[],every:4,date:d(-2),until:'',start:'08:00',end:'20:00',place:'',note:'2 через 2'});
add('sched',{title:'Тренировка',who:'common',kind:'other',rep:'week',days:[5],date:d(-30),until:'',start:'',end:'',place:'',note:''});
add(U+'/proj',{name:'Ремонт кухни',order:1},'p1');add(U+'/proj',{name:'Учёба',order:2},'p2');
const T=(title,status,proj,due,doneAt,order)=>add(U+'/tasks',{title,status,proj,parent:'',due,note:'',created:ts(-10),doneAt,order});
T('Выбрать плитку','done','p1','',d(-3),1);T('Замерить стены','done','p1','',d(-2),2);T('Заказать фасады','todo','p1',d(2),null,3);T('Позвать мастера по электрике','todo','p1','',null,4);
T('Сдать реферат','todo','p2',d(5),null,1);T('Записаться к стоматологу','todo','',d(0),null);T('Оплатить штраф','todo','',d(-1),null);T('Купить подарок маме','wait','',d(7),null);
add(U+'/notes',{title:'Идеи на выходные',body:'Каток, новый ресторан, разобрать балкон.',updated:ts(-1)});
[[-1,'09:00','12:30','Проект','work'],[-1,'14:00','17:00','Проект','work'],[-1,'19:00','20:00','Английский','study'],[0,'09:30','12:00','Проект','work'],[0,'12:30','13:00','Обед','rest']].forEach(([k,start,end,title,cat])=>add(U+'/time',{title,cat,date:d(k),start,end,mins:null,note:''}));
[[0,'09:00','breakfast','Овсянка с бананом',420,15,9,70],[0,'13:30','lunch','Курица с рисом',650,52,14,75],[-1,'09:00','breakfast','Яичница с хлебом',450,25,24,32],[-1,'14:00','lunch','Суп и бутерброд',520,30,16,60],[-1,'20:00','dinner','Гречка с говядиной',700,50,22,70]].forEach(([k,time,meal,name,kcal,p,f,c])=>add(U+'/food',{date:d(k),time,meal,name,kcal,p,f,c,photo:'',note:''}));
for(let k=-6;k<=0;k++)out.push({p:U+'/days/'+d(k),c:U+'/days',d:{weight:+(76.4-(k+6)*0.1).toFixed(1),water:1500+((k+6)%3)*500,teeth:[{t:'08:00',note:''}],pill:k%2?[{t:'09:00',note:''}]:[]}});
add(U+'/workouts',{title:'Тяга',date:d(-2),time:'18:00',items:[{name:'Подтягивания',sets:4,reps:8,w:0},{name:'Австралийские подтягивания',sets:3,reps:12,w:0}],note:'',photos:[]});
out.push({p:U+'/journal/'+d(-1),c:U+'/journal',d:{title:'День',date:d(-1),created:ts(-1),entries:[{id:'j1',raw:'Хороший день, много успел по проекту.',short:'Продуктивный день',t:'21:00',ts:ts(-1)}]}});
out.push({p:U,c:'u/demo-user',d:{goal:{kcal:2200,p:150,f:70,c:220}}});
// выдуманный план: Алекс и Мира, график 2 через 2
if(!CASE)SET.plan={mode:'cycle',cycleName:'Смены 2 через 2',anchor:d(0),cycle:['Смена','Смена','Выходной','Выходной'],users:{},
 people:{alex:{days:{0:'a',2:'b'},wd:{},off:'walk',goal:'Пробежать 5 км',rules:['Разминка 5 минут'],w:{a:{t:'Верх тела',items:[{ex:'pushup',sets:3,reps:10},{ex:'plank',sets:3,reps:'30 сек',note:'без рывков'}]},b:{t:'Бег',items:[{ex:'run',reps:'2 км'},{ex:'Прыжки на скакалке',sets:3,reps:50}]}}},
  mira:{days:{3:'c'},wd:{},off:'',goal:'',rules:[],w:{c:{t:'Растяжка',items:[{ex:'bridge',sets:2,reps:12}]}}}},
 food:{alex:{kcal:2300,p:120,f:75,c:260,note:''},mira:{kcal:1900,p:85},meals:[{t:'Завтрак',o:['oat','omlet']},{t:'Обед',o:['sup','plov'],hint:'Одно блюдо и салат'}],cook:[{t:'Готовка на неделю',o:['sup']}],limit:'Сладкое по выходным.',shop:['Яйца','Рис','Яблоки'],por:{alex:{oat:{t:'большая тарелка',kcal:500,p:20}}}}};
// база первых пользователей: их id есть, плана ещё нет, имена и записи выдуманы
if(CASE==='legacy'||CASE==='offline'){const id={mira:'ademi',alex:'rajan'};SET.extra={any:1};
 return JSON.parse(JSON.stringify(out).replace(/"(mira|alex)"/g,(_,x)=>'"'+id[x]+'"'))}
return out};
