// Кира — справочники, утилиты, данные, навигация, шаблоны окон, меню, импорт от ИИ
// ---------- справочники ----------
const TYPES=[['exp','Расход'],['inc','Доход'],['debt','В долг'],['save','Накопления'],['carry','Остаток на начало']];const TL=Object.fromEntries(TYPES);
const KINDS=[['people','Люди','Кто тратит, у кого расписание'],['accounts','Счета','Где лежат деньги: наличные, карты'],['exp','Статьи расходов','Лимит — сколько можно за месяц'],['inc','Статьи доходов',''],['save','Накопления','Куда откладываете'],['buyCats','Категории покупок','И в какую статью расходов попадает покупка']];const KL=Object.fromEntries(KINDS.map(k=>[k[0],k[1]]));
const PRIO=[['need','Нужно'],['want','Хочется'],['big','Большое']];const PL=Object.fromEntries(PRIO);
const ST=[['todo','Не куплено'],['chosen','Выбрано'],['done','Куплено']];const SL=Object.fromEntries(ST);
const TS=[['todo','Сделать'],['wait','Жду ответа'],['done','Сделано']];const TSL=Object.fromEntries(TS);
const KIND=[['study','Учёба'],['work','Работа'],['other','Другое']];const KDL=Object.fromEntries(KIND);
const REP=[['week','Каждую неделю'],['cycle','Каждые N дней'],['once','Один раз']];const RPL=Object.fromEntries(REP);
const CURS=['₸','₽','$','€','сом','сум'];
const WD=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const IDOT=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r||1.1}" fill="currentColor" stroke="none"/>`;
const ICONS={
// навигация и интерфейс
day:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
proj:'<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4l2 2h8A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
money:'<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17M15.5 14.5h2"/>',
edit:'<path d="M4.5 19.5l1-4.5L15.8 4.7a2.1 2.1 0 0 1 3 3L8.5 18z"/>',
chess:'<circle cx="12" cy="6.5" r="2.5"/><path d="M9.8 11h4.4l1.3 7h-7z"/><path d="M6.5 20.5h11"/>',music:'<path d="M9 17.5V6l10-2.5v12"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="15.5" r="2"/>',dice:'<rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/>'+IDOT(9,9)+IDOT(12,12)+IDOT(15,15),
spark:'<path d="M12 3.5l1.9 6.6 6.6 1.9-6.6 1.9-1.9 6.6-1.9-6.6L3.5 12l6.6-1.9z"/>',
inbox:'<path d="M4 13.5l2-8h12l2 8V19H4z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
cart:'<path d="M3.5 4.5h2l2.2 10.5h10l2-7.5H6.4"/>'+IDOT(9,19.2,1.3)+IDOT(16.5,19.2,1.3),
repeat:'<path d="M16.5 4l3 3-3 3"/><path d="M19.5 7H8a3.5 3.5 0 0 0-3.5 3.5v.5"/><path d="M7.5 20l-3-3 3-3"/><path d="M4.5 17H16a3.5 3.5 0 0 0 3.5-3.5V13"/>',
back:'<path d="M14.5 6l-6 6 6 6"/>',
chev:'<path d="M9.5 6l6 6-6 6"/>',
more:IDOT(6,12,1.4)+IDOT(12,12,1.4)+IDOT(18,12,1.4),
lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
gear:'<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>',
note:'<path d="M14 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5z"/><path d="M9.5 12.5h5M9.5 16h3"/>',
clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
coin:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 8.5h7M8.5 11h7M12 11v5.5"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
cam:'<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.2l1.5-2.5h6.6L16.8 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="13" r="3.5"/>',
heart:'<path d="M12 19.5S4 15 4 9.3A4 4 0 0 1 12 7.5a4 4 0 0 1 8 1.8C20 15 12 19.5 12 19.5z"/>',
food:'<path d="M7 3.5v17M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5"/><path d="M17.5 20.5v-17c-2 1-3.5 3.5-3.5 7.5h3.5"/>',
dumb:'<path d="M7 12h10M7 7.5v9M17 7.5v9M4 10v4M20 10v4"/>',
scale:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0M12 10.5l1.2-1.7"/>',
med:'<circle cx="12" cy="5.5" r="1.6"/><path d="M12 9v4M5.5 12l6.5-2.5 6.5 2.5M5 18.5c2-2 4.5-2.8 7-2.8s5 .8 7 2.8"/>',
// быт и привычки
shower:'<path d="M5 20.5V8a4 4 0 0 1 8 0"/><path d="M9.5 8h7"/><path d="M11 11.5v1.5M14 11.5v1.5M12.5 15v1.5M15.5 15v1.5"/>',
wc:'<path d="M7 4h4v7"/><path d="M4.5 11h15c0 3.6-2.6 6.2-6 6.6l.5 2.9H10l.5-2.9C7.1 17.2 4.5 14.6 4.5 11z"/>',
water:'<path d="M6 4h12l-1.4 15.1a1.5 1.5 0 0 1-1.5 1.4H8.9a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M6.6 10h10.8"/>',
teeth:'<path d="M8.5 4C6 4 5 6 5 8c0 3 1.5 4 2 7l.8 4.5c.2 1 1.5 1 1.7 0l1-4.5c.3-1.2 2.7-1.2 3 0l1 4.5c.2 1 1.5 1 1.7 0L17 15c.5-3 2-4 2-7 0-2-1-4-3.5-4-1.5 0-2.3.8-3.5.8S10 4 8.5 4z"/>',
bath:'<path d="M3.5 12h17v2a5 5 0 0 1-5 5h-7a5 5 0 0 1-5-5z"/><path d="M6 12V6.5a2 2 0 0 1 3.8-.9M7 19l-1 1.5M17 19l1 1.5"/>',
pill:'<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
walk:'<circle cx="13" cy="4.8" r="1.6"/><path d="M12.5 8l-1.5 6.5M11 14.5l-2.5 6M11 14.5l3 2.5v3.5M8 12.5l1.5-4 3 -.5 2 3 2.5 1"/>',
run:'<circle cx="15" cy="4.8" r="1.6"/><path d="M13 8.5l-2.5 6.5M10.5 15l-4.5 1M10.5 15l4 1.5 1 4M7.5 10.5l3.5-2.5 2 .5 2 3 3 .5"/>',
stretch:'<circle cx="12" cy="4.8" r="1.6"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5M12 15l-3 5.5M12 15l3 5.5"/>',
broom:'<path d="M12 3.5v8M7.5 11.5h9l1 9h-11zM10.5 15.5v5M13.5 15.5v5"/>',
laundry:'<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><circle cx="12" cy="13.5" r="4"/><path d="M7.5 7h2"/>',
dish:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
coffee:'<path d="M4.5 9h11v5.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M15.5 10.5H17a2.5 2.5 0 0 1 0 5h-1.5M8.5 3.5V6M11.5 3.5V6"/>',
smoke:'<rect x="3.5" y="13" width="17" height="4" rx="1"/><path d="M15 13v4M14.5 4c0 2 1.5 2 1.5 4.5M17.5 4c0 2 1.5 2 1.5 4.5"/>',
book:'<path d="M12 6.5C10 5 7.5 4.5 4 4.5v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-14c-3.5 0-6 .5-8 2zM12 6.5v14"/>',
phone:'<path d="M8.5 4H6.2A1.7 1.7 0 0 0 4.5 5.8C5 13.5 10.5 19 18.2 19.5a1.7 1.7 0 0 0 1.8-1.7v-2.3l-3.8-1.5-2 2c-2.4-1-4.2-2.8-5.2-5.2l2-2z"/>',
plant:'<path d="M12 20.5v-9M12 13c0-4 2.5-6 6.5-6 0 4-2.5 6-6.5 6zM12 11.5c0-3-2-5-6-5 0 3.5 2 5 6 5zM8 20.5h8"/>',
moon:'<path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z"/>',
razor:'<rect x="4.5" y="4.5" width="15" height="5" rx="1.5"/><path d="M12 9.5v11"/>',
paw:'<path d="M12 12c-3 0-5.5 3-5.5 5.2 0 1.6 1.3 2.3 2.8 2.3 1 0 1.8-.5 2.7-.5s1.7.5 2.7.5c1.5 0 2.8-.7 2.8-2.3C17.5 15 15 12 12 12z"/><circle cx="5.5" cy="10" r="1.6"/><circle cx="9.3" cy="6" r="1.6"/><circle cx="14.7" cy="6" r="1.6"/><circle cx="18.5" cy="10" r="1.6"/>',
star:'<path d="M12 4l2.4 5.1 5.6.7-4.1 3.8 1 5.5L12 16.4l-4.9 2.7 1-5.5L4 9.8l5.6-.7z"/>',
face:'<circle cx="12" cy="12" r="8.5"/><path d="M9 14.5a4 4 0 0 0 6 0"/>'+IDOT(9.3,10,1)+IDOT(14.7,10,1),
drop:'<path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
// проекты и план на год
pgrad:'<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4c1.5 1.4 3.5 2 5.5 2s4-.6 5.5-2v-4M21.5 9.5v4.5"/>',
pgame:'<rect x="3" y="7.5" width="18" height="10" rx="5"/><path d="M8 11v3M6.5 12.5h3"/>'+IDOT(15.5,11.5,1)+IDOT(17.5,13.5,1),
pruler:'<path d="M4 15.5L15.5 4 20 8.5 8.5 20z"/><path d="M8 11.5l2 2M11 8.5l2 2M14 5.5l2 2"/>',
phouse:'<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M10 20.5v-5h4v5"/>',
pmega:'<path d="M4 10v4h3l8.5 4.5v-13L7 10z"/><path d="M18.5 9.5a3.5 3.5 0 0 1 0 5"/>',
pdoc:'<path d="M14 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5z"/><path d="M14 3.5v4h4"/>',
pmoon:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
pheart:'<path d="M12 19.5S4 15 4 9.3A4 4 0 0 1 12 7.5a4 4 0 0 1 8 1.8C20 15 12 19.5 12 19.5z"/><path d="M7 12.5h2.5l1.5-2 2 4 1.5-2H17"/>',
pnote:'<path d="M9 18V5.5l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
pbag:'<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17"/>',
pfolder:'<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4l2 2h8A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
pstar:'<path d="M11 7l1.4 4.6L17 13l-4.6 1.4L11 19l-1.4-4.6L5 13l4.6-1.4zM18 3.5v4M16 5.5h4"/>',
// категории денег
burger:'<path d="M4.5 11.5c0-4 3.5-6.5 7.5-6.5s7.5 2.5 7.5 6.5zM4 15h16M5 18.5h14"/>',
scooter:'<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h6.5l2.5-9.5H20M4 11.5h6l2 5.5"/>',
wine:'<path d="M8 3.5h8v4a4 4 0 0 1-8 0zM12 11.5v9M8.5 20.5h7"/>',
candy:'<circle cx="12" cy="12" r="3.5"/><path d="M8.6 11.2L4.5 8.5v7l4.1-2.7M15.4 11.2l4.1-2.7v7l-4.1-2.7"/>',
bank:'<path d="M3.5 9L12 4l8.5 5zM5 20h14M6.5 11.5V17M10 11.5V17M14 11.5V17M17.5 11.5V17"/>',
key:'<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5L19.5 4M16.5 7l2.5 2.5"/>',
bulb:'<path d="M9.5 17.5h5M10.5 20.5h3M9.5 17.5c0-2-3.5-3.5-3.5-7.5a6 6 0 0 1 12 0c0 4-3.5 5.5-3.5 7.5"/>',
wifi:'<path d="M3.5 9.5a12 12 0 0 1 17 0M6.5 13a7.5 7.5 0 0 1 11 0M9.5 16.5a3 3 0 0 1 5 0"/>'+IDOT(12,19.5,1.2),
bus:'<rect x="5" y="3.5" width="14" height="14" rx="2.5"/><path d="M5 11h14M7.5 17.5v2.5M16.5 17.5v2.5"/>'+IDOT(8.5,14.3,1)+IDOT(15.5,14.3,1),
car:'<path d="M4.5 17v-4l2-5.2A1.2 1.2 0 0 1 7.6 7h8.8a1.2 1.2 0 0 1 1.1.8l2 5.2v4zM4.5 13h15M7.5 17v2M16.5 17v2"/>',
taxi:'<path d="M4.5 17v-4l2-5.2A1.2 1.2 0 0 1 7.6 7h8.8a1.2 1.2 0 0 1 1.1.8l2 5.2v4zM4.5 13h15M7.5 17v2M16.5 17v2M10 7V4.5h4V7"/>',
road:'<path d="M8.5 3.5L5 20.5M15.5 3.5L19 20.5M12 4v2.5M12 10v3M12 16.5v4"/>',
fuel:'<path d="M5 20.5v-15A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5v15M3.5 20.5h12M5 10h9M14 9h1.5A1.5 1.5 0 0 1 17 10.5v5a1.5 1.5 0 0 0 3 0V8l-2.5-2.5"/>',
parking:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M10 16.5v-9h2.5a2.5 2.5 0 0 1 0 5H10"/>',
bolt:'<path d="M13.5 3.5L5.5 13.5h6l-1 7 8-10h-6z"/>',
bottle:'<rect x="7" y="8" width="10" height="12.5" rx="2"/><path d="M10 8V4.5h3.5M13.5 4.5H16M12 4.5V8"/>',
lipstick:'<path d="M8.5 20.5V12h7v8.5zM10 12V7l4-3v8"/>',
scissors:'<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.6 8.4L19.5 18M8.6 15.6L19.5 6"/>',
stetho:'<path d="M6 3.5v5a4.5 4.5 0 0 0 9 0v-5M10.5 13v2a4.5 4.5 0 0 0 9 0v-2"/><circle cx="19.5" cy="11" r="2"/>',
chat:'<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H11l-4.5 3.5V17a2 2 0 0 1-2-2z"/>',
bucket:'<path d="M5 9h14l-1.6 10.2a1.5 1.5 0 0 1-1.5 1.3H8.1a1.5 1.5 0 0 1-1.5-1.3zM7 9a5 5 0 0 1 10 0"/>',
sofa:'<path d="M5.5 11V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3M3.5 12.5a1.5 1.5 0 0 1 3 0V14h11v-1.5a1.5 1.5 0 0 1 3 0V18h-17zM5.5 18v2M18.5 18v2"/>',
hammer:'<path d="M13 9.5L4.5 18a1.8 1.8 0 0 0 2.5 2.5l8.5-8.5"/><path d="M10.5 7l4-3.5 6 6-3.5 4z"/>',
wrench:'<path d="M15 3.8a4.5 4.5 0 0 0-5 6L4.5 15.3a2 2 0 0 0 2.9 2.9l5.5-5.5a4.5 4.5 0 0 0 6-5l-2.6 2.6-2.4-.6-.6-2.4z"/>',
laptop:'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 18.5h18"/>',
shirt:'<path d="M9 4L4 6.5l1.5 4L8 9.5V20h8V9.5l2.5 1 1.5-4L15 4c0 1.7-1.3 3-3 3S9 5.7 9 4z"/>',
bear:'<circle cx="12" cy="13" r="6.5"/><path d="M7.2 8.6a2.2 2.2 0 1 1 2.6-2.3M16.8 8.6a2.2 2.2 0 1 0-2.6-2.3"/>'+IDOT(10,12.5,1)+IDOT(14,12.5,1),
people:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.2"/><path d="M16 14.2a4.5 4.5 0 0 1 4.5 5.3"/>',
gift:'<rect x="4" y="9" width="16" height="4" rx="1"/><path d="M5.5 13v7h13v-7M12 9v11M12 9C11 6 7 5 7 7.5S10 9 12 9zM12 9c1-3 5-4 5-1.5S14 9 12 9z"/>',
tree:'<path d="M12 3.5l5 6.5h-3l4 5.5H6l4-5.5H7zM12 15.5v5"/>',
film:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9.5h16M8.5 5l1.5 4.5M13.5 5l1.5 4.5"/>',
palette:'<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.8-.8 1.8-1.8 0-1.4-1.3-1.7-1.3-3s1-2.2 2.2-2.2h1.8a3.5 3.5 0 0 0 3.5-3.5c0-3.8-3.8-6.5-8-6.5z"/>'+IDOT(8,11.5,1)+IDOT(10,7.8,1)+IDOT(14.5,7.8,1),
plane:'<path d="M20.5 12c0-.8-.7-1.5-1.5-1.5h-4.5L10 3.5H8l2.5 7H6L4.5 8.5H3l1 3.5-1 3.5h1.5L6 13.5h4.5L8 20.5h2l4.5-7H19c.8 0 1.5-.7 1.5-1.5z"/>',
bed:'<path d="M3.5 6v14M3.5 16.5h17M20.5 20v-6.5A2.5 2.5 0 0 0 18 11h-7.5v5.5"/><circle cx="7" cy="12.8" r="1.8"/>',
receipt:'<path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5zM9 8h6M9 11.5h6M9 15h3"/>',
alert:'<path d="M10.7 4.8a1.5 1.5 0 0 1 2.6 0l7 12.2a1.5 1.5 0 0 1-1.3 2.3H5a1.5 1.5 0 0 1-1.3-2.3zM12 10v3.5"/>'+IDOT(12,16.3,1),
hand:'<path d="M3.5 14H7l3 1.5h4a1.5 1.5 0 0 1 0 3h-4M7 20.5h7.5l5.2-4a1.5 1.5 0 0 0-1.9-2.3L14.4 16.5"/><path d="M13 10.5s-3-1.8-3-4a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2.2-3 4-3 4z"/>',
box:'<path d="M4 7.5L12 3.5l8 4v9l-8 4-8-4zM4 7.5l8 4 8-4M12 11.5v9"/>',
coins:'<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5"/><path d="M5.5 6.5v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5M5.5 11.5v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5"/>',
mobile:'<rect x="7" y="3.5" width="10" height="17" rx="2.5"/><path d="M11 17.5h2"/>',
tag:'<path d="M3.5 12.3V4.8a1.3 1.3 0 0 1 1.3-1.3h7.5l8.2 8.2a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8" cy="8" r="1.5"/>',
undo:'<path d="M9 14.5L4.5 10 9 5.5M4.5 10h10a5 5 0 0 1 0 10H12"/>',
trend:'<path d="M3.5 17.5l6-6 4 4 7-7.5M15 8h5.5v5.5"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
};
// ---------- утилиты ----------
const app=document.getElementById('app'),topEl=document.getElementById('top'),navEl=document.getElementById('nav');
const pad=n=>String(n).padStart(2,'0');
const d0=new Date();const TODAY=`${d0.getFullYear()}-${pad(d0.getMonth()+1)}-${pad(d0.getDate())}`;const CUR=TODAY.slice(0,7);
// приложение могло остаться открытым с вечера: наступил новый день — перечитать страницу, если ничего не вводят
const dayChk=()=>{if(fromD(new Date())!==TODAY&&!document.hidden&&!document.querySelector('.ov'))location.reload()};
document.addEventListener('visibilitychange',dayChk);window.addEventListener('pageshow',dayChk);setInterval(dayChk,60000);
const uid=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const h=(t,p,...c)=>{const e=document.createElement(t);if(p)for(const k in p){const v=p[k];if(v==null)continue;if(k==='on')for(const ev in v)e.addEventListener(ev,v[ev]);else if(k==='class')e.className=v;else if(k.includes('-'))e.setAttribute(k,v);else e[k]=v}for(const x of c.flat(3)){if(x==null||x===false)continue;e.append(x instanceof Node?x:String(x))}return e};
const rc=(el,...c)=>el.replaceChildren(...c.flat(3).filter(x=>x!=null&&x!==false));
const NS='http://www.w3.org/2000/svg';
const sv=(t,a,txt)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
const ic=n=>{const s=sv('svg',{viewBox:'0 0 24 24',class:'ico','aria-hidden':'true'});s.innerHTML=ICONS[n];return s};
const toD=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const fromD=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addD=(s,n)=>{const d=toD(s);d.setDate(d.getDate()+n);return fromD(d)};
const diffD=(a,b)=>Math.round((toD(a)-toD(b))/864e5);
const wdi=s=>(toD(s).getDay()+6)%7;
const mDays=m=>{const[y,mo]=m.split('-').map(Number);return new Date(y,mo,0).getDate()};
const shift=(m,d)=>{let[y,mo]=m.split('-').map(Number);mo+=d;while(mo<1){mo+=12;y--}while(mo>12){mo-=12;y++}return `${y}-${pad(mo)}`};
const plur=(n,a,b,c)=>{const x=n%100,y=n%10;return x>10&&x<20?c:y===1?a:y>1&&y<5?b:c}; // 1 трата, 2 траты, 5 трат
const cap=s=>s[0].toUpperCase()+s.slice(1);
const mName=m=>{const[y,mo]=m.split('-').map(Number);return cap(new Date(y,mo-1,1).toLocaleDateString('ru-RU',{month:'long'}))+' '+y};
const dName=d=>toD(d).toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'short'});
const dLong=d=>cap(toD(d).toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}));
const dShort=d=>toD(d).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
const fmtDue=d=>{const n=diffD(d,TODAY);return n===0?'сегодня':n===1?'завтра':n===-1?'вчера':dShort(d)};
const clean=o=>{const c={...o};delete c.id;return c};
const nowT=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
let lErr=0;function loadErr(){if(lErr++)return;const b=h('div',{class:'toast tbtn'},'Часть данных не загрузилась',h('button',{on:{click:()=>location.reload()}},'Обновить'));document.body.append(b);setTimeout(()=>b.remove(),8000)}
function undoToast(msg,fn){document.querySelectorAll('.toast').forEach(x=>x.remove());const b=h('div',{class:'toast tbtn'},msg,h('button',{on:{click:async()=>{b.remove();if(await fn()!==false)toast('Возвращено')}}},'Отменить'));document.body.append(b);setTimeout(()=>b.remove(),5000)}
function toast(t){const e=h('div',{class:'toast'},t);document.body.append(e);setTimeout(()=>e.remove(),2400)}

