import {successfulLanding} from './touchdown.js';

// The audio thread owns both boundaries. Even a completely stalled main
// thread cannot advance an in-flight source into the contact exchange.
export const hold=183, end=210.8;

// For early contact let the current transmission finish. Find 240 ms
// of line noise, with the cut in the middle. Never look beyond the gate.
export function quietCut(buffer,from) {
  const pcm=buffer.getChannelData(0), rate=buffer.sampleRate;
  const n=Math.round(rate*.02);
  let quiet=0;
  for(let i=Math.ceil(from*rate);i+n<=hold*rate;i+=n) {
    let power=0;
    for(let j=i;j<i+n;j++) power+=pcm[j]*pcm[j];
    quiet=power/n<.00063?quiet+1:0;
    if(quiet===12) return (i-5*n)/rate;
  }
  return hold;
}

export function radio(onFailure,open=()=>new AudioContext(),load=async()=>{
  const response=await fetch('./assets/radio.mp3');
  if(!response.ok) throw Error('Missing recording');
  return response.arrayBuffer();
}) {
  let context,buffer,loading,failed=false,base=0,plan=[],sources=[];
  function clear() {
    for(const node of sources) {
      node.stop();
      node.disconnect();
    }
    sources=[];
  }
  function fail() {
    clear();
    failed=true;
    onFailure();
  }
  async function enable() {
    let timeout;
    try {
      context=open();
      const decode=load().then(bytes=>context.decodeAudioData(bytes));
      const [,audio]=await Promise.race([
        Promise.all([context.resume(),decode]),
        new Promise((_,reject)=>{timeout=setTimeout(reject,8000);})
      ]);
      if(audio.duration<end || context.state!=='running') throw Error('Radio unavailable');
      buffer=audio;
    } catch { fail(); }
    finally { clearTimeout(timeout); }
  }
  // Segments are [clip start, clip end]. Resuming rebuilds only the
  // unplayed suffix. No asynchronous callback starts or chains sources.
  function play(elapsed=0) {
    clear();
    if(!buffer || failed) return;
    if(context.state!=='running') return fail();
    base=context.currentTime-elapsed;
    let at=0;
    for(const [a,b] of plan) {
      const skip=Math.max(0,elapsed-at);
      if(a+skip<b) {
        const node=context.createBufferSource();
        node.buffer=buffer;
        node.connect(context.destination);
        sources.push(node);
        node.start(base+at+skip,a+skip,b-a-skip);
      }
      at+=b-a;
    }
  }
  return {
    activate(){return loading??=enable();},
    get enabled(){return !!buffer && !failed;},
    elapsed(){
      if(!buffer || failed) return;
      if(context.state!=='running') return fail();
      return context.currentTime-base;
    },
    restart(offset) {
      plan=[[offset,hold]];
      play();
    },
    land(grade) {
      if(!successfulLanding(grade) || !buffer || failed) {
        clear();
        plan=[];
        return 4;
      }
      const from=Math.min(hold,plan[0][0]+context.currentTime-base);
      const cut=quietCut(buffer,from);
      plan=[[from,cut],[hold,end]];
      play();
      return cut-from+end-hold;
    },
    pause:clear,
    resume:play,
    stop(){clear();plan=[];}
  };
}
