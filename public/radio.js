import {successfulLanding} from './touchdown.js';

// The audio thread owns both boundaries. Even a completely stalled main
// thread cannot advance an in-flight source into the contact exchange.
export const hold=183, end=210.8;
const overlap=.08;

// Clip 180–183.08 contains line noise before the contact call. Start on
// the very next sample at 183, then blend back into the earlier recording.
// The last sample thus leads naturally into both the first pass and repeats.
function lineNoise(context,buffer) {
  const rate=buffer.sampleRate, boundary=hold*rate;
  const loop=context.createBuffer(1,3*rate,rate);
  const clip=buffer.getChannelData(0), samples=loop.getChannelData(0);
  samples.set(clip.subarray(boundary-samples.length,boundary));
  const n=Math.round(overlap*rate);
  for(let i=0;i<n;i++) {
    const angle=Math.PI/2*i/n;
    samples[i]=clip[boundary+i]*Math.cos(angle)+samples[i]*Math.sin(angle);
  }
  return loop;
}

// Equal-power handoff into the original contact exchange. A resume inside
// the overlap must pick up both envelopes at the same point.
function fade(gain,start,elapsed,incoming) {
  const level=t=>incoming?Math.sin(t*Math.PI/2):Math.cos(t*Math.PI/2);
  const phase=Math.max(0,elapsed/overlap);
  gain.setValueAtTime(level(phase),start+phase*overlap);
  for(let i=Math.floor(phase*16)+1;i<=16;i++)
    gain.linearRampToValueAtTime(level(i/16),start+overlap*i/16);
}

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
  let context,buffer,noise,loading,failed=false,base=0,sources=[];
  // Clip position at the start of this phase, then time to the gated report.
  let offset,delay;
  function clear() {
    for(const {node,volume} of sources) {
      node.stop();
      node.disconnect();
      volume.disconnect();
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
      noise=lineNoise(context,audio);
      buffer=audio;
    } catch { fail(); }
    finally { clearTimeout(timeout); }
  }
  function source(clip,at,position,length) {
    const node=context.createBufferSource(),volume=context.createGain();
    node.buffer=clip;
    node.connect(volume);
    volume.connect(context.destination);
    sources.push({node,volume});
    node.loop=clip===noise;
    if(node.loop) node.start(at,position);
    else node.start(at,position,length);
    return volume.gain;
  }
  function exchange(elapsed) {
    const at=base+delay, progress=elapsed-delay;
    // When the original is already running straight into the exchange,
    // suppress the pending loop instead of doubling identical samples.
    const continuous=offset+delay===hold;
    if(continuous) {
      for(const {node} of sources) if(node.loop) node.stop();
    } else if(progress<overlap) {
      for(const {node,volume} of sources) {
        fade(volume.gain,at,progress,false);
        node.stop(at+overlap);
      }
    }
    const skip=Math.max(0,progress);
    if(hold+skip>=end) return;
    const gain=source(buffer,at+skip,hold+skip,end-hold-skip);
    if(!continuous && progress<overlap) fade(gain,at,progress,true);
  }
  // Schedule both flight sources up front. The audio thread can repeat only
  // the short noise buffer, even if rendering stalls past the contact call.
  function play(elapsed=0) {
    clear();
    if(!buffer || failed || offset===undefined) return;
    if(context.state!=='running') return fail();
    const now=context.currentTime, position=offset+elapsed;
    base=now-elapsed;
    if(delay===undefined || elapsed<delay+overlap) {
      if(position<hold) source(buffer,now,position,hold-position);
      if(delay===undefined || offset>hold)
        source(noise,now+Math.max(0,hold-position),Math.max(0,position-hold)%noise.duration);
    }
    if(delay!==undefined) exchange(elapsed);
  }
  return {
    activate(){return loading??=enable();},
    get enabled(){return !!buffer && !failed;},
    elapsed(){
      if(!buffer || failed) return;
      if(context.state!=='running') return fail();
      return context.currentTime-base;
    },
    restart(start) {
      offset=start;
      delay=undefined;
      play();
    },
    land(grade) {
      if(!successfulLanding(grade) || !buffer || failed || offset===undefined) {
        clear();
        offset=undefined;
        return 4;
      }
      // Keep playing the current sources through the splice, including a
      // fractional loop. No seek or gap while switching to the report.
      const now=context.currentTime;
      offset+=now-base;
      base=now;
      delay=offset>=hold?0:quietCut(buffer,offset)-offset;
      exchange(0);
      return delay+end-hold;
    },
    pause:clear,
    resume:play,
    stop(){clear();offset=undefined;}
  };
}
