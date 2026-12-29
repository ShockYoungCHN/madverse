// Run with node tests/flamingo-flock.mjs. No renderer or server required.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { Campus, closest, contains, dist, RAD } from '../src/geo.js'
import { FlamingoFlock, hillFlock } from '../src/flamingo-flock.js'
import { FLAMINGOS } from '../src/flamingo-trail.js'
import { lawnEdges } from '../src/lawn-ground.js'

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)))
const h=load('height')
const world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2))
const camera=new T.PerspectiveCamera(64,16/9,.065,11200)
const game={scene:new T.Scene(),camera,world,light:{u:{}}}
const birds=new FlamingoFlock(game,FLAMINGOS)
const {rows,heroes,batches,models}=birds
assert.equal(rows.length,336)
assert.equal(heroes.length,7)
assert.deepEqual(rows.map(({x,z})=>[x,z]),hillFlock(world,FLAMINGOS).map(({x,z})=>[x,z]))
assert(rows.filter(p=>p.grazing).length>80)

for(const bird of rows){
  const {x,z,y}=bird
  assert(dist(x,z,-245,195)<50) // Bounds used for the whole hill
  assert(dist(x,z,-226,198)>1.75)
  assert.equal(world.floor(x,z),y)
  assert(world.onLawn(x,z)&&!world.collide(x,z,.8))
  assert(lawnEdges(world,4*Math.floor(x/4),4*Math.floor(z/4),4).space(x,z)>.5)
  for(const p of rows)if(p!==bird)assert(dist(x,z,p.x,p.z)>1.02)
  for(const p of heroes)assert(dist(x,z,p.x,p.z)>3.5)
  for(const r of world.street.near(x,z,3))assert(closest(r[4],x,z).dist>r[1]*.5+1.46)
  for(const t of world.treesGrid.near(x,z,3))assert(dist(x,z,t[0],t[1])>1.5)
  for(const g of world.gardensGrid.near(x,z,3))assert(!contains(g,x,z)&&closest(g,x,z,true).dist>1)
  for(const wall of world.wallsGrid.near(x,z,3))assert(closest(wall[1],x,z).dist>1)
}
let found=new Set()
function view(x=-226,z=198,yaw=278,pitch=5){
  camera.position.set(x,world.floor(x,z)+1.65,z)
  camera.rotation.set(pitch*RAD,-yaw*RAD,0,'YXZ')
  camera.updateMatrixWorld(true)
  return birds.update({x,z},found)
}
const triangles=(lo,hi)=>batches.slice(lo,hi).reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
assert(view())
assert.equal(birds.count,0)
assert(batches[0].count>=1)
const first=heroes[0]
const facing=new T.Vector3(0,0,-1).transformDirection(first.matrix)
assert(Math.abs(facing.x-Math.sin(first.yaw*RAD))<1e-6)
assert(Math.abs(facing.z+Math.cos(first.yaw*RAD))<1e-6)
game.light.last='cached'
assert(!view())
assert.equal(game.light.last,'cached')
for(const hero of heroes){
  found.add(hero.id)
  assert(view())
  assert.equal(birds.count,found.size*48)
  assert.equal(game.light.last,null)
  assert(!view())
  assert(heroes.every(p=>p.taken===found.has(p.id)))
  for(const m of batches)if(m)assert(!m.userData.slots.slice(0,m.count).includes(hero.matrix))
}
const visible=triangles(0,9),shadows=triangles(9)
assert(visible>30000&&visible<125000)
assert(shadows>0&&shadows<45000)
assert(batches.length<=11)
assert.equal(batches[9].layers.mask,2)
assert.equal(batches[10].layers.mask,2)
const versions=()=>batches.map(m=>m.instanceMatrix.version)
const before=versions()
view()
assert.deepEqual(versions(),before)
game.q=0
view()
const compact=triangles(0,9)
assert(compact<visible&&triangles(9)===shadows)
game.q=1
view(-298,186,94,-9)
assert.equal(batches.slice(0,8).reduce((n,m)=>n+m.count,0),rows.length)
assert(triangles(0,9)<75000)
view(42,31,36)
assert(batches.every(m=>!m.visible&&!m.count&&!m.userData.slots.length))
// From a high drone view over the display, use distant models even for
// the ornaments directly beneath the camera.
const altitude=world.floor(-245,195)+68
camera.position.set(-245,altitude,195)
camera.rotation.set(-Math.PI/2,0,0,'YXZ')
camera.updateMatrixWorld(true)
birds.update({x:-245,z:195,y:altitude,flying:true},found)
assert.equal(triangles(0,6),0)
assert.equal(batches[6].count+batches[7].count,rows.length)
view()
assert.equal(triangles(0,9),visible)

// Every wire penetrates the local grade, but even the feeding birds'
// downward-pointing bills stay comfortably clear of the turf.
const vertex=new T.Vector3()
for(const bird of [...rows,...heroes]){
  const {position,tile}=models[bird.grazing?5:4].attributes
  let buried=0
  for(let i=0;i<position.count;i++){
    vertex.fromBufferAttribute(position,i).applyMatrix4(bird.matrix)
    const gap=vertex.y-world.floor(vertex.x,vertex.z)
    if(tile.getX(i)===3)buried+=gap<-.01
    else assert(gap>.032)
  }
  assert(buried>=6)
}
for(const shape of models){
  for(const attr of Object.values(shape.attributes))assert(attr.array.every(Number.isFinite))
  assert(shape.index.array.every(i=>i<shape.attributes.position.count))
  const {normal}=shape.attributes
  for(let i=0;i<normal.count;i++)assert(Math.abs(vertex.fromBufferAttribute(normal,i).length()-1)<.005)
}
found=new Set([heroes[0].id])
assert(view())
found=new Set([heroes[1].id])
assert(view())
assert(!heroes[0].taken&&heroes[1].taken)
found.clear()
assert(view())
assert(!birds.count)
const assets=new Set([...models,...batches,birds.shader,birds.footing].filter(Boolean))
for(const resource of assets)resource.addEventListener('dispose',()=>assets.delete(resource))
birds.dispose()
assert.equal(assets.size,0)
assert.equal(game.scene.children.length,0)
console.log('flamingo placement, grounding, collection, culling and disposal passed', {visible,compact,shadows})
