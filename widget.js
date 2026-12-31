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
const RF = n => (Font.boldRoundedSystemFont ? Font.boldRoundedSystemFont(n) : Font.boldSystemFont(n));
const MF = n => (Font.mediumRoundedSystemFont ? Font.mediumRoundedSystemFont(n) : Font.mediumSystemFont(n));
const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const WDN = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function ring(v, max, color, big, small, S = 64) {
  const dc = new DrawContext();
  dc.size = new Size(S * 3, S * 3); dc.opaque = false; dc.respectScreenScale = false;
  const k = 3, lw = 6.5 * k, r = (S * k - lw) / 2, c = S * k / 2;
  dc.setLineWidth(lw);
  dc.setStrokeColor(new Color('#ffffff', 0.09));
  const bg = new Path(); bg.addEllipse(new Rect(lw / 2, lw / 2, S * k - lw, S * k - lw)); dc.addPath(bg); dc.strokePath();
  const f = Math.max(0, Math.min(1, max ? v / max : 0));
  if (f > 0) {
    const pts = [], n = Math.max(2, Math.round(120 * f));
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + 2 * Math.PI * f * i / n; pts.push(new Point(c + r * Math.cos(a), c + r * Math.sin(a))); }
    const p = new Path(); p.addLines(pts); dc.addPath(p); dc.setStrokeColor(color); dc.strokePath();
    for (const pt of [pts[0], pts[pts.length - 1]]) { const d = new Path(); d.addEllipse(new Rect(pt.x - lw / 2, pt.y - lw / 2, lw, lw)); dc.addPath(d); dc.setFillColor(color); dc.fillPath(); }
  }
  dc.setTextAlignedCenter();
  dc.setFont(RF(big.length > 4 ? 15 * k : 17 * k)); dc.setTextColor(C.text);
  dc.drawTextInRect(big, new Rect(0, c - 13 * k, S * k, 20 * k));
  dc.setFont(MF(9 * k)); dc.setTextColor(C.mute);
  dc.drawTextInRect(small, new Rect(0, c + 5 * k, S * k, 12 * k));
  return dc.getImage();
}

// иконка SF Symbols + текст в одну строку (если символа нет на этой iOS — только текст)
function itxt(st, syms, s, size, color = C.text, font) {
  const r = st.addStack(); r.centerAlignContent(); r.spacing = 4;
  for (const n of syms) { const sf = SFSymbol.named(n); if (sf) { sf.applyFont(Font.systemFont(size)); const i = r.addImage(sf.image); i.imageSize = new Size(size, size); i.tintColor = color; break; } }
  return txt(r, s, size, color, font);
}
function txt(st, s, size, color = C.text, font) {
  const t = st.addText(s);
  t.font = font || Font.systemFont(size);
  t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.65;
  return t;
}

function bg(w) {
  const g = new LinearGradient();
  g.colors = [new Color('#1d1830'), new Color('#0e0e11')];
  g.locations = [0, 1];
  g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
  w.backgroundGradient = g;
}

function ringBox(st, img, label, S) {
  const b = st.addStack(); b.layoutVertically(); b.centerAlignContent();
  const i = b.addImage(img); i.imageSize = new Size(S, S);
  b.addSpacer(4);
  const l = b.addStack(); l.size = new Size(S, 0); l.centerAlignContent();
  txt(l, label, 10, C.mute, MF(10));
}

function chip(st, label, color) {
  const c = st.addStack(); c.setPadding(2, 6, 2, 6); c.cornerRadius = 6;
  c.backgroundColor = new Color(color.hex, 0.18);
  txt(c, label, 11, color, Font.boldMonospacedSystemFont(11));
  return c;
}

function events(st, D, max) {
  const ev = D.events.slice(0, max);
  if (!ev.length) { txt(st, 'Больше ничего', 12, C.mute, MF(12)); return; }
  ev.forEach(e => {
    const r = st.addStack(); r.centerAlignContent(); r.spacing = 7;
    if (e.start) chip(r, e.start, C.acc); else chip(r, ' · ', C.mute);
    txt(r, e.title || '', 13, C.text, MF(13));
    st.addSpacer(5);
  });
}