// ---------- данные ----------
const S={ops:[],rec:[],buy:[],one:[],sched:[],pinc:[],proj:[],tasks:[],time:[],notes:[],year:[],set:null,got:new Set()};
const COLS=['ops','rec','buy','one','sched','pinc'];
// ИИ-оценка калорий есть только внутри Claude; на сайте кнопку не показываем
let AI_OK=false;(async()=>{try{const cl=window.claude;AI_OK=!!(cl&&cl.use&&await cl.use('sample'))}catch(e){}})();
const ME={ready:false,person:null,uid:null,PB:null};const pc=k=>ME.PB+'/'+k;
async function meInit(){const cl=window.claude;const u=cl&&cl.use?await cl.use('user'):null;
  try{ME.person=u&&u.person?u.person()||null:null;ME.uid=u&&u.id?await u.id():null}catch(e){}
  ME.PB=ME.uid?'u/'+ME.uid+'/me':null;ME.ready=true;
  if(ME.PB){for(const k of ['tasks','proj','time','notes','year'])db.collection(pc(k)).onSnapshot(s=>{S[k]=s.docs.map(d=>({...d.data(),id:d.id}));S.got.add(k);rerender()},loadErr)}
  rerender()}
let db=null;
const C=()=>S.set;
const L=k=>['people','accounts','buyCats'].includes(k)?(C()[k]||[]):(C().cats[k]||[]);
const vis=k=>L(k).filter(x=>!x.hidden);
const nm=(k,id)=>{const x=L(k).find(y=>y.id===id);if(x&&x.name)return x.name;const l=(typeof CATLIB!=='undefined'&&CATLIB[k]||[]).find(y=>y[0]===id);return l?l[1]:(id?'Другое':'—')};
const money=n=>Math.round(+n||0).toLocaleString('ru-RU')+' '+((S.set&&S.set.currency)||'₸');
const est=(v,e)=>(e?'≈ ':'')+money(v);
function norm(x){x=x||{};return{...x,name:x.name||'Кира',currency:x.currency||'₸',people:x.people||[],accounts:x.accounts||[],cats:{exp:[],inc:[],debt:[],save:[],...(x.cats||{})},buyCats:x.buyCats||[]}}
async function put(col,id,data){
  if(!db){toast('Нет связи с хранилищем');return false}
  try{if(id)await db.doc(col+'/'+id).set(data);else await db.collection(col).add(data);return true}
  catch(e){toast(e&&e.code==='offline'?'Нет сети — не сохранилось':e&&e.code==='invalid_argument'?'Нет прав на запись':'Не сохранилось, попробуйте ещё раз');return false}
}
async function remove(col,id,quiet,more=[]){let old=null;try{const g=await db.doc(col+'/'+id).get();if(g.exists)old=JSON.parse(JSON.stringify(g.data()))}catch(e){}
  try{await db.doc(col+'/'+id).delete()}catch(e){toast(e&&e.code==='offline'?'Нет сети — не удалилось':'Не удалилось');return false}
  if(quiet)return true;
  if(old)undoToast('Удалено',async()=>{if(!await put(col,id,old))return false;for(const [c,i,d] of more)await put(c,i,d)});
  return true}
