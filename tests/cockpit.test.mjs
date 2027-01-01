import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Group,Mesh,MeshBasicMaterial,Raycaster,Scene,PerspectiveCamera,Vector3} from '../public/vendor/three/r180/three.module.js';
import {aperture,darkTaper,instruments,pose,fov,sightY} from '../public/cockpit.js';
import {takeover,deg,ft,seconds,trapped,reserve} from '../public/flight.js';
import {timings} from '../public/timing.js';
import {fly} from '../public/pilot.js';
import {chasePose,chaseFov,exterior} from '../public/chase.js';
import {impactShot} from '../public/impact.js';
import {orient} from '../public/eagle.js';
import {bearing,projectSite} from '../public/marker.js';
import {sunVector} from '../public/site.js';
import {sky} from '../public/sky.js';
import {axis} from '../public/flight.js';
import {points,radius} from '../public/touchdown.js';

test('point feet, actual and selected ft/s, time to reserve',()=>{
  const ground=()=>-8, s=takeover(ground);
  const a=instruments(s,ground);
  assert.equal(a.agl,'410.0');
  assert.equal(a.actual,'DOWN 10.0');
  assert.equal(a.fuel,String(Math.floor(seconds(s))));
  s.prop=trapped+reserve-1;
  s.down=-ft;
  const b=instruments(s,()=>-8+ft);
  assert.equal(b.agl,'409.0');
  assert.equal(b.actual,a.actual);
  assert.equal(b.cmd,'UP 1.0');
  assert.equal(b.fuel,'≈20 s hover');
});

test('motion and tilt independent in all quadrants, small drift and overscale',()=>{
  for(const sign of [-1,1]) {
    const s={...takeover(()=>0),vx:0,vz:0,pitch:sign*deg,roll:-sign*deg};
    const stationary=instruments(s,()=>0);
    assert.ok(stationary.x===0 && stationary.y===0);
    assert.equal(stationary.pitch,sign);
    assert.equal(stationary.roll,-sign);
    for(const v of [.1,1,1000]) {
      Object.assign(s,{pitch:0,roll:0,vx:-sign*v*ft,vz:sign*v*ft});
      const a=instruments(s,()=>0);
      assert.equal(a.tilt,'LEVEL');
      assert.ok(-sign*a.x>1 && -sign*a.y>1 && Math.hypot(a.x,a.y)<71);
    }
  }
});

test('culling envelope contains the full SVG window including curved corners',()=>{
  // The straight sides of the envelope contain each quadratic if they
  // contain its two endpoints and its control point. Left side mirrors right.
  for(const [x,y] of [[930,45],[975,45],[944,116],[573,921],[555,960],[528,960]])
    assert.ok(x/1000-.5<aperture(y/1000));
  for(const [x,y] of [[962,14],[992,14],[988,60],[910,932],[905,986],[875,986]])
    assert.ok(x/1000-.5<aperture(y/1000,darkTaper));
});

test('LPD degrees project from fixed eye at level',()=>{
  const c=new PerspectiveCamera(fov,2,.25,85000);
  pose(c,{pitch:0,roll:0,x:0,y:0,z:0});
  c.updateMatrixWorld();
  assert.equal(c.position.y,4);
  for(const angle of [0,20,40,60]) {
    const v=new Vector3(-100,4-100*Math.tan(angle*deg),0).project(c);
    assert.ok(Math.abs(v.x)<1e-9 && Math.abs((1-v.y)/2-sightY(angle))<1e-9);
    assert.ok(sightY(angle)>.05 && sightY(angle)<.95);
  }
});

test('replay phase statistics include stalls and submitted workload',()=>{
  const t=timings();
  for(const [tick,ms] of [[0,60],[1,40],[1800,10],[5400,10]]) t.frame(tick,ms,{calls:30,triangles:400});
  const p=t.report().total;
  assert.equal(t.worst,'0–30');
  assert.deepEqual([p.frames,p.slow,p.slowPct,p.p50,p.p95,p.triangles],[4,2,50,10,60,400]);
});

export function harness(t,ground,automatic=false,scale=.75,approach=false,transport=null,chase=false) {
  const handlers={},nodes={},audio=[];
  let frame,now=0;
  t.mock.method(performance,'now',()=>now);
  const node=id=>nodes[id]??={querySelector:node,append(child){child.parentElement=this;},
    insertAdjacentHTML(){},setAttribute(name,value){this[name]=String(value);},style:{}};
  const globals={window:{},document:{getElementById:node,querySelector:node},
    addEventListener:(type,fn)=>handlers[type]=fn,
    requestAnimationFrame:fn=>{frame=fn;},cancelAnimationFrame:()=>{frame=null;}};
  Object.assign(globalThis,globals);
  t.after(()=>{for(const key of Object.keys(globals)) delete globalThis[key];});
  const radio=Object.fromEntries(['activate','restart','pause','resume','stop'].map(k=>[k,()=>audio.push(k)]));
  const scene=new Scene(),canvas={clientWidth:1366,clientHeight:630,
    addEventListener:(type,fn)=>handlers[type]=fn,
    setPointerCapture(id){this.capture=id;},
    hasPointerCapture(id){return this.capture===id;},
    releasePointerCapture(){this.capture=null;}};
  fly(canvas,{setSize:(width,height)=>Object.assign(canvas,{width,height}),render(){}},
    scene,ground,automatic,scale,true,transport??radio,null,approach,{chase,sun:new Vector3(1,0,0)});
  return {handlers,nodes,audio,scene,canvas,render(ms){now=ms;frame?.(ms);},key(code,timeStamp,repeat=false,type='keydown'){
    now=Math.max(now,timeStamp);
    let blocked=false;
    handlers[type]({type,code,timeStamp,repeat,preventDefault(){blocked=true;}});
    assert.ok(blocked);
  }};
}

test('Armstrong range is horizontal and bearing is relative to the westbound heading',()=>{
  for(const [x,z,text] of [[0,0,'0 FT · ON SITE'],[3,4,'5 FT · 53° RIGHT'],
    [-3,-4,'5 FT · 127° LEFT'],[10,0,'10 FT · AHEAD'],[-10,0,'10 FT · AFT'],
    [0,-5,'5 FT · 90° LEFT'],[0,5,'5 FT · 90° RIGHT']]) {
    assert.equal(bearing({x:x*ft,y:400*ft,z:z*ft}).text,text);
  }
});

test('marker base follows the ground projection in both cameras and points out of frame without mirroring',()=>{
  const s={x:100,y:35,z:9,pitch:-4*deg,roll:2*deg};
  const point=new Vector3(0,-.8,0);
  for(const chase of [false,true]) {
    const camera=new PerspectiveCamera(chase?chaseFov:fov,2,.25,85000);
    if(chase) chasePose(camera,s);
    else pose(camera,s);
    camera.updateMatrixWorld();
    const ndc=point.clone().project(camera);
    const {edge,u,v}=projectSite(camera,point,chase,false);
    assert.equal(edge,false);
    assert.ok(Math.abs(u-(1+ndc.x)/2)<1e-10 && Math.abs(v-(1-ndc.y)/2)<1e-10);
    for(const z of [-1,1]) {
      const right=camera.localToWorld(new Vector3(10,0,z));
      const target=projectSite(camera,right,chase,false);
      assert.equal(target.edge,true);
      assert.ok(target.u>.5 && target.u<1 && Math.abs(target.angle)<1e-8);
      if(!chase) assert.ok(projectSite(camera,right,false,true).u>target.u);
    }
  }
});

