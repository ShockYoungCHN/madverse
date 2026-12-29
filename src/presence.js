// A seat can carry one snack or perform one short dance. Keep these codes
// stable across releases and in sync with server/go/activity.go.
const snacks=['brat','burger','corn','cold','beer','basket','bowl','tender','cone','cream','coffee','pizza'];
const dances=['step','twist','groove'];
const cycle=16384;
export const danceMs=4800;
export const snackLimit=snacks.length*256;
const limit=snackLimit+dances.length*cycle;
export const validActivity=n=>Number.isInteger(n)&&n>=0&&n<=limit;
export const activityLimit=frame=>frame[5]||frame[12]?0:
  Math.abs(frame[6])+Math.abs(frame[7])>5?snackLimit:limit;

// 0 clears the prop. Snacks carry an eight-bit bite counter. A dance
// carries only a change token, never a timestamp from another clock.
export function activityCode({snack,dance},frame,now=performance.now(),sender){
  const allowed=activityLimit(frame);
  // A stop after moving does not resume the interrupted gesture, even
  // if the next view update hasn't yet removed the local dance object.
  if(dance&&sender){
    if(allowed<=snackLimit)sender.interruptedDance=dance.started;
    if(sender.interruptedDance===dance.started)return 0
  }
  if(!allowed)return 0;
  if(dance){
    const i=dances.indexOf(dance.kind),t=dance.started;
    if(i>=0&&allowed>snackLimit&&Number.isFinite(t)&&t>=0&&t<=now&&now-t<danceMs)
      return snackLimit+1+i*cycle+Math.floor(t)%cycle;
    return 0
  }
  if(snack){
    const i=snacks.indexOf(snack.kind),n=snack.bite;
    if(i>=0&&Number.isInteger(n)&&n>=0&&n<=255)return 1+i*256+n
  }
  return 0
}

// Private HTTPS and the unordered direct channel can cross in flight.
// Compare their pose sequence numbers without touching pose interpolation.
export function receiveActivity(peer,code,now,seq=0){
  if(!validActivity(code)||seq<(peer.activitySeq??0))return;
  if(seq){
    peer.activitySeq=seq;
    if(seq<=(peer.busySeq??0)||code>snackLimit&&seq<=(peer.walkingSeq??0))code=0
  }
  if((peer.activity??0)===code)return;
  peer.activity=code;
  peer.snack=peer.dance=undefined;
  if(code>snackLimit){
    const kind=dances[Math.floor((code-snackLimit-1)/cycle)];
    peer.dance={kind,started:now}
  }else if(code){
    peer.snack={kind:snacks[(code-1)>>8],bite:(code-1)&255}
  }
}

// Do not restart a timed-out dance when another snapshot repeats it.
export function checkActivity(peer,frame,now){
  if(peer.dance&&now-peer.dance.started>=danceMs)peer.dance=undefined;
  if(!frame)return;
  const allowed=activityLimit(frame);
  // Direct poses can overtake a prop change, including its first packet.
  if(frame[11]){
    if(!allowed)peer.busySeq=Math.max(peer.busySeq??0,frame[0]);
    if(allowed<=snackLimit)peer.walkingSeq=Math.max(peer.walkingSeq??0,frame[0])
  }
  if(peer.activity>allowed)receiveActivity(peer,0,now,peer.activitySeq?frame[0]:0)
}
