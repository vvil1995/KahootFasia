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
    <img loading="lazy" src="../assets/fasiarush/gp${gp}_card.webp" alt="${name}">
    <div class="circuitMeta">GP ${gp}<span>15 KM</span></div>
    <div class="prizes"><i style="background:${paint}"></i>50% · ${finish}<br>100% · ${title}</div></div>`)
  ASSETS['gp'+gp+'Bg']='../assets/fasiarush/gp'+gp+'Bg.webp'
 }
}
function preloadCircuit(){
 const s=activeStage()
 const ids=gameMode==='extreme'?[1,2,3,4,5]:[currentCircuit]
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
// The source renders use red enamel and blue trim. Transfer chroma to the
// selected paints while preserving white reflections, dark shading and alpha.
// Tail light exclusions in the original 512 px sprite coordinate system.
const lamps={
 rally:[231,267,59,135],
 ion:[220,265,54,208],
 dune:[270,301,46,113],
 luna:[202,266,77,165],
 crown:[270,322,55,199]
}
const spriteCache=new Map()
function stageCar(id,p,a){
 const key=id+p+a
 if(spriteCache.has(key))return spriteCache.get(key)
 const img=imgs[id]
 const canvas=document.createElement('canvas')
 canvas.width=img.width
 canvas.height=img.height
 const g=canvas.getContext('2d')
 g.drawImage(img,0,0)
 const pixels=g.getImageData(0,0,img.width,img.height)
 const data=pixels.data
 const body=hexRgb(p),trim=hexRgb(a)
 const [top,bottom,left,right]=lamps[id]
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue
  const x=Math.abs((i/4)%img.width-256),y=Math.floor(i/4/img.width)
  const r=data[i],green=data[i+1],b=data[i+2]
  const red=r>green&&r>b
  if(red && ((y>top&&y<bottom&&x>left&&x<right)||
    (x<46&&y>bottom)||(green-b>32)))continue
  const paint=red?body:trim
  const strength=red?r-Math.max(green,b):b-Math.max(green,r)
  if(strength<=12)continue
  const weight=Math.min(1,(strength-12)/32)
  const shine=Math.min(r,green,b)
  const shade=Math.max(r,b)-shine
  for(let k=0;k<3;k++){
   const value=shine+shade*(.06+.94*paint[k]/255)
   data[i+k]=lerp(data[i+k],value,weight)
  }
 }
 g.putImageData(pixels,0,0)
 if(spriteCache.size>=16)spriteCache.delete(spriteCache.keys().next().value)
 spriteCache.set(key,canvas)
 return canvas
}

// Curvature fades out before the collision zone so lateral physics stay unchanged.
function centerAt(z){
 const s=activeStage()
 if(!s||z>=.78)return W/2
 const distance=[430,650,300,510,350][s.gp-6]
 return W*(.5+.032*Math.sin(score/distance)*Math.sin(Math.PI*z/.78)**2)
}
function stageRoad(s){
 const g=ctx
 const tone=['#424942','#22284c','#66493c','#232144','#333459'][s.gp-6]
 g.beginPath()
 for(const side of [-1,1])for(let i=0;i<=40;i++){
  const z=side===1?1-i/40:i/40
  g.lineTo(centerAt(z)+side*roadHalfWidth(z),roadY(z))
 }
 if(s.gp!==10)g.lineTo(W/2,H*.31)
 g.closePath()
 g.fillStyle=fade(g,H*.36,H*.68,tone+"bb",tone+"bb",tone+"cc",tone+"df")
 g.fill()
 roadDetails(s)
 for(const lane of [-.29,.29])for(let j=0;j<9;j++){
  const z=(j+score/20%1)/9,q=z+.032
  const x=centerAt(z)+lane*roadHalfWidth(z),y=centerAt(q)+lane*roadHalfWidth(q)
  const w=roadHalfWidth(z)*.019
  polygon(g,'#ffffed',x-w,roadY(z),x+w,roadY(z),y+w,roadY(q),y-w,roadY(q))
 }
}
// Keep the horizon anchored near the lane origins. On tall screens give the
// spectators a widescreen viewport and extend just sky and foreground.
function drawPanorama(g,bg,s){
 const portrait=clamp((1.55-W/H)/1.1,0,1)
 const w=W*(1+.53*portrait),x=(W-w)/2
 const horizon=[.30,.32,.26,.30,.425][s.gp-6]
 const h=H*(1-.46*portrait)
 const y=Math.max(0,H*(s.gp===10?.35:.31)-h*horizon)
 const split=.69
 const cut=bg.height*split
 const bottom=y+h*split
 if(y>0){
  g.fillStyle=s.sky
  g.fillRect(0,0,W,y+1)
 }
 g.drawImage(bg,0,0,bg.width,cut,x,y,w,h*split+1)
 g.drawImage(bg,0,cut,bg.width,bg.height-cut,x,bottom,w,H-bottom)
 if(y>0){
  const depth=h*.13
  g.fillStyle=fade(g,y,depth,s.sky,s.sky+'00')
  g.fillRect(0,y-1,W,depth+1)
 }
}
function scenery(s){
 const t=score/s.target,n=s.gp,g=ctx
 const bg=imgs['gp'+n+'Bg']
 if(bg)drawPanorama(g,bg,s)
 else {g.fillStyle=s.sky;g.fillRect(0,0,W,H)}
 if(n===10){
  g.save()
  g.globalAlpha=.68*clamp((t-.38)*2,0,1)
  g.fillStyle=fade(g,0,H,'#0e094bd9','#4f1f7466','#081740aa')
  g.fillRect(0,0,W,H)
  g.restore()
 }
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
 }
 // A pair of visiting Fasia mascots cheer alongside the illustrated crowd.
 if(!tunnel){
  const phase=score/620
  const z=phase%1
  const size=Math.min(W*.135,H*.21)*z
  for(const side of [-1,1]){
   const fan=imgs[s.fans[(Math.floor(phase)+(side+1)/2)%s.fans.length]]
   if(!fan)continue
   const x=centerAt(z)+side*(roadHalfWidth(z)+size*.72)
   g.drawImage(fan,x-size/2,roadY(z)-size*(1+.05*Math.sin(score/9)),size,size)
  }
 }
 if(n===9||n===10&&t>.53){
  g.save();g.globalAlpha=n===9?1:clamp((t-.53)*3,0,1)
  g.fillStyle=fade(g,H*.36,H*.3,'#11084200','#11084244');g.fillRect(0,H*.36,W,H*.64);g.restore()
 }
}
function roadDetails(s){
 const g=ctx,n=s.gp,t=score/s.target
 if(n===6&&t%.35<.1){
  for(let i=0;i<30;i++){
   const z=(i+score/20%1)/30,b=roadHalfWidth(z),y=roadY(z)
   g.fillStyle=i%2?'#855339bb':'#996447bb';g.fillRect(centerAt(z)-b,y,b*2,roadY(z+1/30)-y-1)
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
   const a=roadY(z),b=roadY(q),h=1+z*H*.014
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
