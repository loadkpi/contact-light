import {PerspectiveCamera} from './vendor/three/r180/three.module.js';
import {run,replay,endTick,hz,ft,deg,seconds,reserve,trapped} from './flight.js';

function timings() {
  const phases = {};
  function sample(name,ms) {
    const p = phases[name] ??= {frames:0,ms:0,slow:0,max:0};
    p.frames++;
    p.ms += ms;
    p.max = Math.max(p.max,ms);
    if (ms>1000/30) p.slow++;
    p.fps = p.frames*1000/p.ms;
    p.mean = p.ms/p.frames;
  }
  return {phases,frame(tick,ms) {
    if (ms<=0) return;
    sample('total',ms);
    sample(tick<30*hz?'0–30':tick<90*hz?'30–90':'90+',ms);
  },get worst() {
    return Object.keys(phases).filter(k=>k!=='total').sort((a,b)=>phases[b].mean-phases[a].mean)[0];
  }};
}

export function fly(canvas,renderer,scene,ground,automatic,scale=1) {
  document.body.classList.add('flight');
  const hud = document.createElement('pre');
  document.querySelector('main').prepend(hud);
  document.querySelector('footer').append('Flight data · NASA / Grumman');
  const camera = new PerspectiveCamera(55,1,.25,85000);
  const held = new Map();
  let flight,stats,start,last,raf;
  function reset() {
    cancelAnimationFrame(raf);
    held.clear();
    flight = run(ground,automatic?replay:[],automatic?endTick:Infinity);
    stats = timings();
    window.flight = {...flight,stats};
    start = last = undefined;
    raf = requestAnimationFrame(frame);
  }
  function change(key,pressed,time) {
    if (automatic || pressed===held.has(key)) return;
    // A slow frame can span both edges. Keep event order and give taps a tick.
    const elapsed = start===undefined ? 0 : time-start;
    let tick = Math.max(flight.state.tick, Math.floor(elapsed*hz/1000),
      flight.events.at(-1)?.[0] ?? 0);
    if (pressed) held.set(key,tick);
    else {
      tick = Math.max(tick,held.get(key)+1);
      held.delete(key);
    }
    flight.events.push([tick,key,pressed]);
  }
  function key(e) {
    if ((e.type==='keydown' && (e.ctrlKey || e.metaKey || e.altKey)) || !/^(Key[WASDQER]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code==='KeyR') {
      if (e.type==='keydown') reset();
    } else change(e.code,e.type==='keydown',e.timeStamp);
  }
  addEventListener('keydown',key);
  addEventListener('keyup',key);
  addEventListener('blur',e=>held.forEach((_,k)=>change(k,false,e.timeStamp)));
  function frame(now) {
    const s = flight.state;
    start ??= now;
    if (last!==undefined) stats.frame(s.tick,now-last);
    last = now;
    const stop = flight.advance(now-start);
    const {clientWidth:w,clientHeight:h} = canvas;
    const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
    if (canvas.width!==width || canvas.height!==height || camera.aspect!==w/h) {
      renderer.setSize(width,height,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    }
    camera.position.set(s.x,s.y+4,s.z);
    camera.rotation.set(-s.pitch,Math.PI/2,-s.roll,'YXZ');
    camera.rotateX(-26*deg);
    renderer.render(scene,camera);
    const f = n=>n.toFixed(1), feet = n=>f(n/ft);
    const agl = s.y-ground(s.x,s.z);
    const p = stats.phases.total;
    hud.textContent = [
      (automatic?'REPLAY':'P66')+'  '+f(s.tick/hz)+' s   '+(stop||'R restart'),
      'AGL '+(Number.isFinite(agl)?feet(agl):'—')+' ft   DOWN '+feet(-s.vy)+' / CMD '+feet(s.down)+' ft/s',
      'FWD '+feet(-s.vx)+'   RIGHT '+feet(-s.vz)+' ft/s',
      'TILT   FWD '+f(s.pitch/deg)+'°   RIGHT '+f(s.roll/deg)+'°',
      'DPS '+f(s.thrust/1000)+' kN   PROP '+f(s.prop)+' kg',
      'HOVER '+f(seconds(s))+' s before reserve ('+Math.round(reserve)+' kg + '+Math.round(trapped)+' trapped)',
      automatic?'Tick '+s.tick+'   R restart':'W/S pitch   A/D roll   Q/E less/more down',
      p?f(p.fps)+' FPS   '+width+'×'+height+'   '+p.slow+' slow   worst '+stats.worst+' s':''
    ].join('\n');
    if (!stop) raf = requestAnimationFrame(frame);
    else {
      console.table(stats.phases);
      console.table(flight.checkpoints);
    }
  }
  reset();
}
