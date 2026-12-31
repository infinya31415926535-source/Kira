#!/usr/bin/env python3
"""Проверка Киры в браузере на выдуманных данных. Настоящую базу не трогает.

  python3 test/check.py          синтаксис, все вкладки, снимки экранов
  python3 test/check.py --click  то же и нажать каждую кнопку на вкладках (несколько минут)

Снимки лежат в test/out. Нужны node и playwright:
  pip install playwright && playwright install chromium
"""
import os, pathlib, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test' / 'out'
TABS = ['day', 'proj', 'health', 'money', 'money-ops', 'money-plan', 'money-buy']
PLAN = {'plan-train': "{v:'plan',k:'train'}", 'plan-food': "{v:'plan',k:'food'}", 'plan-set': "{v:'planset'}", 'plan-person': "{v:'planset',who:'alex'}"}

def build():
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    for d in ('js', 'css'):
        shutil.copytree(ROOT / d, OUT / d)
    for f in ('data.js', 'fake-shim.js'):
        shutil.copy(ROOT / 'test' / f, OUT / f)
    s = (ROOT / 'index.html').read_text(encoding='utf-8')
    s, a = re.subn(r'<script src="https://cdn[^"]*supabase[^"]*"></script>\n?', '', s)
    s, b = re.subn(r'<script src="shim\.js[^"]*"></script>',
                   '<script src="data.js"></script><script src="fake-shim.js"></script>', s)
    if (a, b) != (1, 1):
        sys.exit('index.html изменился: не нашёл подключение supabase или shim.js, поправь test/check.py')
    (OUT / 'index.html').write_text(s, encoding='utf-8')

def plan_checks(pg, go, flush):
    """План: показ, пустое состояние, настройка с нуля."""
    fails = 0
    settings = "JSON.parse(localStorage.kira_test).find(x=>x.p==='app/settings').d"
    get = lambda expr='': pg.evaluate(f'()=>{{const s={settings};return s{expr}}}')
    shot = lambda n: pg.screenshot(path=str(OUT / f'plan-{n}.png'), full_page=True)
    btn = lambda t: pg.get_by_role('button', name=t, exact=True)
    sheet = lambda t: pg.locator('.sheet').get_by_role('button', name=t, exact=True)

    def save():
        sheet('Сохранить').click()
        pg.wait_for_timeout(150)

    def ok(cond, name):
        nonlocal fails
        if not cond:
            fails += 1
            print('НЕ ПРОШЛО', name)

    # план из данных
    for theme in ('dark', 'light'):
        go('health', theme)
        ok('Сегодня: Верх тела' in pg.inner_text('#app'), 'тренировка на сегодня')
        for name, js in (('train', "{v:'plan',k:'train'}"), ('food', "{v:'plan',k:'food'}"), ('set', "{v:'planset'}"), ('person', "{v:'planset',who:'alex'}")):
            pg.evaluate(f'R.stack=[];push({js})')
            shot(f'{theme}-{name}')
    ok(get('.defAcc') == 'card' and pg.evaluate('S.set.defAcc') == 'card', 'основной счёт виден после загрузки')
    pg.evaluate("openPlanWo('alex','a')"); shot('sheet-wo')
    save()
    ok(get(".plan.people.alex.w.a.items") == [{'ex': 'pushup', 'sets': 3, 'reps': 10}, {'ex': 'plank', 'sets': 3, 'reps': '30 сек', 'note': 'без рывков'}], 'тренировка не меняется от пересохранения')
    pg.evaluate('openPlanSched()'); shot('sheet-sched')
    pg.locator('.sheet').get_by_label('Убрать день').nth(1).click()
    save()
    ok(get('.plan.people.alex.days') == {'0': 'a', '1': 'b'} and get('.plan.people.mira.days') == {'2': 'c'}, 'дни сдвинулись вместе с циклом')
    pg.evaluate("openPlanDish('meals',0)"); save()
    pg.evaluate("openPlanShop()"); save()
    pg.evaluate("openPlanPor('oat','mira')"); save()
    ok(get('.plan.food.por.alex.oat.t') == 'большая тарелка' and get('.plan.food.shop') == ['Яйца', 'Рис', 'Яблоки'], 'питание сохраняется')
    pg.evaluate("R.stack=[];push({v:'planset',who:'mira'});openPlanAbout('mira')")
    sheet('Удалить').click(); sheet('Точно удалить?').click(); pg.wait_for_timeout(150)
    ok(list(get('.plan.people')) == ['alex'] and get('.plan.food.mira') is None and get('.plan.food.alex.kcal') == 2300, 'удаление человека из плана')
    flush('план')

    # без плана: пустое состояние и настройка с нуля
    go('health', case='noplan')
    before = get()
    ok('Плана пока нет' in pg.inner_text('#app') and get('.plan') is None, 'пустое состояние')
    shot('empty')
    btn('Настроить план').click(); shot('empty-set')
    btn('+ Алекс').click()
    pg.locator('#app .li').first.click()
    pg.locator('.sheet input').nth(0).fill('2100'); pg.locator('.sheet input').nth(1).fill('110'); save()
    btn('+ добавить').first.click()
    pg.locator('.sheet input').first.fill('Ноги')
    sheet('Приседания').click(); save()
    pg.locator('#app .cyc').nth(2).click(); shot('sheet-day')
    pg.locator('.sheet .qrow', has_text='Ноги').click(); pg.wait_for_timeout(150)
    shot('new-person')
    after = get()
    pl = after.pop('plan')
    key = list(pl['people']['alex']['w'])[0]
    ok(after == before, 'остальные настройки не изменились')
    ok(pl['mode'] == 'week' and pl['people']['alex']['wd'] == {'2': key} and pl['food']['alex']['kcal'] == 2100 and pl['food']['alex']['p'] == 110, 'план с нуля сохранён')
    pg.reload(); pg.wait_for_timeout(500)
    ok('2100 ккал' in pg.inner_text('#app') and 'Плана пока нет' not in pg.inner_text('#app'), 'план виден после перезагрузки')
    flush('без плана')

    print('план: не прошло', fails)
    return fails