test('M toggles the marker independently of flight inputs, view, pauses and radio, including retries',t=>{
  const {nodes,audio,key,render,scene}=harness(t,()=>0,false,.75,true);
  const check=hidden=>{
    const mesh=scene.getObjectByName('Armstrong marker');
    assert.equal(nodes.siteNav.hidden,hidden);
    assert.equal(Number(!nodes.beacon.hidden)+Number(!!mesh?.visible),hidden?0:1);
  };
  function toggle(ms) {
    const f=window.flight,hidden=nodes.siteNav.hidden;
    const before=structuredClone([f.state,f.events,audio,f.view,f.phase,f.paused]);
    key('KeyM',ms);
    key('KeyM',ms,true);
    key('KeyM',ms,false,'keyup');
    check(!hidden);
    assert.deepEqual([f.state,f.events,audio,f.view,f.phase,f.paused],before);
  }
  check(false);
  toggle(0);
  nodes.button.onclick();
  render(1);
  render(3000);
  check(true);
  toggle(3001);
  key('Escape',3002);
  key('KeyV',3003);
  check(false);
  toggle(3004);
  key('Escape',3005);
  key('Space',3006);
  render(3010);
  key('KeyS',3011);
  toggle(3012);
  render(3020);
  toggle(3021);
  key('KeyR',3022);
  render(3023);
  check(true);
});

test('chase marker is depth tested behind Eagle while its base stays visible between the legs',t=>{
  const {scene,key,nodes}=harness(t,()=>0,false,.75,false,null,true);
  const camera=scene.children.find(m=>m.isCamera);
  const hull=scene.children.find(m=>m.isGroup).children[0];
  const s=window.flight.state;
  Object.assign(s,{x:0,z:0,pitch:0,roll:0});
  function sight(y) {
    s.y=y;
    key('KeyM',0);
    key('KeyM',0);
    scene.updateMatrixWorld();
    const beam=scene.getObjectByName('Armstrong marker');
    assert.ok(beam.visible && nodes.beacon.hidden && !nodes.siteNav.hidden);
    assert.ok(beam.material.depthTest && !beam.material.depthWrite && hull.material.depthWrite);
    assert.deepEqual(beam.position.toArray(),[0,0,0]);
    const eye=beam.position.clone().applyMatrix4(camera.matrixWorldInverse);
    // Trace the same screen offsets as the billboard's ground anchor and tip.
    return [0,62].map(offset=>{
      const point=eye.clone();
      point.y+=offset*beam.material.uniforms.unit.value*(-eye.z);
      point.applyMatrix4(camera.matrixWorld);
      const ray=new Raycaster(camera.position,point.clone().sub(camera.position).normalize(),
        0,camera.position.distanceTo(point));
      return ray.intersectObject(hull).length>0;
    });
  }
  assert.deepEqual(sight(3),[false,false]);
  assert.deepEqual(sight(.36),[false,true]);
  const beam=scene.getObjectByName('Armstrong marker');
  key('KeyV',1);
  assert.ok(!beam.visible && !nodes.beacon.hidden);
  key('KeyV',2);
  assert.ok(beam.visible && nodes.beacon.hidden);
  key('KeyM',3);
  assert.ok(!beam.visible && nodes.beacon.hidden && nodes.siteNav.hidden);
});

test('A to D comparison widens the depth mask without moving the eye or advancing flight',t=>{
  const {handlers,canvas,scene,key,audio}=harness(t,()=>0);
  const camera=scene.children.find(m=>m.isCamera),mask=camera.children[0];
  const projection=camera.projectionMatrix.clone(),eye=camera.matrixWorld.clone();
  const initial=structuredClone(window.flight.state);
  const bottomEdge=()=>Math.abs(mask.geometry.attributes.position.getX(2) /
    mask.geometry.attributes.position.getX(0));
  for(const dark of [true,false,true]) {
    canvas.parentElement={classList:{contains:name=>dark && name==='dark'}};
    handlers.resize();
    assert.ok(Math.abs(bottomEdge()-2*aperture(1,dark?darkTaper:undefined))<1e-6);
    key('KeyV',0);
    assert.equal(mask.visible,false);
    key('KeyV',1);
    assert.equal(mask.visible,true);
    assert.ok(camera.projectionMatrix.equals(projection));
    assert.ok(camera.matrixWorld.equals(eye));
    assert.deepEqual(window.flight.state,initial);
    assert.deepEqual(audio,[]);
  }
});

import {eyeShift,moveEye,surroundGeometry,housings,glassTransform} from '../public/surround.js';

test('lean responds to tilt and acceleration, keeps the window fixed to Eagle and freezes at cutoff',()=>{
  const camera=new PerspectiveCamera(fov,1920/886,.25,85000);
  const s={...takeover(()=>0),pitch:-18*deg,roll:8*deg};
  const frame=new Group();
  camera.add(frame);
  pose(camera,s);
  const origin=camera.position.clone();
  const state={...s};
  moveEye(camera,s,frame);
  camera.updateMatrixWorld();
  assert.ok(frame.getWorldPosition(new Vector3()).distanceTo(origin)<1e-10);
  assert.ok(camera.position.distanceTo(origin)>.01);
  assert.ok(camera.position.distanceTo(origin)<.03);
  assert.deepEqual(s,state);
  assert.notEqual(eyeShift(s).y,eyeShift({...s,thrust:1.3*s.thrust}).y);
  assert.deepEqual(eyeShift(s),eyeShift({...s,incomingThrust:s.thrust,thrust:0}));
});

