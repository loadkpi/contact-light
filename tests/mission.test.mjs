import test from 'node:test';
import assert from 'node:assert/strict';
import {ground} from '../scripts/ground.mjs';
import {approach,duration} from '../public/approach.js';
import {ft,hz,minimum,maximum,exhaust,seconds,reserve,trapped,takeover,
  mass,axis,gravity,run,landingReplay} from '../public/flight.js';
import {instruments} from '../public/cockpit.js';
import {radio,hold,end} from '../public/radio.js';
import {plume,onset,cutoff,decay,sheetOpacity} from '../public/dust.js';

const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('registered approach crosses the east join, burns continuously and ends at exact takeover',()=>{
  const path=approach(ground);
  assert.deepEqual(path(0),takeover(ground));
  let seam=0;
  for(let i=-duration*hz;i<0;i++){
    const s=path(i),next=path(i+1);
    const floor=ground.approach(s.x,s.z);
    const face=instruments(s,ground.approach);
    if(i===-2820) {
      assert.ok(Number.isNaN(ground(s.x,s.z)));
      near(face.clearance,1787,1);
    }
    if(s.x>1023 && s.x<1025) seam++;
    assert.ok(face.clearance>410 && face.clearance<1800);
    assert.equal(face.match,'MATCH');
    assert.ok(s.vx<0 && s.vz<0 && s.vy<0);
    assert.ok(s.thrust>=minimum && s.thrust<=maximum);
    near((s.prop-next.prop)*exhaust*hz,s.thrust,.0001);
    const a=axis(s).map(v=>v*s.thrust*2/(mass(s)+mass(next)));
    a[1]-=gravity;
    for(const [j,k] of ['x','y','z'].entries()) {
      near(next['v'+k]-s['v'+k],a[j]/hz);
      near(next[k]-s[k],(s['v'+k]+next['v'+k])/(2*hz));
    }
    assert.ok(Math.abs(floor-ground.approach(next.x,next.z))<1);
  }
  assert.ok(seam>=4);
  near(path(-1).thrust,path(0).thrust,100);
});

function device(){
  const nodes=[],pcm=new Float32Array(235000);
  const buffer={duration:235,sampleRate:1000,getChannelData:()=>pcm};
  let failures=0;
  const context={state:'running',currentTime:0,resume:async()=>{},decodeAudioData:async()=>buffer,
    createBufferSource(){
      const node={connect(){},start(at,offset,length){Object.assign(this,{at,offset,length});},
        stop(){this.stopped=true;},disconnect(){this.disconnected=true;}};
      nodes.push(node);
      return node;
    }};
  const transport=radio(()=>failures++,()=>context,async()=>new ArrayBuffer(0));
  return {nodes,pcm,context,transport,failures:()=>failures};
}
test('audio thread stops in-flight playback at hold even across a suspended frame',async()=>{
  for(const time of [hold,hold+30,hold+1000]) {
    const {nodes,context,transport}=device();
    await transport.activate();
    transport.restart(0);
    assert.equal(nodes[0].length,hold);
    context.currentTime=hold-.01;
    const elapsed=transport.elapsed();
    transport.pause();
    assert.ok(nodes[0].stopped && nodes[0].disconnected);
    context.currentTime+=10;
    transport.resume(elapsed);
    near(nodes[1].length,.01);
    near(nodes[1].offset+nodes[1].length,hold);
    context.currentTime=time+10;
    assert.equal(nodes.length,2);
    near(transport.land('SAFE LANDING'),end-hold);
    assert.equal(nodes[2].offset,hold);
    assert.equal(nodes[2].at,context.currentTime);
    context.currentTime+=9;
    transport.pause();
    context.currentTime+=111;
    transport.resume(9);
    near(nodes[3].offset,hold+9);
    near(nodes[3].length,end-hold-9);
    transport.restart(47);
    assert.ok(nodes.slice(0,-1).every(n=>n.stopped && n.disconnected));
    near(nodes.at(-1).length,136);
    transport.stop();
    assert.ok(nodes.at(-1).stopped);
  }
});

test('early success finishes a loud phrase, plays one tail, cancels even a future source',async()=>{
  const {nodes,context,transport,pcm}=device();
  await transport.activate();
  transport.restart(47);
  context.currentTime=60;
  pcm.fill(.12,107000,107500);
  near(transport.land('SAFE LANDING'),.62+end-hold);
  near(nodes[1].offset,107);
  near(nodes[1].length,.62);
  near(nodes[2].at,60.62);
  near(nodes[2].offset,hold);
  transport.pause();
  transport.resume(.2);
  near(nodes[3].offset,107.2);
  near(nodes[4].at,60.42);
  transport.stop();
  assert.ok(nodes.every(n=>n.stopped && n.disconnected));
});

test('the top grade also unlocks the historical contact and report',async()=>{
  const {nodes,context,transport}=device();
  await transport.activate();
  transport.restart(47);
  context.currentTime=hold-47;
  near(transport.land('BETTER THAN ARMSTRONG'),end-hold);
  assert.equal(nodes.at(-1).offset,hold);
  near(nodes.at(-1).length,end-hold);
});