let saving=Promise.resolve();let rt=0;const rerender=()=>{clearTimeout(rt);rt=setTimeout(render,40)};
function saveSet(){render();saving=saving.then(()=>put('app','settings',JSON.parse(JSON.stringify(S.set)))).then(ok=>{if(ok)toast('Сохранено')})}

// ---------- навигация ----------
const R={tab:'day',mt:'overview',stack:[]};
let SD=TODAY,M=CUR,OF='all',OQ='',BF='need';
const TABS=[['day','День','day'],['proj','Дела','proj'],['health','Здоровье','heart'],['money','Финансы','money']];
function setHash(){const v=R.tab==='money'&&R.mt!=='overview'?'money-'+R.mt:R.tab;try{history.replaceState(null,'','#'+v)}catch(e){}}
function tab(t){R.tab=t;R.stack=[];setHash();render();scrollTo(0,0)}
function push(x){R.stack.push(x);render();scrollTo(0,0)}
function back(){R.stack.pop();render();scrollTo(0,0)}
const avatar=()=>h('button',{class:'ava','aria-label':'Меню',on:{click:openMenu}},((S.set&&S.set.name)||'Н').trim()[0].toUpperCase());
const icBtn=(n,label,fn,bg)=>h('button',{class:'icb'+(bg?' bg':''),'aria-label':label,on:{click:fn}},ic(n));
const backTop=(title,...right)=>rc(topEl,icBtn('back','Назад',back,true),h('div',{class:'ttl'},title),right.length?h('div',{class:'hr'},right):null);