test('rim and panel clear shared sight lines at the limits of eye travel',()=>{
  const mesh=new Mesh(surroundGeometry(),new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(),camera=new PerspectiveCamera(fov,1,.25,85000);
  for(const aspect of [1024/630,1920/886,210/82]) {
    camera.aspect=mesh.scale.x=aspect;
    camera.updateProjectionMatrix();
    mesh.updateMatrixWorld();
    for(const x of [-.022,.022]) for(const y of [-.017,.017]) for(const z of [-.009,.009]) {
      camera.position.set(x,y,z);
      camera.updateMatrixWorld();
      // Project the common aperture corners, plus the bottom centre over the coaming.
      for(const v of [.12,.35,.91]) for(const side of [-1,0,1]) {
        ray.setFromCamera({x:side*2*(.455-.461*v),y:1-2*v},camera);
        assert.equal(ray.intersectObject(mesh).length,0);
      }
    }
    camera.position.set(0,0,0);
    camera.updateMatrixWorld();
    for(const x of [-.95,.95]) {
      ray.setFromCamera({x,y:0},camera);
      assert.ok(ray.intersectObject(mesh).length>0);
    }
  }
});

test('classic triangular opening, raised flange and dial mounts stay clear of the common aperture',()=>{
  const material=new MeshBasicMaterial({side:DoubleSide});
  const rim=new Mesh(surroundGeometry(),material),panels=new Mesh(housings(),material);
  const c=new PerspectiveCamera(fov,1920/886,.25,85000),ray=new Raycaster();
  for(const mesh of [rim,panels]) {
    mesh.scale.x=c.aspect;
    mesh.updateMatrixWorld();
  }
  const hits=(mesh,u,v)=>{
    ray.setFromCamera({x:2*u-1,y:1-2*v},c);
    return ray.intersectObject(mesh).length>0;
  };
  for(const sign of [-1,1]) {
    const x=.5+.3*sign;
    assert.ok(!hits(rim,x,.2));
    assert.ok(hits(rim,x,.65));
    assert.ok(hits(panels,.5+.378*sign,.75));
    assert.ok(!hits(panels,.5+.21*sign,.75));
  }
  rim.geometry.computeBoundingBox();
  const box=rim.geometry.boundingBox;
  assert.ok(box.max.z-box.min.z>.15);
});

test('one vector projection matches the glass plane from level to 18° aft',()=>{
  const c=new PerspectiveCamera(fov,1920/886,.25,85000);
  for(const offset of [new Vector3(),eyeShift({...takeover(()=>0),pitch:-18*deg}).negate()]) {
    const [k,,,ky,x,y]=glassTransform(offset,c.aspect).slice(7,-1).split(' ').map(Number);
    for(const angle of [0,20,40,60]) {
      const p=new Vector3(0,.68*Math.tan((30-angle)*deg),-.68).add(offset).project(c);
      assert.ok(Math.abs(500*k+x-500*(1+p.x))<1e-8);
      assert.ok(Math.abs(1000*sightY(angle)*ky+y-500*(1-p.y))<1e-8);
    }
  }
});

test('E reuses one surround, hides it for chase and restores D without moving flight or radio',t=>{
  const {handlers,canvas,scene,key,audio}=harness(t,()=>0);
  const camera=scene.children.find(m=>m.isCamera),mask=camera.children[0];
  const rest=camera.position.clone(),initial=structuredClone(window.flight.state);
  document.querySelector('main').style={setProperty(){}};
  const select=depth=>{
    canvas.parentElement={classList:{contains:name=>name===(depth?'classic':'dark')||(depth && name==='depth')}};
    handlers.resize();
  };
  select(true);
  const frame=camera.children[1];
  assert.equal(frame.children.length,3);
  assert.equal(frame.children[1].geometry.type,'PlaneGeometry');
  assert.equal(mask.visible,false);
  const offset=camera.position.clone();
  assert.ok(!offset.equals(rest));
  key('KeyV',0);
  assert.equal(frame.visible,false);
  key('KeyV',1);
  assert.equal(frame.visible,true);
  assert.ok(camera.position.equals(offset));
  select(false);
  assert.ok(camera.position.equals(rest));
  assert.equal(mask.visible,true);
  assert.equal(frame.visible,false);
  select(true);
  assert.equal(camera.children.length,2);
  assert.deepEqual(window.flight.state,initial);
  assert.deepEqual(audio,[]);
});

test('frozen intro, controlled pulses, pause, focus safety and fresh takeover',t=>{
  const {handlers,nodes,audio,render,key}=harness(t,()=>0);
  const initial={...window.flight.state};
  render(4000);
  assert.deepEqual(window.flight.state,initial);
  nodes.button.onclick();
  render(100);
  key('KeyQ',102);
  key('KeyQ',103,true);
  key('KeyQ',105,false,'keyup');
  key('KeyA',110);
  render(200);
  assert.equal(nodes.cmd.textContent,'DOWN 9.0');
  const held={...window.flight.state};
  key('Escape',202);
  render(20000);
  assert.deepEqual(window.flight.state,held);
  key('Escape',21000);
  render(21000);
  render(21100);
  assert.equal(window.flight.state.tick,held.tick+6);
  assert.equal(window.flight.state.roll,held.roll);
  handlers.blur();
  key('Escape',22000);
  render(22000);
  document.hidden=true;
  handlers.visibilitychange();
  render(44000);
  assert.equal(window.flight.state.tick,held.tick+6);
  document.hidden=false;
  key('KeyR',45000);
  assert.deepEqual(window.flight.state,initial);
  assert.deepEqual(window.flight.events,[]);
  assert.deepEqual(audio,['activate','restart','pause','resume','pause','resume','pause','restart']);
});

import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {coreHeight,relief} from '../public/site.js';
import {run,replay,endTick} from '../public/flight.js';
test('cockpit renders identical replay checkpoints at either resolution',t=>{
  const read=name=>readFileSync(new URL('../public/assets/'+name,import.meta.url));
  const site=JSON.parse(read('site.json'));
  const unpack=name=>new Uint8Array(gunzipSync(read(name)));
  const ground=coreHeight(site,relief(site,unpack('height.pack').buffer,unpack('light.pack')));
  const baseline=run(ground,replay,endTick);
  baseline.advance(138000);
  t.mock.method(console,'table',()=>{});
  for(const scale of [.75,1]) {
    const {render,audio,key}=harness(t,ground,true,scale);
    for(const ms of [0,100,9000,30000,112000,138000]) {
      render(ms);
      if(scale===1) {
        key('KeyV',ms);
        key('KeyM',ms);
      }
    }
    assert.deepEqual(window.flight.checkpoints,baseline.checkpoints);
    assert.equal(window.flight.stats.size,scale===1?'1366×630':'1025×473');
    assert.equal(audio.at(-1),'stop');
  }
});

import {grade} from '../public/touchdown.js';
test('speed magnitudes and net tilt checked independently',()=>{
  const m={vertical:4,horizontal:3,tilt:6,slope:0,gap:0};
  assert.equal(grade(m).grade,'SAFE LANDING');
  for(const field of ['vertical','horizontal','tilt']) {
    const result=grade({...m,[field]:m[field]+.01});
    assert.equal(result.grade,'DAMAGED LANDING');
    assert.ok(result.hint);
  }
});

test('crash locks the score and silences radio, Space opens results after three seconds',t=>{
  const {render,key,nodes,audio,scene}=harness(t,()=>0);
  nodes.button.onclick();
  render(0);
  key('Space',10);
  render(50000);
  const end=structuredClone(window.flight.state);
  assert.equal(window.flight.phase,'impact');
  assert.equal(window.flight.view,'chase');
  assert.equal(audio.at(-1),'stop');
  assert.ok(scene.getObjectByName('Impact dust'));
  render(52999);
  key('Space',52999);
  assert.equal(nodes['#report'].hidden,true);
  render(53000);
  assert.match(nodes.keys.textContent,/Space · See results/);
  assert.equal(nodes.keys['data-alert'],'true');
  key('Space',53000);
  assert.equal(window.flight.phase,'results');
  assert.equal(scene.getObjectByName('Impact dust'),undefined);
  assert.equal(window.flight.view,'cockpit');
  assert.match(nodes['#report'].innerHTML,/CRASH/);
  assert.ok(Number(nodes.agl.textContent)>0);
  assert.match(nodes['#report'].innerHTML,/Excessive horizontal drift/);
  render(60000);
  assert.deepEqual(window.flight.state,end);
  key('Space',53010); // Delivered late, pressed while the retry prompt was hidden.
  assert.equal(window.flight.phase,'results');
  key('Space',60001);
  assert.equal(nodes['#status'].hidden,true);
  assert.deepEqual(window.flight.state,takeover(()=>0));
  render(61000);
  Object.assign(window.flight.state,{y:.01,vy:-ft,down:ft,vx:0,vz:0,pitch:0,roll:0});
  render(61100);
  assert.equal(window.flight.phase,'landing');
  assert.equal(nodes['#report'].hidden,true);
  key('Space',61101);
  assert.match(nodes['#report'].innerHTML,/SAFE LANDING/);
  key('Space',62100);
  assert.equal(window.flight.phase,'results');
  key('Space',62101);
  assert.equal(window.flight.phase,'manual');
});

test('both impact poses stay framed and rest on the terrain on either side',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(chaseFov,2.1,.25,85000);
  const v=new Vector3(),body=new Group();
  const floor=(x,z)=>.03*x-.04*z;
  for(const grade of ['CRASH','DAMAGED LANDING']) for(const side of [-1,1]) {
    const crash=grade==='CRASH';
    const s={x:0,z:0,pitch:crash?-.78:0,roll:side*.08,result:{grade,pads:crash?null:[]}};
    const shot=impactShot(scene,s,floor);
    for(const t of [0,1.4,4.9]) {
      const pose=shot.frame(camera,t);
      orient(body,pose);
      camera.updateMatrixWorld();
      const p=shot.geometry.attributes.position;
      let low=Infinity,extent=0;
      for(let i=0;i<p.count;i++) {
        v.fromBufferAttribute(p,i).applyQuaternion(body.quaternion).add(pose);
        low=Math.min(low,v.y-floor(v.x,v.z));
        v.project(camera);
        extent=Math.max(extent,Math.abs(v.x),Math.abs(v.y));
      }
      assert.ok(extent<1);
      if(t>0) assert.ok(Math.abs(low)<.03);
      if(t===4.9) assert.ok(Math.abs(side*pose.roll/deg-(crash?89:14))<.1);
    }
    shot.dispose();
    assert.equal(scene.children.length,0);
  }
});

