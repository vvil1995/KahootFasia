"""Run with python -m http.server 8123. No live profile writes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import unquote
row=dict(id='test',role='student',coins=50,display_name='Prova',equipped_skin='gos_0',
         challenge_state={'stats':{'fasiadoku':{'levels':27}}},owned_skins=['gos_0'])
def api(route):
    req=route.request
    if req.method=='PATCH':
        patch=req.post_data_json
        if 'coins' in patch:
            assert patch['coins']==row['coins']+1
            assert 'coins=eq.'+str(row['coins']) in unquote(req.url)
        row.update(patch)
    if 'master:challenge' in unquote(req.url):
        return route.fulfill(json=[{'display_name':'Prova','master':14}])
    route.fulfill(json=[row])

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    p.set_default_timeout(4000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.route('https://**',lambda route:route.abort())
    p.route('**/*.supabase.co/**',api)
    p.route("**/fasiatravel/ui.js",lambda r:r.fulfill(content_type="text/javascript",body=Path('games/fasiatravel/ui.js').read_text()+"\nexport {act,round}"))
    p.goto('http://127.0.0.1:8123/')
    js=p.evaluate
    js("currentProfile={role:'student',id:'test',equipped_skin:'gos_0'}")
    js('syncProfileExclusives()')
    js('syncProfileExclusives()')
    assert sum(i['kind']=='travelNews' for i in row['challenge_state']['pending'])==1
    js("document.querySelector('#openTravel').click()")
    p.wait_for_url('**/fasiatravel/index.html')
    def click(action):
        p.locator('button[data-act="'+action+'"]').first.tap()
    click('world')
    files=[str(x.relative_to('games/fasiatravel')) for x in Path('games/fasiatravel/assets').glob('*/*.webp')]
    assert len(files)==38
    js('a=>Promise.all(a.map(src=>{let i=new Image;i.src=src;return i.decode()}))',files)
    js("""async()=>{window.ui=await import('./ui.js');window.a=await import('./academy.js')
      const flags=a.countries.map(id=>a.items[id].flag)
      const pics=Object.values(a.items).filter(x=>x.file).map(x=>x.file+'.webp')
      for(const path of [...flags.map(x=>x+'.svg'),...pics]){
       const img=new Image;img.src='geo/'+path;await img.decode()
      }
    }""")
    click('game:build')
    click('section:build-europa')
    click('start:build-europa-0')
    cdp=p.context.new_cdp_session(p)
    for touch in (False,True):
        p.wait_for_timeout(350)
        x,y,u,v=js("""()=>{
        const r=document.querySelector('#piece').getBoundingClientRect()
        const [x,y,a,b]=ui.round.t.box
        const pt=new DOMPoint((x+a)/2,(y+b)/2).matrixTransform(document.querySelector('.terrain').getScreenCTM())
        return [r.x+r.width/2,r.y+r.height/2,pt.x,pt.y]
        }""")
        if touch:
            for typ,pts in [('touchStart',[dict(x=x,y=y)]),('touchMove',[dict(x=u,y=v)]),('touchEnd',[])]:
                cdp.send('Input.dispatchTouchEvent',dict(type=typ,touchPoints=pts))
        else:
            p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+55,y);p.mouse.up()
            p.mouse.move(x,y);p.mouse.down();p.mouse.move(u,v,steps=6);p.mouse.up()
        p.wait_for_selector('.feedback')
        click('next')
    assert js('ui.round.right===1 && ui.round.index===2')
    p.reload()
    for action in ['world','game:build','section:build-europa','start:build-europa-0']:
        click(action)
    js("""async()=>{
      const ui=await import('./ui.js')
      if(ui.round.index!==2||ui.round.right!==1)throw Error('resume')
      const {act}=ui
      await act('game','flags');await act('section','flags-oceania')
      for(let j=0;j<2;j++){
        await act('start','flags-oceania-0')
        for(let i=0;i<7;i++){
          const {q}=ui.round
          await act('answer',q.options.indexOf(q.answer))
          await act('next')
        }
      }
      await act('bag')
      await act('equip','polar')
      await act('passport')
      const {catalog}=await import('./academy.js')
      for(const x of catalog){
        await act('game',x.game);await act('section',x.id);await act('toggle');await act('start',x.levels[0].id)
        if(!document.querySelector('#response'))throw Error(x.id)
      }
    }""")
    assert row['coins']==51 and row['challenge_state']['stats']['fasiadoku']['levels']==27
    assert row['challenge_state']['travel']['bag']=='polar'
    assert not errors,errors
    print('Travel 2 OK')
