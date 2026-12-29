// Ordinary downtown buildings show the wall, color and type noted from
// street photographs, at every distance.
// Run with node tests/street-finishes.mjs. No browser or network required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Campus} from '../src/geo.js';
import {Batch} from '../src/mesh.js';
import {building} from '../src/architecture.js';
import {streetSpec,streetSpecs} from '../src/street-specs.js';
import {finishes,paint} from '../src/street-finishes.js';
import {STREET_BRICK,CUT_STONE,PANELS,SIDING} from '../src/landmark-surfaces.js';

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=load('height'),world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const tiles={brick:STREET_BRICK,fieldstone:9,stone:CUT_STONE,concrete:CUT_STONE,panel:PANELS,stucco:SIDING,clapboard:SIDING,shingle:SIDING};
const types=new Set([undefined,'house','walkup','slab','modern','shop']);
const mapped=new Map(world.buildings.map(b=>[b[0],b])),count={};
for(const [id,seen] of finishes){
  const b=mapped.get(id),where='Building '+id;
  assert(b,where+' is not on the map');
  assert(!streetSpecs.has(id),where+' already has its own model');
  assert(types.has(seen.type)&&seen.wall in tiles,where+' has an unknown type or wall');
  const spec=streetSpec(b,world),tint=paint(id,seen.wall,seen.color);
  assert(spec,where+' has no street model to correct');
  if(seen.type==='house'&&seen.roof&&seen.roof!=='flat')assert(spec.covered||!spec.eave,where+' lost its pitched roof');
  if(seen.type&&seen.type!=='house')assert(!spec.eave,where+' became a house');
  for(let lod=0;lod<3;lod++){
    const m=new Batch();
    building(m,b,world,lod);
    let found=0;
    for(let i=0;i<m.tile.length;i++)
      // Far away, a wall and its windows share one combined surface.
      if((lod===2||m.tile[i]===tiles[seen.wall])&&tint.every((c,k)=>Math.abs(c-m.col[i*3+k])<1e-4))found++;
    assert(found>=12,`${where} shows ${found} corners of ${seen.color} ${seen.wall} at level ${lod}`)
  }
  count[seen.type??'as mapped']=(count[seen.type??'as mapped']??0)+1
}
console.log(finishes.size+' buildings match their photographs',JSON.stringify(count))
