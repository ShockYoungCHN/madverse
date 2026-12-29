import './flamingo.css';
import {Vector3} from 'three';
import {icon} from './interface.js';
import {FLAMINGOS,overlook} from './flamingo-trail.js';
import {FlamingoHunt,fromBird,onLand,flockReach} from './flamingo-hunt.js';
import {FlamingoFlock} from './flamingo-flock.js';

const put=(elem,s)=>{if(elem.textContent!==s)elem.textContent=s};
const action=(id,label,image,main=false)=>`<button data-do="${id}" class="${main?'primary':'pause-item'}">${icon(image,18)}${label}</button>`;
const total=FLAMINGOS.length;

export class FlockSession{
  constructor({game,hud,atlas,toast,target,isTouch,show}){
    Object.assign(this,{game,atlas,toast,target,isTouch,show});
    this.button=document.createElement('button');
    const b=this.button;
    b.id='flock-status';b.dataset.do='flock';b.hidden=true;
    b.setAttribute('aria-keyshortcuts','C');
    b.innerHTML=`<i>${icon('Bird',23)}</i>
      <span><b></b><small></small></span><strong></strong>${icon('ChevronRight',17)}`;
    this.title=b.querySelector('b');this.subtitle=b.querySelector('small');
    this.counter=b.querySelector('strong');
    this.nav=hud.querySelector('#nav');
    this.nav.append(b);
    this.pos=new Vector3()
  }
  start(replay=false){
    if(this.hunt)this.stop();
    if(!replay)this.progress??=new FlamingoHunt();
    this.hunt=this.atlas.flock=replay?new FlamingoHunt(true):this.progress;
    this.hunt.revealed=false;
    this.hunt.sync();
    this.model=new FlamingoFlock(this.game,FLAMINGOS);
    this.game.flock=this;
    this.last=null;
    this.game.force=true
  }
  stop(){
    if(!this.hunt)return;
    if(this.game.state.target?.bird)this.target(null);
    this.model.dispose();this.model=null;
    this.game.flock=this.atlas.flock=this.hunt=null;
    this.toggle(false);
    this.game.force=true
  }
  render(){
    const {state,drone}=this.game;
    this.model.update(drone?.flying?drone:state,this.hunt.found)
  }
  toggle(visible){
    this.button.hidden=!visible;
    this.nav.classList.toggle('hunting',visible);
    this.nav.classList.toggle('flock-route',!!(this.hunt&&this.game.state.target?.bird));
    if(visible)this.nav.hidden=false;
    else if(!this.game.state.target)this.nav.hidden=true
  }
  get outdoors(){
    return !this.game.interior&&!this.game.drone?.flying&&onLand(this.game.state.mode)&&!this.game.fishing.busy
  }
  get nearby(){
    return this.hunt&&this.outdoors&&!this.game.player.chair&&this.hunt.near(this.game.state)
  }
  update(){
    const {hunt,game}=this;
    if(!hunt)return;
    const visible=this.outdoors&&!game.state.target;
    this.toggle(visible);
    if(!visible)return;
    const bird=this.nearby,done=hunt.complete;
    const caption=bird?'Found one!':done?'The whole flock':hunt.revealed?hunt.current.place:'Find the flock';
    const sub=bird?this.isTouch?'Tap to collect':'Collect · C':done?'View on the hill':
      this.isTouch?'Tap for clue':this.last?'Next clue · C':'Read clue · C';
    put(this.title,caption);put(this.subtitle,sub);
    put(this.counter,hunt.count+'/'+total);
    this.button.classList.toggle('near',!!bird);
    this.button.classList.toggle('complete',done);
    const title=bird?'Return this lawn flamingo to Bascom Hill':'Find the flock · View journal';
    if(this.button.title!==title)this.button.title=title;
  }
  refresh(){
    if(!this.hunt)return;
    const {hunt,game}=this;
    const n=hunt.count;
    hunt.sync();
    if(n!==hunt.count){
      this.last=null;
      if(hunt.found.has(game.state.target?.bird))this.target(null);
      game.force=true
    }
  }
  interact(){
    const {hunt,game}=this;
    if(!hunt)return;
    if(this.nearby){
      const bird=hunt.claim(game.state);
      if(bird){
        this.last=bird;
        if(game.state.target?.bird===bird.id)this.target(null);
        game.force=true;
        this.update();
        if(!hunt.complete){
          this.toast((this.isTouch?'':bird.place+' · ')+this.flockSize+' on Bascom Hill',3100,'Bird');
          return
        }
      }
    }
    this.show()
  }
  // Keep the game canvas tappable on touch screens. Use the physical
  // ornament's height, rather than its point of contact with the grass.
  tap(x,y){
    if(!this.hunt||!this.outdoors||this.game.player.chair)return false;
    const {camera,state,player}=this.game;
    for(const b of this.model.heroes){
      if(this.hunt.found.has(b.id))continue;
      const distance=fromBird(state,b);
      if(distance>11)continue;
      const p=this.pos.set(b.x,b.y+.54,b.z).project(camera);
      if(p.z< -1||p.z>1)continue;
      const u=(p.x+1)*innerWidth*.5,v=(1-p.y)*innerHeight*.5;
      const radius=Math.max(21,.24*innerHeight/Math.max(distance,1));
      if(Math.hypot(u-x,v-y)>radius)continue;
      if(distance<=flockReach)this.interact();
      else{
        // A tap from a few metres away should close the distance
        // from the current side instead of walking through the bird.
        const t=(state.mode==='bike'?2.95:2.25)/distance;
        player.goal=[b.x+(state.x-b.x)*t,b.z+(state.z-b.z)*t]
      }
      return true
    }
    return false
  }
  get flockSize(){return Math.round(this.hunt.count*this.model.rows.length/total)}
  route(){
    const {hunt}=this;
    if(!this.outdoors||!hunt?.current)return;
    hunt.revealed=true;
    this.target(overlook(hunt.current,this.game.world,this.game.state.mode));
  }
  info(){
    const {hunt}=this;
    const {current,found,count,replay,complete,saved}=hunt;
    const near=this.nearby;
    const picture='art/activities/flock.webp';
    const src=globalThis.MENDOTA_FILES?.[picture]||'./'+picture;
    const status=replay?'Practice run · Your saved flock stays intact':saved?'Progress saves in this browser':'Saving unavailable · Keep this visit open';
    const clue=complete?'All seven are home.':near?'You found one!':current.clue;
    const help=complete?'See all '+this.flockSize+' lawn flamingos outside Bascom Hall.':
      near?near.place:count===0?
      this.isTouch?'Walk up to a pink lawn flamingo and tap it to bring it home.':'Walk up to a pink lawn flamingo and click it or press C.':
      this.last?this.last.place+' found · '+this.flockSize+' on the hill':this.flockSize+' flamingos on the hill';
    const dots=FLAMINGOS.map(b=>`<span class="${found.has(b.id)?'done':''}" title="${found.has(b.id)?b.place:'Missing'}">${icon(found.has(b.id)?'Check':'Bird',18)}</span>`).join('');
    const more=complete?'':near?action('flock-claim','Return this flamingo','Bird',true):
      `${action('dismiss',count?'Keep looking':'Start looking','Footprints',true)}
      <details class="flock-hint" ${hunt.revealed?'open':''}><summary>Need a hint?</summary><p>${current.hint}</p>
        ${this.outdoors?action('flock-route','Show route','Navigation')+
          '<small>Follow the line or '+(this.isTouch?'tap the play button':'press G')+' for a guided trip.</small>':
          'Step outside on foot or by bike to get directions.'}
      </details>`;
    const history='In fall 1979, student pranksters from the Pail and Shovel Party covered Bascom Hill with hundreds of plastic pink flamingos. Each one you find brings a whole patch back to the hill.';
    return `<section class="flock-sheet">
      ${complete?`<img src="${src}" alt="Pink lawn flamingos on Bascom Hill in Madverse">`:''}
      <div class="flock-note">
        <strong>${complete?'Bascom Hill':near?'Nearby':'Clue '+(FLAMINGOS.indexOf(current)+1)} · ${count} of ${total} found</strong>
        <div class="flock-progress">${dots}</div>
        <h3>${clue}</h3><p>${help}</p>
      </div>
      ${complete?action('flock-visit','See the flock','Camera',true):more}
      <details class="flock-story"><summary>How did they get here?</summary><p>${history}</p>
        <a href="https://www.uwalumni.com/news/flamingos-1979/" target="_blank" rel="noopener noreferrer">Wisconsin Alumni Association ${icon('ArrowUpRight',15)}</a>
      </details>
      ${complete?action('flock-replay','Hunt again','RotateCcw'):''}
      ${action('flock-leave',complete?'Leave the flock':'Leave hunt','LogOut')}
      <small>${status}</small>
    </section>`
  }
}
