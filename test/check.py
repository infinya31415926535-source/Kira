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
    """План: показ, пустое состояние, настройка с нуля, перенос старого плана."""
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

    # перенос старого плана
    go('health', case='legacy')
    pg.wait_for_timeout(300)
    now = get()
    pl = now.pop('plan', None)
    ok(pl == pg.evaluate('JSON.parse(JSON.stringify(OLDPLAN))'), 'перенос записал план целиком')
    ok(now == pg.evaluate("()=>window.__DEMO().find(x=>x.p==='app/settings').d"), 'перенос не тронул остальные настройки')
    ok(pg.evaluate('planWho()') == 'rajan' and 'Плана пока нет' not in pg.inner_text('#app'), 'перенесённый план показан')
    for name, js in (('train', "{v:'plan',k:'train'}"), ('food', "{v:'plan',k:'food'}")):
        pg.evaluate(f'R.stack=[];push({js})'); shot(f'legacy-{name}')
    pg.evaluate("savePlan(p=>{p.food.rajan.kcal=1})"); pg.wait_for_timeout(100)
    pg.reload(); pg.wait_for_timeout(500)
    ok(get('.plan.food.rajan.kcal') == 1, 'повторного переноса нет')
    # нет сети при запуске: ничего не пишем, переносим, когда она появится
    go('health', case='offline')
    pg.wait_for_timeout(200)
    ok(get('.plan') is None, 'без сети перенос не пишет')
    pg.evaluate("window.__online=true;dispatchEvent(new Event('online'))"); pg.wait_for_timeout(1900)
    ok(get('.plan') is not None, 'перенос после появления сети')
    flush('перенос')
    print('план и перенос: не прошло', fails)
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