test('damage settles on one bent leg and restores chase gear without resuming the stopped radio',t=>{
  let time=0;
  const audio=[];
  const transport={enabled:true,elapsed:()=>time,
    restart:()=>audio.push('start'),stop:()=>audio.push('stop'),
    resume:()=>audio.push('resume'),land:()=>assert.fail('success radio on damage')};
  const {render,key,nodes,scene}=harness(t,()=>0,false,.75,false,transport,true);
  nodes.button.onclick();
  render(0);
  const body=scene.children.find(m=>m.isGroup);
  const intact=body.children[0].geometry;
  Object.assign(window.flight.state,{y:.001,pitch:0,roll:0,vy:-5*ft,down:5*ft,vx:0,vz:0});
  time=.1;
  render(100);
  const end=structuredClone(window.flight.state);
  assert.equal(end.result.grade,'DAMAGED LANDING');
  assert.equal(window.flight.phase,'impact');
  assert.notEqual(body.children[0].geometry,intact);
  assert.equal(scene.getObjectByName('Impact dust'),undefined);
  time=80;
  render(1100);
  assert.ok(Math.abs(body.rotation.z/deg+14)<.01);
  assert.equal(body.children[1].visible,false);
  key('Escape',1100);
  render(10000);
  key('Space',10001);
  key('Escape',10002);
  render(10003);
  assert.deepEqual(audio,['start','stop']);
  assert.equal(window.flight.phase,'impact');
  render(14003);
  assert.equal(window.flight.phase,'results');
  assert.deepEqual(window.flight.state,end);
  assert.match(nodes['#report'].innerHTML,/DAMAGED LANDING/);
  time=0;
  key('Space',14004);
  assert.equal(window.flight.phase,'results');
  key('Space',15003,true);
  assert.equal(window.flight.phase,'results');
  key('Space',15003);
  render(15004);
  assert.equal(body.children[0].geometry,intact);
  assert.equal(window.flight.view,'chase');
  assert.deepEqual(window.flight.state,takeover(()=>0));
});

test('a heavy impact falls sideways through dust, R cancels the shot and clears the scene',t=>{
  const {render,key,nodes,scene}=harness(t,()=>0);
  nodes.button.onclick();
  render(0);
  Object.assign(window.flight.state,{y:.001,pitch:0,roll:0,vy:-12*ft,vx:0,vz:0});
  render(100);
  const body=scene.children.find(m=>m.isGroup);
  const dust=scene.getObjectByName('Impact dust');
  assert.ok(dust && dust.material.depthTest && !dust.material.depthWrite);
  assert.equal(nodes.siteNav.hidden,true);
  key('KeyV',101);
  render(1300);
  const halfway=Math.abs(body.rotation.z);
  assert.ok(halfway>14*deg && halfway<80*deg);
  render(3500);
  assert.ok(Math.abs(body.rotation.z)>85*deg);
  assert.equal(window.flight.view,'chase');
  key('KeyR',3501);
  render(3502);
  assert.equal(window.flight.view,'cockpit');
  assert.equal(window.flight.phase,'manual');
  assert.equal(scene.getObjectByName('Impact dust'),undefined);
  assert.equal(nodes.siteNav.hidden,false);
  assert.equal(body.visible,false);
  assert.deepEqual(window.flight.state,takeover(()=>0));
});

test('command lamp compares live rates including climb, hover and inclusive bands',()=>{
  const ground=()=>0;
  const s=takeover(ground);
  for(const [command,actual,colour,label] of [
    [10,10,'green','MATCH'],[3,3.5,'green','MATCH'],[3,5,'yellow','FAST'],
    [3,0,'red','SLOW'],[1,5,'red','FAST'],[-3,-4,'yellow','FAST'],
    [-3,1,'red','SLOW'],[0,-1,'yellow','UP'],[0,3,'red','DOWN']
  ]) {
    const face=instruments({...s,down:command*ft,vy:-actual*ft},ground);
    assert.deepEqual([face.colour,face.match],[colour,label]);
    assert.ok(Math.abs(face.down-actual)<1e-9);
  }
});

test('reserve warning follows displayed seconds through hover and retry',t=>{
  const {render,nodes,key}=harness(t,()=>0);
  nodes.button.onclick();
  render(0);
  const s=window.flight.state;
  Object.assign(s,{pitch:0,roll:0,vx:0,vy:0,vz:0,down:0,prop:trapped+reserve+124});
  const start=seconds(s);
  let band;
  nodes.fuel.setAttribute=(name,value)=>{if(name==='data-band') band=value;};
  for(const [remaining,expected] of [[31.5,'normal'],[30.5,'amber'],[1.5,'amber'],[.5,'red'],[-1,'red']]) {
    render((start-remaining)*1000);
    const text=remaining===.5?'≈21 s hover':remaining===-1?'≈19 s hover':String(Math.floor(remaining));
    assert.equal(nodes.fuel.textContent,text);
    assert.equal(band,expected);
    assert.equal(nodes.reserveWarning.hidden,expected!=='red');
  }
  key('KeyR',(start+2)*1000);
  render((start+2)*1000);
  assert.ok(Number(nodes.fuel.textContent)>30);
  assert.equal(band,'normal');
  assert.equal(nodes.reserveWarning.hidden,true);
});

