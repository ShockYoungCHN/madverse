import assert from 'node:assert/strict';
import {validName,validProfile,cleanName,playerProfile,blankProfile} from '../src/profile.js';
import {worldIdentity,World} from '../src/world.js';
import {CHARACTERS} from '../src/characters.js';
import {sample} from '../src/room-wire.js';

assert.equal(cleanName('  Souffle\u0301   255  '),'Soufflé 255');
const profile={name:'湖畔 朋友',character:'m20'};
for(const name of ['','1','湖畔 朋友','Zoë','O’Keefe','Zo\u0308e','Ana-Mae','A_1.2',"d'Art",'𠮷'.repeat(20)])
  assert(validName(name),name);
for(const name of [undefined,2,[],{},null,'<script>','\u0301ok',' x','a  b','Z  ','x\n','a\tb','X\u200c','x\u034f','a\u202e','Q\ufe0f','Z'.repeat(21)])
  assert(!validName(name),String(name));
for(const {id} of CHARACTERS)assert(validProfile({...profile,character:id}));
for(const p of [null,[],{}, {name:'Leo'}, {...profile,character:'m01'},{...profile,id:1}, {name:null,character:''}])
  assert(!validProfile(p));
assert.deepEqual(playerProfile({nickname:'湖畔 朋友',character:'m20'}),profile);
assert.deepEqual(playerProfile({nickname:[],character:'unknown'}),blankProfile);

const native=globalThis.WebSocket;
const sent=[];
globalThis.WebSocket=class{
  static OPEN=1;readyState=1;bufferedAmount=0;
  send(v){sent.push(JSON.parse(v))}
  close(){}
};
globalThis.document={hidden:false};
const data={state:{x:21,z:10,foot:2,yaw:90,mode:'walk'},player:{side:0,forward:0},profile};
const frame=sample(1,data.state,data.player,0,0,false,false);
const snap={self:1,online:2,nearby:[[2,frame]]};
const room=new World({read:()=>data,change:()=>{}});
const recv=v=>room.socket.onmessage({data:JSON.stringify(v)});
const peer=()=>room.peers.get('2');
try{
  room.connect();room.socket.onopen();
  recv(snap);room.send();
  assert.deepEqual(sent,[frame],'old servers get only the existing numeric movement rows');
  assert.equal(peer().name,worldIdentity(2).name);
  room.disconnect();room.connect();room.socket.onopen();
  recv({...snap,profiles:{2:profile}});
  assert.deepEqual(sent.at(-1),{profile});
  assert.equal(peer().character,profile.character);
  assert.equal(peer().name,profile.name);
  const count=sent.length;
  room.send();room.send();recv(snap);room.send();
  assert.equal(sent.length,count,'no change, no traffic');
  assert.equal(peer().character,profile.character,'omitted deltas retain a continuing seat');
  recv({...snap,profiles:{2:blankProfile}});
  assert.equal(peer().name,worldIdentity(2).name);assert.equal(peer().character,undefined);
  data.profile=blankProfile;room.send();assert.deepEqual(sent.at(-1),{profile:blankProfile});
  recv({...snap,profiles:{2:profile}});recv({...snap,nearby:[]});recv(snap);
  assert.equal(peer().name,worldIdentity(2).name,'out of range discards profile');
  room.disconnect();data.profile=profile;room.connect();room.socket.onopen();
  recv({...snap,profiles:{}});assert.deepEqual(sent.at(-1),{profile});
  let chat;room.onChat=event=>chat=event;
  recv({from:2,name:'林',chat:'Hi'});assert.equal(chat.name,'林');
  recv({...snap,profiles:{2:{...profile,name:'<i>'}}});
  assert.equal(room.status,'reconnecting','invalid values do not reach the renderer')
}finally{
  room.disconnect();globalThis.WebSocket=native;delete globalThis.document
}
console.log('Nicknames, 13 outfits, legacy fallback, profile deltas, range, resets and reconnect passed.')
