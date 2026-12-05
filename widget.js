// Виджет Киры для Scriptable (iPhone). Этот файл подгружает маленький загрузчик,
// поэтому обновления виджета приходят сами — переустанавливать ничего не нужно.
const SB = 'https://lzqwaiukdfdelzuzvvbx.supabase.co';
const KEY = 'sb_publishable_ZSS8p7GmvKd5WXndxhjqyQ_kLv1eoj3';
const SITE = 'https://infinya31415926535-source.github.io/Kira/';
const KC = 'kira_refresh_token';
const WATER_GOAL = 2500;

const C = {
  bg: new Color('#111111'), card: new Color('#1c1c1c'), text: new Color('#f3f3f3'),
  mute: new Color('#9a9a9a'), acc: new Color('#8b6cf0'), warn: new Color('#ef6a5f'),
  water: new Color('#5aa9e6'), bar: new Color('#2a2a2a')
};

const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = new Date();
const TODAY = dstr(now);
const NOWT = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
const wdi = s => { const [y, m, d] = s.split('-').map(Number); return (new Date(y, m - 1, d).getDay() + 6) % 7; };
const diffD = (a, b) => { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(a) - p(b)) / 864e5); };
const money = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₸';
const liters = ml => (ml / 1000).toFixed(1).replace('.', ',') + ' л';

// ---------- вход ----------
async function token(body) {
  const r = new Request(`${SB}/auth/v1/token?grant_type=${body.refresh_token ? 'refresh_token' : 'password'}`);
  r.method = 'POST';
  r.headers = { apikey: KEY, 'Content-Type': 'application/json' };
  r.body = JSON.stringify(body);
  const j = await r.loadJSON();
  if (!j.access_token) throw new Error(j.error_description || j.msg || 'Не удалось войти');
  Keychain.set(KC, j.refresh_token);
  return j;
}

async function login() {
  const a = new Alert();
  a.title = 'Кира';
  a.message = 'Войди той же почтой и паролем, что на сайте. Пароль не сохраняется — только ключ входа.';
  a.addTextField('Почта');
  a.addSecureTextField('Пароль');
  a.addAction('Войти');
  a.addCancelAction('Отмена');
  if (await a.present() === -1) return null;
  return token({ email: a.textFieldValue(0).trim(), password: a.textFieldValue(1) });
}

async function session() {
  if (Keychain.contains(KC)) {
    try { return await token({ refresh_token: Keychain.get(KC) }); } catch (e) { if (config.runsInWidget) throw e; }
  }
  if (config.runsInWidget) throw new Error('Открой скрипт в Scriptable и войди');
  return login();
}

// ---------- данные ----------
async function q(auth, query) {
  const r = new Request(`${SB}/rest/v1/docs?select=path,data&${query}`);
  r.headers = { apikey: KEY, Authorization: 'Bearer ' + auth };
  const j = await r.loadJSON();
  if (!Array.isArray(j)) throw new Error(j.message || 'Ошибка загрузки');
  return j;
}
const enc = encodeURIComponent;

function occurs(e, ds) {
  if (!e.date || ds < e.date || (e.until && ds > e.until)) return false;
  if (e.rep === 'once') return ds === e.date;
  if (e.skip && e.skip.includes(ds)) return false;
  if (e.rep === 'cycle') return diffD(ds, e.date) % Math.max(1, +e.every || 1) === 0;
  return (e.days || []).includes(wdi(ds));
}

async function load() {
  const s = await session();
  if (!s) return null;
  const A = s.access_token, uid = s.user.id, base = `u/${uid}/me`;
  const mem = new Request(`${SB}/rest/v1/members?select=person&user_id=eq.${uid}`);
  mem.headers = { apikey: KEY, Authorization: 'Bearer ' + A };
  const [m, me, day, food, ops, sched, tasks] = await Promise.all([
    mem.loadJSON(),
    q(A, `path=eq.${enc(base)}`),
    q(A, `path=eq.${enc(base + '/days/' + TODAY)}`),
    q(A, `col=eq.${enc(base + '/food')}&data-%3E%3Edate=eq.${TODAY}`),
    q(A, `col=eq.ops&data-%3E%3Edate=eq.${TODAY}&data-%3E%3Etype=eq.exp`),
    q(A, `col=eq.sched`),
    q(A, `col=eq.${enc(base + '/tasks')}&data-%3E%3Estatus=neq.done`)
  ]);
  const person = (m[0] || {}).person || '';
  const goal = Object.assign({ kcal: 2100 }, ((me[0] || {}).data || {}).goal || {});
  const d = (day[0] || {}).data || {};
  const kcal = food.reduce((a, x) => a + (+x.data.kcal || 0), 0);
  const spent = ops.map(x => x.data).filter(o => !o.who || o.who === person || o.who === 'common').reduce((a, o) => a + (+o.amount || 0), 0);
  const events = sched.map(x => x.data)
    .filter(e => (!e.who || e.who === person || e.who === 'common') && occurs(e, TODAY))
    .filter(e => !e.end || e.end > NOWT || (e.start && e.end <= e.start))
    .sort((a, b) => (a.start || '99').localeCompare(b.start || '99'));
  const soon = tasks.map(x => x.data).filter(t => t.due && diffD(t.due, TODAY) <= 7)
    .sort((a, b) => a.due.localeCompare(b.due));
  return { goal, kcal, water: +d.water || 0, med: +d.med || 0, spent, events, soon };
}

