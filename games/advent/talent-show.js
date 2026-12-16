"use strict";

function playTalentShow(stage, exit, finish) {
  const art = "assets/advent/day-17/";
  const star = "assets/advent/day-3/decoracions/estrella.webp";
  const names = ["Talent musical", "Talent visual", "Talent de precisió"];
  const goals = [15, 7, 7], totals = [20, 10, 10];
  const arrows = ["←","↓","→"], keys = ["ArrowLeft","ArrowDown","ArrowRight"];
  const avatars = ["hulk_pare_noel","gat_elf","lleo_trencanous","capibara_ren","panda_elf_nadal","os_polar_grinch","pingui_ninot_neu","golden_arbre_nadal","tuca_caixer","medusa_cientifica","hulkdoku_mag","bubble_foca"];
  const guide = [
    "Prem ←, ↓ o →, o toca el carril, quan la nota arribi a la franja blanca. Necessites 15 encerts de 20.",
    "Memoritza els cinc personatges. Quan tornin barrejats, toca el que acaba d’arribar. Necessites 7 encerts de 10.",
    "Prem espai o toca «Ara!» quan la punta sigui dins la zona verda central. Necessites 7 encerts de 10."
  ];
  let level = 0, hits, round, phase, frame, audio, bus, muted = false, disposed = false;
  const timers = new Set(), controller = new AbortController();
  stage.innerHTML = '<header class="ts-head"><button data-exit>← Calendari</button><strong>Fàsia Talent Show</strong><button data-sound>Silencia el so</button></header><section class="ts-scene"><div class="ts-card"></div></section>';
  const card = stage.querySelector(".ts-card");
  const sound = stage.querySelector("[data-sound]");
  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
    timers.add(id);
  }
  async function enableAudio() {
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        bus = audio.createGain(); bus.gain.value = muted ? 0 : .18; bus.connect(audio.destination);
      }
      if (audio.state === "suspended") await audio.resume();
    } catch {}
  }
  function tone(hz, duration = .18, time = audio?.currentTime, type = "sine", volume = .7) {
    if (!audio || !bus) return;
    const oscillator = audio.createOscillator(), envelope = audio.createGain();
    oscillator.type = type; oscillator.frequency.value = hz;
    envelope.gain.setValueAtTime(.001,time);
    envelope.gain.exponentialRampToValueAtTime(volume,time+.012);
    envelope.gain.exponentialRampToValueAtTime(.001,time+duration);
    oscillator.connect(envelope); envelope.connect(bus); oscillator.start(time); oscillator.stop(time+duration);
  }
  function applause() {
    if (!audio) return;
    const buffer = audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate), data = buffer.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*Math.pow(Math.abs(Math.sin(i/audio.sampleRate*43)),4)*(1-i/data.length)*.6;
    const source=audio.createBufferSource(); source.buffer=buffer; source.connect(bus); source.start();
    [392,494,587,784].forEach((hz,i)=>tone(hz,.45,audio.currentTime+i*.16,"triangle"));
  }
  function stars() {
    return Array.from({length:3},(_,i)=>'<img class="ts-star '+(i<level?'won':'')+'" src="'+star+'" alt="'+(i<level?'Prova superada':'Prova pendent')+'">').join("");
  }
  function button(label, fn) {
    const b=document.createElement("button"); b.textContent=label; b.onclick=fn; card.append(b); return b;
  }
  function intro() {
    phase="intro";
    card.innerHTML='<img class="ts-cover" src="'+art+'portada.webp" alt="El Border Collie presenta el concurs"><div>'+stars()+'</div><h2>Prova '+(level+1)+' de 3 · '+names[level]+'</h2><p>'+guide[level]+'</p>';
    const diagrams = [
      '<img src="'+art+'note.webp" alt=""> <b>←　↓　→</b>',
      '<img src="assets/avatars/exclusius/gat_elf.webp" alt="Gat elf"> <b>→　?</b>',
      '<b>▼</b><span class="ts-example-meter"></span>'
    ];
    const diagram=document.createElement("div"); diagram.className="ts-guide";
    diagram.setAttribute("aria-hidden","true"); diagram.innerHTML=diagrams[level];card.append(diagram);
    button("Comença la prova",async event=>{
      event.currentTarget.disabled=true;
      await enableAudio();
      if(disposed)return;
      hits=0; round=0; [music,visual,precision][level]();
    });
  }
  function hud() {
    card.innerHTML='<h2>'+names[level]+' · Prova '+(level+1)+'/3</h2><p class="ts-count"></p><div class="ts-board"></div><p role="status" class="ts-feedback"></p>';
    count();
    return card.querySelector(".ts-board");
  }
  function count() {card.querySelector(".ts-count").textContent=round+" / "+totals[level]+" · "+hits+" encerts · Objectiu "+goals[level];}
  function judge(ok) {
    round++; if(ok) hits++;
    card.querySelector(".ts-feedback").textContent=ok?"Encert!":"Continua, ho pots fer!";
    tone(ok?660:160,.16); count();
  }
  function result() {
    phase="result";
    const passed=hits>=goals[level], previous=level;
    if(passed) level++;
    card.innerHTML='<div>'+stars()+'</div><h2>'+ (passed?"Estrella daurada!":"Torna-ho a provar!")+'</h2><p>'+hits+' encerts de '+totals[previous]+'.</p>';
    button(passed?(level===3?"Ves al botó daurat":"Següent prova"):"Repeteix la prova",level===3?finale:intro);
  }
  function shuffle(items) {
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  let strike, stopArrow;
  function music() {
    phase="music"; const board=hud(); board.className+=" ts-lanes";
    const notes=[], lanes=[], hz=[262,330,392];
    const clock=audio?.state==="running"?()=>audio.currentTime:()=>performance.now()/1000;
    const start=clock(), audioStart=audio?.currentTime || 0;
    let beat=1.65;
    for(let lane=0;lane<3;lane++){
      const b=document.createElement("button"); b.className="ts-lane"; b.dataset.lane=lane;
      b.innerHTML='<span>'+arrows[lane]+'</span>'; b.onclick=()=>strike(lane); board.append(b); lanes.push(b);
    }
    for(let i=0;i<20;i++){
      const lane=Math.floor(Math.random()*3), mark=document.createElement("i");
      mark.innerHTML='<img src="'+art+'note.webp" alt="">'+arrows[lane]; lanes[lane].append(mark);
      notes.push({lane,beat,mark,done:false});
      tone(hz[lane],.28,audioStart+beat,"triangle",.65);
      tone(i%4===0?131:196,.32,audioStart+beat,"sine",.55);
      tone(523,.08,audioStart+beat+.42-i*.005,"triangle",.24);
      beat+=1.02-i*.012;
    }
    function resolve(n,ok){n.done=true;n.mark.hidden=true;judge(ok);}
    strike=lane=>{
      if(phase!=="music")return;
      const t=clock()-start, n=notes.find(n=>!n.done&&Math.abs(t-n.beat)<=.28);
      if(n) resolve(n,n.lane===lane);
      else {card.querySelector(".ts-feedback").textContent="Espera que la nota arribi a la franja.";tone(170,.08);}
    };
    function tick(){
      const t=clock()-start;
      for(const n of notes){
        if(n.done)continue;
        if(t>n.beat+.28){resolve(n,false);continue;}
        n.mark.style.top=(80+(t-n.beat)*54)+"%";
      }
      if(round===20){phase="between";later(result,550);}else frame=requestAnimationFrame(tick);
    }
    tick();
  }
  function visual(){
    phase="memorize";const board=hud(), picks=shuffle(avatars).slice(0,6), original=picks.slice(0,5);
    function paint(items,select){
      board.replaceChildren();board.className="ts-board ts-avatars";
      items.forEach(id=>{
        const el=document.createElement(select?"button":"div"), img=new Image();
        img.src="assets/avatars/exclusius/"+id+".webp";img.alt=id.replaceAll("_"," ");el.append(img);board.append(el);
        if(select)el.onclick=()=>{
          if(phase!=="choose")return;phase="between"; judge(id===picks[5]);
          [...board.children].forEach((b,i)=>{b.disabled=true;if(items[i]===picks[5])b.classList.add("ts-correct");});
          later(round===10?result:visual,850);
        };
      });
    }
    paint(original,false);
    card.querySelector(".ts-feedback").textContent="Memoritza els cinc personatges.";
    later(()=>{
      board.replaceChildren();board.textContent="Ara canviaran de lloc…";
      later(()=>{
        const offset=1+Math.floor(Math.random()*4);
        const next=original.map((_,i)=>original[(i+offset)%5]);next[next.indexOf(picks[Math.floor(Math.random()*5)])]=picks[5];
        phase="choose";paint(next,true);card.querySelector(".ts-feedback").textContent="Quin personatge és nou?";
      },600);
    },6500-round*250);
  }
  function precision(){
    phase="precision";const board=hud(), width=32-round*1.1, duration=2200-round*85;
    board.innerHTML='<div class="ts-meter"><span></span><i>▼</i></div>';
    const meter=board.firstChild, arrow=meter.lastChild;
    meter.style.setProperty("--green",width+"%");
    const start=performance.now(), offset=Math.random()<.5?0:1;
    const position=()=>100*(1-Math.abs(((performance.now()-start)/duration+offset)%2-1));
    function tick(){arrow.style.left=position()+"%";frame=requestAnimationFrame(tick);}
    stopArrow=()=>{
      if(phase!=="precision")return;
      phase="between";cancelAnimationFrame(frame);
      const x=position();arrow.style.left=x+"%";judge(Math.abs(x-50)<=width/2);
      later(round===10?result:precision,850);
    };
    button("Ara!",stopArrow);tick();
  }
  function finale(){
    phase="finale";card.innerHTML='<img class="ts-host" src="'+art+'host.webp" alt="El Border Collie de Talent"><h2>Prem el botó daurat!</h2>';
    const b=button("",()=>{
      if(phase!=="finale")return;phase="won";b.disabled=true;applause();
      card.querySelector("h2").textContent="Tens molt de talent! Has aconseguit el botó daurat de Fàsia Talent Show!";
      stage.classList.add("ts-party");
      for(let i=0;i<54;i++){const c=document.createElement("i");c.className="ts-confetti";c.style.left=Math.random()*100+"%";c.style.animationDelay=Math.random()*1.1+"s";card.append(c);}
      later(finish,3500);
    });
    b.className="ts-buzzer";b.innerHTML='<img src="'+art+'buzzer.webp" alt="Activa el botó daurat">';
  }
  stage.querySelector("[data-exit]").onclick=exit;
  sound.onclick=()=>{muted=!muted;if(bus)bus.gain.value=muted?0:.18;sound.textContent=muted?"Activa el so":"Silencia el so";};
  window.addEventListener("keydown",event=>{
    if(event.altKey || event.ctrlKey || event.metaKey)return;
    const lane=keys.indexOf(event.key);
    if((phase==="music"&&lane>=0)||(phase==="precision"&&event.code==="Space")){
      event.preventDefault();if(!event.repeat){if(phase==="music")strike(lane);else stopArrow();}
    }
  },{signal:controller.signal});
  intro();
  return ()=>{disposed=true;controller.abort();cancelAnimationFrame(frame);timers.forEach(clearTimeout);audio?.close().catch(()=>{});stage.classList.remove("ts-party");stage.replaceChildren();};
}
