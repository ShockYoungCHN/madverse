// Exercise the real input mixer and collision substeps without a renderer.
import assert from 'node:assert/strict';
import {Player} from '../src/player.js';
import {travelSpeed} from '../src/travel-speeds.js';

const mph=.44704;
for(const [mode,cruise,sprint] of [['bike',16,23],['recumbent',14,20]]){
  assert.equal(travelSpeed(mode),cruise*mph);
  assert.equal(travelSpeed(mode,true),sprint*mph);
  for(const input of ['keys','stick','both','tap']){
    for(const slope of [-.12,0,.12]){
      const world={collide:()=>false,floor:(x,z)=>slope*z};
      const s={mode};
      const p=new Player(world,s,{step(){}},()=>{});
      p.relocate({x:240,z:310,yaw:0,pitch:-5});
      if(input==='tap')p.goal=[240,-200];
      if(input==='keys'||input==='both')p.keys.add('KeyW');
      if(input==='stick'||input==='both')p.pad[1]=1;
      const ride=(target,boost=false)=>{
        if(input==='stick')p.stickBoost=boost;
        else if(boost)p.keys.add('ShiftLeft');
        else p.keys.delete('ShiftLeft');
        for(let i=0;i<160;i++){
          const dt=[1/90,1/60,.043,.104][i%4];
          const before=s.z,moved=p.tick(dt);
          assert(moved<=sprint*mph*dt+1e-9,mode+' travelled too far');
          assert(Math.abs(before-s.z-moved)<1e-8);
          assert(s.speed<=sprint*mph+1e-8,mode+' exceeded the speed limit')
        }
        assert(Math.abs(s.speed/mph-target)<.005,[mode,input,slope,target,s.speed/mph].join(' '))
      };
      ride(cruise);ride(sprint,true);ride(cruise);
      p.keys.add('Space');ride(0)
    }
  }
  console.log(mode,cruise,'mph cruising,',sprint,'mph sprint, brakes OK')
}
for(const [mode,slow,fast] of [['walk',2.23,4.54],['kayak',4.2,6.7],['sail',3.67,5.5]]){
  assert.equal(travelSpeed(mode),slow);
  assert.equal(travelSpeed(mode,true),fast)
}