function render(){
  rc(navEl,TABS.map(([k,l,i])=>h('button',{class:R.tab===k&&!R.stack.length?'on':'',on:{click:()=>tab(k)}},ic(i),l)));
  if(!db||!S.got.has('set')){rc(topEl,h('div',{class:'ttl'},'Кира'));return}
  if(!S.set){rc(topEl,h('div',{class:'ttl'},''));setup();return}
  document.title=S.set.name;
  seenChk();
  const cur=R.stack[R.stack.length-1];
  if(!cur||cur.v!=='intim')P.unlocked=false;
  if(cur)({mdet:mDetView,triage:triageView,plan:planView,planset:planSetView,done:doneView,project:projectView,notes:notesView,year:yearView,buy:buyView,sched:schedListView,settings:setView,intim:intimView})[cur.v](cur);
  else({day:dayView,proj:projectsView,health:healthView,money:moneyView})[R.tab]();
}

// ---------- шаблоны ----------
const sheet=()=>{const box=h('div',{class:'sheet'});const ov=h('div',{class:'ov',on:{click:e=>{if(e.target===ov)ov.remove()}}},box);document.body.append(ov);
  // смахнуть вниз, чтобы закрыть: за полоску сверху или когда окно прокручено к началу
  let y0=0,t0=0,dy=0,drag=null;
  box.addEventListener('touchstart',e=>{const t=e.touches[0];const top=t.clientY-box.getBoundingClientRect().top;
    drag=(top<56&&box.scrollTop<=0)?'maybe':null;y0=t.clientY;t0=Date.now();dy=0},{passive:true});
  box.addEventListener('touchmove',e=>{if(!drag)return;dy=e.touches[0].clientY-y0;
    if(drag==='maybe'){if(dy>6){if(box.scrollTop<=0)drag='on';else{drag=null;return}}else if(dy<-6){drag=null;return}else return}
    e.preventDefault();box.style.transition='none';box.style.transform=`translateY(${Math.max(0,dy)}px)`;ov.style.background=`rgba(0,0,0,${Math.max(0,.66-dy/600)})`},{passive:false});
  box.addEventListener('touchend',()=>{if(drag!=='on'){drag=null;return}drag=null;const fast=dy/(Date.now()-t0)>.6;
    box.style.transition='transform .2s ease';
    if(dy>110||(fast&&dy>40)){box.style.transform='translateY(100%)';setTimeout(()=>ov.remove(),180)}else{box.style.transform='';ov.style.background=''}});
  return{box,close:()=>ov.remove()}};