def due_checks(pg):
    """Сроки: перенос, оплата, крайний срок, прошлый месяц. Возвращает число ошибок."""
    fails = 0

    def ok(got, want, name):
        nonlocal fails
        if got != want:
            fails += 1
            print('НЕ ПРОШЛО', name, '| вышло', got, '| нужно', want)

    keep = pg.evaluate("JSON.stringify([S.rec,S.one,S.ops,S.tasks])")
    due = "payDue().map(e=>[e.name,e.date,e.late,-e.amt])"
    # каждый случай: регулярные платежи, траты, что должно остаться неоплаченным
    rent = "{id:'q',name:'Аренда',cat:'dom',amount:50000,day:5,from:'',to:'',since:'2026-01-01'%s}"
    for extra, ops, want, name in [
        ("", "", [['Аренда', '2026-12-05', True, 50000], ['Аренда', '2027-01-05', True, 50000], ['Аренда', '2027-02-05', True, 50000]], 'неоплаченное не пропадает с новым месяцем'),
        (",paid:['2026-12-05'],skip:['2027-01-05']", "", [['Аренда', '2027-02-05', True, 50000]], 'отмеченное и убранное не висит'),
        (",paid:['2026-12-05','2027-01-05'],move:{'2027-02-05':'2027-02-20'}", "", [['Аренда', '2027-02-20', False, 50000]], 'перенос на другой день'),
        (",paid:['2026-12-05','2027-01-05'],move:{'2027-02-05':'2027-03-02'}", "", [], 'перенос на следующий месяц'),
        (",paid:['2026-12-05','2027-01-05'],move:{'2027-02-05':''}", "", [['Аренда', None, False, 50000]], 'без срока'),
        (",paid:['2026-12-05']", "{type:'exp',cat:'dom',amount:50000,date:'2027-02-09',rec:'q',occ:'2027-01-05'}", [['Аренда', '2027-02-05', True, 50000]], 'январь оплачен в феврале'),
        (",paid:['2026-12-05','2027-01-05']", "{type:'exp',cat:'dom',amount:20000,date:'2027-02-04',rec:'q'}", [['Аренда', '2027-02-05', True, 30000]], 'оплачена часть'),
        (",est:true,paid:['2026-12-05','2027-01-05']", "{type:'exp',cat:'dom',amount:47000,date:'2027-02-04',rec:'q'}", [], 'примерная сумма закрыта любой оплатой'),
        (",since:'2027-02-08'", "", [], 'до добавления платежа не напоминаем'),
    ]:
        ok(pg.evaluate(f"(()=>{{S.one=[];S.ops=[{ops}];S.rec=[{rent % extra}];return {due}}})()"), want, name)
    ok(pg.evaluate("(()=>{S.ops=[];S.rec=[%s];return calc(CUR).parts.dom.rec})()" % (rent % ",paid:['2026-12-05']")), 100000, 'план включает неоплаченное за прошлый месяц')
    ok(pg.evaluate("(()=>{S.rec=[%s];return freeNow(calc(CUR),500000).free})()" % (rent % ",paid:['2026-12-05','2027-01-05'],move:{'2027-02-05':''}")), 450000, 'платёж без срока вычитается')
    # оплата одной кнопкой: трата помнит, за какой месяц
    pg.evaluate("payNow(payDue()[0])")
    pg.wait_for_timeout(150)
    ok(pg.evaluate("(()=>{const o=S.ops.find(o=>o.rec==='q');return o&&[o.amount,o.occ,o.date]})()"), [50000, '2027-02-05', '2027-02-10'], 'оплата одной кнопкой')
    pg.locator('.toast button').click()
    pg.wait_for_timeout(150)
    ok(pg.evaluate("S.ops.some(o=>o.rec==='q')"), False, 'отмена оплаты')
    # окно платежа и «Уже записано» относятся к своему месяцу, второй траты нет
    for press, field in (('Пропустить в этот раз', 'skip'), ('Оплачено, трата уже записана', 'paid')):
        pg.evaluate("put('rec','q',{name:'Квартплата',cat:'dom',amount:50000,day:5,from:'2027-01-01',to:'',since:'2026-01-01'})")
        pg.wait_for_timeout(120)
        n = pg.evaluate("S.ops.length")
        pg.evaluate("planAct(payDue().find(e=>e.name==='Квартплата'))")
        pg.locator('.sheet').get_by_role('button', name=press, exact=True).click()
        pg.wait_for_timeout(120)
        ok(pg.evaluate(f"[S.rec.find(r=>r.id==='q').{field},S.ops.length]"), [['2027-01-05'], n], press)
    # правка платежа не теряет отметки
    pg.evaluate("openRec(S.rec.find(r=>r.id==='q'))")
    pg.locator('.sheet').get_by_role('button', name='Крайний срок', exact=True).click()
    pg.locator('.sheet').get_by_role('button', name='Сохранить', exact=True).click()
    pg.wait_for_timeout(120)
    ok(pg.evaluate("(()=>{const r=S.rec.find(r=>r.id==='q');return [r.paid,r.hard,r.since]})()"), [['2027-01-05'], True, '2026-01-01'], 'правка платежа сохраняет отметки')
    pg.evaluate("remove('rec','q',true)")
    # дела: желательный срок, крайний срок, перенос и отмена, вопрос через неделю
    pg.evaluate("""()=>{for(const [id,d] of [['soft',{due:'2027-02-08'}],['hard',{due:'2027-02-08',hard:true}],['old',{due:'2027-01-20'}]])put(pc('tasks'),id,{title:'Дело '+id,status:'todo',proj:'',parent:'',note:'',created:1,doneAt:null,...d});tab('proj')}""")
    pg.wait_for_timeout(200)
    row = lambda t: pg.locator('.tr', has_text='Дело ' + t)
    ok(['срок прошёл' in row(t).inner_text() for t in ('soft', 'hard')], [False, True], 'просрочено только с крайним сроком')
    ok('Ещё нужно?' in row('old').inner_text(), True, 'вопрос через неделю')
    row('old').get_by_role('button', name='Ещё нужно', exact=True).click()
    pg.wait_for_timeout(150)
    ok('Ещё нужно?' in row('old').inner_text(), False, 'спрашиваем один раз')
    task = "S.tasks.find(t=>t.id==='soft').due"
    row('soft').get_by_role('button', name='Завтра', exact=True).click()
    pg.wait_for_timeout(150)
    ok(pg.evaluate(task), '2027-02-11', 'перенос на завтра')
    pg.locator('.toast button').click()
    pg.wait_for_timeout(150)
    ok(pg.evaluate(task), '2027-02-08', 'отмена переноса')
    row('soft').get_by_role('button', name='Без срока', exact=True).click()
    pg.wait_for_timeout(150)
    ok(pg.evaluate(task), '', 'дело без срока')
    # экран после перерыва
    for seen, want in [('2027-02-09', None), ('2027-02-08', None), ('2027-02-07', 2), ('2027-01-31', 9)]:
        ok(pg.evaluate(f"(()=>{{localStorage.setItem('kira_seen','{seen}');R.stack=[];seenOk=false;seenChk();const c=R.stack[0];return c?c.gap:null}})()"), want, 'перерыв с ' + seen)
    pg.evaluate("render()")
    pg.screenshot(path=str(OUT / 'due-back.png'), full_page=True)
    ok('Вас не было 9 дней' in pg.inner_text('#app'), True, 'экран после перерыва')
    pg.get_by_role('button', name='Остальное оставить на сегодня').click()
    ok(pg.evaluate("[R.tab,R.stack.length]"), ['day', 0], 'возврат к сегодня')
    pg.evaluate("(()=>{document.querySelectorAll('.toast').forEach(x=>x.remove());R.tab='money';R.stack=[]})()")
    pg.evaluate("s=>{[S.rec,S.one,S.ops,S.tasks]=JSON.parse(s)}", keep)
    return fails

