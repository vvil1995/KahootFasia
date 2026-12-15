// GP, circuit, vehicle, garage name, paint, paint name, spectators, sky and terrain
const stages = [
 [6,'Bosc Fasia','rally','Rally Roure','#adff47','Llima','hulk fox','#168fa9','#fff8ae','#30935a'],
 [7,'Fasia City','ion','Ió GT','#ff44ce','Plasma','zebra golden','#161045','#f77fbb','#302860'],
 [8,'Desert Rush','dune','Duna 4×4','#ff9045','Coure','lion elephant','#309dde','#ffe4af','#ed9843'],
 [9,'Crystal Night','luna','Luna XR','#79fffa','Aurora','owl shark','#080829','#654bce','#155099'],
 [10,'Gran Premi Fasia Verse','crown','Corona Astral','#ffda75','Or astral','hulk golden lion fox','#349fff','#fffabc','#149da7']
].map(([gp,name,id,title,paint,finish,fans,sky,haze,ground]) =>
 ({gp,name,id,title,paint,finish,fans:fans.split(' '),sky,haze,ground,target:15000}))
const activeStage=()=>gameMode==='gp' && stages[currentCircuit-6]
function installStages(){
 for(const s of stages){
  const {gp,id,name,title,paint,finish,target}=s
  modelTitles[id]=rewardCars[gp]=title
  carUnlockLevel[id]=secondaryModelCircuit[id]=gp
  secondaryCircuitModel[gp]=id
  circuitConfig[gp]={target,name:'GP '+gp+' · '+name}
  document.querySelector('.models').insertAdjacentHTML('beforeend',
   `<div class="modelCard" id="model${id}" onclick="selectModel('${id}')"><canvas width="480" height="280"></canvas><div class="modelName">${title}</div></div>`)
  document.querySelector('#extremeCard').insertAdjacentHTML('beforebegin',
   `<div class="circuitCard" id="gpCard${gp}" onclick="selectCircuit(${gp})">
    <div class="stageArt" style="background:linear-gradient(155deg,${s.sky},${s.ground})"><canvas width="400" height="225"></canvas><strong>${name}</strong></div>
    <div class="circuitMeta">GP ${gp}<span>15 KM</span></div>
    <div class="prizes"><i style="background:${paint}"></i>50% · ${finish}<br>100% · ${title}</div></div>`)
  const thumb=document.querySelector('#gpCard'+gp+' canvas')
  const g=thumb.getContext('2d')
  landscape(g,s,400,225,.12)
  polygon(g,paint,162,81,238,81,376,225,24,225)
  polygon(g,'#26314b',166,81,234,81,368,225,32,225)
  for(const d of [-1,1])for(let i=0;i<5;i++){
   const x=200+d*(10+i*i*2),y=81+6*i*i
   polygon(g,'white',x-1,y,x+1,y,x+2+d*i,y+i*4,x-2+d*i,y+i*4)
  }
  g.drawImage(stageCar(id,'#3581fa',paint),145,115,110,66)
 }
}
function preloadCircuit(){
 const s=activeStage()
 const ids=gameMode==='extreme'?[1,2,3,4,5]:s?[]:[currentCircuit]
 for(const n of ids){
  const key='gp'+n+'Bg'
  if(!imgs[key])load(key,ASSETS[key]).catch(()=>{})
 }
 if(s)for(const fan of s.fans)if(!imgs[fan])
  load(fan,'../assets/fasiaprisma/character-'+fan+'.webp').catch(()=>{})
}
function paintChoices(){
 return accentPalette.concat(stages.filter(s=>secondaryUnlocked[s.id]).map(s=>s.paint))
}
function garageDetails(model,card,locked){
 const level=carUnlockLevel[model], {primary,accent}=colorsFor(model)
 let label=card.querySelector('.prizes')
 if(!label){label=document.createElement('div');label.className='prizes';card.append(label)}
 label.innerHTML=(locked?'Bloquejat':'Disponible')+' · '+(level?'GP '+level:'Inici')+
  `<br><i style="background:${primary}"></i> + <i style="background:${accent}"></i>`+(isSecondaryUnlocked(model)?'':' 🔒')
 if(level>5){
  card.classList.toggle('active',model===selectedModel)
  if(ready)drawPreview(card.querySelector('canvas'),stageCar(model,primary,accent))
 }
}