test('reserve shows usable hover time until actual exhaustion',t=>{
  const {render,nodes,audio}=harness(t,()=>0);
  nodes.button.onclick();
  render(0);
  const s=window.flight.state;
  Object.assign(s,{pitch:0,roll:0,vx:0,vy:0,vz:0,down:0,prop:trapped+reserve+2});
  render(1000);
  assert.equal(nodes.fuel.textContent,'≈20 s hover');
  assert.ok(s.prop<trapped+reserve && s.thrust>0);
  assert.equal(window.flight.phase,'manual');
  render(20000);
  assert.equal(nodes.fuel.textContent,'<1 s hover');
  assert.ok(s.prop>trapped && s.thrust>0);
  assert.equal(nodes['#report'].hidden,true);
  render(22000);
  assert.equal(s.thrust,0);
  assert.equal(nodes.fuel.textContent,'0');
  assert.equal(s.prop,trapped);
  assert.equal(s.result.cause,'fuel');
  assert.equal(nodes.reserveWarning.hidden,true);
  assert.equal(window.flight.phase,'impact');
  const end=structuredClone(s);
  render(27500);
  assert.deepEqual(s,end);
  assert.match(nodes['#report'].innerHTML,/ENGINE OUT/);
  assert.equal(audio.at(-1),'stop');
});

test('holding Q warns, ends directly outside the area, silences radio and allows retry',t=>{
  for(const chase of [false,true]) {
    const {render,key,nodes,audio}=harness(t,()=>0,false,.75,false,null,chase);
    nodes.button.onclick();
    render(0);
    key('KeyQ',0);
    render(15500);
    assert.equal(window.flight.phase,'manual');
    assert.match(nodes.keys.textContent,/2,000 FT CLEARANCE LIMIT.*HOLD E/);
    assert.equal(nodes.keys['data-alert'],'true');
    render(30000);
    const s=window.flight.state;
    assert.equal(window.flight.phase,'results');
    assert.equal(s.result.grade,'OUTSIDE LANDING AREA');
    assert.ok(s.y/ft>=2000 && s.y/ft<2003);
    assert.ok(!s.contact);
    assert.equal(audio.at(-1),'stop');
    assert.match(nodes['#report'].innerHTML,/Reached the 2,000 ft clearance limit/);
    assert.doesNotMatch(nodes['#report'].innerHTML,/Left the mapped terrain|replay=integrated/);
    key('KeyQ',30001,false,'keyup');
    key('Space',31000);
    render(31000);
    assert.deepEqual(window.flight.state,takeover(()=>0));
    assert.doesNotMatch(nodes.keys.textContent,/CLEARANCE LIMIT/);
    assert.equal(nodes.keys['data-alert'],'false');
  }
});

test('repeat terminal resets clear controls, light and result, drift lesson only once',t=>{
  const ground=(x,z)=>Math.abs(x)<1000 && Math.abs(z)<700?0:NaN;
  const {render,key,nodes}=harness(t,ground);
  nodes.button.onclick();
  const original=takeover(ground);
  let lesson=true;
  for(const [cause,config] of [['drift',{vx:6}],['drift',{vx:6}],['vertical',{vy:-8}],
    ['tilt',{roll:20*deg}],['fuel',{prop:trapped}],['outside',{x:995}],
    ['vertical',{vy:-5*ft,down:5*ft}],['',{}]]) {
    render(0);
    Object.assign(window.flight.state,{y:.001,pitch:0,roll:0,vy:-ft,down:ft,vx:0,vz:0},config);
    render(100);
    const s=window.flight.state;
    assert.equal(s.result.cause,cause);
    if(cause && cause!=='outside') {
      assert.equal(window.flight.phase,'impact');
      render(5600);
    }
    assert.equal(nodes['#report'].innerHTML.includes('class="lesson"'),lesson);
    lesson=false;
    if(!cause) {
      assert.equal(window.flight.phase,'landing');
      key('Space',101);
    }
    key('KeyS',5601);
    key('Space',6600);
    assert.deepEqual(window.flight.state,original);
    assert.deepEqual(window.flight.events,[]);
    assert.equal(nodes['#report'].hidden,true);
  }
});

test('AUTO follows radio time through stalls and pause, Space seeks to the handover',t=>{
  let time=0;
  const starts=[];
  const radio={enabled:true,elapsed:()=>time,pause(){},resume(at){assert.equal(at,22);},
    restart(at){starts.push(at);time=0;}};
  const {nodes,render,key}=harness(t,()=>0,false,.75,true,radio);
  assert.equal(nodes.auto.hidden,true);
  nodes.button.onclick();
  render(0);
  assert.equal(nodes.auto.hidden,false);
  assert.equal(nodes.countdown.textContent,'AUTO · you take control in 0:47');
  time=22;
  render(50000);
  key('Escape',50000);
  render(80000);
  assert.equal(nodes.countdown.textContent,'AUTO · you take control in 0:25');
  key('Escape',80000);
  time=46.999;
  render(90000);
  assert.equal(nodes.countdown.textContent,'AUTO · you take control in 0:01');
  key('Space',90001);
  render(90002);
  assert.equal(nodes.auto.hidden,true);
  assert.deepEqual(starts,[0,47]);
  assert.match(nodes.keys.textContent,/You have control/);
});

test('AUTO, takeover and the five-second change to drift hints keep normal styling',t=>{
  for(const chase of [false,true]) {
    const {nodes,render}=harness(t,()=>0,false,.75,true,null,chase);
    nodes.button.onclick();
    for(const [ms,hint] of [[0,/West Crater/],[46999,/Stand by/],[47000,/You have control/],
      [51999,/You have control/],[52000,/^Drift /]]) {
      render(ms);
      assert.match(nodes.keys.textContent,hint);
      assert.equal(nodes.keys['data-alert'],'false');
    }
  }
});

test('natural, skipped and repeated P66 entry agree exactly through first tick',t=>{
  const ground=()=>0;
  const first=takeover(ground);
  const expected=run(ground);
  expected.advance(17);
  for(const ms of [0,7777,46999,47000]) {
    const {nodes,render,key}=harness(t,ground,false,.75,true);
    assert.equal(window.flight.phase,'opening');
    assert.equal(window.flight.state.tick,-2820);
    nodes.button.onclick();
    render(0);
    key('KeyS',1);
    key('KeyQ',2);
    render(ms);
    if(ms<47000) {
      assert.equal(window.flight.phase,'approach');
      key('Space',ms);
      render(ms);
    }
    assert.deepEqual(window.flight.state,first);
    assert.equal(nodes.auto.hidden,true);
    key('KeyS',ms+1,true);
    key('KeyQ',ms+2,false,'keyup');
    render(ms+17);
    assert.deepEqual(window.flight.state,expected.state);
    assert.deepEqual(window.flight.events,[]);
    key('KeyR',ms+19);
    assert.deepEqual(window.flight.state,first);
  }
});