test('damage, crash or boundary never authorizes contact or report',async()=>{
  const {transport,nodes,context}=device();
  await transport.activate();
  for(const grade of ['DAMAGED LANDING','CRASH','OUTSIDE LANDING AREA']) {
    transport.restart(47);
    context.currentTime+=150;
    transport.land(grade);
    assert.ok(nodes.every(n=>n.stopped && n.offset+n.length===hold));
  }
  assert.equal(nodes.length,3);
});

test('a late decode never schedules audio by itself, failure permits silent retry',async()=>{
  const {context,nodes,transport,failures}=device();
  let resolve;
  context.decodeAudioData=()=>new Promise(done=>{resolve=done;});
  const ready=transport.activate();
  await Promise.resolve();
  transport.stop();
  resolve({duration:235});
  await ready;
  assert.equal(nodes.length,0);
  transport.restart(47);
  transport.restart(0);
  assert.ok(nodes[0].disconnected);
  context.state='interrupted';
  assert.equal(transport.elapsed(),undefined);
  assert.equal(failures(),1);
  assert.ok(nodes[1].stopped);
  transport.restart(47);
  assert.equal(nodes.length,2);
  const unavailable=radio(()=>{},()=>{throw Error('no device');});
  await unavailable.activate();
  unavailable.restart(47);
  assert.equal(unavailable.land('SAFE LANDING'),4);
});

test('historical countdown and live operating reserve are independent',()=>{
  const f=run(ground,landingReplay);
  f.advance((147.5-47)*1000);
  assert.ok(Math.abs(seconds(f.state)-60)>5);
  f.advance((176.4-47)*1000);
  assert.ok(Math.abs(seconds(f.state)-30)>5);
  f.state.prop=trapped+reserve-.01;
  assert.equal(seconds(f.state),0);
  const before=f.state.prop;
  f.advance(129500);
  assert.ok(f.state.prop<before && f.state.prop>trapped);
});

test('dust veil progressively hides local detail and clears after cutoff',()=>{
  const ground=()=>0;
  const s={...takeover(ground),thrust:12800};
  const opacity=(feet,t=0)=>sheetOpacity(plume({...s,y:feet*ft},ground,t)?.density??0);
  assert.equal(opacity(100),0);
  assert.ok(opacity(50)>.3 && opacity(50)<.6);
  assert.ok(opacity(20)>.85 && opacity(20)<opacity(10));
  assert.ok(opacity(5)>.99 && opacity(5)<=1);
  assert.ok(opacity(5,decay/2)<opacity(5));
  assert.equal(opacity(5,decay),0);
});

test('dust follows local clearance, movement and thrust, fades after cutoff without changing physics',()=>{
  const flat=()=>-3;
  const s={...takeover(flat),y:onset-3,thrust:12800};
  assert.equal(plume(s,flat),null);
  const thin=plume(s,()=>0);
  s.y=0;
  const before={...s},thick=plume(s,flat);
  assert.ok(thick.density>thin.density);
  assert.deepEqual(s,before);
  assert.equal(plume({...s,thrust:0},flat),null);
  near(plume({...s,thrust:6400},flat).density,thick.density/2);
  const moving=plume({...s,x:s.x-1,vx:-1,tick:60},flat);
  assert.equal(moving.vx,-1);
  near(moving.x,thick.x-1);
  assert.equal(moving.time,1);
  const cut={...s,thrust:0,incomingThrust:s.thrust,elapsed:100};
  near(plume(cut,flat,cutoff/2).density,thick.density/16);
  assert.equal(plume(cut,flat,decay),null);
  assert.equal(plume(takeover(flat),flat),null);
});

test('cutoff clears the powered sheet by half a second and leaves a fading tail for three seconds',()=>{
  const flat=()=>0;
  const s={...takeover(flat),y:.1,thrust:0,incomingThrust:12000,elapsed:100};
  const before=structuredClone(s);
  const at=t=>plume(s,flat,t);
  assert.equal(at(0).residual,0);
  assert.ok(at(.25).density>0 && at(.25).density<.1);
  for(const time of [.5,1,3]) {
    const flow=at(time);
    assert.equal(flow.density,0);
    assert.ok(flow.residual>0 && flow.residual<.27);
    assert.equal(flow.after,time);
    assert.equal(flow.time,100+time);
  }
  assert.ok(at(.5).residual>at(1).residual && at(1).residual>at(3).residual);
  assert.equal(at(3.9),null);
  assert.deepEqual(s,before);
});

test('dust footprint follows tilt opposite thrust without altering timing or drift',()=>{
  const ground=()=>2;
  const s={...takeover(ground),y:5,pitch:0,roll:0};
  const level=plume(s,ground);
  near(level.x,s.x);
  near(level.z,s.z);
  for(const sign of [-1,1]) {
    const tilted=plume({...s,pitch:sign*Math.PI/4,roll:-sign*Math.PI/4},ground);
    near(tilted.x,s.x+sign*3);
    near(tilted.z,s.z-sign*3*Math.SQRT2);
    for(const k of ['time','density','vx','vz']) assert.equal(tilted[k],level[k]);
  }
});
