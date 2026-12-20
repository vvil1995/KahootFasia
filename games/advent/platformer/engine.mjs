// Platform motion, jump buffering, coyote time, swept landings and patrols
// adapted from vvil1995/Calendari, multivers/realitat21/motor.mjs and contacte.mjs.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const overlap=(a,b,c,d)=>b>c&&a<d;
const G=1040;
export function overlaps(rect,x,y,w,h){
  return x+w>rect.x&&x<rect.x+rect.w&&y+h>rect.y&&y<rect.y+rect.h;
}

export class PlatformWorld {
  constructor(map,emit=()=>{}){
    this.map=map; this.emit=emit; this.time=0; this.lives=3; this.gifts=new Set();
    this.checkpoint=map.start;
    const chimneys=(map.chimneys??[]).map(c=>({x:c.x-c.w/2,y:c.y-c.h,w:c.w,kind:"chimney"}));
    this.platforms=[...map.platforms,...chimneys].map(p=>({...p,baseX:p.x,baseY:p.y,active:true}));
    this.spawn();
  }
  spawn(){
    this.player={...this.checkpoint,vx:0,vy:0,ground:null,coyote:0,buffer:0,dir:1};
    this.player.ground=this.platforms.find(p=>p.y===this.player.y && this.player.x>=p.x && this.player.x<=p.x+p.w);
    this.safeUntil=this.time+1;
  }
  damage(){
    this.lives--;
    if(!this.lives){
      this.gifts.clear();this.lives=3;this.checkpoint=this.map.start;this.time=0;
      this.emit('restart');
    }else this.emit('hurt');
    this.spawn();
  }
  enemies(){
    return this.map.enemies.map(e=>({...e,x:e.x+Math.sin(this.time*1.12+e.x*.003)*e.range}));
  }
  crates(){
    return (this.map.crates??[]).map(c=>({...c,x:c.x+Math.sin(this.time*1.35)*c.range}));
  }
  step(dt,input){
    if(this.finished)return;
    const p=this.player; this.time+=dt;
    p.buffer=input.jump ? .14:Math.max(0,p.buffer-dt);
    p.coyote=p.ground?.active ? .11:Math.max(0,p.coyote-dt);
    for(const s of this.platforms){
      const beforeX=s.x,beforeY=s.y;
      if(s.kind==='moving'){
        const f=Math.sin(this.time*Math.PI*2/s.period);
        s.x=s.baseX+f*(s.dx??0);s.y=s.baseY+f*(s.dy??0);
      }
      if(p.ground===s && s.kind==='belt') p.x+=s.speed*dt;
      if(p.ground===s&&s.active){p.x+=s.x-beforeX;p.y+=s.y-beforeY;}
    }
    const direction=Number(input.right)-Number(input.left),sled=p.ground?.kind==='ice';
    const target=direction*265;
    const acceleration=sled?430:p.ground?1420:1020;
    p.vx+=clamp(target-p.vx,-acceleration*dt,acceleration*dt);
    if(direction)p.dir=direction;
    if(p.buffer>0&&p.coyote>0){
      p.vy=-420;p.ground=null;p.coyote=0;p.buffer=0;this.emit('jump');
    }
    const oldY=p.y;
    p.x=clamp(p.x+p.vx*dt,18,this.map.width-18);
    p.vy+=G*dt;p.y+=p.vy*dt;
    p.ground=null;
    if(p.vy>=0){
      let landing=null;
      for(const s of this.platforms){
        if(!s.active||(s.face&&s.face!==1)||!overlap(p.x-14,p.x+14,s.x,s.x+s.w))continue;
        if((oldY-s.y)<=9&&(p.y-s.y)>=0&&(!landing||(s.y-landing.y)<0))landing=s;
      }
      if(landing){
        p.y=landing.y;p.vy=0;p.ground=landing;
      }
    }
    if(p.y>630){this.damage();return;}
    if(this.time>=this.safeUntil && [...this.enemies(),...this.crates()].some(e=>overlaps({x:e.x-16,y:e.y-27,w:32,h:27},p.x-13,p.y-32,26,32))){
      this.damage();return;
    }
    for(const gift of this.map.items){
      if(!this.gifts.has(gift) && Math.abs(p.x-gift.x)<34 && Math.abs(p.y-26-gift.y)<39){
        this.gifts.add(gift);this.emit('gift');
      }
    }
    const cp=this.map.check;
    if(this.checkpoint!==cp && p.ground && Math.abs(p.x-cp.x)<30 && Math.abs(p.y-cp.y)<16){
      this.checkpoint=cp;this.emit('checkpoint');
    }
    if(p.x>this.map.width-110 && p.ground){
      if(this.gifts.size===this.map.items.length){this.finished=true;this.emit('exit');}
      else if(!this.warned){this.warned=true;this.emit('missing');}
    }else this.warned=false;
  }
}