test('replay stays identified after takeover and across pause and camera changes',t=>{
  for(const mode of [false,'integrated','landing','offset']) {
    const {nodes,render,key}=harness(t,()=>0,mode,.75,mode==='integrated');
    if(!mode || mode==='integrated') {
      assert.equal(nodes.replayBadge.hidden,true);
      nodes.button.onclick();
    }
    render(0);
    if(mode==='integrated') key('Space',10);
    render(20);
    render(9900);
    assert.equal(nodes.replayBadge.hidden,!mode);
    assert.equal(nodes.keys.textContent.includes('Pitch'),!mode);
    key('Escape',10000);
    key('KeyV',10010);
    assert.equal(nodes.replayBadge.hidden,!mode);
  }
});

test('Back to game starts fresh at takeover from the briefing, playback or pause',t=>{
  for(const [mode,stage] of [['integrated','opening'],['integrated','approach'],
    ['integrated','paused'],['landing','manual'],['offset','paused']]) {
    const ground=()=>0,seeks=[];
    const radio={enabled:true,restart:s=>seeks.push(s),pause(){}};
    const {nodes,render,key,handlers}=harness(t,ground,mode,.75,mode==='integrated',radio,true);
    const back=nodes.backToGame;
    if(stage==='opening') assert.equal(back.parentElement,nodes.startActions);
    else {
      if(mode==='integrated') nodes.button.onclick();
      render(0);
      render(5000);
      assert.equal(back.parentElement,nodes.replayBadge);
      assert.match(nodes.keys.textContent,/G Back to game/);
      if(stage==='paused') key('Escape',5001);
    }
    const replay=window.flight;
    key('KeyG',5002,true);
    handlers.keydown({type:'keydown',code:'KeyG',ctrlKey:true});
    handlers.keydown({type:'keydown',code:'Space',target:back});
    assert.equal(window.flight,replay);
    if(stage==='paused') key('KeyG',5003);
    else back.onclick();
    assert.equal(nodes.replayBadge.hidden,true);
    assert.equal(nodes['#intro'].hidden,true);
    assert.equal(window.flight.paused,false);
    assert.equal(window.flight.view,'chase');
    assert.deepEqual(window.flight.state,takeover(ground));
    assert.deepEqual(window.flight.events,[]);
    assert.equal(seeks.at(-1),47);
    render(5010);
    key('KeyW',5020);
    assert.equal(window.flight.events.length,1);
    key('KeyR',5030);
    assert.deepEqual(window.flight.state,takeover(ground));
    assert.deepEqual(window.flight.events,[]);
  }
});

test('integrated landing reaches the marker through stalls, pauses and retry',t=>{
  t.mock.method(console,'table',()=>{});
  const read=name=>readFileSync(new URL('../public/assets/'+name,import.meta.url));
  const site=JSON.parse(read('site.json'));
  const unpack=name=>new Uint8Array(gunzipSync(read(name)));
  const ground=coreHeight(site,relief(site,unpack('height.pack').buffer,unpack('light.pack')));
  const frames=[];
  ground.decorate=(s,flow)=>frames.push(flow);
  const {handlers,nodes,render,key,scene}=harness(t,ground,'integrated',.75,true,null,true);
  assert.equal(window.flight.view,'chase');
  nodes.button.onclick();
  render(0);
  render(38300);
  assert.equal(nodes.countdown.textContent,'AUTO · P66 replay starts in 0:09');
  assert.equal(nodes.replayBadge.hidden,false);
  assert.match(nodes.keys.textContent,/Restart replay/);
  handlers.blur();
  render(60000);
  assert.equal(window.flight.state.tick,-522);
  key('Escape',60300);
  render(60300);
  for(const ms of [68666,69100,70001,138111,201100,208100]) render(ms);
  assert.equal(window.flight.state.tick,8137);
  assert.ok(Math.abs(window.flight.state.prop-362.402693)<1e-6);
  assert.equal(nodes.siteRange.textContent,'0 FT · ON SITE');
  assert.equal(window.flight.state.result.grade,'BETTER THAN ARMSTRONG');
  assert.equal(window.flight.phase,'landing');
  assert.ok(frames.at(-1).density>.8);
  assert.equal(scene.children.find(m=>m.isGroup).children[1].visible,false);
  key('KeyV',208101);
  assert.equal(window.flight.view,'cockpit');
  render(208200);
  assert.equal(nodes.replayBadge.hidden,false);
  render(208800);
  const atPause=frames.at(-1);
  document.hidden=true;
  handlers.visibilitychange();
  render(310000);
  assert.equal(frames.at(-1),atPause);
  document.hidden=false;
  key('Escape',311000);
  render(311000);
  assert.deepEqual(frames.at(-1),atPause);
  render(313000);
  assert.equal(frames.at(-1).density,0);
  assert.ok(frames.at(-1).residual>0);
  render(314400);
  assert.equal(frames.at(-1),null);
  render(315000);
  assert.equal(window.flight.phase,'results');
  assert.match(nodes['#report'].innerHTML,/BETTER THAN ARMSTRONG/);
  assert.equal(nodes.replayBadge.hidden,true);
  assert.match(nodes['#report'].innerHTML,/REPLAY/);
  assert.equal(nodes.backToGame.parentElement,nodes.footer);
  assert.doesNotMatch(nodes['#report'].innerHTML,/Your flight|Your position/);
  key('KeyR',316000);
  assert.equal(window.flight.state.tick,-2820);
  key('Space',317000);
  render(318000);
  assert.deepEqual(window.flight.state,takeover(ground));
  assert.equal(frames.at(-1),null);
  render(460000);
  key('KeyR',461000);
  assert.equal(window.flight.phase,'approach');
  render(462000);
  render(650000);
  key('Space',651000);
  assert.equal(window.flight.phase,'results');
  key('Space',652000);
  assert.equal(nodes.replayBadge.hidden,true);
  assert.deepEqual(window.flight.events,[]);
  assert.deepEqual(window.flight.state,takeover(ground));
});

