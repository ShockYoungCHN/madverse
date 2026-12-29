// A short, stationary portrait from the front of the visitor. Pick the
// camera once per gesture, independently of the dancer's swaying torso.
import {RAD,clamp} from './geo.js';
import {level} from './indoor-level.js';
import {bridgeBlocked} from './park-bridge.js';

const RANGE=3.4,STEPS=25;
const angles=[12,-12,0,30,-30,48,-48,67,-67,88,-88,108,-108,131,-131,154,-154,180];

// The walking collision index includes buildings, trunks, street furniture
// and table tops. Include the separate sunburst seats and visible people.
function obstacles({interior,world,life,state,friends}){
  const list=[];
  const add=(x,z,r)=>{
    if(Math.abs(x-state.x)<4&&Math.abs(z-state.z)<4)list.push({x,z,r:r*r})
  };
  if(interior){
    for(const p of interior.people?.cast||[])if(Math.abs(p.y-state.foot)<1.5)add(p.x,p.z,.48)
  }else{
    for(const t of world.terraceSeats||[]){
      if(Math.abs(t.x-state.x)>5||Math.abs(t.z-state.z)>5)continue;
      for(const [x,z] of t.seats)add(x,z,.379)
    }
    for(const {mesh} of life.people.active.values()){
      const {x,y,z}=mesh.position;
      if(mesh.visible&&Math.abs(y-state.foot)<1.5)add(x,z,.51)
    }
  }
  // Avoid pointing the portrait camera through another visitor.
  for(const {actor} of friends?.company?.records.values()??[]){
    const {x,y,z}=actor.mesh.position;
    if(actor.mesh.visible&&Math.abs(y-state.foot)<1.5)add(x,z,.48)
  }
  return list
}

export function danceView(game){
  const {interior:room,world,state}=game,{x,z,foot,yaw}=state;
  const avoid=obstacles(game);
  let best=null,score=-Infinity;
  for(const offset of angles){
    const angle=(yaw+offset)*RAD,u=Math.sin(angle),v=-Math.cos(angle);
    let reach=0;
    for(let i=1;i<=STEPS;i++){
      const d=i*RANGE/STEPS,a=x+d*u,b=z+d*v;
      // The spacing is shorter than a single probe radius. Do not pass
      // between thin rails, behind a bookcase, or through a stair deck.
      if(room){
        if(room.blocked(a,b,.199,foot)||Math.abs(level(room,a,b,foot)-foot)>.36)break
      }else if(world.collide(a,b,.199,foot)||bridgeBlocked(a,b,.199,foot)||
        world.floor(a,b)>foot+.09+.233*d)break;
      if(avoid.some(p=>(p.x-a)**2+(p.z-b)**2<p.r))break;
      reach=d
    }
    // An oblique portrait usually gives better depth than straight on.
    // Prefer a clear view from the side over cropping a very close shot.
    if(reach<1.6)continue;
    const cost=Math.abs(Math.abs(offset)-12)*.004+(Math.abs(offset)>90?.49:0);
    const value=reach-cost-(reach<2.42?.64:0);
    if(value<=score)continue;
    best={x:x+u*reach,z:z+v*reach,y:foot+1.32,angle,reach};score=value;
    if(value>=RANGE)break
  }
  // In an enclosed booth leave the original first-person view untouched.
  if(best)best.origin={x,z,foot};
  return best
}

// Elevation angles include the reaching hands and the nearest step. Give
// short screens room for the mode strip and the narrowest screens enough
// horizontal field for both elbows. In a tight aisle keep the face in shot.
export function frameDance(camera,{x,y,z,angle,reach},height=globalThis.innerHeight||720){
  const top=Math.atan2(.858,reach-.48);
  const bottom=Math.atan2(-1.378,reach-.424);
  const fill=clamp(.61+(height-320)*.00044,.61,.745);
  const span=Math.max(Math.tan((top-bottom)*.5)/fill,.829/(camera.aspect*(reach-.44)));
  const half=Math.min(Math.atan(span),.846),edge=Math.tan(half);
  const pitch=Math.max(top-Math.atan(.842*edge),(top+bottom)*.5-.022);
  camera.position.set(x,y,z);
  camera.rotation.set(pitch,Math.PI-angle,0,'YXZ');
  camera.fov=2*half/RAD;
  // Even the extreme near corners fit inside one collision probe.
  camera.near=Math.min(.065,.16/Math.hypot(1,edge,edge*camera.aspect));
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
}
