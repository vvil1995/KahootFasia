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
    click('atlas')
    assert p.locator('.avatar').count()==1
    click('region:0')
    click('trip:mad')
    click('arrive:mad')
    click('start:mad')
    p.wait_for_selector('#response')
    # Drive the actual UI using the generated question as the test oracle.
    js("""async()=>{const {stops}=await import('./missions.js');window.routes=stops;window.store=await import('./progress.js')}""")
    click('passport')
    click('world')
    click('atlas')
    click('bag')
    click('bag:polar')
    click('equip:polar')
    p.wait_for_function("store.state.bag==='polar'")
    p.reload()
    click('world')
    click('atlas')
    assert p.locator('img[src*="maletes/polar"]').count()==1
    js("""async()=>{const {stops}=await import('./missions.js');window.routes=stops;window.store=await import('./progress.js')}""")
    js("""async()=>{
      const {stars,accepts,complete,unlocked}=await import('./engine.js')
      const {bank,generate,choices}=await import('./questions.js')
      if([stars(7,0),stars(8,0),stars(9,0),stars(10,1),stars(10,0)].join()!=='0,1,2,2,3')throw Error('stars')
      if(!accepts('Paris','París')||!accepts('Barcelna','Barcelona')||accepts('Paris','Roma'))throw Error('text')
      for(const t of routes){
        for(const q of bank(t))for(const d of [0,1,2]){
          const opts=choices(q,d)
          if(!opts.includes(q.answer)||opts.length!==(d?4:2))throw Error(q.key)
        }
        if(generate([t]).length!==10)throw Error('deck')
      }
    }""")
    assert not errors,errors
    js("""async()=>{
      const ui=await import('./ui.js')
      for(const id of ['flag','spain','countries','capital','photo']){
        await ui.act('quick',id)
        for(let i=0;i<5;i++){
          const {opts,q}=ui.round
          if(opts.length!==2||!['flag','map','write','photo'].includes(q.mode))throw Error(id)
          if(q.mode==='map')await ui.act('loc',q.t.id)
          else await ui.act('answer',opts.indexOf(q.answer))
          await ui.act('next')
        }
        if(ui.round.right!==5||store.person.coins!==50)throw Error('practice')
      }
      const run=async(t,n,help=false)=>{
        await ui.act('arrive',t.id)
        await ui.act('start',t.id)
        if(help)await ui.act('hint')
        for(let i=0;i<24;i++){
          const r=ui.round,q=r.q
          if(!document.querySelector('#response'))break
          const correct=i<n||i>=10
          if(correct&&q.mode==='pair'){
            r.pairs.forEach((v,j)=>document.querySelector('#Parella'+j).value=r.opts.indexOf(v.name))
            await ui.act('pairs')
          }else if(correct&&['drag','map'].includes(q.mode))await ui.act('loc',q.t.id)
          else await ui.act('answer',r.opts.findIndex(x=>(x===q.answer)===correct))
          if(!document.querySelector('.feedback'))throw Error('answer '+q.key)
          await ui.act('next')
        }
        if(rating(t)!==n)throw Error('score '+t.name+' '+rating(t))
      }
      const rating=t=>store.state.best[t.id]?.score
      await run(routes[0],7)
      if(store.state.best.mad.stars||store.person.coins!==50)throw Error('review')
      await run(routes[0],8)
      await run(routes[0],10,true)
      if(store.state.best.mad.stars!==2)throw Error('hints')
      for(const t of routes)await run(t,10)
      if(store.person.coins!==64)throw Error('coins')
      await ui.act('daily')
      const country=routes.filter(t=>t.r===2)[Math.floor(Date.now()/86400000)%6]
      await ui.act('guess',country.id)
      await ui.act('guess',country.id)
      if(store.state.solved!==1)throw Error('daily')
    }""")
    assert row['coins']==64 and row['challenge_state']['stats']['fasiadoku']['levels']==27
    assert row['challenge_state']['stats']['travel']['master']==14
    p.reload()
    click('world')
    click('passport')
    assert p.locator('.stamps img:not(.locked)').count()==3
    for w,h in [(360,740),(768,1024),(1366,768),(844,390)]:
        p.set_viewport_size(dict(width=w,height=h))
        js("""async()=>{const {act}=await import('./ui.js')
          for(const [a,id] of [['world'],['bag'],['passport'],['region','2'],['sheet','gr'],['modes'],['daily'],['where'],['rank']]){
            await act(a,id)
            if(document.body.scrollWidth>innerWidth)throw Error('width '+a)
          }
        }""")
    assert not errors,errors
    print('Travel integration OK')