test('V switches during opening, approach, pause and held input without touching radio or state',t=>{
  const {nodes,audio,scene,canvas,render,key}=harness(t,()=>0,false,.75,true);
  // Simulate the inboard cabin. Even a paused switch must resize on its first draw.
  canvas.setAttribute=(name,value)=>{
    if(name==='data-view') Object.assign(canvas,value==='chase'
      ?{clientWidth:1366,clientHeight:630}:{clientWidth:1052,clientHeight:737});
  };
  const mask=scene.children.find(m=>m.isCamera).children[0];
  const toggle=time=>{
    const f=window.flight,view=f.view;
    const before=structuredClone([f.state,f.events,audio,f.phase,f.paused]);
    key('KeyV',time);
    key('KeyV',time,true);
    key('KeyV',time,false,'keyup');
    assert.equal(f.view,view==='cockpit'?'chase':'cockpit');
    assert.equal(f.stats.size,f.view==='chase'?'1025×473':'789×553');
    assert.equal(mask.visible,f.view==='cockpit');
    assert.equal(scene.children.filter(m=>m.isGroup && m.visible).length,f.view==='chase'?1:0);
    assert.deepEqual([f.state,f.events,audio,f.phase,f.paused],before);
  };
  assert.equal(window.flight.view,'cockpit');
  toggle(0);
  nodes.button.onclick();
  render(1);
  render(3000);
  toggle(3001);
  key('Escape',3002);
  toggle(3100);
  key('Escape',3200);
  key('Space',3300);
  render(3300);
  const start=window.flight.state.pitch;
  key('KeyS',3301);
  toggle(3302);
  render(3500);
  assert.ok(window.flight.state.pitch<start);
  toggle(3501);
  key('KeyR',3510);
  assert.equal(window.flight.view,'chase');
  assert.equal(scene.children.filter(m=>m.isGroup).length,1);
});

test('mouse orbit belongs to chase only and paused inspection leaves controls and radio alone',t=>{
  const {handlers,canvas,key,nodes,scene,render,audio}=harness(t,()=>0);
  const camera=scene.children.find(m=>m.isCamera);
  function pointer(type,x=600,button=2) {
    let prevented=false;
    handlers[type]({pointerId:7,clientX:x,clientY:240,button,buttons:2,
      preventDefault(){prevented=true;}});
    return prevented;
  }
  assert.equal(pointer('contextmenu'),false);
  assert.equal(pointer('pointerdown'),false);
  assert.equal(pointer('pointerdown',600,0),false);
  nodes.button.onclick();
  render(0);
  key('KeyV',1);
  key('Escape',2);
  const home=camera.position.clone();
  const snapshot=()=>structuredClone([window.flight.state,window.flight.events,audio]);
  const before=snapshot();
  assert.equal(pointer('contextmenu'),true);
  assert.equal(pointer('pointerdown',600,1),false);
  assert.equal(pointer('pointerdown'),true);
  assert.equal(canvas.capture,7);
  pointer('pointermove',1027); // 150 degrees around the lander.
  const turned=camera.position.clone();
  assert.ok(home.distanceTo(turned)>35);
  pointer('pointerup');
  assert.equal(canvas.capture,null);
  pointer('pointermove',800);
  assert.ok(camera.position.equals(turned));
  assert.deepEqual(snapshot(),before);
  pointer('pointerdown');
  key('KeyV',3);
  assert.equal(canvas.capture,null);
  assert.equal(pointer('contextmenu'),false);
  key('KeyV',4);
  assert.ok(camera.position.equals(home));
});

test('in-flight orbit is limited, eases home after capture loss and leaves replay intact',t=>{
  const ground=()=>0;
  const {handlers,scene,canvas,render}=harness(t,ground,true,.75,false,null,true);
  const camera=scene.children.find(m=>m.isCamera);
  render(0);
  const home=camera.quaternion.clone();
  handlers.pointerdown({pointerId:2,button:2,clientX:700,clientY:300,preventDefault(){}});
  handlers.pointermove({pointerId:2,buttons:2,clientX:0,clientY:300});
  render(50);
  assert.ok(Math.abs(camera.quaternion.angleTo(home)-180*deg)<1e-8);
  handlers.lostpointercapture({pointerId:2});
  assert.equal(canvas.capture,null);
  render(100);
  render(325);
  assert.ok(Math.abs(camera.quaternion.angleTo(home)-90*deg)<1e-8);
  render(550);
  assert.ok(camera.quaternion.equals(home));
  const original=run(ground,replay,endTick);
  original.advance(550);
  assert.deepEqual(window.flight.state,original.state);
});

test('orbit keeps the pivot in the same place on screen and the camera above the landing plane',()=>{
  const s=takeover(()=>0), camera=new PerspectiveCamera(chaseFov,2,.25,85000);
  const pivot=new Vector3(s.x,s.y+3,s.z);
  chasePose(camera,s);
  camera.updateMatrixWorld();
  const screen=pivot.clone().project(camera);
  for(const yaw of [-180,-70,0,70,180]) for(const lift of [-12,0,42]) {
    chasePose(camera,s,{yaw,lift});
    camera.updateMatrixWorld();
    assert.ok(camera.position.y>s.y+7);
    assert.ok(pivot.clone().project(camera).distanceTo(screen)<1e-10);
  }
});

test('releasing the initiating mouse button ends orbit even with the other button held',t=>{
  const {handlers,canvas}=harness(t,()=>0,true,.75,false,null,true);
  for(const [button,other] of [[0,2],[2,1]]) {
    const pointer={pointerId:1,button,clientX:500,clientY:300,preventDefault(){}};
    handlers.pointerdown(pointer);
    handlers.pointermove({...pointer,buttons:3});
    assert.equal(canvas.capture,1);
    handlers.pointermove({...pointer,buttons:other});
    assert.equal(canvas.capture,null);
  }
});

for(const [name,button,buttons] of [['left',0,1],['right',2,2]])
test(`short ${name}-drags reveal Earth and Sun both live and paused without changing the lens or flight`,t=>{
  const {handlers,key,scene,canvas,render}=harness(t,()=>0,true,.75,false,null,true);
  const camera=scene.children.find(m=>m.isCamera);
  render(0);
  const home=camera.quaternion.clone();
  for(const paused of [false,true]) {
    if(paused) key('Escape',1);
    for(const [dx,dy,angles] of [[0,.25,[59.224389,272.195209]],[-1/3,.1,[10.703172,88.805494]]]) {
      const {clientWidth:w,clientHeight:h}=canvas;
      const begin={pointerId:1,button,clientX:w/2,clientY:h/2,preventDefault(){}};
      handlers.pointerdown(begin);
      for(const fraction of [.25,.5,.75,1]) {
        handlers.pointermove({...begin,buttons,clientX:w*(.5+dx*fraction),clientY:h*(.5+dy*fraction/.82)});
      }
      if(!paused) render(0);
      const disc=sunVector(angles).multiplyScalar(1000).add(camera.position).project(camera);
      assert.ok(Math.abs(disc.x)<.3 && Math.abs(disc.y)<.3 && disc.z<1);
      assert.equal(camera.fov,54);
      handlers.pointerup(begin);
      assert.equal(window.flight.state.tick,0);
      key('KeyV',2);
      key('KeyV',3);
      assert.ok(camera.quaternion.equals(home));
    }
  }
});