def money_checks(b):
    """Подсчёты на выдуманных числах. Дата зафиксирована: 10 февраля 2027."""
    fails = 0
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.set_fixed_time('2027-02-10T12:00:00')
    url = (OUT / 'index.html').as_uri()

    def ok(got, want, name):
        nonlocal fails
        if got != want:
            fails += 1
            print('НЕ ПРОШЛО', name, '| вышло', got, '| нужно', want)

    pg.goto(url)
    pg.wait_for_timeout(400)
    pg.evaluate("""()=>{const op=(type,cat,amount,date,x={})=>({id:'o'+Math.random(),type,cat,amount,date,who:'',createdAt:1,...x});
      S.set.accounts=[{id:'a1',name:'А',balance:100000,at:5,date:'2027-02-01'}];S.set.cats.save=[{id:'dep',name:'Первые'},{id:'s2',name:'Вторые'}];
      S.ops=[op('inc','zp',300000,'2027-02-05'),op('exp','prod',20000,'2027-02-06'),op('inc','vozvrat',5000,'2027-02-07'),op('save','s2',40000,'2027-02-08'),
        op('inc','izdep',15000,'2027-02-09',{from:'s2'}),op('exp','prod',999,'2027-01-20')];
      S.rec=[{id:'r1',name:'Аренда',cat:'dom',amount:50000,day:31,from:'2027-02-01',to:''},{id:'r2',name:'Курс',cat:'other',amount:7000,day:20,from:'2027-02-15',to:'',since:'2027-01-01'},
        {id:'r3',name:'Старое',cat:'other',amount:1,day:20,from:'',to:'2027-01-31',since:'2027-01-25'},{id:'r4',name:'Сеансы',cat:'other',amount:9000,each:3000,days:[5,15,31],day:5,from:'2027-02-01',to:''},
        {id:'r5',name:'Убрано',cat:'other',amount:1,day:12,from:'2027-02-01',to:'',skip:['2027-02-12']}];
      S.one=[{id:'n1',name:'Просрочено',cat:'other',amount:2000,month:'2027-02',day:'3'}];S.pinc=[]}""")
    ok(pg.evaluate("(()=>{const c=calc('2027-02');return [c.inc,c.back,c.exp,c.save]})()"), [300000, 20000, 20000, 40000], 'возврат и снятие не доход')
    ok(pg.evaluate("accBal(S.set.accounts[0]).b"), 100000 + 300000 - 20000 + 5000 - 40000 + 15000, 'остаток счёта')
    ok(pg.evaluate("savedNow()"), {'s2|': 25000}, 'снятие из выбранных накоплений')
    ok(pg.evaluate("timeline(calc('2027-02')).map(e=>[e.name,e.d,e.amt])"),
       [['Аренда', 28, -50000], ['Курс', 20, -7000], ['Сеансы', 10, -3000], ['Сеансы', 15, -3000], ['Сеансы', 28, -3000], ['Просрочено', 10, -2000]], 'платежи февраля, 31-е число')
    ok(pg.evaluate("(()=>{const c=calc('2027-02');return [c.parts.dom.rec,c.parts.other.rec]})()"), [50000, 16000], 'план на месяц учитывает платёж с середины месяца')
    ok(pg.evaluate("freeNow(calc('2027-02'),moneyNow(calc('2027-02')).cash).free"), 360000 - 68000, 'можно потратить')
    pg.evaluate("R.tab='money';mgo('cal')")
    ok('с 3 февр.' in pg.inner_text('#app'), True, 'неоплаченный платёж виден в календаре')
    fails += due_checks(pg)
    # правка записей не теряет поля
    pg.evaluate("openOp(S.ops.find(o=>o.from==='s2'))")
    pg.locator('.sheet').get_by_role('button', name='Сохранить', exact=True).click()
    pg.wait_for_timeout(100)
    saved = "JSON.parse(localStorage.kira_test)"
    ok(pg.evaluate(f"{saved}.some(x=>x.c==='ops'&&x.d.cat==='izdep'&&x.d.from==='s2')"), True, 'снятие помнит, с каких накоплений')
    pg.evaluate("openRec({id:'r5',name:'Убрано',cat:'other',amount:1,day:12,from:'',to:'',skip:['2027-02-12']})")
    pg.evaluate("S.rec=[{id:'r5'}]")
    pg.locator('.sheet').get_by_role('button', name='Сохранить', exact=True).click()
    pg.wait_for_timeout(100)
    ok(pg.evaluate(f"({saved}.find(x=>x.p==='rec/r5')||{{d:{{}}}}).d.skip"), ['2027-02-12'], 'убранная дата платежа не возвращается')
    # сон с вечера 9-го до утра 10-го виден по часам 10-го
    pg.evaluate("S.time=[{id:'t',title:'Сон',cat:'rest',date:'2027-02-09',start:'23:00',end:'07:00'}];openDayTL('2027-02-10')")
    ok(pg.locator('.tlf').count(), 1, 'сон на шкале дня')
    pg.evaluate("document.querySelector('.ov').remove();S.time[0].date='2027-02-10';openDayTL('2027-02-10')")
    top = pg.evaluate("parseFloat(document.querySelector('.tlf').style.top)")
    ok(top > 1000, True, 'сон начинается вечером своего дня')
    ok(pg.evaluate("[1,2,5,11,21,22,112].map(n=>plur(n,'а','б','в')).join('')"), 'абвваб' + 'в', 'окончания чисел')
    # новый пользователь: первая настройка
    pg.evaluate("localStorage.setItem('kira_test','[]')")
    pg.reload()
    pg.wait_for_timeout(300)
    pg.locator('.setup input').nth(1).fill('Аня')
    pg.get_by_role('button', name='Начать').click()
    pg.wait_for_timeout(300)
    ok(pg.evaluate("[S.set.cats.inc.some(x=>x.id==='izdep'),S.set.cats.inc.some(x=>x.id==='vozvrat'),S.set.cats.save[0].id]"), [True, True, 'dep'], 'статьи нового пользователя')
    for t in TABS:
        pg.evaluate(f"R.stack=[];R.mt='overview';tab('{t.split('-')[0]}')")
        pg.wait_for_timeout(60)
        pg.screenshot(path=str(OUT / f'new-{t}.png'), full_page=True)
    # наступил новый день: открытая страница перечитывается
    pg.clock.set_fixed_time('2027-02-11T08:00:00')
    with pg.expect_navigation(timeout=4000):
        pg.evaluate("setTimeout(dayChk,0)")
    pg.wait_for_timeout(200)
    ok(pg.evaluate('TODAY'), '2027-02-11', 'смена дня')
    if errs:
        fails += 1
        print('ОШИБКА деньги', errs[0][:300])
    ctx.close()
    print('подсчёты: не прошло', fails)
    return fails