// ---------- отрисовка ----------
function bar(v, max, color, w = 120) {
  const dc = new DrawContext();
  dc.size = new Size(w, 6); dc.opaque = false; dc.respectScreenScale = true;
  const p = new Path(); p.addRoundedRect(new Rect(0, 0, w, 6), 3, 3);
  dc.addPath(p); dc.setFillColor(C.bar); dc.fillPath();
  const f = Math.max(0, Math.min(1, max ? v / max : 0));
  if (f > 0) { const q = new Path(); q.addRoundedRect(new Rect(0, 0, Math.max(6, w * f), 6), 3, 3); dc.addPath(q); dc.setFillColor(color); dc.fillPath(); }
  return dc.getImage();
}

function txt(st, s, size, color = C.text, bold = false) {
  const t = st.addText(s);
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.7;
  return t;
}

function stat(st, label, value, sub, prog, color, w) {
  const s = st.addStack(); s.layoutVertically(); s.spacing = 2;
  txt(s, label, 11, C.mute);
  const r = s.addStack(); r.bottomAlignContent();
  txt(r, value, 17, C.text, true);
  if (sub) { r.addSpacer(3); txt(r, sub, 11, C.mute); }
  if (prog != null) { const im = s.addImage(bar(prog[0], prog[1], color, w)); im.imageSize = new Size(w, 6); }
  return s;
}

function evLine(st, e) {
  const r = st.addStack(); r.centerAlignContent(); r.spacing = 6;
  txt(r, e.start || '—', 12, C.acc, true).font = Font.boldMonospacedSystemFont(12);
  txt(r, e.title || '', 12, C.text);
}

function build(D, fam) {
  const w = new ListWidget();
  w.backgroundColor = C.bg; w.url = SITE;
  w.setPadding(14, 14, 14, 14);
  w.refreshAfterDate = new Date(Date.now() + 10 * 60 * 1000);
  const over = D.kcal > D.goal.kcal;

  if (fam === 'small') {
    w.url = SITE + '#health';
    txt(w, 'Сегодня', 12, C.mute, true); w.addSpacer(6);
    stat(w, 'Еда', String(D.kcal), `из ${D.goal.kcal}`, [D.kcal, D.goal.kcal], over ? C.warn : C.acc, 120); w.addSpacer(8);
    stat(w, 'Вода', liters(D.water), null, [D.water, WATER_GOAL], C.water, 120); w.addSpacer();
    txt(w, 'Потрачено ' + money(D.spent), 11, C.mute);
    return w;
  }

  const top = w.addStack(); top.layoutHorizontally();
  const L = top.addStack(); L.layoutVertically(); L.spacing = 8;
  txt(L, 'Сегодня', 12, C.mute, true);
  stat(L, 'Еда, ккал', String(D.kcal), `/ ${D.goal.kcal}`, [D.kcal, D.goal.kcal], over ? C.warn : C.acc, 110);
  stat(L, 'Вода', liters(D.water), null, [D.water, WATER_GOAL], C.water, 110);
  const r2 = L.addStack(); r2.spacing = 14;
  stat(r2, 'Медитация', D.med ? Math.round(D.med / 60) + ' мин' : '—');
  stat(r2, 'Потрачено', money(D.spent));
  top.addSpacer(14);

  const R = top.addStack(); R.layoutVertically(); R.spacing = 5;
  txt(R, 'Дальше', 12, C.mute, true);
  const ev = D.events.slice(0, fam === 'large' ? 5 : 4);
  if (ev.length) ev.forEach(e => evLine(R, e)); else txt(R, 'Свободно', 12, C.mute);
  R.addSpacer();

  if (fam === 'large') {
    w.addSpacer(14);
    txt(w, 'Ближайшие дела', 12, C.mute, true); w.addSpacer(6);
    const list = D.soon.slice(0, 5);
    if (!list.length) txt(w, 'Сроков на неделе нет', 12, C.mute);
    list.forEach(t => {
      const r = w.addStack(); r.spacing = 8; r.centerAlignContent();
      const dd = diffD(t.due, TODAY);
      txt(r, dd < 0 ? 'был срок' : dd === 0 ? 'сегодня' : dd === 1 ? 'завтра' : `${+t.due.slice(8)}.${t.due.slice(5, 7)}`, 12, dd < 0 ? C.warn : C.acc, true);
      txt(r, t.title || '', 13, C.text);
      w.addSpacer(4);
    });
  }
  w.addSpacer();
  return w;
}

function errWidget(msg) {
  const w = new ListWidget(); w.backgroundColor = C.bg; w.url = SITE;
  txt(w, 'Кира', 14, C.text, true); w.addSpacer(6);
  const t = w.addText(msg); t.font = Font.systemFont(12); t.textColor = C.mute;
  return w;
}

module.exports = async function run() {
  const fam = config.widgetFamily || 'medium';
  const fm = FileManager.local(), cache = fm.joinPath(fm.documentsDirectory(), 'kira-widget-cache.json');
  let D = null, err = null;
  try { D = await load(); if (D) fm.writeString(cache, JSON.stringify(D)); }
  catch (e) { err = e.message; if (fm.fileExists(cache)) try { D = JSON.parse(fm.readString(cache)); } catch (_) {} }
  let w;
  try { w = D ? build(D, fam) : errWidget(err || 'Открой скрипт в Scriptable и войди'); }
  catch (e) { w = errWidget('Ошибка: ' + e.message); }
  if (config.runsInWidget) Script.setWidget(w);
  else if (D) { await (fam === 'small' ? w.presentSmall() : fam === 'large' ? w.presentLarge() : w.presentMedium()); }
  else if (err) { const a = new Alert(); a.title = 'Кира'; a.message = err; a.addAction('Ок'); await a.present(); }
  Script.complete();
};
