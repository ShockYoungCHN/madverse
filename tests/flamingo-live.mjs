// Exercise the full hunt through the game UI. Advance the same guide
// and player simulation between frames for software WebGL test machines.
import assert from 'node:assert/strict';
import {launch} from './screen.mjs';
import {FLAMINGOS} from '../src/flamingo-trail.js';

const phone=process.env.MOBILE==='1',url=new URL(process.env.URL||'http://127.0.0.1:5174/');
url.search='?quality=performance&rt=off&'+(phone?'start=terrace':'start=bascom&hunt=flamingos');
process.env.URL=url.href;
const {browser,page,errors,shot,key}=await launch(phone?390:1176,phone?844:715,phone);
const hit=q=>phone?page.tap(q):page.click(q);
const wait=fn=>page.waitForFunction(fn,null,{timeout:145000});
const capture=async name=>{if(process.env.CAPTURE){
  await page.waitForTimeout(280);
  await shot(name)
}};
const view=()=>page.evaluate(()=>[tour.view(),tour.state.mode,tour.flock.hunt?.count,tour.state.target?.id,tour.flock.nearby?.id,tour.guide.reason,document.querySelector('#panel[open]')?.dataset.name]);
const open=()=>wait(()=>window.tour&&tour.view()==='pause'&&document.querySelector('#panel[data-name=flock][open]'));
const dismiss=()=>hit('#panel .primary[data-do=dismiss]');
try{
  page.setDefaultTimeout(100000);
  if(phone){
    await hit('#title [data-do=activities]');
    await capture('menu');
    await hit('[data-outing=flock]')
  }else await hit('#play');
  await open();
  await capture('clue');
  assert.equal(await page.locator('.flock-progress span').count(),7);
  assert.equal(await page.locator('.flock-progress span.done').count(),0);
  await dismiss();
  await wait(()=>tour.view()==='game');
  await capture('start');
  const toggleRun=()=>phone?hit('#run-button'):key('r');
  await toggleRun();
  assert.equal(await page.getAttribute('#run-button','aria-pressed'),'true');
  await toggleRun();
  assert.equal(await page.getAttribute('#run-button','aria-pressed'),'false');
  if(phone)await hit('#flock-status');else await key('c');
  await open();
  for(let i=0;i<FLAMINGOS.length;i++){
    const current=FLAMINGOS[i];
    assert.equal(await page.locator('.flock-progress span.done').count(),i);
    assert.equal(await page.textContent('.flock-note h3'),current.clue);
    await hit('.flock-hint summary');
    if(!i)await capture('hint');
    await hit('[data-do=flock-route]');
    await wait(()=>tour.view()==='game'&&tour.state.target?.bird);
    assert.equal(await page.evaluate(()=>tour.state.target.bird),current.id);
    if(i===2){
      await key('m');
      await wait(()=>tour.view()==='map');
      await capture('map');
      await key('Escape');
      await wait(()=>tour.view()==='game')
    }
    if(phone)await hit('[data-do=follow]');else await key('g');
    const stats=await page.evaluate(()=>{
      const {guide,game,state}=tour;
      let steps=0,metres=0;
      while(guide.active&&steps++<2200)metres+=guide.tick(.2);
      return {reason:guide.reason,distance:Math.round(metres),which:state.target?.id,error:game.renderer.getContext().getError()}
    });
    console.log(current.id,stats);
    assert.equal(stats.reason,'arrived');assert.equal(stats.error,0);
    await wait(()=>tour.flock.nearby&&!tour.state.target&&!document.querySelector('#flock-status').hidden);
    assert.equal((await view())[4],current.id);
    if(!i||process.env.ALL){
      await page.waitForFunction(()=>Math.hypot(tour.game.camera.position.x-tour.state.x,tour.game.camera.position.z-tour.state.z)<.25);
      await capture('bird-'+i)
    }
    if(phone&&i===0){
      const [x,y]=await page.evaluate(()=>{
        const b=tour.flock.model.heroes[0],cam=tour.game.camera;
        const p=cam.position.clone().set(b.x,b.y+.54,b.z).project(cam);
        return [(p.x+1)*innerWidth*.5,(1-p.y)*innerHeight*.5]
      });
      await page.touchscreen.tap(x,y)
    }else if(phone||i%2)await hit('#flock-status');
    else await key('c');
    await page.waitForFunction(n=>tour.flock.hunt.count===n,i+1);
    if(i===6)break;
    if(i===0){
      await capture('first-claim');
      if(phone)await hit('#hud [data-do=bike]');else await key('2');
      await wait(()=>tour.state.mode==='bike');
      await wait(()=>tour.flock.model.count===48)
    }
    await hit('#flock-status');
    await open()
  }
  await open();
  assert.equal(await page.locator('.flock-progress span.done').count(),7);
  assert.equal(await page.evaluate(()=>tour.flock.hunt.complete),true);
  await capture('finish');
  await hit('[data-do=flock-visit]');
  await wait(()=>tour.view()==='game'&&tour.flock.model.count===336);
  await capture('flock');
  await hit('#flock-status');
  await hit('[data-do=flock-replay]');
  await open();
  assert.equal(await page.evaluate(()=>tour.flock.hunt.count),0);
  await hit('[data-do=flock-leave]');
  await wait(()=>tour.view()==='game'&&!tour.game.flock&&!tour.atlas.flock);
  assert.equal(await page.evaluate(()=>!!tour.game.scene.getObjectByName('Bascom Hill · flamingos')),false);
  await hit('#tools [data-do=pause]');
  await hit('#panel [data-do=activities]');
  await hit('[data-outing=flock]');
  await open();
  assert.equal(await page.evaluate(()=>tour.flock.hunt.count),7);
  await hit('[data-do=flock-leave]');
  await wait(()=>tour.view()==='game'&&!tour.game.flock);
  assert.deepEqual(errors,[]);
  console.log('Passed all seven birds, replay, resume and leave. Mobile',phone)
}catch(error){
  console.log(await view().catch(()=>null));
  await capture('error').catch(()=>{});
  throw error
}finally{await browser.close()}
