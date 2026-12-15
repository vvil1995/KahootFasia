"use strict";

function playAdventSnowRoll(stage, onExit, onComplete) {
  const root = "assets/advent/day-16/";
  stage.innerHTML = `
    <header class="advent-tree-header"><button class="btn secondary" data-back>← Calendari</button>
    <h2>La gran bola de neu</h2><button class="btn secondary" data-sound aria-pressed="false">Silencia el so</button>
    <button class="btn" data-pause disabled>Pausa</button></header>
    <section class="roll-card"><img src="${root}portada.webp" alt="El Pingüí empeny una bola de neu muntanya avall.">
    <h3></h3><p data-message></p><div class="roll-guide"><span><img src="${root}neu.webp" alt="">Recull neu</span>
    <span><img src="${root}roca.webp" alt="">Esquiva els obstacles</span>
    <p>Mantén premuda la fletxa esquerra o dreta del teclat o de la pantalla per moure’t.</p></div><button class="btn" data-action></button></section>
    <section class="roll-play" hidden><div class="roll-hud"><strong data-level></strong><span data-lives role="img"></span>
    <label>Mida <progress></progress> <span data-size></span></label><span data-left></span><span data-built></span></div>
    <div class="roll-stage"><canvas tabindex="0" aria-label="Descens per la muntanya nevada"></canvas></div>
    <p role="status" data-status></p><div class="roll-buttons"><button class="btn secondary" data-dir="-1" aria-label="Esquerra">←</button>
    <button class="btn secondary" data-dir="1" aria-label="Dreta">→</button></div></section>`;
  const find = s => stage.querySelector(s), canvas = find("canvas"), ctx = canvas.getContext("2d");
  const action = find("[data-action]"), pause = find("[data-pause]"), status = find("[data-status]");
  const images = {}, keys = new Set(), touches = new Map(), controller = new AbortController();
  const options = {signal:controller.signal};
  let level = 0, game, phase, frame, last, audio, muted = false, disposed = false;
  let particles = [], flash = 0, assembly = 0;
  function enableAudio() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!muted && Audio) { audio ||= new Audio(); audio.resume().catch(()=>{}); }
    } catch { /* Optional audio */ }
  }
  function sound(event) {
    if (muted || audio?.state !== "running") return;
    const notes = {collect:[660,880],hit:[220,135],won:[523,659,784,1047]};
    notes[event].forEach((hz,i)=>{
      const t=audio.currentTime+i*.09, tone=audio.createOscillator(), gain=audio.createGain();
      tone.type=event==="hit"?"triangle":"sine"; tone.frequency.value=hz;
      gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.001,t+.17);
      tone.connect(gain).connect(audio.destination);tone.start(t);tone.stop(t+.18);
    });
  }
  function clearInput() { keys.clear(); touches.clear(); }
  function panel(state, title, text, label, next) {
    phase=state; cancelAnimationFrame(frame); clearInput(); pause.disabled=true;
    find(".roll-card").hidden=false;find(".roll-play").hidden=true;
    find(".roll-card>img").hidden=find(".roll-guide").hidden=state!=="intro";
    find("h3").textContent=title;find("[data-message]").textContent=text;
    action.textContent=label;action.disabled=false;action.onclick=next;action.focus({preventScroll:true});
  }
  function start() {
    game=createSnowRoll(level);particles=[];flash=0;status.textContent="";resume();
  }
  function resume() {
    enableAudio();phase="playing";find(".roll-card").hidden=true;find(".roll-play").hidden=false;
    find(".roll-buttons").hidden=false;pause.disabled=false;canvas.focus({preventScroll:true});
    last=performance.now();frame=requestAnimationFrame(tick);
  }
  function halt() {
    if(phase==="playing")panel("paused","Pausa","Continua el descens quan estiguis a punt.","Continua",resume);
  }
  function sprite(name,x,y,width,height=width) {
    const img=images[name], scale=Math.min(width/img.width,height/img.height);
    const w=img.width*scale,h=img.height*scale;
    ctx.drawImage(img,x-w/2,y-h,w,h);
  }
  function backdrop(w,h) {
    const img=images.muntanya, scale=Math.max(w/img.width,h/img.height);
    ctx.drawImage(img,(w-img.width*scale)/2,(h-img.height*scale)/2,img.width*scale,img.height*scale);
  }
  function project(lane,ahead,w,h) {
    const depth=1/(1+Math.max(-8,ahead)/22);
    return {x:w*(.5+lane*.245*depth),y:h*(.46+.38*depth),unit:w*.245*depth};
  }
  function glow(x,y,rx,ry,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  }
  function drawRun(w,h,dt) {
    const {state,rows}=game;
    backdrop(w,h);
    // Edge markers slide downhill past the camera and show the usable width.
    for(let i=8;i>=0;i--){
      const z=16*i-state.distance%16;
      for(const side of [-1,1]){
        const p=project(1.63*side,z,w,h);
        glow(p.x,p.y,p.unit*.09,p.unit*.021,"#7896ad99");
      }
    }
    for(let i=rows.length-1;i>=state.next;i--){
      const ahead=rows[i].at-state.distance;
      if(ahead>120)continue;
      for(const item of rows[i].items){
        const p=project(item.lane,ahead,w,h),u=p.unit;
        if(item.kind==="bare"){
          glow(p.x,p.y,u*.43,u*.10,"#6e594e");glow(p.x-u*.06,p.y-u*.02,u*.29,u*.05,"#877568");continue;
        }
        const sizes={neu:.63,abundant:.92,avet:.58,tronc:.79,roca:.56};
        const snow=item.kind==="neu"||item.kind==="abundant";
        glow(p.x,p.y,u*sizes[item.kind]*.54,u*.07,snow?"#59b4c6a8":"#61728480");
        sprite(item.kind==="abundant"?"neu":item.kind,p.x,p.y,u*sizes[item.kind],u*(item.kind==="avet"?.97:.50));
        if(item.kind==="abundant")sprite("neu",p.x-u*.18,p.y+u*.025,u*.48,u*.27);
      }
    }
    const p=project(state.x,0,w,h),r=p.unit*game.radius();
    glow(p.x,p.y,r*.98,r*.21,"#7591aa88");
    ctx.save();ctx.translate(p.x,p.y-r);ctx.rotate(state.distance*.06);sprite("bola",0,r,2*r);ctx.restore();
    sprite("pingui",p.x-r*.60,p.y+r*.40,r*1.35,r*1.65);
    for(const part of particles){
      part.life-=dt;part.x+=part.vx*dt;part.y+=part.vy*dt;part.vy+=.5*dt;
      if(part.life>0)glow(part.x*w,part.y*h,3,3,part.color);
    }
    particles=particles.filter(part=>part.life>0);
    if(flash>0){ctx.fillStyle=`rgba(183,54,55,${flash*.48})`;ctx.fillRect(0,0,w,h);flash-=dt;}
  }
  function drawAssembly(w,h) {
    backdrop(w,h);
    const u=Math.min(h/360,w/520),x=w*.51,base=h*.94;
    const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
    const growth=ease(assembly/.85);
    const sizes=[85,115,148];
    let bottom=base;
    for(let i=level;i>=0;i--){
      const d=sizes[i]*u;
      const lift=i===level?(1-growth)*h*.38:0;
      const shift=i<level?(1-growth)*sizes[level]*u*.74:0;
      sprite("bola",x,bottom-lift+shift,d);
      bottom-=d*.74;
    }
    if(level===2){
      const face=base-(148+115)*u*.74;
      const pieces=[["carbo",-13,-45,8],["carbo",13,-45,8],["pastanaga",7,-32,23],["bufanda",0,26,78],["carbo",0,40,9],["carbo",0,60,10],["barret",0,-64,74]];
      pieces.forEach(([name,dx,dy,size],i)=>{
        const t=assembly-.8-i*.11;if(t<=0)return;
        sprite(name,x+dx*u,face+dy*u-(1-ease(t/.45))*h*.20,size*u);
      });
    }
  }
  function hud() {
    const {state,config}=game;
    find("[data-level]").textContent=`Nivell ${level+1}/3 · ${config.title}`;
    find("[data-lives]").textContent="♥".repeat(state.lives)+"♡".repeat(3-state.lives);
    find("[data-lives]").setAttribute("aria-label",`${state.lives} de 3 vides`);
    find("progress").max=config.target;find("progress").value=state.snow;
    find("[data-size]").textContent=`${state.snow}/${config.target}`;
    find("[data-left]").textContent=`Falten ${Math.ceil(game.length-state.distance)} m`;
    find("[data-built]").textContent=`Ninot: ${level+(phase==="assembly"?1:0)}/3`;
  }
  function tick(now) {
    if(disposed || !["playing","assembly"].includes(phase))return;
    const dt=document.hidden?0:Math.min(.045,Math.max(0,(now-last)/1000));last=now;
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(phase==="playing"){
      const held=new Set([...keys,...touches.values()]);
      const event=game.step(dt,Number(held.has(1))-Number(held.has(-1)));
      if(event){
        sound(event);const hit=event==="hit";if(hit)flash=.38;
        status.textContent=hit?"Impacte! Has perdut una vida i una mica de neu.":"Has recollit neu!";
        for(let i=0;i<16;i++)particles.push({x:.5+game.state.x*.245,y:.80,vx:(Math.random()-.5)*.24,vy:-Math.random()*.38,life:.45,color:hit?"#e6eff9":"#fffaf0"});
      }
      drawRun(w,h,dt);
      if(game.state.outcome==="won"){
        phase="assembly";assembly=0;clearInput();pause.disabled=true;find(".roll-buttons").hidden=true;
        status.textContent=game.config.title+" a punt!";sound("won");
      }else if(game.state.outcome){
        panel("retry","Ho tornem a provar?",game.state.outcome==="lives"?"Has perdut les tres vides.":"Has arribat al final! Et falta neu per fer la bola prou gran.","Repeteix el nivell",start);return;
      }
    }else{
      assembly+=dt;drawAssembly(w,h);
      if(assembly>(level===2?3:1.8)){
        if(level===2){onComplete();return;}
        panel("next","Bola col·locada!",`Has construït ${level+1} de les tres boles del ninot.`,"Nivell següent",()=>{level++;start();});return;
      }
    }
    hud();frame=requestAnimationFrame(tick);
  }
  find("[data-back]").onclick=onExit;pause.onclick=halt;
  find("[data-sound]").onclick=e=>{
    muted=!muted;if(muted && audio)audio.suspend().catch(()=>{});else enableAudio();
    e.currentTarget.textContent=muted?"Activa el so":"Silencia el so";e.currentTarget.setAttribute("aria-pressed",String(muted));
  };
  for(const type of ["keydown","keyup"])window.addEventListener(type,e=>{
    if(phase!=="playing"||!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();const d=e.key==="ArrowLeft"?-1:1;
    if(type==="keydown")keys.add(d);else keys.delete(d);
  },options);
  stage.querySelectorAll("[data-dir]").forEach(b=>{
    b.onpointerdown=e=>{if(phase==="playing"){b.setPointerCapture(e.pointerId);touches.set(e.pointerId,Number(b.dataset.dir));}};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>touches.delete(e.pointerId);
  });
  window.addEventListener("blur",halt,options);document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();},options);
  panel("intro","La gran bola de neu","Ajuda el Pingüí a construir un ninot de neu! Recull tanta neu com puguis, esquiva els obstacles i construeix les tres boles.","Comencem!",async()=>{
    action.disabled=true;enableAudio();
    try{
      await Promise.all(["muntanya","bola","pingui","neu","roca","tronc","avet","barret","bufanda","pastanaga","carbo"].map(async name=>{
        const img=new Image();img.src=root+name+".webp";await img.decode();images[name]=img;
      }));
      if(!disposed)start();
    }catch{if(!disposed){action.disabled=false;action.textContent="Torna a carregar les imatges";}}
  });
  return ()=>{disposed=true;clearInput();cancelAnimationFrame(frame);controller.abort();if(audio)audio.close().catch(()=>{});stage.replaceChildren();};
}