def main():
    bad = 0
    one = next((x[6:] for x in sys.argv if x.startswith('--tab=')), None)  # нажать кнопки одного экрана, внутренний режим --click
    for f in [] if one else [ROOT / 'shim.js', ROOT / 'sw.js', *sorted((ROOT / 'js').glob('*.js'))]:
        r = subprocess.run(['node', '--check', str(f)], capture_output=True, text=True)
        if r.returncode:
            bad += 1
            print('СИНТАКСИС', f.name, r.stderr[:400])
    if bad:
        sys.exit(1)
    if not one:
        build()
    url = (OUT / 'index.html').as_uri()
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844})
        ctx.route(re.compile(r'^https?://'), lambda r: r.abort())  # тест не выходит в сеть
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.dismiss())

        def go(tab, theme='dark', case=''):
            pg.goto('about:blank')
            pg.goto(url)
            pg.evaluate("t=>{localStorage.clear();localStorage.setItem('kira_theme',t[0]);localStorage.setItem('kira_case',t[1])}", [theme, case])
            pg.goto('about:blank')
            pg.goto(f'{url}#{tab}')
            pg.wait_for_function("document.querySelector('#app')&&document.querySelector('#app').children.length>0", timeout=8000)
            pg.wait_for_timeout(250)

        def flush(where):
            nonlocal bad
            if errs:
                bad += 1
                print('ОШИБКА', where, errs[0][:300])
                errs.clear()

        if one:
            def open_():
                go('health' if one in PLAN else one)
                if one in PLAN:
                    pg.evaluate(f'push({PLAN[one]})')
            clicked = missed = 0
            open_()
            for i in range(pg.locator('#app button, header button').count()):
                open_()
                try:
                    pg.locator('#app button, header button').nth(i).click(timeout=1500)
                except Exception:
                    missed += 1
                    continue
                clicked += 1
                pg.wait_for_timeout(200)
                flush(f'{one}, кнопка {i}')
            print(f'{one}: нажато кнопок {clicked}, не нажались {missed}')
            b.close()
            sys.exit(1 if bad else 0)

        for theme in ('dark', 'light'):
            for tab in TABS:
                go(tab, theme)
                pg.screenshot(path=str(OUT / f'{theme}-{tab}.png'), full_page=True)
                flush(f'{theme} {tab}')
        print('вкладки открыты:', len(TABS) * 2)
        bad += plan_checks(pg, go, flush)
        bad += money_checks(b)

        b.close()
    if '--click' in sys.argv:  # экраны независимы, проверяем одновременно
        def run(t):
            r = subprocess.run([sys.executable, __file__, '--tab=' + t], capture_output=True, text=True)
            print((r.stdout + r.stderr[-600:]).strip(), flush=True)
            return r.returncode
        with ThreadPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
            bad += sum(1 for c in ex.map(run, TABS + list(PLAN)) if c)
    print('ошибок:', bad)
    sys.exit(1 if bad else 0)

main()