const field=(l,el)=>h('div',{class:'f'},h('label',null,l),el);
const chips=(opts,cur,set)=>h('div',{class:'chips'},opts.map(o=>h('button',{type:'button',class:'chip'+(cur===o?' on':''),on:{click:()=>set(o)}},o)));
const CATLIB={exp:[
 ['prod','Продукты','cart'],['eda','Еда вне дома','burger'],['cafe','Кафе и рестораны','food'],['dostavka','Доставка еды','scooter'],['kofe','Кофе','coffee'],['alko','Алкоголь','wine'],['sladkoe','Сладкое и снеки','candy'],
 ['kred','Кредит','bank'],['ipoteka','Ипотека','phouse'],['arenda','Аренда жилья','key'],['kommun','Коммунальные','bulb'],['svyaz','Связь и интернет','wifi'],['podp','Подписки','repeat'],
 ['proezd','Проезд','bus'],['taxi','Такси','taxi'],['doroga','Дорога','road'],['benzin','Бензин','fuel'],['avto','Машина','car'],['parking','Парковка','parking'],
 ['stiki','Стики','smoke'],['energ','Энергетики','bolt'],['uhod','Уход и гигиена','bottle'],['krasota','Красота','lipstick'],['parikmaher','Парикмахер','scissors'],
 ['lek','Лекарства','pill'],['vrach','Врачи и анализы','stetho'],['zuby','Стоматолог','teeth'],['psih','Психотерапия','chat'],['sport','Спорт и зал','dumb'],
 ['byt','Бытовое','bucket'],['dom','Для дома','sofa'],['remont','Ремонт','hammer'],['tech','Техника','laptop'],['odezhda','Одежда и обувь','shirt'],
 ['pet','Питомец','paw'],['deti','Дети','bear'],['sem','Семья','people'],['podarki','Подарки','gift'],['ny','Праздники','tree'],
 ['kino','Кино и развлечения','film'],['igry','Игры','pgame'],['hobbi','Хобби','palette'],['muzyka','Музыка','pnote'],['knigi','Книги','book'],['ucheba','Учёба и курсы','pgrad'],
 ['puteshestvia','Путешествия','plane'],['otel','Жильё в поездке','bed'],['rabota','Работа и софт','wrench'],['nalogi','Налоги и сборы','receipt'],['shtrafy','Штрафы','alert'],['blagotv','Благотворительность','hand'],['other','Другое','box']],
 inc:[['zp','Зарплата','pbag'],['podrab','Подработка','coins'],['zakaz','Оплата заказа','pruler'],['stip','Стипендия','pgrad'],['phones','Продажа телефонов','mobile'],['prodazha','Продажа вещей','tag'],['vozvrat','Возврат долга','undo'],['izdep','Снятие с накоплений','undo'],['podarok_in','Подарок','gift'],['keshbek','Кэшбэк','money'],['procenty','Проценты','trend'],['inc_other','Другое','plus']]};