function header(st, right) {
  const h = st.addStack(); h.centerAlignContent();
  txt(h, `${WDN[wdi(TODAY)]}, ${now.getDate()} ${MON[now.getMonth()]}`, 12, C.mute, Font.semiboldSystemFont(12));
  h.addSpacer();
  if (right) txt(h, right, 12, C.mute, Font.semiboldSystemFont(12));
}

function build(D, fam) {
  const w = new ListWidget();
  bg(w); w.url = SITE;
  w.refreshAfterDate = new Date(Date.now() + 10 * 60 * 1000);
  const over = D.kcal > D.goal.kcal;
  const kc = over ? C.warn : C.acc;
  const med = D.med ? Math.round(D.med / 60) + ' мин' : '—';

  if (fam === 'small') {
    w.setPadding(14, 14, 14, 14); w.url = SITE + '#health';
    header(w);
    w.addSpacer();
    const r = w.addStack(); r.addSpacer();
    const i = r.addImage(ring(D.kcal, D.goal.kcal, kc, String(D.kcal), 'из ' + D.goal.kcal, 78)); i.imageSize = new Size(78, 78);
    r.addSpacer();
    w.addSpacer();
    const b = w.addStack(); b.centerAlignContent();
    itxt(b, ['drop'], liters(D.water), 12, C.water, MF(12)); b.addSpacer();
    txt(b, money(D.spent), 12, C.mute, MF(12));
    return w;
  }

  w.setPadding(14, 16, 14, 16);
  const top = w.addStack(); top.layoutHorizontally();
  const L = top.addStack(); L.layoutVertically();
  header(L);
  L.addSpacer(8);
  const rings = L.addStack(); rings.spacing = 12;
  ringBox(rings, ring(D.kcal, D.goal.kcal, kc, String(D.kcal), 'ккал', 62), 'из ' + D.goal.kcal, 62);
  ringBox(rings, ring(D.water, WATER_GOAL, C.water, (D.water / 1000).toFixed(1).replace('.', ','), 'литра', 62), 'из 2,5 л', 62);
  L.addSpacer(8);
  const st = L.addStack(); st.spacing = 10;
  itxt(st, ['figure.mind.and.body', 'leaf'], med, 12, C.text, MF(12));
  txt(st, '₸ ' + money(D.spent).replace(' ₸', ''), 12, C.text, MF(12));

  top.addSpacer(16);
  const R = top.addStack(); R.layoutVertically();
  txt(R, 'ДАЛЬШЕ', 10, C.mute, Font.semiboldSystemFont(10));
  R.addSpacer(8);
  events(R, D, fam === 'large' ? 5 : 4);
  R.addSpacer();
  top.addSpacer();

  if (fam === 'large') {
    w.addSpacer(12);
    const line = w.addStack(); line.size = new Size(0, 1); line.backgroundColor = new Color('#ffffff', 0.08); line.addSpacer();
    w.addSpacer(10);
    txt(w, 'БЛИЖАЙШИЕ ДЕЛА', 10, C.mute, Font.semiboldSystemFont(10));
    w.addSpacer(8);
    const list = D.soon.slice(0, 5);
    if (!list.length) txt(w, 'Сроков на неделе нет', 12, C.mute, MF(12));
    list.forEach(t => {
      const r = w.addStack(); r.spacing = 8; r.centerAlignContent();
      const dd = diffD(t.due, TODAY);
      chip(r, dd < 0 && t.hard ? 'срок!' : dd <= 0 ? 'сегодня' : dd === 1 ? 'завтра' : `${+t.due.slice(8)} ${MON[+t.due.slice(5, 7) - 1]}`, dd < 0 && t.hard ? C.warn : C.acc);
      txt(r, t.title || '', 13, C.text, MF(13));
      r.addSpacer();
      w.addSpacer(6);
    });
  }
  w.addSpacer();
  return w;
}

function errWidget(msg) {
  const w = new ListWidget(); bg(w); w.url = SITE;
  txt(w, 'Кира', 14, C.text, Font.boldSystemFont(14)); w.addSpacer(6);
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
