import assert from 'node:assert/strict';
import {FLAMINGOS} from '../src/flamingo-trail.js';
import {drawFlockMap,flockMapKey} from '../src/flamingo-map.js';

const [one,two]=FLAMINGOS;
function sample(flock,{mini=0,origin=one,x=250,y=200,occupied=[],k=2,defer=false}={}){
  const arcs=[],lines=[];
  let depth=0;
  const ctx={
    save(){depth++},restore(){depth--},beginPath(){},fill(){},stroke(){},
    arc(x,y,r){arcs.push([x,y,r])},moveTo(x,y){lines.push([x,y])},lineTo(){}
  };
  const paint=drawFlockMap(ctx,flock,{x:x-origin.x*k,y:y-origin.z*k},k,mini,occupied,{width:500,height:400},defer);
  if(defer){
    assert(!arcs.length&&occupied.length);
    paint()
  }
  assert.equal(depth,0);
  return {arcs,lines,occupied}
}
const empty={arcs:[],lines:[],occupied:[]};
for(const f of [null,{found:new Set(),current:null,revealed:true},
  {found:new Set(['unknown']),revealed:'true',get current(){throw Error('hidden')}}]){
  assert.equal(flockMapKey(f),0);
  assert.deepEqual(sample(f),empty)
}
const f={found:new Set(),current:one,revealed:false};
const first=flockMapKey(f);
assert.deepEqual(sample(f),empty);
f.current=two;
assert.equal(flockMapKey(f),first);
f.revealed=true;
for(const spot of FLAMINGOS){
  f.current=spot;
  const [u,v]=sample(f,{origin:spot}).arcs[0];
  assert(Math.hypot(u-250,v-200)<1e-6);
  const zoomed=sample(f,{mini:148,k:148/209,origin:spot,x:110,y:73});
  assert(Math.hypot(zoomed.arcs[0][0]-110,zoomed.arcs[0][1]-73)<1e-6);
  f.found.add(spot.id);
  const done=sample(f,{origin:spot});
  assert.equal(done.arcs.length,1);
  f.revealed=false;
  assert.deepEqual(sample(f,{origin:spot}),done);
  f.revealed=true;f.found.clear()
}
f.current=one;
assert.deepEqual(sample(f,{defer:true}),sample(f));
assert.deepEqual(sample(f,{x:-1}),empty);
assert.deepEqual(sample(f,{k:.1}),empty);
assert.deepEqual(sample(f,{mini:80,x:0,y:0}),empty);
const beside=sample(f,{occupied:[[232,181,268,219]]});
assert.deepEqual(beside.lines[0],[250,200]);
assert.equal(beside.occupied.length,2);
const marker=beside.arcs[0];
assert(Math.hypot(marker[0]-250,marker[1]-200)>marker[2]+18);
const small=sample(f,{mini:140,x:66,y:70});
assert(small.arcs[0][0]<55);
assert.equal(small.arcs[0][1],70);
f.revealed=false;f.found.add(one.id);
const taken=[[70,105]];
assert.deepEqual(sample(f,{mini:140,x:70,y:105,occupied:taken}),{arcs:[],lines:[],occupied:taken});
const key=flockMapKey(f);
f.found=new Set([two.id]);
assert.notEqual(flockMapKey(f),key);
assert.deepEqual(sample(f,{origin:two,mini:92,x:68,y:42}),empty);
console.log('Flock map visibility, discovery and collision checks passed');
