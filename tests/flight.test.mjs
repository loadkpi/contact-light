import test from 'node:test';
import assert from 'node:assert/strict';
import {axis,controls,deg,exhaust,ft,gravity,hz,mass,maximum,minimum,reserve,
  seconds,usableSeconds,step,takeover,trapped} from '../public/flight.js';

const near = (a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const level = ()=>({...takeover(()=>0),pitch:0,roll:0,vx:0,vy:0,vz:0,down:0});
function advance(s,n,input) {
  for (let i=0;i<n;i++) step(s,input);
}
test('west forward, north right, unit axis, held angle, opposite braking then level coast',()=>{
  const s = level();
  advance(s,60,{pitch:1,roll:1});
  near(Math.hypot(...axis(s)),1);
  assert.ok(s.vx<0 && s.vz<0);
  const v = s.vx;
  advance(s,120);
  near(s.pitch,6*deg);
  near(s.roll,6*deg);
  assert.ok(s.vx<v);
  advance(s,120,{pitch:-1,roll:-1});
  const brake = s.vx;
  advance(s,60);
  assert.ok(s.vx>brake && s.vx<0);
  advance(s,60,{pitch:1,roll:1});
  const {vx,vz} = s;
  advance(s,300);
  near(s.vx,vx);
  near(s.vz,vz);
});
test('unavailable propellant stays aboard during ballistic flight',()=>{
  const s = {...level(),prop:trapped,vx:5,vz:-3};
  const y = s.y;
  advance(s,2*hz);
  near(s.y,y-2*gravity);
  near(s.vy,-2*gravity);
  near(s.x,2700*ft+10);
  near(s.z,400*ft-6);
  near(s.thrust,0);
  near(s.prop,trapped);
});
test('mass and tilt compensation, hover time, reserves and last partial burn',()=>{
  const s = level(), t = seconds(s), initial = mass(s);
  step(s);
  near(initial-mass(s),s.thrust/exhaust/hz);
  const thrust = s.thrust;
  advance(s,hz-1);
  near(seconds(s),t-1);
  assert.ok(s.thrust<thrust);
  s.pitch = .5;
  advance(s,600);
  near(s.vy,0);
  assert.ok(s.thrust>thrust);
  s.prop = trapped+reserve;
  near(seconds(s),0);
  step(s);
  assert.ok(s.thrust>0);
  s.prop = trapped+.001;
  step(s);
  near(s.prop,trapped);
  step(s);
  near(s.thrust,0);
});
test('usable hover time includes reserve, excludes trapped mass and follows actual burn',()=>{
  const s={...level(),prop:trapped+reserve};
  const remaining=usableSeconds(s);
  near(seconds(s),0);
  near(remaining,20.4431,.0001);
  advance(s,hz);
  near(usableSeconds(s),remaining-1);
  s.pitch=.5;
  advance(s,hz);
  assert.ok(usableSeconds(s)<remaining-2);
  s.prop=trapped;
  assert.equal(usableSeconds(s),0);
});

test('climb, descent, saturation and loss of authority',()=>{
  const s = level();
  for (const down of [-1,2]) {
    s.down = down;
    advance(s,hz*30);
    near(s.vy,-down,1e-5);
  }
  s.down = 50;
  step(s);
  near(s.thrust,minimum);
  s.down = -50;
  s.pitch = s.roll = Math.PI/4;
  step(s);
  near(s.thrust,maximum);
  assert.ok(s.vy<0);
});
test('key aliases, opposing inputs, short pulses and tick repeat',()=>{
  const keys = controls(), s = level();
  for (const code of ['ArrowUp','ArrowLeft','KeyE']) keys.change(0,code,true);
  keys.change(1,'KeyE',true);
  assert.deepEqual(keys.read(0),{pitch:1,roll:-1,pulse:1});
  keys.change(1,'KeyS',true);
  keys.change(1,'KeyD',true);
  assert.deepEqual(keys.read(23),{pitch:0,roll:0,pulse:0});
  step(s,keys.read(24));
  near(s.down,ft);
  step(s,keys.read(33));
  near(s.down,2*ft);
  keys.change(34,'KeyQ',true);
  keys.change(34,'KeyQ',false);
  step(s,keys.read(34));
  near(s.down,ft);
});

import {fly} from '../public/pilot.js';
test('developer input preserves short taps between frames, blur and exact restart',t=>{
  const handlers = {};
  let frame;
  const hud = {append() {}, prepend() {}};
  const globals = {
    window:{}, document:{body:{classList:{add(){}}},createElement:()=>hud,querySelector:()=>hud},
    addEventListener:(type,fn)=>handlers[type]=fn,
    requestAnimationFrame:fn=>{ frame=fn; },cancelAnimationFrame:()=>{}
  };
  Object.assign(globalThis,globals);
  t.after(()=>{ for (const key of Object.keys(globals)) delete globalThis[key]; });
  fly({clientWidth:960,clientHeight:533},{setSize(){},render(){}},{},()=>0,false);
  const event = (type,timeStamp,code)=>handlers[type]({type,timeStamp,code,preventDefault(){}});
  frame(100);
  const initial = {...window.flight.state};
  event('keydown',150,'ArrowUp');
  event('keyup',155,'ArrowUp');
  event('keydown',200,'KeyQ');
  event('blur',210);
  frame(1100);
  near(window.flight.state.pitch,initial.pitch+.1*deg);
  near(window.flight.state.down,initial.down-ft);
  event('keydown',1120,'KeyR');
  assert.deepEqual(window.flight.state,initial);
  assert.deepEqual(window.flight.events,[]);
});

test('75% drawing buffer preserves flight framing and simulation on resize',t=>{
  const hud = {append(){},prepend(){}};
  let frame;
  const globals = {
    window:{}, document:{body:{classList:{add(){}}},createElement:()=>hud,querySelector:()=>hud},
    addEventListener(){},requestAnimationFrame:fn=>{ frame=fn; },cancelAnimationFrame(){}
  };
  Object.assign(globalThis,globals);
  t.after(()=>{ for (const key of Object.keys(globals)) delete globalThis[key]; });
  function sample(scale) {
    const canvas = {clientWidth:1920,clientHeight:1080};
    const sizes = [];
    const renderer = {
      setSize(width,height,css) {
        Object.assign(canvas,{width,height});
        sizes.push([width,height,css]);
      },
      render(scene,camera) { near(camera.aspect,canvas.clientWidth/canvas.clientHeight); }
    };
    fly(canvas,renderer,{},()=>0,true,scale);
    frame(0);
    frame(100);
    canvas.clientWidth = 1366;
    frame(200);
    return {sizes,state:window.flight.state};
  }
  const full = sample(), scaled = sample(.75);
  assert.deepEqual(full.sizes,[[1920,1080,false],[1366,1080,false]]);
  assert.deepEqual(scaled.sizes,[[1440,810,false],[1025,810,false]]);
  assert.deepEqual(scaled.state,full.state);
});
