// URL=http://127.0.0.1:5174/ OUT=../scratch node tests/recumbent-live.mjs
// Run on the development server. These are gameplay frames, so the
// first-person rig is drawn after exposure and atmospheric effects.
import {strict as assert} from 'node:assert';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {launch} from './screen.mjs';
import {travelSpeed} from '../src/travel-speeds.js';

const cruise=travelSpeed('recumbent'),sprint=travelSpeed('recumbent',true);
const cases=[
  ['path',1184,666,'lakeshore',289,-3,0,0,cruise,false],
  ['return',1184,666,'lakeshore',291,-14,3.14,-.24,sprint,false],
  ['portrait',393,852,'terrace',322,-6,.65,.31,cruise,false],
  ['down',360,786,'lakeshore',283,-75,4.71,1,sprint,false],
  ['tower',1144,664,'bascom',98,-4,1.66,0,cruise,true],
  ['dusk',1184,666,'lakeshore',264,-9,4.71,.61,cruise,true],
  ['fall',1600,900,'lakeshore',288,-5,3.48,.02,cruise,false,-709,-103.5],
  ['sunset',1600,900,'lakeshore',278,-5,.02,.32,sprint,true],
  ['hill',1600,900,'bascom',94,-3,3.52,-.09,cruise,true],
  ['water',1600,900,'lakeshore',293,-5,6.12,-.11,cruise,true,-708,-104]
];
const {browser,page,errors}=await launch(cases[0][1],cases[0][2],process.env.MOBILE==='1');
const quality=process.env.Q||'0';
try{
  await page.waitForFunction(()=>window.tour,null,{timeout:95000});
  for(const [id,width,height,place,yaw,pitch,phase,turn,speed,afternoon,x,z] of cases){
    if(process.argv.length>2&&!process.argv.includes(id))continue;
    await page.setViewportSize({width,height});
    const result=await page.evaluate(async args=>{
      const {game:g,state,settings,player,atlas}=tour;
      const {place,yaw,pitch,phase,turn,speed,afternoon,x,z,quality}=args;
      settings.quality=quality;settings.reduce=false;
      state.mode='recumbent';
      if(g.light.afternoon!==afternoon)await g.setAfternoon(afternoon);
      const from=atlas.pins.find(p=>p.place.id===place).place;
      g.relocate({...from,x:x??from.x,z:z??from.z,yaw,pitch});
      Object.assign(player,{speed,turn,bob:1,distance:3.74,tilt:-turn*Math.min(1,speed/12)*.095});
      const bike=g.recumbent,parts=[];
      let draws=0,tris=0;
      bike.root.traverse(m=>{
        if(m.isMesh){
          parts.push(m);
          m.onAfterRender=()=>{draws++;tris+=m.geometry.index.count/3}
        }
      });
      bike.phase=phase;bike.lastYaw=null;
      g.render(0,{force:true});
      const jpeg=g.canvas.toDataURL('image/jpeg',.978).split(',')[1];
      const summary={draws,tris,width:g.canvas.width,height:g.canvas.height,
        afternoon:g.light.afternoon,compact:g.compact,
        swatch:bike.mat.uniforms.swatch.value.image.width,
        shared:bike.mat.uniforms.sun.value===g.light.sun};
      bike.render(g.renderer,g.camera,player,0,true,false);
      summary.photoDraws=draws-summary.draws;
      summary.gl=g.renderer.getContext().getError();
      for(const mesh of parts)mesh.onAfterRender=()=>{};
      return {summary,jpeg}
    },{place,yaw,pitch,phase,turn,speed,afternoon,x,z,quality});
    const {summary,jpeg}=result;
    console.log(id,summary);
    assert.equal(summary.gl,0);assert.equal(summary.photoDraws,0);
    assert.equal(summary.afternoon,afternoon);
    assert.equal(summary.shared,true);assert.equal(summary.swatch,128);
    assert(summary.draws>=8&&summary.draws<=9&&summary.tris<20000);
    assert.deepEqual(errors,[]);
    writeFileSync(join(process.env.OUT||'../scratch',(process.env.TAG||'recumbent-')+id+'.jpg'),Buffer.from(jpeg,'base64'))
  }
}finally{await browser.close()}
