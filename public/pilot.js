import {PerspectiveCamera} from './vendor/three/r180/three.module.js';
import {run,replay,landingReplay,offsetReplay,endTick,hz,ft,deg,seconds,reserve,trapped} from './flight.js';

import {marker} from './marker.js?v=6b0854204f';
import {report} from './report.js?v=3dd4f9abb0';
import {assess,successfulLanding} from './touchdown.js';
import {impactShot,skipImpact} from './impact.js?v=9e3851e674';
import {timings} from "./timing.js";

import {panel,pose,instruments,fov,baffle,windowCull,classicTaper,darkTaper} from './cockpit.js?v=9a1c245ad4';

import {approach,duration,guidanceText} from './approach.js';
import {plume,decay} from './dust.js?v=f3ab31583a';
import {surround} from './surround.js?v=41f7f92646';
import {chasePose,chaseFov,chaseOrbit,exterior} from './chase.js?v=dcba061b24';

export function fly(canvas,renderer,scene,ground,automatic,scale=1,cockpit=false,radio=null,shadow=null,withApproach=false,view={}) {
  const camera = new PerspectiveCamera(cockpit?fov:55,1,.25,85000);
  let chase=cockpit && view.chase===true,lander,impact;
  // Select the strip before measuring the canvas, including on paused switches.
  function setView() {
    canvas.setAttribute?.('data-view',impact||chase?'chase':'cockpit');
    canvas.toggleAttribute?.('data-impact',!!impact);
    canvas.setAttribute?.('aria-label',impact?'Exterior view of Eagle after impact':
      chase?'Chase view. Drag with the left or right mouse button to look around Eagle.':'View west from Eagle');
  }
  if(cockpit) setView();
  const update=cockpit && panel();
  const guide=cockpit && marker(ground,scene);
  let showMarker=view.marker!==false;
  const cull=cockpit && windowCull(camera,scene);
  const fit=cockpit && baffle(camera,scene);
  let lastTaper,surroundView;
  const intro=cockpit && document.querySelector('#intro');
  const status=cockpit && document.querySelector('#status');
  const integrated=automatic==='integrated';
  const path=withApproach && approach(ground);
  let ready=!cockpit || (automatic && !integrated), paused=false,stop='';
  let ending=0,elapsed=0,offset=0,loading=false,retryAt=0;
  // Elapsed is relative to the most recent start, skip, retry or contact.
  // With sound the audio device is the clock. Silent runs use RAF time.
  const sheet=cockpit && document.querySelector('#report');
  const badge=cockpit && document.getElementById('replayBadge');
  const back=cockpit && document.getElementById('backToGame');
  const orbit=cockpit ? chaseOrbit(canvas,()=>chase && !impact && sheet.hidden,
    ()=>!ready || paused || (!!stop && !ending),draw) : null;
  let hud,taught=false;
  if (!cockpit) {
    document.body.classList.add('flight');
    hud = document.createElement('pre');
    document.querySelector('main').prepend(hud);
    document.querySelector('footer').append('Flight data · NASA / Grumman');
  }
  const held = new Map();
  let flight,stats,start,last,raf;
  function clearImpact() {
    if(!impact) return;
    impact.dispose();
    impact=null;
    setView();
  }
  function reset(fromStart=false) {
    clearImpact();
    orbit?.reset();
    ending=elapsed=0;
    offset=fromStart?-duration:0;
    cancelAnimationFrame(raf);
    held.clear();
    paused=false;
    stop='';
    if (cockpit) {
      if(ready) intro.hidden=true;
      status.hidden=true;
      badge.hidden=!ready || !automatic;
      if(automatic) (ready?badge:document.getElementById('startActions')).append(back);
      sheet.hidden=true;
      sheet.innerHTML='';
      if (ready) radio?.restart(duration+offset);
    }
    const benchmark=automatic===true;
    const inputs=automatic==='offset'?offsetReplay:landingReplay;
    flight = run(ground,benchmark?replay:automatic?inputs:[],benchmark?endTick:Infinity,
      cockpit && !benchmark?assess:null);
    if(fromStart) Object.assign(flight.state,path(-duration*hz));
    stats = timings();
    window.flight = {...flight,stats,get view(){return impact||chase?'chase':'cockpit';},get phase(){
      return !ready?'opening':impact?'impact':ending?'landing':stop?'results':flight.state.tick<0?'approach':'manual';
    },get paused(){return paused;}};
    start = last = undefined;
    if (ready) raf = requestAnimationFrame(frame);
    else draw();
  }
  function pause(value) {
    orbit?.release();
    if (!ready || (stop && !ending) || paused===value) return;
    paused=value;
    cancelAnimationFrame(raf);
    if (paused) {
      if(!impact) {
        elapsed=radio?.elapsed?.()??elapsed;
        radio?.pause();
      }
      // Discard unconsumed edges and release every active control at resume.
      if (!automatic && !stop) {
        const {events,state}=flight;
        while(events.length && events.at(-1)[0]>=state.tick) events.pop();
        const active=new Set();
        for(const [,key,down] of events) down?active.add(key):active.delete(key);
        for(const key of active) events.push([state.tick,key,false]);
        held.clear();
      }
    } else {
      start=last=undefined;
      if(!impact) radio?.resume(elapsed);
      raf=requestAnimationFrame(frame);
    }
    if(cockpit) {
      status.hidden=!paused;
      status.textContent='PAUSED　 ESC TO RESUME';
    } else draw();
  }
  function change(key,pressed,time) {
    if (automatic || pressed===held.has(key)) return;
    // A slow frame can span P66. Date the key, even if the last draw was AUTO.
    // Before the first frame after retry, the radio clock may already be running.
    const manualMs = last===undefined ? (offset+(radio?.elapsed?.()??elapsed))*1000 :
      (offset+elapsed)*1000+time-last;
    if (pressed && flight.state.tick<0 && manualMs<0) return;
    let tick = Math.max(0,flight.state.tick, Math.floor(manualMs*hz/1000+1e-9),
      flight.events.at(-1)?.[0] ?? 0);
    if (pressed) held.set(key,tick);
    else {
      tick = Math.max(tick,held.get(key)+1);
      held.delete(key);
    }
    flight.events.push([tick,key,pressed]);
  }
  function key(e) {
    if(cockpit && automatic && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if(e.target===back && e.code==='Space') return;
      if(e.code==='KeyG') {
        e.preventDefault();
        if(e.type==='keydown' && !e.repeat && !document.hidden) playGame();
        return;
      }
    }
    if(cockpit && (e.code==='KeyV'||e.code==='KeyM') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if(!impact && e.type==='keydown' && !e.repeat) {
        if(e.code==='KeyM') showMarker=!showMarker;
        else {
          orbit.reset();
          chase=!chase;
          setView();
        }
        draw();
      }
      return;
    }
    if (!ready) return;
    if ((e.type==='keydown' && (e.ctrlKey || e.metaKey || e.altKey)) || !/^(Escape|Space|Key[WASDQER]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if(e.code==='Escape') {
      if(e.type==='keydown' && !document.hidden) pause(!paused);
      return;
    }
    if(document.hidden || loading) return;
    if(e.code==='KeyR') {
      if(e.type==='keydown') reset(!!automatic && integrated);
    } else if(e.code==='Space') {
      if(!cockpit || paused || e.type!=='keydown') return;
      if(flight.state.tick<0) reset();
      else if(ending) {
        if(!impact || elapsed>=skipImpact) results();
      } else if(flight.state.result && e.timeStamp>=retryAt) {
        playGame();
      }
    } else if(!paused && !stop) change(e.code,e.type==='keydown',e.timeStamp);
  }
  function playGame() {
    if(loading) return;
    if(automatic) {
      cancelAnimationFrame(raf);
      automatic=false;
      if(window.history) {
        const url=new URL(window.location.href);
        url.searchParams.delete('replay');
        window.history.replaceState(window.history.state,'',url);
      }
    }
    begin(false);
  }
  if(cockpit) back.onclick=playGame;
  function begin(fromStart) {
    if(loading) return;
    function enter() {
      loading=false;
      ready=true;
      reset(fromStart);
      if(document.hidden || document.hasFocus?.()===false) pause(true);
    }
    const activation=radio && radio.enabled!==true && radio.activate();
    if(activation?.then) {
      loading=true;
      intro.querySelector('button').textContent='Connecting radio…';
      activation.then(enter);
    } else enter();
  }
  addEventListener('keydown',key);
  addEventListener('keyup',key);
  addEventListener('blur',e=>cockpit?pause(true):held.forEach((_,k)=>change(k,false,e.timeStamp)));
  addEventListener('visibilitychange',()=>{ if(document.hidden) pause(true); });
  addEventListener('resize',()=>{ if(!ready || paused || stop) draw(); });
  if(!ready) {
    const button=intro.querySelector('button');
    button.disabled=false;
    button.textContent=integrated?'Start replay with radio':'Start descent';
    button.onclick=()=>begin(!!path);
  }

  function firstLesson({grade,cause}) {
    if(taught || grade!=='CRASH' || !['drift','tilt'].includes(cause)) return false;
    taught=true;
    // Keep retries independent of storage availability. Remember reloads in this tab.
    try {
      const key='contact-light.braking';
      if(window.sessionStorage?.getItem(key)) return false;
      window.sessionStorage?.setItem(key,'1');
    } catch { /* Restricted storage. The in-memory flag still covers retries. */ }
    return true;
  }
  function results() {
    orbit.reset();
    cancelAnimationFrame(raf);
    clearImpact();
    ending=0;
    radio?.stop();
    const s=flight.state;
    badge.hidden=true;
    sheet.innerHTML=report(s,firstLesson(s.result),!!automatic);
    if(automatic) sheet.querySelector('footer').append(back);
    sheet.hidden=false;
    // A Space press meant for "See results" can arrive after an automatic transition.
    const delay=1000;
    retryAt=performance.now()+delay;
    const retry=sheet.querySelector('strong');
    retry.style.visibility='hidden';
    setTimeout(()=>{retry.style.visibility='';},delay);
  }
  function frame(now) {
    const s=flight.state;
    start ??= now-elapsed*1000;
    const previous=elapsed;
    // Failure stops the radio, whose device clock can continue to advance.
    const audioTime=impact?undefined:radio?.elapsed?.();
    elapsed=audioTime??Math.max(elapsed,(now-start)/1000);
    const looking=chase && orbit.advance(now);
    if(ending) {
      if(impact || previous<decay || looking) draw();
      if(elapsed>=ending) results();
      else raf=requestAnimationFrame(frame);
      return;
    }
    if (last!==undefined) stats.frame(s.tick,now-last,renderer.info?.render ?? {calls:0,triangles:0});
    last=now;
    const manual=elapsed+offset;
    if(s.tick<0) Object.assign(s,path(Math.min(0,Math.floor(manual*hz+1e-9))));
    if(manual>=0) stop=flight.advance(manual*1000);
    if(!stop) {
      draw();
      raf=requestAnimationFrame(frame);
      return;
    }
    if(cockpit && (stop==='CRASH' || stop==='DAMAGED LANDING')) {
      radio?.stop();
      orbit.reset();
      impact=impactShot(scene,s,ground);
      setView();
      ending=impact.duration;
      elapsed=0;
      start=now;
      last=undefined;
      draw();
      raf=requestAnimationFrame(frame);
    } else if(cockpit && successfulLanding(s.result?.grade)) {
      ending=radio?.land?.(stop)??4;
      elapsed=0;
      start=last=undefined;
      draw();
      raf=requestAnimationFrame(frame);
    } else {
      draw();
      if(cockpit && s.result) results();
      else {
        radio?.stop();
        if(cockpit) {
          status.hidden=false;
          const p=stats.phases.total;
          status.textContent=stop.toUpperCase()+' · FLIGHT ENDED\nR TO RESTART'+
            (automatic && p?'\n'+p.fps.toFixed(1)+' FPS · '+p.frames+' frames · '+p.slow+' slow ('+
            p.slowPct.toFixed(1)+'%)\n'+stats.size+' · worst '+stats.worst+' s':'');
        }
      }
    }
    if(automatic || !cockpit) {
      console.table(stats.report());
      console.table(flight.checkpoints);
    }
  }
  function draw() {
    const s=flight.state;
    const {clientWidth:w,clientHeight:h} = canvas;
    const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
    const external=chase || !!impact;
    const lens=external?chaseFov:cockpit?fov:55;
    // E's solid surround writes depth itself. Allow the full frustum as the eye moves.
    const cabin=cockpit && canvas.parentElement?.classList;
    const depth=cabin && cabin.contains('depth');
    const taper=depth?0:cabin && cabin.contains('dark')?darkTaper:classicTaper;
    const resize=canvas.width!==width || canvas.height!==height;
    if (resize || camera.aspect!==w/h || camera.fov!==lens || taper!==lastTaper) {
      if(resize) renderer.setSize(width,height,false);
      camera.fov=lens;
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
      if(cockpit) fit(!external && !depth,taper);
      lastTaper=taper;
    }
    stats.size=width+"×"+height;
    const display=impact?impact.frame(camera,elapsed):s;
    if(external) {
      if(!impact) chasePose(camera,s,orbit);
      if(!lander) {
        lander=exterior(view.sun);
        scene.add(lander.body);
      }
      lander.update(display,impact?.geometry);
    } else pose(camera,s,cockpit);
    if(depth && !external) {
      surroundView??=surround(camera,view.sun);
      surroundView.align(s,view.sway!==false);
    }
    if(surroundView) surroundView.frame.visible=depth && !external;
    view.sky?.(camera);
    if(lander) lander.body.visible=external;
    const surface=s.tick<0?(ground.approach??ground):ground;
    ground.decorate?.(s,plume(s,surface,ending?elapsed:0),external);
    if(cockpit) cull(external,taper);
    if(shadow) {
      renderer.info.reset();
      shadow(display,impact?.geometry);
    }
    if(cockpit) guide(showMarker && !impact,s,camera,w,h,external,cabin?.contains('dark'));
    renderer.render(scene,camera);
    if(cockpit) {
      const reading=instruments(s,surface);
      const replayKeys='V View　 M Marker　 Esc Pause　 R Restart replay　 G Back to game'+(chase?'　 Drag to look around':'');
      if(s.tick<0) {
        reading.edge='';
        reading.message=automatic?replayKeys:guidanceText(duration+s.tick/hz);
        if(ready) {
          const remaining=Math.ceil(-s.tick/hz);
          const action=automatic?'P66 replay starts':'you take control';
          reading.countdown='AUTO · '+action+' in 0:'+String(remaining).padStart(2,'0');
        }
      } else if(impact) {
        reading.message=s.result.title+' · Controls locked　 '+
          (elapsed>=skipImpact?'Space · See results':'Skip available in '+Math.ceil(skipImpact-elapsed)+' s');
      } else if(ending) {
        reading.message='Pad contact · Engine off · Controls locked　 Space · See results';
      } else if(chase && orbit.dragging && !paused && !reading.edge) {
        reading.message='Drag with either button　 Earth ↓ ¼ screen　 Sun ← ⅓ screen and slightly down　 Release to reset';
      } else if(automatic && !reading.edge) {
        reading.message=(integrated?'':'Silent replay　 ')+replayKeys;
      } else if(!reading.edge && s.tick<5*hz) {
        reading.message='P66 · You have control　 AFT tilt slows FWD'+
          '　 W S Pitch　 A D Roll　 Q E Less / more down　 V View　 M Marker　 Esc Pause'+
          (chase?'　 Drag with either button':'');
      }
      return update(reading);
    }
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
  reset(!!path);
}