// Local coordinates are centred on the rear axle. Keep glass, tyres and lamps separate.
function polygon(g,c,...p){
 g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.closePath();g.fill()
}
function oval(g,c,x,y,w,h=w){
 g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
}
function fade(g,y,h,...colors){
 const f=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
 return f
}
const spriteCache=new Map()
function stageCar(id,p,a){
 const key=id+p+a
 if(spriteCache.has(key))return spriteCache.get(key)
 const c=document.createElement('canvas'),g=c.getContext('2d')
 const dune=id==='dune',rally=id==='rally',royal=id==='crown',jet=id==='luna',gt=id==='ion'
 c.width=480;c.height=dune?340:gt?226:royal?320:288
 g.scale(2,2);g.translate(120,c.height/2-145)
 const ink='#0b1124',steel='#8395ae',gold='#ffd77b'
 const poly=(...v)=>polygon(g,...v),dot=(...v)=>oval(g,...v)
 function box(x,y,w,h,color,r=4){
  g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 const top=dune?-10:gt?43:23
 const enamel=fade(g,top,105,'white',p,p,ink),glass=fade(g,top+6,44,'#99faff','#304869','#10182f')
 dot('#04112388',0,134,115,10)
 function mirror(fn){for(let i=0;i<2;i++){g.save();g.scale(i?1:-1,1);fn();g.restore()}}
 mirror(()=>{
  box(62,top+17,28,44,ink,9)
  box(dune?73:64,77,dune?42:36,62,ink,10)
  for(let j=0;j<6;j++)box(dune?77:69,83+j*9,dune?34:25,4,'#283249')
  poly(steel,28,72,97,107,93,113,35,98)
 })
 const roof=dune?36:rally?54:39,b=dune?64:gt?111:95
 poly(ink,-roof,top,roof,top,b,74,b-6,117,0,132,6-b,117,-b,74)
 poly(enamel,2-roof,top+2,roof-2,top+2,b-2,75,b-9,112,0,126,9-b,112,2-b,75)
 poly(glass,7-roof,top+10,roof-7,top+10,roof+10,67,-roof-10,67)
 poly('#fff4',8-roof,top+11,0,top+11,-18,65,-roof-6,65)
 box(-b*.69,103,b*1.38,20,ink,8)
 box(-22,106,44,12,steel)
 box(-19,108,38,7,'#233249')
 mirror(()=>{
  poly(a,roof,top+6,b-4,75,b-13,102,b-26,74)
  poly('#ffffff88',roof,top+8,b-4,75,b-13,70)
  poly(ink,14,86,b-6,77,b-12,99,23,101)
  g.shadowColor='#ff2244';g.shadowBlur=10
  poly('#ff2546',21,89,b-10,81,b-15,94,27,97)
  poly('#fff2c5',24,90,b-15,83,b-19,87,28,93)
  g.shadowBlur=0
  dot(steel,42,117,9);dot(ink,42,117,6)
  if(rally||gt){
   box(55,56,8,26,ink)
   poly(a,-1,gt?68:47,106,gt?48:44,107,gt?55:56,-1,gt?78:58)
   box(99,gt?42:39,9,23,enamel)
  }
  if(rally)for(let i=0;i<2;i++){dot(ink,11+i*22,23,10);dot('#fffac3',11+i*22,22,7)}
  if(dune){poly(a,32,-6,39,-6,66,79,56,79);box(3,0,29,6,a)}
  if(jet){
   poly(enamel,40,67,103,50,117,84,86,124,57,112)
   poly(a,50,73,102,55,112,81,91,67)
   g.shadowColor=a;g.shadowBlur=15
   dot(ink,82,94,23);dot(a,82,94,18);dot(ink,82,94,13);dot('#fff',82,94,6)
   box(12,75,47,5,a)
  }
  if(royal){
   g.shadowColor=a;g.shadowBlur=16
   poly(a,62,76,97,0,106,79,83,114)
   poly('#fff9',62,76,97,0,86,71)
   dot(ink,73,102,19);dot(a,73,102,15);dot('#fff',73,102,9)
   poly(gold,55,80,113,46,99,73);dot(a,65,21,4)
  }
 })
 if(dune){dot(ink,0,83,38);dot(steel,0,83,25);dot(a,0,83,19);dot(ink,0,83,11)}
 if(jet){
  box(-32,85,64,16,ink)
  for(let i=0;i<3;i++)box(-26,87+i*5,52,2,a)
 }
 if(royal){
  poly(gold,-32,69,0,36,32,69,0,111)
  poly(a,-25,69,0,44,25,69,0,103)
  poly('#fffa',-25,69,0,44,0,79)
  poly('#19256466',0,79,25,69,0,103)
 }
 if(spriteCache.size>48)spriteCache.clear()
 spriteCache.set(key,c);return c
}

function crystal(g,c,h){
 g.save();g.scale(h/100,h/100)
 polygon(g,c,-21,-58,4,-100,24,-51,9,0,-12,0)
 polygon(g,'#fff9',-21,-58,4,-100,-2,-45,-12,0)
 polygon(g,'#10277566',-2,-45,24,-51,9,0,-12,0)
 polygon(g,'#fff',-10,-65,4,-100,0,-68)
 g.restore()
}
function landscape(g,s,w,h,t){
 const n=s.gp,city=n===7,sand=n===8,final=n===10
 const night=n===9?1:final?clamp((t-.53)*3,0,1):0
 const sunset=final?Math.max(0,1-Math.abs(t-.52)*3):0
 const rect=(c,...p)=>{g.fillStyle=c;g.fillRect(...p)}
 g.save();g.scale(w/1000,h/1000)
 rect(fade(g,0,380,s.sky,s.haze),0,0,1000,380)
 g.globalAlpha=sunset;rect(fade(g,0,370,'#702893','#ff705c','#ffd57c'),0,0,1000,380)
 g.globalAlpha=night;rect(fade(g,0,380,'#070e36','#472593','#dc86ff'),0,0,1000,380)
 for(let i=0;i<78;i++)rect('#fff',i*137%1000,i*i*47%301,2+i%3,2)
 g.globalAlpha=1
 g.save();g.translate(675,184+sunset*80);g.scale(h/w,1)
 for(let i=5;i>0;i--)oval(g,'#fff5ce18',0,0,40+i*12)
 oval(g,night?'#edffff':'#fff8c6',0,0,47)
 if(night)oval(g,'#a0baff66',-16,-12,10)
 g.restore()
 rect(fade(g,360,640,s.haze,s.ground,s.ground),0,360,1000,640)
 for(let k=0;k<2;k++){
  g.save();if(k){g.translate(1000,0);g.scale(-1,1)}
  for(let i=0;i<8;i++){
   const x=i*59,y=100+(i*91+k*67)%138+i*12
   if(city){
    rect('#231c54',x,y-50,57,418-y)
    rect('#4c448f',x,y-50,14,418-y)
    rect(i%2?'#ff61d3':'#61fffa',x,y-55,57,5)
    for(let j=y-31;j<360;j+=18)rect('#86daff',x+21,j,28,5)
   }else if(sand){
    polygon(g,i%2?'#cf5932':'#ed8140',x-100,370,x,y,x+51,y,x+99,370)
    polygon(g,'#923c39',x+51,y,x+99,370,x+18,370)
    oval(g,'#ffc966',x,384,164,45)
   }else{
    polygon(g,night?'#362771':'#378598',x-146,368,x,y,x+136,368)
    polygon(g,'#fff7',x,y,x+44,y+47,x+7,y+28,x-35,y+40)
    polygon(g,'#09276055',x,y,x+136,368,x+35,368)
   }
  }
  if(!city&&!sand){
   for(let i=0;i<6;i++)oval(g,night?'#242361':'#116555',i*63,326,76,45+i%3*21)
   rect(fade(g,268,124,'#ddffff','#2ab8ff','#ffffff'),210,268,66,120)
   for(let i=0;i<7;i++)oval(g,'#b4ffff99',205+i*12,390,21,9)
   for(let i=0;i<10;i++)rect('#fff6',i*71%320,407+i*14,52,3)
  }
  if(n===9){
   for(let j=0;j<4;j++){
    g.save();g.translate(290+30*j,358)
    crystal(g,j%2?'#60f4ff':'#ac6bff',100+85*Math.sin(j))
    g.restore()
   }
  }
  if(final){
   for(let i=0;i<4;i++){
    const x=300+i*45,y=206-(i%2)*52+(i===3?60:0)
    rect(fade(g,y,147,'#fff6dd','#9372bf','#443885'),x,y,46,360-y)
    polygon(g,'#68369e',x-9,y,x+23,y-73,x+55,y)
    polygon(g,'#ffb835',x+23,y-73,x+24,y-99,x+63,y-87)
    for(let j=y+15;j<338;j+=34)rect('#fff5a2',x+16,j,12,22)
   }
  }
  g.restore()
 }
 if(final){
  oval(g,'#261755',500,346,40,46)
  oval(g,'#ffb640',500,346,32,38)
 }
 // The approach narrows into the same vanishing point as the playable road.
 polygon(g,'#3b4161',411,364,498,333,502,333,589,364)
 g.restore()
}

function roadside(g,s,i,time){
 const n=s.gp,rect=(c,...p)=>{g.fillStyle=c;g.fillRect(...p)}
 if(i%5===1||(n===10&&i%5===2)){
  const fan=imgs[s.fans[Math.floor(i/5)%s.fans.length]]
  if(fan)g.drawImage(fan,-45,-88+4*Math.sin(time*5+i),90,90)
  rect('#192351',-44,-18,88,20)
  g.fillStyle=s.paint;g.font='900 16px system-ui';g.textAlign='center';g.fillText('FASIA',0,-3)
 }else if(i%5===3){
  rect('#ffedac',-2,-116,4,116)
  polygon(g,s.paint,0,-116,57,-100,0,-80)
  rect('#383477',7,-107,17,5);rect('#383477',7,-107,5,17)
 }else if(n===6){
  rect('#89482b',-12,-137,24,137)
  for(let j=0;j<3;j++){
   oval(g,['#064936','#087147','#67bc39'][j],0,-82-j*41,64-j*8,52)
   oval(g,'#ccff7133',-18,-104-j*41,28,14)
  }
 }else if(n===7){
  rect('#141534',-36,-214,72,214);rect('#544ba2',-36,-214,18,214)
  rect(s.paint,25,-214,6,214)
  for(let j=1;j<10;j++)rect('#60efff',-12,-20*j,25,5)
  rect('#132052',-44,-130,88,44)
  g.fillStyle='#ff80c8';g.font='900 22px system-ui';g.textAlign='center';g.fillText('VERSE',0,-100)
 }else if(n===8){
  if(i%2){
   rect('#11694e',-9,-108,18,108);rect('#188663',-31,-67,60,14)
   rect('#188663',-31,-86,13,28);rect('#188663',17,-94,12,38)
  }else{
   rect('#bb5731',-22,-100,44,100);rect('#ffb454',-30,-110,60,16)
   polygon(g,'#ff9334',-45,0,-24,-42,10,-29,36,0)
  }
 }else{
  oval(g,'#77faff33',0,-50,52,65)
  crystal(g,s.paint,124);g.translate(-26,0);crystal(g,'#ab83ff',75)
 }
}
// Curvature fades out before the collision zone so lateral physics stay unchanged.
function centerAt(z){
 const s=activeStage()
 if(!s||z>=.78)return W/2
 const distance=[430,650,300,510,350][s.gp-6]
 return W*(.5+.09*Math.sin(score/distance)*Math.sin(Math.PI*z/.78)**2)
}
function stageRoad(s){
 const g=ctx
 const tone=['#424942','#22284c','#66493c','#232144','#333459'][s.gp-6]
 g.beginPath()
 for(const side of [-1,1])for(let i=0;i<=40;i++){
  const z=side===1?1-i/40:i/40
  g.lineTo(centerAt(z)+side*roadHalfWidth(z),roadY(z))
 }
 g.closePath()
 g.fillStyle=fade(g,H*.36,H*.68,s.haze,tone,tone,tone,tone)
 g.fill()
 roadDetails(s)
 for(const lane of [-.29,.29])for(let j=0;j<9;j++){
  const z=(j+score/20%1)/9,q=z+.032
  const x=centerAt(z)+lane*roadHalfWidth(z),y=centerAt(q)+lane*roadHalfWidth(q)
  const w=roadHalfWidth(z)*.019
  polygon(g,'#ffffed',x-w,roadY(z),x+w,roadY(z),y+w,roadY(q),y-w,roadY(q))
 }
}
function scenery(s){
 const t=score/s.target,n=s.gp,g=ctx
 landscape(g,s,W,H,t)
 const tunnel=n===7&&t%0.32>.215
 if(tunnel){
  g.fillStyle='#090929bb';g.fillRect(0,0,W,H)
  const roof=H*.28
  polygon(g,fade(g,0,roof,'#080e28','#381358'),0,0,W,0,W*.6,roof,W*.4,roof)
  for(const side of [-1,1]){
   const x=W*(.5+side*.1),end=W*(.5+side*.5)
   polygon(g,'#3fefff',x,roof,end,0,end-side*W*.03,0,x-side*W*.006,roof)
  }
  for(let i=0;i<7;i++){
   const z=((i+score/20%1)/7)**2
   g.fillStyle=i%2?'#fb41cf':'#f9d5ff'
   g.fillRect(W*(.46-z*.18),roof*(1-z),W*(.08+z*.36),1+z*H*.012)
  }
 }
 for(let j=0;j<12;j++){
  const z=1-(j+1-(score/26%1))/12,y=roadY(z),b=roadHalfWidth(z)
  if((tunnel&&j%3===0)||(n===7&&j===10)){
   const h=tunnel?y-H*(.28-z*.32):Math.min(b*.85,H*.32+z*H*.3)
   g.strokeStyle=tunnel?'#533baa':'#19214a';g.lineWidth=b*.1
   g.beginPath();g.moveTo(centerAt(z)-b*1.12,y);g.lineTo(centerAt(z)-b*1.12,y-h);g.lineTo(centerAt(z)+b*1.12,y-h);g.lineTo(centerAt(z)+b*1.12,y);g.stroke()
   g.strokeStyle='#88fffa';g.lineWidth=b*.015;g.stroke()
   continue
  }
  for(const d of [-1,1]){
   const i=(1200+j-Math.floor(score/26)+(d+1)*3)%1200
   g.save();g.translate(centerAt(z)+d*b*1.38,y)
   const scale=Math.min(b*.0057,H*.0019)
   g.scale(scale,scale);roadside(g,s,i,score/60);g.restore()
  }
 }
 if(n===9||n===10&&t>.53){
  g.save();g.globalAlpha=n===9?1:clamp((t-.53)*3,0,1)
  g.fillStyle='#11084244';g.fillRect(0,H*.36,W,H*.64);g.restore()
 }
}
function roadDetails(s){
 const g=ctx,n=s.gp,t=score/s.target
 if(n===6&&t%.35<.1){
  for(let i=0;i<30;i++){
   const z=(i+score/20%1)/30,b=roadHalfWidth(z),y=roadY(z)
   g.fillStyle=i%2?'#855339':'#996447';g.fillRect(centerAt(z)-b,y,b*2,roadY(z+1/30)-y-1)
  }
 }
 if(n===9||n===10&&t>.53){
  g.save();g.globalAlpha=n===9?1:clamp((t-.53)*3,0,1)
  g.fillStyle=fade(g,H*.36,H*.51,'#0c093bc9','#21235b88','#a3eaff22')
  g.save();g.clip();g.fillRect(0,0,W,H);g.restore()
  polygon(g,'#cbfaff26',playerX-W*.08,H*.91,playerX-W*.16,H*.57,playerX+W*.16,H*.57,playerX+W*.08,H*.91);g.restore()
 }
 for(const d of [-1,1]){
  for(let j=0;j<24;j++){
   const z=(j+score/24%1)/24,q=z+1/24,x=centerAt(z)+d*roadHalfWidth(z),u=centerAt(q)+d*roadHalfWidth(q)
   const a=roadY(z),b=roadY(q),h=3+z*H*.04
   polygon(g,j%2?s.paint:'#162543',x,a,x,a-h,u,b-h,u,b)
  }
 }
}

// A wave reserves one or two lanes. All its vehicles cross the player together.
// The next collision window starts after the previous wave has fully cleared.
let wave=0
function advanceTraffic(s,dt){
 const n=s.gp,t=score/s.target
 spawnTimer-=dt
 if(spawnTimer<=0 && s.target-score>400){
  const first=Math.floor(Math.random()*3),other=(first+1+Math.floor(Math.random()*2))%3
  const type=n===10?[6,7,8,9,10][Math.min(4,Math.floor(t*5))]:n
  const pass=(type===9||type===10)&&wave%4===2
  const closed=!pass&&(type===8||type===10)&&wave%3===0
  const merge=(type===7||type===6||type===10)&&wave%3===1
  const double=closed||(!pass&&!merge&&(wave%2===0||type>=9))
  const duration=2.38-(n-6)*.115-t*.32-(wave%3===2?.18:0)
  for(const lane of double?[first,other]:[first]){
   const block=closed&&lane===first
   for(let j=0;j<(block?4:1);j++){
    const c=makeEnemy(lane)
    if(wave%3===2)c.sprite=stageCar(s.id,'#4258d9',s.paint)
    const from=merge?(lane===1?other:1):lane
    Object.assign(c,{from,age:-j*.24,duration,pass,block,cone:j>0,wiggle:0})
    cars.push(c)
   }
  }
  spawnTimer=duration*.46+1.23+(closed?.72:0)+(pass?.3:0)
  wave++
 }
 for(const c of cars){
  c.age+=dt
  const f=c.age/c.duration
  c.z=c.pass?1.32-.42*f:Math.max(0,.02+.88*f)
  const k=clamp((f-.18)/.38,0,1)
  c.offset=(c.from-c.lane)*(1-k*k*(3-2*k))
  if(c.z>.79&&c.z<1.035&&Math.abs(playerX-laneX(c.lane,.93))<W*.108){
   endRace();return
  }
 }
 cars=cars.filter(c=>c.pass?c.z>.04:c.z<1.15)
}
function stageVehicle(c,s){
 if(c.age<0)return
 const g=ctx,z=c.z,b=roadHalfWidth(z),x=laneX(c.lane,z)+c.offset*.58*b,y=roadY(z),w=b*.49
 if(c.pass&&z>1.04){
  const u=laneX(c.lane,.93)
  g.fillStyle='#ffbc23';g.textAlign='center';g.font='900 '+Math.min(W*.06,36)+'px system-ui'
  g.fillText('▲ !',u,H*.72);if(z>1.12)return
 }
 if(c.block){
  g.save();g.translate(x,y);g.scale(w/100,w/100)
  if(c.cone){
   polygon(g,'#ff6300',-23,0,0,-59,23,0)
   polygon(g,'white',-14,-22,14,-22,9,-35,-9,-35)
   g.fillStyle='#172238';g.fillRect(-28,-4,56,7)
  }else{
   g.fillStyle='#162135';g.fillRect(-50,-37,100,42)
   g.fillStyle='#fff';g.fillRect(-50,-35,100,25)
   for(let i=-49;i<42;i+=24)polygon(g,'#ff381f',i,-10,i+12,-10,i+25,-35,i+13,-35)
  }
  g.restore();return
 }
 drawCar(c.sprite,x,y,w)
 if(c.offset){
  g.fillStyle='#ffb91e';g.font='900 '+w*.44+'px system-ui';g.textAlign='center'
  g.fillText(c.offset>0?'◀':'▶',x,y-w*.63)
 }
 if(s.gp>=9)for(const d of [-1,1]){
  oval(g,'#ff365744',x+d*w*.27,y-w*.13,w*.12,w*.08)
  oval(g,'#ff6464',x+d*w*.27,y-w*.13,w*.07,w*.023)
 }
}
function atmosphere(s){
 if(s.gp===8){
  const amount=Math.max(0,Math.sin(score/108)-.5)
  ctx.fillStyle='rgba(255,199,112,'+amount*.48+')';ctx.fillRect(0,0,W,H)
  if(amount)for(let i=0;i<55;i++)
   oval(ctx,'#ffdda880',W*((score*.003+i*.137)%1),H*(.4+i*.079% .5),W*.009,2)
 }
 if(selectedModel==='crown'){
  for(let i=0;i<12;i++){
   const k=(i/12+score/44)%1
   oval(ctx,accentColor,playerX+Math.cos(i*13)*W*.11,H*(.94+.08*k),3*(1-k))
  }
 }
}
function finishGate(y,b,z){
 const g=ctx,h=Math.min(H*.31,b*.77)
 g.save();g.translate(centerAt(z),y)
 for(const d of [-1,1]){
  g.fillStyle='#ffd464';g.fillRect(d*b-b*.04,-h,b*.08,h)
 }
 g.fillStyle='#31196b';g.fillRect(-b*1.1,-h-b*.16,b*2.2,b*.33)
 g.fillStyle='#ffdf74';g.textAlign='center';g.font='1000 '+b*.23+'px system-ui'
 g.fillText('FASIA RUSH',0,-h+b*.08)
 g.restore()
}