const CATEMO={'🛒':'cart','🍔':'burger','🍽️':'food','🛵':'scooter','☕':'coffee','🍷':'wine','🍫':'candy','🏦':'bank','🏠':'phouse','🔑':'key','💡':'bulb','📶':'wifi','🔁':'repeat','🚌':'bus','🚕':'taxi','🛣️':'road','⛽':'fuel','🚗':'car','🅿️':'parking','🚬':'smoke','⚡':'bolt','🧴':'bottle','💅':'lipstick','💈':'scissors','💊':'pill','🩺':'stetho','🦷':'teeth','🧠':'chat','🏋️':'dumb','🧽':'bucket','🛋️':'sofa','🛠️':'hammer','💻':'laptop','👕':'shirt','🐾':'paw','🧸':'bear','👨‍👩‍👧':'people','🎁':'gift','🎄':'tree','🎬':'film','🎮':'pgame','🎨':'palette','🎸':'pnote','📚':'book','🎓':'pgrad','✈️':'plane','🏨':'bed','🧰':'wrench','🧾':'receipt','🚨':'alert','🤲':'hand','📦':'box','💼':'pbag','🧩':'coins','🏗️':'pruler','📱':'mobile','🏷️':'tag','↩️':'undo','💳':'money','📈':'trend','➕':'plus'};
const catIco=(k,id)=>{const x=L(k).find(y=>y.id===id),l=(CATLIB[k]||[]).find(y=>y[0]===id);if(x&&x.icon&&ICONS[x.icon])return x.icon;if(l)return l[2];if(x&&x.icon&&CATEMO[x.icon])return CATEMO[x.icon];return k==='inc'?'plus':'box'};
const ici=n=>{const s=ic(n);s.classList.add('ci');return s};
const cI=(k,id)=>ici(catIco(k,id));
const CICONS=[...new Set(Object.values(CATLIB).flat().map(x=>x[2]))];
function openCatLib(k,onPick){
  const {box,close}=sheet();const have=new Set(L(k).filter(x=>!x.hidden).map(x=>x.id));let q='',custom='',ico='box';
  const draw=()=>{const items=(CATLIB[k]||[]).filter(x=>!have.has(x[0])&&(!q||x[1].toLowerCase().includes(q.toLowerCase())));
    rc(box,h('h3',null,'Добавить статью'),
      h('input',{type:'text',placeholder:'поиск',value:q,on:{input:e=>{q=e.target.value;draw();box.querySelector('input').focus()}}}),
      h('div',{class:'chips',style:'margin:12px 0'},items.map(x=>h('button',{type:'button',class:'chip',on:{click:()=>add(x[0],x[1],x[2])}},ici(x[2]),x[1]))),
      sl('Своя статья'),
      h('input',{type:'text',placeholder:'название',value:custom,on:{input:e=>custom=e.target.value}}),h('div',{class:'chips',style:'margin-top:10px'},CICONS.map(i=>h('button',{type:'button',class:'chip'+(ico===i?' on':''),style:'padding:8px','aria-label':i,on:{click:e=>{ico=i;e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));e.currentTarget.classList.add('on')}}},ic(i)))),
      h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:()=>{const n=custom.trim();if(!n){toast('Впишите название');return}add('c'+Date.now().toString(36),n,ico)}}},'Добавить своё')))};
  const add=(id,name,icon)=>{const arr=S.set.cats[k]||(S.set.cats[k]=[]);const ex=arr.find(x=>x.id===id);if(ex){ex.hidden=false;ex.icon=ex.icon||icon}else arr.push({id,name,icon,...(k==='exp'?{limit:0}:{})});saveSet();close();onPick&&onPick(id)};
  draw();
}
const pick=(k,cur,set,extra)=>{const items=[...(extra||[]),...vis(k)];const cx=L(k).find(x=>x.id===cur);if(cx&&cx.hidden)items.push(cx);
  const ico=CATLIB[k]?x=>x.id?cI(k,x.id):null:()=>null;
  return h('div',{class:'chips'},items.map(x=>h('button',{type:'button',class:'chip'+(cur===x.id?' on':''),on:{click:()=>set(x.id)}},ico(x),x.name)),CATLIB[k]?h('button',{type:'button',class:'chip',style:'border-style:dashed',on:{click:()=>openCatLib(k,set)}},'+ статья'):null)};
function actions(canDel,onDel,onSave,close,saveLabel){
  let armed=false;
  const del=canDel?h('button',{class:'btn del',on:{click:async e=>{if(!armed){armed=true;e.currentTarget.textContent='Точно удалить?';return}if(await onDel())close()}}},'Удалить'):null;
  return h('div',{class:'acts'},del,h('button',{class:'btn',on:{click:close}},'Отмена'),h('button',{class:'btn pri',on:{click:onSave}},saveLabel||'Сохранить'));
}
const sl=(t,btn)=>h('div',{class:'sl'},h('span',null,t),btn||null);
const nc=(icon,body,o={})=>h('div',{class:'nc'+(o.cls?' '+o.cls:'')},h('div',{class:'tl'},ic(icon)),body);
// ---------- меню и быстрое добавление ----------
async function openAiGuide(){
  const {box,close}=sheet();rc(box,h('h3',null,'Инструкция для ИИ'),h('p',{class:'muted'},'Загружаю…'));
  let txt='';try{const d=await db.doc('app/ai_guide').get();txt=d.exists?(d.data().text||''):''}catch(e){}
  if(!txt)txt='Инструкция пока не добавлена.';
  const copy=async()=>{try{await navigator.clipboard.writeText(txt);toast('Скопировано')}catch(e){const t=h('textarea',{value:txt});document.body.append(t);t.select();try{document.execCommand('copy');toast('Скопировано')}catch(_){toast('Не скопировалось')}t.remove()}};
  rc(box,h('h3',null,'Инструкция для ИИ'),
    h('p',{class:'muted',style:'margin:-4px 0 12px'},'Приложение работает без нейросетей. Если вы подключаете ИИ-помощника, который сам записывает траты, еду и дела, — скопируйте эту инструкцию и отдайте ему (например, вставьте в инструкции проекта или навыка). Тогда он будет записывать так же, как приложение.'),
    h('pre',{class:'aig'},txt),
    h('div',{class:'acts'},h('button',{class:'btn',on:{click:close}},'Закрыть'),h('button',{class:'btn pri',on:{click:copy}},'Скопировать')));
}
// iPhone (приложение на рабочем столе): после клавиатуры или сворачивания Safari иногда «съезжает» зону нажатий
// у нижней панели — нажатие попадает в то, что под ней. Возвращаем раскладку на место.
(()=>{let tm=0;const fix=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{window.scrollTo(window.scrollX,window.scrollY);const n=document.querySelector('nav');if(n){n.style.transform='translateZ(0) translateY(0.01px)';requestAnimationFrame(()=>{n.style.transform=''})}}catch(e){}},60)};
  window.addEventListener('focusout',fix);window.addEventListener('pageshow',fix);document.addEventListener('visibilitychange',()=>{if(!document.hidden)fix()});
  if(window.visualViewport){visualViewport.addEventListener('resize',fix);visualViewport.addEventListener('scroll',fix)}})();
