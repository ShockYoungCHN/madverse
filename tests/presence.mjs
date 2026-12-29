// Public-client and shared presence checks. No browser or live socket.
import assert from 'node:assert/strict';
import {activityCode,checkActivity,danceMs,receiveActivity,validActivity} from '../src/presence.js';
import {sample} from '../src/room-wire.js';
import {World} from '../src/world.js';

const data={state:{x:21,z:10,foot:2,yaw:90,mode:'walk'},player:{side:0,forward:0}};
const frame=sample(1,data.state,data.player,0,0,false,false);
const snacks='brat burger corn cold beer basket bowl tender cone cream coffee pizza'.split(' ');
for(const [i,kind] of snacks.entries()){
  for(let bite=0;bite<256;bite++){
    const snack={kind,bite},code=activityCode({snack},frame),peer={};
    assert.equal(code,i*256+bite+1);
    receiveActivity(peer,code,100);
    assert.deepEqual(peer.snack,snack);
    assert.equal(peer.dance,undefined)
  }
}
for(const [i,kind] of ['step','twist','groove'].entries()){
  for(const started of [0,16383,16384,10000000.9]){
    const input={dance:{kind,started}},code=activityCode(input,frame,started),peer={};
    assert.equal(code,3073+i*16384+Math.floor(started)%16384);
    assert.equal(activityCode(input,frame,started+danceMs),0);
    receiveActivity(peer,code,150);
    assert.deepEqual(peer.dance,{kind,started:150});
    checkActivity(peer,frame,150+danceMs);
    receiveActivity(peer,code,160+danceMs);
    assert.equal(peer.dance,undefined)
  }
}
for(const value of [null,-1,52225,65536,1.1,'1',[],{},NaN])assert(!validActivity(value));
for(const bite of [-1,256,.2,'1'])assert.equal(activityCode({snack:{kind:'beer',bite}},frame),0);
assert.equal(activityCode({snack:{kind:'unknown',bite:1}},frame),0);
for(const dance of [{kind:'tap',started:2},{kind:'step',started:-1},{kind:'step',started:NaN}])
  assert.equal(activityCode({dance},frame),0);

let now=50;
const sent=[];
const socket=globalThis.WebSocket,clock=globalThis.performance;
globalThis.performance={now:()=>now};
globalThis.document={hidden:false};
globalThis.WebSocket=class{
  static OPEN=1;readyState=1;bufferedAmount=0;
  send(value){sent.push(JSON.parse(value))}
  close(){}
};
const room=new World({read:()=>data,change:()=>{}});
const peer=()=>room.peers.get('2');
const snap={self:1,online:2,nearby:[[2,frame]]};
const receive=extra=>room.socket.onmessage({data:JSON.stringify({...snap,...extra})});
function connect(){
  room.disconnect();sent.length=0;
  room.connect();room.socket.onopen();
  assert.equal(sent.length,1);assert(Array.isArray(sent[0])&&sent[0].length===13)
}
try{
  data.snack={kind:'beer',bite:0};
  connect();receive({profiles:{}});room.send();
  assert.equal(sent.length,1,'profile capability alone must not enable new objects');
  connect();receive({profiles:{},activities:{2:1}});
  assert.deepEqual(sent.at(-1),{activity:1025});
  assert.deepEqual(peer().snack,{kind:'brat',bite:0});
  room.send();room.send();receive({});
  assert.equal(sent.length,2);
  data.snack.bite++;
  room.socket.bufferedAmount=1025;room.send();assert.equal(sent.length,2);
  room.socket.bufferedAmount=0;room.send();assert.deepEqual(sent.at(-1),{activity:1026});
  const count=sent.length;
  room.wave();room.send();assert.equal(sent.length,count+1);assert(Array.isArray(sent.at(-1)));
  data.snack=undefined;room.send();assert.deepEqual(sent.at(-1),{activity:0});
  data.dance={kind:'step',started:now};
  room.send();assert.deepEqual(sent.at(-1),{activity:3073+now});
  receive({activities:{2:52224}});
  assert.equal(peer().snack,undefined);
  const dance=peer().dance;
  assert.deepEqual(dance,{kind:'groove',started:now});
  now+=danceMs-1;
  receive({profiles:{2:{name:'Bird',character:''}},activities:{2:52224}});
  assert.equal(peer().dance,dance);
  now++;room.send();assert.equal(peer().dance,undefined);
  assert.deepEqual(sent.at(-1),{activity:0});
  receive({activities:{2:52224}});assert.equal(peer().dance,undefined);
  receive({activities:{2:3073}});assert.equal(peer().dance.kind,'step');
  receive({nearby:[[2,frame.with(0,2).with(6,-100)]]});
  assert.equal(peer().dance,undefined);
  data.dance={kind:'groove',started:now};room.send();
  data.player.forward=.5;room.send();
  assert.deepEqual(sent.at(-1),{activity:0});
  data.player.forward=0;room.send();
  assert(Array.isArray(sent.at(-1)),'a stopped dance cannot resume on its own');
  data.dance={kind:'groove',started:++now};room.send();
  assert(sent.at(-1).activity>3072);
  receive({activities:{2:10}});receive({nearby:[]});receive({});
  assert.equal(peer().snack,undefined);
  data.player.forward=1;connect();
  data.player.forward=0;data.dance={kind:'twist',started:++now};
  receive({activities:{}});
  assert.equal(sent.at(-2)[6],0);assert(sent.at(-1).activity>3072);
  data.snack={kind:'cone',bite:1};data.dance=undefined;
  connect();receive({});room.send();assert.equal(sent.length,1,'reset capabilities on reconnect');
  for(const activities of [{1:1},{3:1},{2:52225},{2:-1},{2:'1'},[]]){
    connect();receive({activities});assert.equal(room.status,'reconnecting')
  }
}finally{
  room.disconnect();globalThis.WebSocket=socket;globalThis.performance=clock;delete globalThis.document
}
console.log('All 3,072 snack codes, dances, World deltas, expiry, capability and reconnect passed.')
