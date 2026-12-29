import './world-chat.css';
import {CHAT_LIMIT,worldIdentity} from './world.js';
import {icon} from './interface.js';

// One view per public session. The capped DOM log is the only local history.
export class WorldChat{
  muted=new Set();
  constructor(room){
    this.room=room;
    this.button=document.querySelector('#tools [data-do=chat]');
    this.button.hidden=false;
    this.panel=document.getElementById('panel');
    this.view=document.createElement('div');
    this.view.innerHTML=`
      <p>Everyone on campus can read your messages. Keep personal details private.</p>
      <ol id="world-chat-log" role="log" aria-label="Campus messages"></ol>
      <form>
        <input id="world-message" aria-label="Message everyone" autocomplete="off" maxlength="${2*CHAT_LIMIT}"
          enterkeyhint="send" placeholder="Message everyone…">
        <button aria-label="Send message">${icon('ArrowUp',21)}</button>
      </form>
      <div class="chat-feedback"><span role="status"></span><small></small></div>`;
    this.log=this.view.querySelector('ol');
    this.input=this.view.querySelector('input');
    this.status=this.view.querySelector('[role=status]');
    this.count=this.view.querySelector('small');
    this.form=this.view.querySelector('form');
    this.input.oninput=()=>this.updateCount();
    this.form.onsubmit=e=>{e.preventDefault();this.send()};
    room.onChat=packet=>this.receive(packet);
    this.sync()
  }
  mount(){
    document.getElementById('world-chat').append(this.view);
    this.unread(false);
    this.log.scrollTop=this.log.scrollHeight;
    this.input.focus({preventScroll:true})
  }
  unread(value){
    this.button.classList.toggle('unread',value);
    this.button.setAttribute('aria-label',value?'Campus chat, new messages':'Campus chat')
  }
  sync(){
    if(this.state===this.room.status)return;
    this.state=this.room.status;
    if(this.state!=='live'){
      this.log.replaceChildren();this.muted.clear();this.unread(false);
      clearTimeout(this.timeout);
      this.pending=null
    }
    this.updateCount()
  }
  updateCount(){
    const n=Array.from(this.input.value.trim()).length;
    this.count.textContent=n+' / '+CHAT_LIMIT;
    this.status.textContent=this.state!=='live'?'Connecting…':n>CHAT_LIMIT?'Shorten your message.':'';
    this.form.querySelector('button').disabled=!n||n>CHAT_LIMIT||this.state!=='live'
  }
  send(){
    const text=this.input.value.trim();
    if(!text||this.state!=='live')return;
    if(this.pending||!this.room.chat(text)){
      this.status.textContent='Cannot send yet. Check your message and try again.';
      return
    }
    // Keep the draft until the server echoes it. A busy chat can reject a send.
    this.pending=text;
    this.timeout=setTimeout(()=>{
      this.pending=null;
      this.status.textContent='Delivery unconfirmed. Check chat before retrying.'
    },6000);
    this.input.focus()
  }
  receive({from,chat,chatError,name:nickname}){
    if(chatError){
      clearTimeout(this.timeout);
      this.pending=null;
      this.status.textContent=chatError==='rate'?'Chat is busy. Try again in two seconds.':'Use plain text on one line.';
      return
    }
    if(this.muted.has(from))return;
    const self=from===this.room.seat;
    if(self&&chat===this.pending){
      clearTimeout(this.timeout);
      if(this.input.value.trim()===this.pending)this.input.value='';
      this.pending=null;
      this.updateCount()
    }
    const item=document.createElement('li'),author=document.createElement('strong'),body=document.createElement('bdi');
    const bird=worldIdentity(from),color=bird.color,name=nickname||bird.name;
    author.dir='auto';
    item.style.setProperty('--bird',color);
    author.textContent=self?name+' · You':name;
    body.textContent=chat;
    item.append(author,body);
    if(!self){
      const button=document.createElement('button');
      button.textContent='Mute';
      button.setAttribute('aria-label','Mute '+name);
      button.onclick=()=>{
        this.muted.add(from);
        for(const row of [...this.log.children])if(row.dataset.sender===String(from))row.remove();
        this.status.textContent=name+' muted. ';
        const undo=document.createElement('button');
        undo.textContent='Undo';
        undo.onclick=()=>{this.muted.delete(from);this.status.textContent=''};
        this.status.append(undo)
      };
      item.dataset.sender=from;
      item.append(button)
    }
    const log=this.log,follow=log.scrollHeight-log.scrollTop-log.clientHeight<30;
    log.append(item);
    if(log.childElementCount>50)log.firstElementChild.remove();
    if(!this.panel.open||!this.view.isConnected){
      if(!self)this.unread(true)
    }else if(follow||self)log.scrollTop=log.scrollHeight
  }
  dispose(){
    clearTimeout(this.timeout);
    this.room.onChat=null;
    this.unread(false);
    this.button.hidden=true;
    this.view.remove()
  }
}