function openTheme(){const {box,close}=sheet();const cur=document.documentElement.dataset.theme||'dark';
  const set=v=>{document.documentElement.dataset.theme=v;try{localStorage.setItem('kira_theme',v)}catch(e){}close();render()};
  const row=(v,t,s)=>h('button',{class:'qrow'+(cur===v?' on':''),on:{click:()=>set(v)}},h('span',{class:'qi'},ic(cur===v?'check':v==='light'?'bulb':v==='dark'?'moon':'mobile')),h('span',null,h('b',null,t),h('small',null,s)));
  rc(box,h('h3',null,'Тема'),row('dark','Тёмная','как сейчас'),row('light','Светлая','удобнее днём и на солнце'),row('auto','Как в телефоне','меняется вместе с режимом телефона'),
    h('p',{class:'note'},'Тема своя на каждом устройстве.'))}
function openMenu(){
  const {box,close}=sheet();
  const row=(i,t,s,fn)=>h('button',{class:'qrow',on:{click:()=>{close();fn()}}},h('span',{class:'qi'},ic(i)),h('span',null,h('b',null,t),s?h('small',null,s):null));
  rc(box,h('h3',null,S.set.name),
    row('pheart','Близость и цикл','видят все, кому открыт доступ',()=>{P.unlocked=false;push({v:'intim'})}),
    row('gear','Настройки','люди, счета, статьи, валюта',()=>push({v:'settings'})),
    row('spark','Инструкция для ИИ-помощника','как нейросеть должна записывать данные',openAiGuide),
    row('moon','Тема',({dark:'тёмная',light:'светлая',auto:'как в телефоне'})[document.documentElement.dataset.theme]||'тёмная',openTheme),
    row('note','Выгрузить данные','копия всех записей в файл',exportAll),
    row('undo','Загрузить из файла','перенести данные из выгрузки',importOld),
    row('lock','Выйти','из аккаунта на этом устройстве',async()=>{const u=await window.claude.use('user');u.signOut()}));
  (async()=>{try{const cl=window.claude;const dk=cl&&cl.use?await cl.use('desktop'):null;if(!dk||!dk.install||dk.fs)return;const st=await dk.install.state();
    if(st==='available')box.append(row('day','Установить на компьютер','отдельное окно через приложение Claude',()=>dk.install.request()));
    else if(st==='installed'&&dk.install.open)box.append(row('day','Открыть на компьютере','приложение уже установлено',()=>dk.install.open()))}catch(e){}})();
}

const MYCOLS=['tasks','proj','time','notes','year','journal','food','workouts','days']; // личные разделы в выгрузке
async function importOld(){
  const inp=h('input',{type:'file',accept:'.json,application/json'});
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;let o;
    try{o=JSON.parse(await f.text())}catch(e){toast('Это не файл Киры');return}
    if(!o||o.app!=='Кира'){toast('Это не файл Киры');return}
    if(!confirm('Перенести данные из файла? Записи с теми же номерами перезапишутся.'))return;
    toast('Переношу…');let n=0,bad=0;const put2=async(p,d)=>{try{await db.doc(p).set(d);n++}catch(e){bad++}};
    const strip=d=>{d={...d};if('photo' in d)d.photo='';if(Array.isArray(d.photos))d.photos=[];return d};
    if(o.settings)await put2('app/settings',{...(PLAN()?{plan:PLAN()}:{}),...o.settings}); // в старых выгрузках плана нет
    for(const k of COLS)for(const x of o[k]||[]){const {id,...d}=x;if(id)await put2(k+'/'+id,d)}
    if(ME.PB){for(const k of MYCOLS)for(const x of o['my_'+k]||[]){const {id,...d}=x;if(id)await put2(pc(k)+'/'+id,strip(d))}
      if(o.my_goal)await put2(ME.PB,o.my_goal)}
    if(o.intim)await put2('shared/intim',o.intim);
    toast(bad?`Перенесено ${n}, не вышло ${bad}`:`Перенесено записей: ${n}`);rerender()};
  inp.click();
}
async function exportAll(){
  const cl=window.claude;const dl=cl&&cl.use?await cl.use('downloads'):null;if(!dl||!db){toast('Выгрузка здесь недоступна');return}
  toast('Собираю данные…');
  const g=async p=>{try{const s=await db.collection(p).get();return s.docs.map(d=>({id:d.id,...d.data()}))}catch(e){return []}};
  const gd=async p=>{try{const d=await db.doc(p).get();return d.exists?d.data():null}catch(e){return null}};
  const out={app:'Кира',exported:new Date().toISOString(),settings:S.set};
  for(const k of COLS)out[k]=await g(k);
  if(ME.PB){for(const k of MYCOLS)out['my_'+k]=await g(pc(k));out.my_goal=await gd(ME.PB)}
  out.intim=await gd('shared/intim');
  const text=JSON.stringify(out,null,1);const filename=`kira-${TODAY}.json`;
  try{await dl.save({filename,data:text});toast('Готово')}catch(e){try{await dl.save({filename,data:new Blob([text],{type:'application/json'})});toast('Готово')}catch(e2){toast('Не сохранилось')}}
}
function quickAdd(ctx){
  const {box,close}=sheet();
  const it=(i,t,s,fn)=>h('button',{class:'lr',on:{click:()=>{close();fn()}}},h('span',{class:'li2'},ic(i)),h('span',{class:'t'},h('b',null,t),h('span',{class:'meta'},s)));
  const ds=ctx==='day'?SD:TODAY;const dl=ds===TODAY?'сегодня':dShort(ds);
  rc(box,h('h3',null,'Добавить · '+dl),h('div',{class:'list'},
    it('check','Задача',ctx==='day'&&ds!==TODAY?'на '+dl:'в проект или во входящие',()=>openTask({due:ctx==='day'&&ds!==TODAY?ds:''})),
    it('clock','Занятие','время: работа, уборка, отдых',()=>openTime({date:ds})),
    it('food','Еда','калории и БЖУ',()=>openFood({date:ds})),
    it('dumb','Тренировка','упражнения, подходы, повторы',()=>openWo({date:ds})),
    it('scale','Вес','утренний вес',()=>openWeight(ds)),
    it('cam','Фото','в день, до/после тренировки',()=>addDayPhoto(ds)),
    it('note','Запись в дневник','мысли, как прошёл день',()=>openWrite(null,ds)),
    it('money','Трата или доход','в финансы',()=>openOp({date:ds})),
    it('repeat','Событие','в расписание',()=>openEv({date:ds})),
    it('cart','Покупка','в список «купить потом»',()=>openBuy({prio:'need'})),
    it('spark','Вставить от ИИ-помощника','текст, который он подготовил в чате',()=>openImport())));
}

