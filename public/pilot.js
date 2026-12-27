import {PerspectiveCamera} from './vendor/three/r180/three.module.js';
import {run,replay,landingReplay,endTick,hz,ft,deg,seconds,reserve,trapped} from './flight.js';

import {report} from './report.js';
import {assess} from './touchdown.js';
import {timings} from "./timing.js";

import {panel,pose,instruments,fov,baffle,windowCull} from './cockpit.js';

// Day 6 supplies a radio transport. Never start the uncut inspection recording.
export function fly(canvas,renderer,scene,ground,automatic,scale=1,cockpit=false,radio=null,shadow=null) {
  const camera = new PerspectiveCamera(cockpit?fov:55,1,.25,85000);
  const update=cockpit && panel();
  const cull=cockpit && windowCull(camera,scene);
  const fit=cockpit && baffle(camera,scene);
  const intro=cockpit && document.querySelector('#intro');
  const status=cockpit && document.querySelector('#status');
  let ready=!cockpit || automatic, paused=false,stop='';
  const sheet=cockpit && document.querySelector('#report');
  let hud,taught=false;
  if (!cockpit) {
    document.body.classList.add('flight');
    hud = document.createElement('pre');
    document.querySelector('main').prepend(hud);
    document.querySelector('footer').append('Flight data · NASA / Grumman');
  }
  const held = new Map();
  let flight,stats,start,last,raf;
  function reset() {
    cancelAnimationFrame(raf);
    held.clear();
    paused=false;
    stop='';
    if (cockpit) {
      if(ready) intro.hidden=true;
      status.hidden=true;
      sheet.hidden=true;
      sheet.innerHTML='';
      if (ready) radio?.restart();
    }
    const benchmark=automatic===true;
    flight = run(ground,benchmark?replay:automatic?landingReplay:[],benchmark?endTick:Infinity,
      cockpit && !benchmark?assess:null);
    stats = timings();
    window.flight = {...flight,stats};
    start = last = undefined;
    if (ready) raf = requestAnimationFrame(frame);
    else draw();
  }
  function pause(value) {
    if (!ready || stop || paused===value) return;
    paused=value;
    cancelAnimationFrame(raf);
    if (paused) {
      radio?.pause();
      // Discard unconsumed edges and release every active control at resume.
      if (!automatic) {
        const {events,state}=flight;
        while(events.length && events.at(-1)[0]>=state.tick) events.pop();
        const active=new Set();
        for(const [,key,down] of events) down?active.add(key):active.delete(key);
        for(const key of active) events.push([state.tick,key,false]);
        held.clear();
      }
    } else {
      start=last=undefined;
      radio?.resume();
      raf=requestAnimationFrame(frame);
    }
    if(cockpit) {
      status.hidden=!paused;
      status.textContent='PAUSED　 ESC TO RESUME';
    } else draw();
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
    if (!ready) return;
    if ((e.type==='keydown' && (e.ctrlKey || e.metaKey || e.altKey)) || !/^(Escape|Space|Key[WASDQER]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code==='Space') {
      if (cockpit && flight.state.result && e.type==='keydown') {
        automatic=false;
        reset();
      }
      return;
    }
    if (e.code==='Escape') {
      if(e.type==='keydown') pause(!paused);
      return;
    }
    if (e.code==='KeyR') {
      if (e.type==='keydown') reset();
    } else if(!paused && !stop) change(e.code,e.type==='keydown',e.timeStamp);
  }
  addEventListener('keydown',key);
  addEventListener('keyup',key);
  addEventListener('blur',e=>cockpit?pause(true):held.forEach((_,k)=>change(k,false,e.timeStamp)));
  addEventListener('visibilitychange',()=>{ if(document.hidden) pause(true); });
  addEventListener('resize',()=>{ if(!ready || paused || stop) draw(); });
  if(cockpit && !automatic) {
    const button=intro.querySelector('button');
    button.disabled=false;
    button.textContent='Start descent';
    button.onclick=()=>{
      radio?.activate();
      ready=true;
      reset();
    };
  }
  function frame(now) {
    const s = flight.state;
    start ??= now-s.tick*1000/hz;
    if (last!==undefined) stats.frame(s.tick,now-last,renderer.info?.render ?? {calls:0,triangles:0});
    last = now;
    stop = flight.advance(now-start);
    draw();
    if (!stop) raf = requestAnimationFrame(frame);
    else {
      radio?.stop();
      if(cockpit && s.result) {
        const teach=!taught && s.result.grade==='CRASH' && ['drift','tilt'].includes(s.result.cause);
        taught ||= teach;
        sheet.innerHTML=report(s,teach);
        sheet.hidden=false;
      } else if(cockpit) {
        status.hidden=false;
        const p=stats.phases.total;
        status.textContent=stop.toUpperCase()+' · FLIGHT ENDED\nR TO RESTART'+
          (automatic && p?'\n'+p.fps.toFixed(1)+' FPS · '+p.frames+' frames · '+p.slow+' slow ('+
          p.slowPct.toFixed(1)+'%)\n'+stats.size+' · worst '+stats.worst+' s':'');
      }
      if(automatic || !cockpit) {
        console.table(stats.report());
        console.table(flight.checkpoints);
      }
    }
  }
  function draw() {
    const s=flight.state;
    const {clientWidth:w,clientHeight:h} = canvas;
    const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
    if (canvas.width!==width || canvas.height!==height || camera.aspect!==w/h) {
      renderer.setSize(width,height,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
      if(cockpit) fit();
    }
    stats.size=width+"×"+height;
    pose(camera,s,cockpit);
    ground.decorate?.(s);
    if(cockpit) cull();
    if(shadow) {
      renderer.info.reset();
      shadow(s);
    }
    renderer.render(scene,camera);
    if(cockpit) return update(instruments(s,ground));
    const f = n=>n.toFixed(1), feet = n=>f(n/ft);
    const agl = s.y-ground(s.x,s.z);
    const p = stats.phases.total;
    hud.textContent = [
      (automatic?'REPLAY':'P66')+'  '+f(s.tick/hz)+' s   '+(stop||(paused?'PAUSED':'R restart')),
      'AGL '+(Number.isFinite(agl)?feet(agl):'—')+' ft   DOWN '+feet(-s.vy)+' / CMD '+feet(s.down)+' ft/s',
      'FWD '+feet(-s.vx)+'   RIGHT '+feet(-s.vz)+' ft/s',
      'TILT   FWD '+f(s.pitch/deg)+'°   RIGHT '+f(s.roll/deg)+'°',
      'DPS '+f(s.thrust/1000)+' kN   PROP '+f(s.prop)+' kg',
      'HOVER '+f(seconds(s))+' s before reserve ('+Math.round(reserve)+' kg + '+Math.round(trapped)+' trapped)',
      automatic?'Tick '+s.tick+'   R restart':'W/S pitch   A/D roll   Q/E less/more down',
      p?f(p.fps)+' FPS   '+width+'×'+height+'   '+p.slow+' slow   worst '+stats.worst+' s':''
    ].join('\n');
  }
  reset();
}
