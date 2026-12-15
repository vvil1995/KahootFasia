"""Run from repository root with Python Playwright, Chromium and a local HTTP server on port 8123."""
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:8123/games/fasia_rush.html?profile='
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width': 390, 'height': 844})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.set_default_timeout(5000)
    js = p.evaluate
    p.add_init_script('let seed=12345; Math.random=()=>((seed=seed*16807%2147483647)/2147483647)')

    def visit(profile):
        p.goto(url + profile)
        p.wait_for_function('ready')

    visit('fresh')
    assert js("""stages.every(({id})=>{
      const render=(p,a)=>stageCar(id,p,a).getContext('2d').getImageData(0,0,512,416).data
      const base=render('#ffffff','#ffffff')
      const body=render('#111827','#ffffff')
      const trim=render('#ffffff','#111827')
      let main=0,accent=0
      for(let i=0;i<base.length;i+=4){
        if(!base[i+3])continue
        if(base[i]-body[i]>45)main++
        if(base[i]-trim[i]>45)accent++
      }
      return main>500 && accent>500
    })""")
    js("showCircuitSelect();selectCircuit(6);selectModel('crown')")
    assert js("currentCircuit===1 && selectedModel==='classic'")
    js("localStorage.setItem('fr_completed_gp','5')")
    visit('legacy')
    assert js('completedGP===5 && unlockedCircuit===6')
    js("localStorage.removeItem('fr_completed_gp')")
    for n in range(1, 6):
        js(f'showCircuitSelect();selectCircuit({n});resetRace();draw()')
        p.wait_for_function(f'!!imgs.gp{n}Bg')
        js('update(.02);draw()')
    js('showCircuitSelect();openExtremeMode();startExtremeSetup();resetRace();update(.02);draw()')
    assert js("gameMode==='extreme'")
    visit('legacy')
    p.click('#coverPlay')
    p.click('#gpCard6')
    p.click('#modelEpic')
    p.click('#startRace')
    js('togglePause()')
    assert js('running && paused')
    js('paused=false;score=7498;update(.01)')
    assert not js('secondaryUnlocked.rally===true')
    js('update(.033);paused=true')
    visit('legacy')
    assert js('secondaryUnlocked.rally && completedGP===5 && !isModelUnlocked("rally")')

    # Hold a safe lane until the last cone clears. Use the actual movement and collision code.
    for n in range(6, 11):
        js(f'showCircuitSelect();selectCircuit({n});resetRace();running=true')
        p.wait_for_function(f'!!imgs.gp{n}Bg')
        assert js('''()=>{
          for(let i=0;running && i<12000;i++){
            const threats=cars.filter(c=>c.pass?c.z>.79:c.z<1.035)
            const time=c=>c.duration-c.age
            const first=Math.min(...threats.map(time))
            if(first<.84){
              targetLane=[targetLane,0,1,2].find(l=>!threats.some(c=>c.lane===l && time(c)<first+.74))
            }
            update(.032)
          }
          draw()
          return score===15000 && completedGP===currentCircuit && secondaryUnlocked[activeStage().id]
        }'''), n
    visit('legacy')
    p.click('#coverPlay')
    p.click('#gpCard10')
    p.click('#modelcrown')
    p.click('#primaryColors button:nth-child(3)')
    p.click('#accentColors button:last-child')
    for w,h in [(320,568),(844,390),(768,1024),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        assert js('garageScreen.scrollWidth<=garageScreen.clientWidth'), w
    visit('legacy')
    assert js("selectedModel==='crown' && primaryColor===primaryPalette[2] && accentColor==='#ffda75'")
    visit('fresh')
    assert js('completedGP===0 && paintChoices().length===accentPalette.length')
    assert not errors, errors
    print('Rush checks passed')