// ---------- импорт от Claude ----------
const IMP_SH=['ops','sched','buy'],IMP_ME=['tasks','time','food','workouts'];
const IMP_L={ops:'Деньги',sched:'Расписание',buy:'Покупка',tasks:'Задача',time:'Время',food:'Еда',workouts:'Тренировка',weight:'Вес',journal:'Дневник',intim:'Близость и цикл'};
function impParse(txt){
  const a=txt.indexOf('['),b=txt.lastIndexOf(']');if(a<0||b<a)throw new Error('Не нашёл список записей [ … ]');
  const arr=JSON.parse(txt.slice(a,b+1));if(!Array.isArray(arr)||!arr.length)throw new Error('Список пустой');
  return arr.map((x,i)=>{
    if(!x||typeof x!=='object'||!IMP_L[x.to])throw new Error('Запись '+(i+1)+': неизвестный раздел «'+(x&&x.to)+'»');
    const d=x.data&&typeof x.data==='object'?x.data:{};
    if(x.to==='ops'&&!(+d.amount>0))throw new Error('Запись '+(i+1)+': нет суммы');
    if(x.to==='weight'&&!(+x.kg>20&&+x.kg<300))throw new Error('Запись '+(i+1)+': проверьте вес');
    if(x.to==='journal'&&!String(x.text||'').trim())throw new Error('Запись '+(i+1)+': пустой текст');
    if(x.to==='intim'&&!['close','pstart','pend'].includes(x.kind))throw new Error('Запись '+(i+1)+': неизвестный тип');
    return x});
}
function impDesc(x){const d=x.data||{};
  if(x.to==='ops')return money(d.amount)+' · '+(nm(d.type||'exp',d.cat)||'')+(d.note?' · '+d.note:'');
  if(x.to==='weight')return x.kg+' кг';
  if(x.to==='journal')return String(x.text).slice(0,60);
  if(x.to==='intim')return IKL[x.kind]+(x.date?' · '+x.date:'');
  if(x.to==='food')return (d.name||'Еда')+' · '+(+d.kcal||0)+' ккал';
  return d.title||d.name||'';
}
async function impWrite(x){const d={...(x.data||{})};
  if(IMP_SH.includes(x.to)){if(x.to==='ops'){d.amount=+d.amount;d.type=d.type||'exp';d.date=d.date||TODAY;d.createdAt=Date.now();d.who=d.who??(L('people').some(p=>p.id===ME.person)?ME.person:'')}
    if(x.to==='sched'){d.rep=d.rep||'once';d.days=d.days||[];d.date=d.date||TODAY}
    if(x.to==='buy'){d.status=d.status||'todo';d.prio=d.prio||'need'}
    return put(x.to,null,d)}
  if(!ME.PB){toast('Личные записи недоступны');return false}
  if(IMP_ME.includes(x.to)){d.date=d.date||TODAY;
    if(x.to==='tasks'){d.status=d.status||'todo';d.created=Date.now();d.doneAt=d.doneAt??null;d.proj=d.proj||'';d.parent=d.parent||'';d.due=d.due||'';d.note=d.note||''}
    if(x.to==='food'){d.time=d.time||nowT();d.photo='';for(const k of['kcal','p','f','c'])d[k]=+d[k]||0}
    return put(pc(x.to),null,d)}
  if(x.to==='weight'){const ds=x.date||TODAY;let cur={};try{const g=await db.doc(pc('days')+'/'+ds).get();if(g.exists)cur=g.data()}catch(e){toast('Нет связи, попробуйте ещё раз');return false}return put(pc('days'),ds,{...cur,weight:+x.kg})}
  if(x.to==='journal'){const ds=x.date||TODAY;let bl=J.blocks;try{const g=await db.collection(pc('journal')).get();bl=g.docs.map(q=>({...q.data(),id:q.id}))}catch(e){}let b=bl.find(y=>y.date===ds);const t=Date.now();
    const e={id:'e'+t,raw:String(x.text).trim(),short:String(x.short||x.text).trim(),t:nowT(),ts:t};
    if(b){b={...b,entries:[...(b.entries||[]),e]}}else b={title:'День',date:ds,created:t,entries:[e]};return jSave(b)}
  if(x.to==='intim'){privInit();let snap={entries:[]};try{const g=await db.doc('shared/intim').get();if(g.exists)snap=g.data()}catch(e){toast('Нет связи, попробуйте ещё раз');return false}
    const E=[...(snap.entries||[]),{kind:x.kind,date:x.date||TODAY,note:String(x.note||''),t:Date.now()}];
    try{await db.doc('shared/intim').set({...snap,entries:E});return true}catch(e){toast('Не сохранилось');return false}}
  return false}
function openImport(){
  const {box,close}=sheet();let txt='',items=null;const err=h('div',{class:'err'});const prev=h('div',{class:'list'});
  const ta=h('textarea',{placeholder:'Вставьте сюда ответ ИИ-помощника',on:{input:e=>{txt=e.target.value;check()}}});
  function check(){err.textContent='';items=null;rc(prev);if(!txt.trim())return;
    try{items=impParse(txt);rc(prev,items.map(x=>h('div',{class:'lr'},h('span',{class:'t'},h('b',null,IMP_L[x.to]),h('span',{class:'meta'},impDesc(x))))))}
    catch(e){err.textContent=e.message||'Не получилось прочитать'}}
  const save=async()=>{if(!items){err.textContent=err.textContent||'Вставьте текст от ИИ-помощника';return}
    let ok=0;for(const x of items)if(await impWrite(x))ok++;
    close();toast(ok===items.length?'Записано: '+ok:'Записано '+ok+' из '+items.length);rerender()};
  rc(box,h('h3',null,'Вставить от ИИ-помощника'),h('p',{class:'muted'},'ИИ-помощник в чате готовит записи, вы копируете его ответ и вставляете сюда. Что ему объяснить, написано в меню: «Инструкция для ИИ-помощника».'),
    field('Текст',ta),prev,err,actions(false,null,save,close,'Записать'));
}

