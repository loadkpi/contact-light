import {hz} from './flight.js';

// Sort only on demand, outside the render loop.
export function timings() {
  const phases = {}, samples = {};
  function sample(name,ms,{calls,triangles}) {
    const p = phases[name] ??= {frames:0,ms:0,slow:0,max:0};
    (samples[name] ??= []).push(ms);
    p.frames++;
    p.ms += ms;
    p.max = Math.max(p.max,ms);
    if (ms>1000/30) p.slow++;
    p.fps = p.frames*1000/p.ms;
    p.mean = p.ms/p.frames;
    p.slowPct = 100*p.slow/p.frames;
    p.calls = (p.calls??0)+(calls-(p.calls??0))/p.frames;
    p.triangles = (p.triangles??0)+(triangles-(p.triangles??0))/p.frames;
  }
  return {phases,frame(tick,ms,render) {
    if (ms<=0) return;
    sample('total',ms,render);
    sample(tick<0?'approach':tick<30*hz?'0–30':tick<90*hz?'30–90':'90+',ms,render);
  },report() {
    for(const [name,list] of Object.entries(samples)) {
      const sorted=list.slice().sort((a,b)=>a-b);
      for(const q of [50,95,99]) phases[name]['p'+q]=sorted[Math.ceil(q*list.length/100)-1];
    }
    return phases;
  },get worst() {
    return Object.keys(phases).filter(k=>k!=='total').sort((a,b)=>phases[b].mean-phases[a].mean)[0];
  }};
}