test('paused sky drag pans upward from a fixed safe eye and returns on resume',t=>{
  const {handlers,key,scene,render}=harness(t,()=>0,true,.75,false,null,true);
  const camera=scene.children.find(m=>m.isCamera);
  render(0);
  const home=camera.quaternion.clone();
  const drag=y=>{
    handlers.pointerdown({pointerId:1,button:2,clientX:600,clientY:0,preventDefault(){}});
    handlers.pointermove({pointerId:1,buttons:2,clientX:600,clientY:y});
    handlers.pointerup({pointerId:1});
  };
  key('Escape',1);
  drag(30);
  const low=camera.position.clone();
  drag(160);
  assert.ok(low.equals(camera.position));
  const globe=sunVector([59.224389,272.195209]).multiplyScalar(1000).add(low).project(camera);
  assert.ok(Math.abs(globe.x)<1 && Math.abs(globe.y)<1 && globe.z<1);
  assert.equal(window.flight.state.tick,0);
  key('Escape',2);
  render(10);
  render(460);
  assert.ok(camera.quaternion.equals(home));
});

test('landing sky projects the Horizons directions and angular sizes independent of eye position',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(chaseFov,2,.25,85000);
  const track=sky(scene,sunVector);
  assert.equal(scene.children.length,2);
  for(const x of [0,800]) {
    camera.position.set(x,130,100);
    track(camera);
    for(const [index,el,az,diam] of [[0,10.703172,88.805494,1889.744],[1,59.224389,272.195209,6782.707]]) {
      const mesh=scene.children[index];
      assert.equal(mesh.material.depthWrite,false);
      assert.ok(mesh.position.clone().sub(camera.position).normalize().distanceTo(sunVector([el,az]))<1e-8);
      const limb=sign=>mesh.localToWorld(new Vector3(sign*mesh.geometry.parameters.width/2.5,0,0))
        .sub(camera.position);
      assert.ok(Math.abs(limb(1).angleTo(limb(-1))/deg*3600-diam)<.01);
    }
  }
  const {data,width}=scene.children[1].material.uniforms.globe.value.image;
  let lit=0;
  for(let i=3;i<data.length;i+=4) if(data[i]) lit++;
  assert.ok(Math.abs(lit/(Math.PI*(width/2)**2)-.6723)<.01);
});

test('level chase tracks a tilted Eagle, with nozzle and feet on their physical axes',()=>{
  const {body,update}=exterior(new Vector3(1,0,0));
  const camera=new PerspectiveCamera(chaseFov,1478/1037,.25,85000);
  const state=takeover(()=>0);
  chasePose(camera,state);
  const start=camera.quaternion.clone();
  for(const [pitch,roll] of [[0,0],[-31,-.6],[15,-8],[45,45],[-45,45],[45,-45]]) {
    const s={...state,pitch:pitch*deg,roll:roll*deg};
    update(s);
    chasePose(camera,s);
    camera.updateMatrixWorld();
    assert.ok(camera.quaternion.equals(start));
    assert.ok(camera.position.x>s.x && camera.position.y>s.y);
    const up=new Vector3(...axis(s));
    assert.ok(new Vector3(0,1,0).applyQuaternion(body.quaternion).distanceTo(up)<1e-9);
    const contact=points(s);
    for(const [i,[x,z]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()) {
      const centre=body.localToWorld(new Vector3(x*radius,0,z*radius));
      assert.ok(centre.distanceTo(contact[i*9])<1e-9);
      const screen=centre.project(camera);
      assert.ok(Math.abs(screen.x)<.58 && Math.abs(screen.y)<.98);
    }
    const jet=body.children[1];
    assert.ok(jet.visible);
    assert.ok(body.localToWorld(jet.position.clone()).distanceTo(contact[36])<1e-9);
    const length=jet.scale.y;
    update({...s,thrust:s.thrust/2});
    assert.ok(jet.scale.y<length);
    update({...s,thrust:0});
    assert.equal(jet.visible,false);
  }
});

test('combined drift follows both axes and its trend distinguishes braking from coasting',()=>{
  const ground=()=>0;
  const s={...takeover(ground),vx:-3*ft,vz:4*ft,roll:0};
  assert.equal(instruments(s,ground).speed,'5.0');
  assert.equal(instruments(s,ground).trend,'falling');
  s.pitch=0;
  assert.equal(instruments(s,ground).trend,'steady');
  s.roll=-deg;
  assert.equal(instruments(s,ground).trend,'rising');
  s.roll=deg;
  assert.equal(instruments(s,ground).trend,'falling');
});

test('a stalled draw across P66 accepts only manual presses and preserves their duration',t=>{
  const {render,key,nodes}=harness(t,()=>0,false,.75,true);
  nodes.button.onclick();
  render(0);
  render(46800);
  key('KeyE',46999);
  key('KeyE',47001,false,'keyup');
  key('ArrowDown',47050);
  key('ArrowDown',47150,false,'keyup');
  key('KeyQ',47151);
  key('KeyQ',47152,false,'keyup');
  render(47300);
  assert.deepEqual(window.flight.events,[[3,'ArrowDown',true],[9,'ArrowDown',false],
    [9,'KeyQ',true],[10,'KeyQ',false]]);
  assert.ok(Math.abs(window.flight.state.pitch/deg+6.6)<1e-9);
  assert.equal(nodes.cmd.textContent,'DOWN 9.0');
});

test('controls before the first retry frame use elapsed radio time',t=>{
  let time=0;
  const radio={enabled:true,elapsed:()=>time,restart(){time=0;}};
  const {render,key,nodes}=harness(t,()=>0,false,.75,false,radio);
  nodes.button.onclick();
  render(0);
  key('KeyR',100);
  time=.05;
  key('KeyA',150);
  time=.15;
  key('KeyA',250,false,'keyup');
  time=.2;
  render(300);
  assert.deepEqual(window.flight.events,[[3,'KeyA',true],[9,'KeyA',false]]);
  assert.ok(Math.abs(window.flight.state.roll/deg+.2)<1e-9);
});

test('vertical and damaged impacts leave the first tilt lesson available across retries',t=>{
  const storage=new Map();
  const open=()=>{
    const controls=harness(t,()=>0);
    window.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
    controls.nodes.button.onclick();
    return controls;
  };
  function impact({nodes,render},config) {
    render(0);
    Object.assign(window.flight.state,{y:.001,pitch:0,roll:0,vy:-ft,down:ft,vx:0,vz:0},config);
    render(100);
    render(5600);
    return nodes['#report'].innerHTML;
  }
  const game=open();
  const hard=impact(game,{vy:-10*ft,down:10*ft,vx:.02*ft});
  assert.match(hard,/CRASH/);
  assert.match(hard,/Hard vertical impact/);
  assert.doesNotMatch(hard,/class="lesson"/);
  game.key('Space',6600);
  assert.match(impact(game,{vy:-12*ft}),/Hard vertical impact/);
  game.key('Space',6600);
  assert.match(impact(game,{vx:3.5*ft}),/DAMAGED LANDING/);
  game.key('Space',6600);
  assert.equal(storage.size,0);
  const tilt=impact(game,{roll:-15*deg});
  assert.match(tilt,/Use D to unwind LEFT tilt/);
  assert.match(tilt,/class="lesson"/);
  assert.match(tilt,/<kbd>D<\/kbd> Brake/);
  game.key('Space',6600);
  assert.equal(game.nodes['#report'].innerHTML,'');
  assert.equal(window.flight.phase,'manual');
  assert.doesNotMatch(impact(open(),{vx:-6*ft}),/class="lesson"/);
});
