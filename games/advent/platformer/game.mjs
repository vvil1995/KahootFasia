import {PlatformWorld} from "./engine.mjs";
import {worlds} from "./worlds.mjs";

const advent="assets/advent/", art=advent+"day-21/";
const files={
  forest:advent+"day-16/muntanya.webp",village:advent+"day-11/poble.webp",factory:art+"fabrica.webp",
  tree:advent+"day-16/avet.webp",rock:advent+"day-16/roca.webp",log:advent+"day-16/tronc.webp",
  house:advent+"day-11/casa-carmesina.webp",chimney:advent+"day-11/xemeneia.webp",
  enemy:advent+"day-10/conill-grinch.webp",bear:advent+"day-15/grinch.webp",bird:art+"colom.webp",
  cage:art+"gabia.webp",star:advent+"day-3/decoracions/estrella.webp",
  ...Object.fromEntries(["walk","run","jump","fall","cheer","idle"].map(key=>[key,art+key+".webp"])),
  ...Object.fromEntries(["vermell","blau","verd"].map((key,i)=>["gift"+i,advent+"day-11/regal-"+key+".webp"]))
};
export function playAdventure(stage,exit,finish,cast,save){
  stage.innerHTML='<header><button data-back>← Calendari</button><strong>Hulk, salvem el Nadal!</strong><button data-sound>Silencia el so</button><button data-pause disabled>Pausa</button></header><section class="quest-panel"></section><section class="quest-play" hidden><div class="quest-hud"><b></b><span data-lives></span><span data-gifts></span><label>Recorregut <progress max="1"></progress></label></div><canvas width="920" height="510" aria-label="Aventura de plataformes del Hulk"></canvas><p role="status"></p><div class="quest-pad"><button data-key="left" aria-label="Esquerra">←</button><button data-key="right" aria-label="Dreta">→</button><button data-key="jump">↑ Salt</button></div></section>';
  const q=s=>stage.querySelector(s), panel=q(".quest-panel"),play=q(".quest-play"), canvas=q("canvas"),ctx=canvas.getContext("2d");
  const pictures={},abort=new AbortController(), options={signal:abort.signal},touches=new Map(),keys=new Set();
  let world,index=0,mode="intro",frame,last=0,queued=false,camera=0,audio,muted=false,beat=0,nextBeat=0,dead=false;
  function tone(hz,duration=.18,volume=.07,delay=0){
    if(!audio||muted)return;
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
    osc.type="triangle";osc.frequency.value=hz;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.018);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+duration);
  }
  function message(text){q('[role="status"]').textContent=text;}
  function showPanel(title,body,label,action,image){
    panel.hidden=false;play.hidden=true;q("[data-pause]").disabled=true;
    panel.innerHTML=(image?'<img class="quest-cover" alt="" src="'+image+'">':'')+'<h2></h2><p></p><button></button>';
    panel.querySelector("h2").textContent=title;panel.querySelector("p").textContent=body;
    const b=panel.querySelector("button");b.textContent=label;b.onclick=action;b.focus({preventScroll:true});
  }
  function intro(){
    showPanel("Hulk, salvem el Nadal!","L’Os Polar Grinch ha robat els últims regals i ha tancat el Colom Pare Noel en una gàbia. Travessa tres mons amb el Hulk Pare Noel i porta el Colom a casa!","Comença l’aventura",load,art+"portada.webp");
    panel.querySelector("p").insertAdjacentHTML("afterend",'<div class="quest-guide"><b>← →</b> Mou el Hulk <b>↑ / Espai</b> Salta <img src="'+files.gift0+'" alt=""> Recull tots els regals</div>');
  }
  async function load(e){
    e.currentTarget.disabled=true;
    try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}
    try{
      await Promise.all(Object.entries(files).map(async([key,url])=>{if(pictures[key])return;const img=new Image();img.src=url;await img.decode();pictures[key]=img;}));
      if(!dead)start();
    }catch{if(!dead)showPanel("Carrega l’aventura","Una imatge no s’ha pogut carregar.","Torna-ho a provar",load);}
  }
  function start(){
    world=new PlatformWorld(worlds[index],event);nextBeat=0;camera=0;mode="play";last=0;
    panel.hidden=true;play.hidden=false;q("[data-pause]").disabled=false;
    q(".quest-hud b").textContent="Món "+(index+1)+"/3 · "+world.map.name;
    message(["Recull els regals. Salta per passar els buits.","Salta entre les teulades. La plataforma daurada es mou.","Vigila les cintes i arriba fins a la gàbia!"][index]);
    clearControls();hud();frame=requestAnimationFrame(loop);
  }
  function hud(){
    q("[data-lives]").textContent="♥".repeat(world.lives)+"♡".repeat(3-world.lives);
    q("[data-lives]").setAttribute("aria-label",world.lives+" vides");
    q("[data-gifts]").textContent="Regals "+world.gifts.size+"/"+world.map.items.length;

  }
  function event(type){
    if(type==="restart")nextBeat=0;
    if(type==="gift"||type==="hurt"||type==="restart")hud();
    if(type==="jump"){tone(330,.12);return;}
    if(type==="gift"){tone(660);tone(880,.23,.06,.12);message("Regal recuperat!");}
    if(type==="hurt"||type==="restart"){tone(130,.4);message(type==="restart"?"Tornem a començar aquest món.":"Torna-ho a provar des del punt segur.");camera=Math.max(0,world.checkpoint.x-300);}
    if(type==="checkpoint"){tone(524);message("Punt segur activat!");}
    if(type==="missing")message("Encara queden regals. Torna enrere a buscar-los!");
    if(type==="exit"){
      mode="transition";clearControls();[392,494,587,784].forEach((n,i)=>tone(n,.4,.09,i*.13));
      if(index===2){celebrate();return;}
      index++;showPanel("Món superat!","Has recuperat tots els regals. El Hulk continua cap a "+worlds[index].name+".","Continua",start,files[["forest","village","factory"][index]]);
    }
  }
  function celebrate(){
    showPanel("Ho has aconseguit! Has salvat el Nadal!","Gràcies per haver compartit aquesta aventura amb nosaltres.\n\nBones festes, família Fàsia Verse!",save?"Desant el Colom Pare Noel…":"Acaba la pràctica",finish);
    if(save){
      const button=panel.querySelector("button");
      async function claim(){
        button.disabled=true;
        try{
          await save();
          if(dead)return;
          button.textContent="Colom Pare Noel desbloquejat · Calendari";button.onclick=finish;
        }catch{
          button.textContent="Torna a desar el Colom Pare Noel";button.onclick=claim;
        }finally{if(!dead)button.disabled=false;}
      }
      claim();
    }
    panel.classList.add("quest-party");
    panel.insertAdjacentHTML("afterbegin",'<div class="quest-rescue"><img src="'+files.cheer+'" alt="Hulk celebra el rescat"><span class="quest-release"><img src="'+files.bird+'" alt="El Colom surt de la gàbia"><img class="quest-bars" src="'+files.cage+'" alt=""></span><img class="quest-prize" src="assets/avatars/colom_pare_noel.webp" alt="Avatar Colom Pare Noel"></div>');
    const castList=document.createElement("div");castList.className="quest-cast";
    for(const reward of cast){const img=new Image();img.src=reward.image;img.alt=reward.name;img.title=reward.name;castList.append(img);}
    panel.querySelector("button").before(castList);
    for(let i=0;i<38;i++){const flake=document.createElement("i");flake.style.left=(i*37%100)+"%";flake.style.animationDelay=-(i%6)+"s";panel.append(flake);}
    [784,660,587,524,587,660,784,1047].forEach((n,i)=>tone(n,.5,.08,.6+i*.24));
  }
  function draw(key,x,y,w,h,flip=false){
    ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
    ctx.drawImage(pictures[key],-w/2,-h,w,h);ctx.restore();
  }
  function paint(){
    const p=world.player,t=world.time,W=canvas.width,H=canvas.height;
    const bg=pictures[["forest","village","factory"][index]];
    ctx.drawImage(bg,-camera*.08,0,W+world.map.width*.08,H);
    ctx.save();ctx.translate(-camera,0);
    if(index===0)for(let x=50;x<world.map.width;x+=246)draw("tree",x+camera*.38,441,95,160);
    for(const s of world.platforms){
      if(s.x+s.w<camera||s.x>camera+W)continue;
      if(s.kind==="chimney"){draw("chimney",s.x+s.w/2,s.y+35,s.w,35);continue;}
      const bottom=s.kind==="moving"||s.y<400&&index===0?s.y+22:H+40;
      if(index===1&&s.kind!=="moving"){
        ctx.save();ctx.beginPath();ctx.rect(s.x,s.y,s.w,H-s.y);ctx.clip();
        for(let x=s.x;x<s.x+s.w;x+=180)draw("house",x+85,s.y+160,170,165);
        ctx.restore();
      }
      ctx.fillStyle=index===2?"#464957":index===1?"#713e37":"#716156";
      ctx.fillRect(s.x,s.y,s.w,index===1?16:bottom-s.y);
      ctx.fillStyle=s.kind==="moving"?"#ffc55d":s.kind==="belt"?"#edb75c":"#edfaff";ctx.fillRect(s.x,s.y,s.w,7);
      if(s.kind==="belt"){ctx.fillStyle="#2a2540";for(let x=14;x<s.w-10;x+=25)ctx.fillText(s.speed>0?"❯":"❮",s.x+x+(t*22*Math.sign(s.speed))%10,s.y+18);}
    }
    if(index===0){draw("log",380,428,140,41);draw("rock",1190,429,120,44);}

    const cp=world.map.check;
    ctx.fillStyle="#e7c36a";ctx.fillRect(cp.x-2,cp.y-65,4,65);draw("star",cp.x,cp.y-48,36,36);
    world.map.items.forEach((g,i)=>{if(!world.gifts.has(g))draw("gift"+i%3,g.x,g.y+14+Math.sin(t*3+i)*3,38,38);});
    for(const box of world.crates())draw("gift2",box.x,box.y,42,36);
    for(const e of world.enemies())draw("enemy",e.x,e.y,43,41);
    const end=world.map.width-75,floor=world.map.platforms.at(-1).y;
    if(index===2){draw("bear",end-125,floor,100,111);draw("bird",end,floor-3,62,69);draw("cage",end,floor,89,108);}
    else draw("star",end,floor-10,63,63);
    const pose=!p.ground?(p.vy<0?"jump":"fall"):Math.abs(p.vx)>10?(Math.sin(t*14)>0?"walk":"run"):"idle";
    draw(pose,p.x,p.y,67,53,p.dir<0);
    ctx.restore();
    ctx.fillStyle="#ffffffaa";for(let i=0;i<40;i++){const x=(W+i*131-camera*.12+t*9)%W,y=(i*73+t*22)%H;ctx.fillRect(x,y,2,2);}
  }
  function loop(now){
    if(mode!=="play"||dead)return;
    let dt=Math.min(.05,(now-(last||now))/1000);last=now;
    const active=new Set([...keys,...touches.values()]);
    while(dt>0&&mode==="play"){const step=Math.min(dt,1/120);world.step(step,{left:active.has("left"),right:active.has("right"),jump:queued});queued=false;dt-=step;}
    if(mode!=="play")return;
    camera+= (Math.max(0,Math.min(world.map.width-canvas.width,world.player.x-300))-camera)*.12;
    if(world.time>=nextBeat){tone([262,330,392,330,294,349,440,349][beat++%8],.46,.025);nextBeat=world.time+.55;}
    q("progress").value=world.player.x/(world.map.width-110);
    paint();frame=requestAnimationFrame(loop);
  }
  function clearControls(){keys.clear();touches.clear();queued=false;}
  function pause(){
    if(mode!=="play"&&mode!=="paused")return;
    clearControls();cancelAnimationFrame(frame);
    mode=mode==="play"?"paused":"play";q("[data-pause]").textContent=mode==="paused"?"Continua":"Pausa";
    message(mode==="paused"?"Joc en pausa.":"Endavant, Hulk!");
    if(mode==="play"){last=0;frame=requestAnimationFrame(loop);}
  }
  const bindings={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"jump",Space:"jump"};
  window.addEventListener("keydown",e=>{const key=bindings[e.code];if(mode!=="play"||!key)return;e.preventDefault();if(key==="jump"&&!e.repeat)queued=true;keys.add(key);},options);
  window.addEventListener("keyup",e=>keys.delete(bindings[e.code]),options);
  for(const b of stage.querySelectorAll("[data-key]")){
    b.onpointerdown=e=>{if(mode!=="play")return;e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);if(b.dataset.key==="jump")queued=true;};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>touches.delete(e.pointerId);
  }
  window.addEventListener("blur",()=>{if(mode==="play")pause();},options);
  q("[data-back]").onclick=exit;q("[data-pause]").onclick=pause;
  q("[data-sound]").onclick=e=>{muted=!muted;e.currentTarget.textContent=muted?"Activa el so":"Silencia el so";};
  intro();
  return ()=>{dead=true;abort.abort();cancelAnimationFrame(frame);audio?.close().catch(()=>{});stage.replaceChildren();};
}
