// Probe both the curb and the mapped path. Check the actual folded
// sprays and their live blades at resting height.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {identity,stand} from '../src/foliage.js';
import {updateCanopy} from '../src/near-canopy.js';
import {trunkFrame} from '../src/twig-habit.js';
import {release} from '../src/mesh.js';

const read=k=>gunzipSync(readFileSync(new URL('../public/world/'+k+'.gz',import.meta.url)));
const h=read('height'),world=new Campus(JSON.parse(read('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const light={plants:new T.ShaderMaterial(),solid:new T.ShaderMaterial(),u:{highQuality:{value:1}}};
const poses=[
  // Tree x, z and a nearby walker's x, z.
  [578.3,235.2,579.59,235.88], // Cookies, curb
  [737.5,250.3,737.5,251.69],  // State, inner sidewalk
  [727.7,238.4,728.75,235.27], // taller State tree
  [139.9,136.7,140.07,138.46], // Langdon
  [-83.6,717.7,-85.63,717.54], // North Park, bank below the sidewalk
  [-2311.1,-18.2,-2309.11,-20.62] // Observatory
];
const matrix=new T.Matrix4(),point=new T.Vector3();
const camera=new T.PerspectiveCamera(64,16/9,.065,11200);
for(const [tx,tz,x,z] of poses){
  const tree=world.trees.find(t=>t[0]===tx&&t[1]===tz);
  assert(tree&&!tree[3]);
  assert(!world.collide(x,z,.219),'Blocked test position at '+[x,z]);
  const grade=world.floor(x,z);
  camera.position.set(x,grade+1.71,z);
  camera.lookAt(tx,grade+1.71,tz);
  camera.updateMatrixWorld(true);
  let blades=0,projections=0;
  const check=(p,what)=>{
    if((p.x-x)**2+(p.z-z)**2>.68**2)return;
    assert(p.y>grade+2.03,what+' too low over walk at '+[x,z]+' by tree '+tree.id);
    if(what==='Blade')blades++;else projections++
  };
  for(const lod of [0,1]){
    const group=stand([tree],world,light,lod);
    const card=group.children[0].geometry.attributes.position;
    projections=0;
    for(let i=0;i<card.count;i++)check(point.fromBufferAttribute(card,i),'Projection');
    assert(projections>0,'Missing projected leaves at LOD '+lod+' over '+[x,z]);
    if(!lod){
      updateCanopy(new Map([[0,{node:group,lod}]]),x,z,1,camera);
      for(const m of group.children)if(m.isInstancedMesh){
        const {position,tile}=m.geometry.attributes;
        for(let j=0;j<m.count;j++){
          m.getMatrixAt(j,matrix);
          if(matrix.elements[13]>grade+4.5)continue;
          for(let i=0;i<position.count;i++)if(tile.getX(i)>47.5)
            check(point.fromBufferAttribute(position,i).applyMatrix4(matrix),'Blade')
        }
      }
    }
    release(group)
  }
  assert(blades>0,'Missing foliage above '+[x,z]);
}

// On a wooded path or alongside just a road, leave the original growth
// intact. Reuse the same soil and specimen so only the setting changes.
const tree=world.trees.find(t=>t[0]===139.9&&t[1]===136.7);
const grade=world.altitude(tree[0],tree[1]);
const frame=w=>trunkFrame(tree,grade,identity(tree),w);
const road=frame(world);
assert(road.walk>grade,'Use the uphill sidewalk grade on Langdon');
// Preserve small ornamental trees and established high crowns.
for(const height of [3.3,9.2]){
  const specimen=Object.assign([tree[0],tree[1],height,0],{id:tree.id});
  assert.equal(trunkFrame(specimen,grade,identity(specimen),world).walk,null)
}
const streetTree=stand([tree],world,light,0);
for(const keep of [r=>r[0]===0,r=>r[0]!==0]){
  const isolated=Object.create(world);
  isolated.street={near:(...args)=>[...world.street.near(...args)].filter(keep)};
  const wild=frame(isolated);
  assert.equal(wild.walk,null);
  assert.deepEqual(road.path,wild.path,'Street pruning must not move the trunk');
  const untrained=stand([tree],isolated,light,0);
  const a=streetTree.children[0].geometry.attributes,b=untrained.children[0].geometry.attributes;
  assert.deepEqual(a.tile.array,b.tile.array,'Pruning changed the distribution of leaves');
  assert.notDeepEqual(a.position.array,b.position.array,'Expected low growth away from the street');
  release(untrained)
}
release(streetTree);
console.log('Verified sidewalk headroom at',poses.length,'street trees');
