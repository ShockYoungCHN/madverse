import {FLAMINGOS} from './flamingo-trail.js';

// Only the public marks enter the repaint key or reserve map space. A new
// clue, by itself, must never give the next location away.
export function flockMapKey(flock){
  if(!flock)return 0;
  const id=flock.revealed===true?flock.current?.id:null;
  // Low bits represent finds. Above them, zero means no target.
  let key=0;
  for(let i=0;i<FLAMINGOS.length;i++){
    const spot=FLAMINGOS[i];
    if(flock.found.has(spot.id))key|=1<<i;
    else if(spot.id===id)key|=(i+1)<<FLAMINGOS.length
  }
  return key
}

const paper='#fffaf3',pink='#d12469',ink='#9b154a';
function mark(ctx,x,y,r,focus){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
  ctx.fillStyle=focus?pink:'#ffd4e2';ctx.fill();
  ctx.strokeStyle=paper;ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle=ink;ctx.lineWidth=1.25;ctx.stroke();
  ctx.beginPath();
  if(focus){
    ctx.arc(x,y,r*.48,0,2*Math.PI);
    ctx.strokeStyle=paper;ctx.lineWidth=2
  }else{
    ctx.moveTo(x-r*.54,y);ctx.lineTo(x-r*.13,y+r*.38);ctx.lineTo(x+r*.55,y-r*.42);
    ctx.strokeStyle=ink;ctx.lineWidth=1.72
  }
  ctx.stroke()
}

// Full Atlas can defer painting until its pin leaders have been drawn.
// The mini supplies its diameter and the centres of existing landmark dots.
export function drawFlockMap(ctx,flock,pos,k,mini=0,occupied,viewport,defer=false,showGoal=true){
  const key=flockMapKey(flock);
  if(!key||(mini?mini<80:k<.18))return;
  const center=mini/2;
  const target=key>>FLAMINGOS.length;
  const history=mini?mini>=106:k>=.36;
  if(!target&&!history)return;
  let badges;
  function open(x,y,pad){
    if(mini)return Math.hypot(x-center,y-center)<center-pad-2&&
      Math.hypot(x-center,y-center)>pad+(mini<135?11:14)&&
      Math.hypot(x-center,y-11)>pad+10&&
      !occupied.some(([u,v])=>Math.hypot(x-u,y-v)<pad+10);
    return x>pad&&y>pad&&x<viewport.width-pad&&y<viewport.height-pad&&
      !occupied.some(([a,b,c,d])=>a<x+pad&&c>x-pad&&b<y+pad&&d>y-pad)
  }
  function draw(spot,focus){
    const x=pos.x+spot.x*k,y=pos.y+spot.z*k;
    const r=focus?(mini?6.2:8.5):(mini||k<.6?4.8:6.2),pad=r+2;
    let X=x,Y=y;
    if(!open(x,y,pad)){
      if(!focus)return;
      // A revealed bird can be within a few metres of the player arrow.
      // Keep its anchor exact and attach a short leader if necessary.
      if(mini?Math.hypot(x-center,y-center)>center-2:
        x<0||y<0||x>viewport.width||y>viewport.height)return;
      // Prefer the actual bearing next to the arrow or at the map rim.
      const p=occupied[0];
      const ax=mini?center:p?(p[0]+p[2])/2:x,ay=mini?center:p?(p[1]+p[3])/2:y;
      const bearing=Math.atan2(y-ay,x-ax);
      const near=Math.hypot(x-ax,y-ay);
      const distance=mini?Math.max(23,Math.min(center-pad-3,near)):35;
      X=ax+distance*Math.cos(bearing);Y=ay+distance*Math.sin(bearing);
      const d=mini?19:29;
      let i=0;
      while(Math.hypot(X-x,Y-y)>d+8||!open(X,Y,pad)){
        if(i===10)return;
        const a=i++*2.4+bearing;
        X=x+d*Math.cos(a);Y=y+d*Math.sin(a)
      }
    }
    (badges??=[]).push({x,y,X,Y,r,focus});
    occupied.push(mini?[X,Y]:[X-pad,Y-pad,X+pad,Y+pad])
  }
  if(target&&showGoal)draw(FLAMINGOS[target-1],true);
  if(history)for(let i=0;i<FLAMINGOS.length;i++)if(key&(1<<i))draw(FLAMINGOS[i],false);
  if(!badges)return;
  function paint(){
    ctx.save();ctx.lineCap=ctx.lineJoin='round';
    for(const {x,y,X,Y,r,focus} of badges){
      if(x!==X||y!==Y){
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
        ctx.strokeStyle=paper;ctx.lineWidth=3.5;ctx.stroke();
        ctx.strokeStyle=pink;ctx.lineWidth=1.6;ctx.stroke()
      }
      mark(ctx,X,Y,r,focus)
    }
    ctx.restore()
  }
  if(defer)return paint;
  paint()
}
