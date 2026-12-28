import assert from 'node:assert/strict';
import {FlamingoHunt,flockReach} from '../src/flamingo-hunt.js';
import {FLAMINGOS,overlook} from '../src/flamingo-trail.js';

const data=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>data.get(key)??null,
  setItem:(key,value)=>data.set(key,String(value))
}});
const walk=bird=>({...bird,mode:'walk'});
const [a,b,c,d]=FLAMINGOS,one=new FlamingoHunt(),two=new FlamingoHunt();
assert.equal(one.current,a);
assert.equal(one.near({...walk(a),x:a.x+flockReach+.01}),null);
assert.equal(one.claim({...walk(a),mode:'sail'}),null);
assert.equal(one.claim({...walk(a),mode:'kayak'}),null);
one.revealed=true;
assert.equal(one.claim(walk(c)),c);
assert.equal(one.revealed,true);
assert.equal(one.claim(walk(c)),null);
assert.equal(two.claim(walk(b)),b);
assert.equal(two.count,2);
assert.equal(two.current,a);
assert.equal(one.claim(walk(a)),a);
assert.equal(one.revealed,false);
assert.equal(one.current,d);
two.revealed=true;
two.sync();
assert.equal(two.current,d);
assert.equal(two.revealed,false);
for(const bird of FLAMINGOS.slice(3)){
  const dest=overlook(bird);
  assert.equal(two.near({...dest,mode:'bike'}),bird);
  assert.equal(two.claim({...dest,mode:'recumbent'}),bird)
}
assert(two.complete);
assert.equal(two.remaining,0);
assert.equal(two.current,null);
assert.equal(data.size,7);
assert.equal(new FlamingoHunt().complete,true);
const retry=new FlamingoHunt(true);
assert.equal(retry.count,0);
retry.claim(walk(a));retry.sync();
assert.equal(retry.count,1);
assert.equal(new FlamingoHunt().complete,true);
localStorage.getItem=localStorage.setItem=()=>{throw Error('denied')};
const blocked=new FlamingoHunt();
assert(!blocked.saved);
for(const bird of FLAMINGOS)assert.equal(blocked.claim(walk(bird)),bird);
assert(blocked.complete);
console.log('Finds, replay, second tabs and denied storage passed.');
