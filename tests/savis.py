"""Run against the local server on port 8123. All profile calls use a fixture."""
from playwright.sync_api import sync_playwright

row = dict(id='test',role='student',coins=21,owned_skins=['old'],
           challenge_state={'travelNewsQueued':True,'stats':{'fasiadoku':{'levels':300}},'pending':[{'title':'Primer'}]})

def api(route):
    req=route.request
    if req.method=='PATCH':
        assert set(req.post_data_json)<= {'challenge_state','owned_skins'}
        row.update(req.post_data_json)
    route.fulfill(json=[row])

with sync_playwright() as pw:
    p=pw.chromium.launch(executable_path='/usr/bin/chromium').new_page(viewport={'width':390,'height':844})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('https://**',lambda route:route.abort())
    p.route('**/*.supabase.co/**',api)
    p.goto('http://127.0.0.1:8123/')
    js=p.evaluate
    assert not errors,errors
    assert js("""()=>{
      for(let levels=0;levels<=300;levels++){
        const expected=[33,66,100,133,166,200,233,266,300].filter(x=>x<=levels).length
        const patch=dokuAwards({challenge_state:{stats:{fasiadoku:{levels}}}})
        if(patch.owned_skins.length!==expected||dokuAwards(patch))return false
      }
      return savisDoku.every(s=>findShopSkin(s.asset).exclusiveChallenge&&!isSkinOwned(s.asset))
    }""")
    js("currentProfile={id:'test',role:'student'}")
    for _ in range(2):
        js('syncProfileExclusives()')
    assert len(set(row['owned_skins']))==10,row['owned_skins']
    assert len(row['challenge_state']['pending'])==11
    js("activeChallengeArea='fasiadoku';renderChallenges()")
    assert p.locator('#challengesGrid .done').count()==9
    js("showNextChallengeReward()")
    assert p.inner_text('#challengeRewardTitle')=='Primer'
    js("dismissChallengeReward()")
    js("showNextChallengeReward()")
    assert p.locator('#dokuNewsGallery img').count()==9
    js("Promise.all([...document.querySelectorAll('#dokuNewsGallery img')].map(img=>img.decode()))")
    assert p.inner_text('#challengeRewardTitle')=='ELS 9 SAVIS DEL FÀSIA VERSE!'
    js("dismissChallengeReward()")
    for i in range(9):
        js('showNextChallengeReward()')
        assert js("""async i=>{
          const s=savisDoku[i],c=SHOP_CONFIG.characters.find(x=>x.id===s.family)
          renderCharacterSkins(c)
          const img=document.querySelector('#characterSkinsGrid img[src$="'+s.image+'"]')
          await img.decode()
          await document.querySelector('#challengeRewardImage').decode()
          return isSkinOwned(s.asset)&&img.naturalWidth===512&&document.querySelector('#challengeRewardImage').src===img.src
        }""",i)
        js("dismissChallengeReward()")
    js('syncProfileExclusives()')
    assert not row['challenge_state']['pending']
    assert row['coins']==21
    assert not errors,errors
    print('Savis OK')
