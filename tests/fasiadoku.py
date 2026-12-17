"""Run with python -m http.server 8123 serving the repo root."""
from playwright.sync_api import sync_playwright
from urllib.parse import unquote

row = dict(coins=7,challenge_state={'stats':{'hulkdoku':{'levels':11}}})
def api(route):
    req=route.request
    if req.method=='PATCH':
        assert 'coins=eq.'+str(row['coins']) in unquote(req.url)
        row.update(req.post_data_json)
    route.fulfill(json=[row])

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(has_touch=True)
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*.supabase.co/**',api)
    p.route('https://**/*',lambda route: route.fallback() if 'supabase.co' in route.request.url else route.abort())
    js=p.evaluate
    p.goto('http://127.0.0.1:8123/index.html')
    print(errors)
    js("""currentProfile={role:'student',id:'test'};document.querySelector('#openFasiaDoku').click()""")
    p.wait_for_url('**/fasiadoku/index.html*')
    p.click('#play')
    assert p.locator('#modes :disabled').count()==2
    for w,h in [(360,740),(768,1024),(1366,768),(740,360)]:
        p.set_viewport_size(dict(width=w,height=h))
        for i in range(3):
            js('menu()')
            assert js('document.body.scrollWidth<=innerWidth'),w
            js(f'temple={i};book(0)')
            assert js('document.body.scrollWidth<=innerWidth')
            js(f'play({100*i+1})')
            assert js('document.body.scrollWidth<=innerWidth'),(w,i)
    p.set_viewport_size(dict(width=390,height=844))
    js('menu()')
    p.tap('#modes button')
    p.tap('#more')
    assert p.locator('#pages button:disabled').count()==10
    p.tap('#prev')
    p.tap('.available')
    p.tap('.cell:enabled')
    p.tap('#palette button')
    p.reload()
    p.click('#play')
    p.click('#modes button')
    p.click('.available')
    assert js('values.includes(1)&&values[p.board.indexOf(0)]===1')
    p.click('.cell:enabled')
    p.click('#erase')
    assert js('values[p.board.indexOf(0)]===0')
    for level in range(1,301):
        assert js('level')==level
        js('values=p.solution.slice();$("check").click();$("check").click()')
        p.wait_for_function(f'$("status").textContent.includes(" {level+7} ·")')
        assert row['coins']==7+level
        if level%100==0:
            p.click('#continue')
            assert p.locator('#modes button:enabled').count()==min(3,level//100+1)
            if level<300:
                p.locator('#modes button').nth(level//100).click()
                p.click('.available')
        elif level%10==0:
            js('$("exit").click();$("temples").click()')
            p.locator('#modes button').nth(level//100).click()
            p.click('.available')
        else:
            js('$("next").click()')
    p.reload()
    p.click('#play')
    p.click('#modes button')
    p.click('.done')
    js('values=p.solution.slice();$("check").click()')
    js('sync()')
    assert row['coins']==307 and row['challenge_state']['stats']['hulkdoku']['levels']==11
    assert not errors,errors
    print('Fàsia Doku OK')
