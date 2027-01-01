import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/r180/three.module.js';
import {ft,deg,hz,takeover,step,run,landingReplay,offsetReplay,trapped,reserve,replay} from '../public/flight.js';
import {assess,grade,points,crossing,radius,padRadius,warning,measures} from '../public/touchdown.js';
import {pixel,report} from '../public/report.js';
import {instruments} from '../public/cockpit.js';
import {sunVector,vertexShader,fragmentShader} from '../public/site.js';
import {boulders,obstacleGround,scenery,fieldShade,stone} from '../public/rocks.js';
import {ground,site} from '../scripts/ground.mjs';
import {survey,inside,bowls} from '../scripts/visibility.mjs';
const flat=()=>0;
const rocks=boulders(ground);
ground.obstacles=obstacleGround(ground,rocks);
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
const level={...takeover(flat),x:0,z:0,pitch:0,roll:0,vx:0,vz:0,vy:-ft,down:ft};
const safe={...measures(level),slope:0,gap:0};

test('symmetric deployed feet around datum, rim and skirt clearance, pitch and roll signs',()=>{
  const p=points({...level,y:0});
  near(radius,4.256278);
  near(p[0].x,-radius);
  near(p[9].z,-radius);
  near(p[18].x,radius);
  near(p[27].z,radius);
  near(p[36].y,.4826);
  near(p[1].distanceTo(p[0]),padRadius);
  const a=points({...level,y:0,pitch:6*deg,roll:4*deg});
  near(a[0].y,-radius*Math.sin(6*deg));
  near(a[9].y,-radius*Math.cos(6*deg)*Math.sin(4*deg));
  near(a[0].distanceTo(a[9]),Math.SQRT2*radius);
  near(measures({...level,pitch:6*deg,roll:4*deg}).tilt,7.207, .01);
});

test('swept diagonal catches a ridge with both endpoints clear',()=>{
  const p=new Vector3(site.origin[0],1,site.origin[1]),q=p.clone();
  q.x+=site.scale[0]*2;q.z+=site.scale[1]*2;
  const g=(x,z)=>2-Math.abs((x-p.x)/site.scale[0]+(z-p.z)/site.scale[1]-2);
  g.cuts=ground.cuts;
  near(crossing(p,q,g),.25);
  near(ground.cuts(p,q)[0],.5);
});

test('fractional first contact cuts flow and records four pads before settling',()=>{
  const s={...level,y:ft/hz*.25,vx:.3,vz:-.4};
  const before={...s};
  step(s);
  const prop=s.prop;
  const m=assess(before,s,flat);
  near(s.elapsed,.25/hz);
  near(s.prop,.75*before.prop+.25*prop);
  near(m.vertical,1);
  near(m.horizontal,.5/ft);
  assert.equal(s.thrust,0);
  assert.equal(s.contact,true);
  assert.equal(m.pads.length,4);
  for(const p of m.pads) near(p.clearance,0);
  assert.equal(m.grade,'BETTER THAN ARMSTRONG');
});

test('terrain slope, unsupported pad and early structural strike',()=>{
  const contact=g=>assess({...level,y:3},{...level,y:-1},g);
  assert.equal(contact(x=>x*Math.tan(8*deg)).cause,'slope');
  assert.equal(contact(x=>x*Math.tan(14*deg)).grade,'CRASH');
  assert.equal(contact((x,z)=>Math.hypot(x,z)>3?-1.1:0).cause,'structure');
  const uneven=contact(x=>Math.abs(x)>3?-1:0);
  assert.equal(uneven.cause,'footing');
  near(uneven.pads[0].clearance,1);
});

test('rendered facets and edge crossings are solid, decorative clusters never enter collision',()=>{
  const rock=rocks[0],{x,z,centre}=rock;
  near(ground.obstacles(x,z),centre.y);
  const p=centre.clone(),q=centre.clone();
  p.x-=6;q.x+=6;p.y-=1;q.y-=1;
  assert.ok(crossing(p,q,ground)<.5);
  const fall=y=>({...level,x:x+radius,z,y});
  assert.equal(assess(fall(centre.y+1),fall(centre.y-1),ground).cause,'rock');
  const tiles=new Set();
  const g=()=>0;
  const terrain={vertexShader,fragmentShader,defines:{LOCAL_SCATTER:1},uniforms:{sun:{value:sunVector(site.sun)}}};
  const decorate=scenery({add:m=>tiles.add(m),remove:m=>tiles.delete(m)},g,terrain);
  decorate({...level,y:1});
  assert.equal(tiles.size,26);
  assert.equal(g.obstacles(0,0),0);
  decorate(level);
  assert.equal(tiles.size,1);
  assert.deepEqual(boulders(ground)[0].faces,rock.faces);
});

test('weathered boulders share soil shading and retain every collision triangle',()=>{
  const terrain={vertexShader,fragmentShader,defines:{LOCAL_SCATTER:1},uniforms:{sun:{value:sunVector(site.sun)}}};
  const meshes=[];
  scenery({add:m=>meshes.push(m)},(x,z)=>ground(x,z),terrain);
  const [{geometry,material}]=meshes;
  assert.equal(material.uniforms,terrain.uniforms);
  assert.equal(material.fragmentShader,fragmentShader);
  assert.equal(material.defines.WEST_ROCK,1);
  assert.equal(terrain.defines.WEST_ROCK,undefined);
  const {position,normal,bed}=geometry.attributes;
  const vertices=rocks.flatMap(r=>r.faces.flatMap(t=>[t.a,t.b,t.c]));
  assert.equal(geometry.index.count,vertices.length);
  assert.equal(position.count,new Set(vertices).size);
  for(const [i,p] of vertices.entries()) {
    const k=geometry.index.getX(i);
    assert.deepEqual(new Vector3().fromBufferAttribute(position,k).toArray(),p.toArray().map(Math.fround));
    near(bed.getZ(k),p.y-ground(p.x,p.z));
    near(new Vector3().fromBufferAttribute(normal,k).length(),1);
  }
});

test('decorative stones favour small fragments with varied outlines, rotation and burial',()=>{
  let seed=11;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const chips=Array.from({length:256},()=>stone(flat,0,0,rand));
  assert.ok(chips.filter(c=>c.w<.08).length>chips.length*.6);
  assert.ok(chips.some(c=>c.w>.2) && chips.filter(c=>c.w>.2).length<32);
  assert.equal(new Set(chips.map(c=>c.faces.length)).size,2);
  assert.ok(chips.some(c=>c.faces[0].a.x<0) && chips.some(c=>c.faces[0].a.x>0));
  assert.ok(chips.some(c=>c.burial===0) && chips.some(c=>c.burial>.45));
  assert.ok(chips.every(c=>c.faces[0].a.y<0 && c.centre.y>0));
});

test('West has two large blocks and a mix of exposed and embedded shoulders',()=>{
  assert.equal(rocks.length,8);
  assert.equal(rocks.filter(r=>r.w>=7).length,2);
  assert.equal(rocks.filter(r=>r.w<3.5).length,3);
  const buried=rocks.map(({faces})=>{
    const vertices=new Set(faces.flatMap(t=>[t.a,t.b,t.c]));
    return [...vertices].filter(p=>p.y<ground(p.x,p.z)).length;
  });
  assert.ok(buried.filter(n=>n>=24).length>=2);
  assert.ok(buried.some(n=>n===12));
});

test('boulders have broad crowns and buried bases within the swept collision bounds',()=>{
  for(const {faces,x,z,w,h,radius:bound} of rocks) {
    const vertices=[...new Set(faces.flatMap(t=>[t.a,t.b,t.c]))];
    const clearance=p=>p.y-ground(p.x,p.z);
    const crown=vertices.filter(p=>clearance(p)>.65*h);
    const span=k=>Math.max(...crown.map(p=>p[k]))-Math.min(...crown.map(p=>p[k]));
    assert.ok(span('z')>.5*w && span('x')>.4*w);
    assert.ok(vertices.filter(p=>clearance(p)<0).length>=12);
    assert.ok(vertices.every(p=>Math.hypot(p.x-x,p.z-z)<=bound));
    // The visibility survey assumes a 10 m diversion clears the full gear.
    assert.ok(bound+radius+padRadius<10);
  }
});

test('the widened shoulders stop vertical and swept contacts beyond the old 3 m bound',()=>{
  for(const rock of rocks.filter(r=>r.w>=7)) {
    const {x,z,faces}=rock;
    const points=faces.map(t=>t.getMidpoint(new Vector3())).filter(p=>
      Math.max(Math.abs(p.x-x),Math.abs(p.z-z))>3 && p.y>ground(p.x,p.z));
    assert.ok(points.length);
    for(const p of points) {
      const high=p.clone(),low=p.clone();
      high.y+=5;
      low.y-=5;
      const y=ground.obstacles(p.x,p.z);
      assert.ok(y>=p.y-1e-6);
      near(high.y-10*ground.obstacles.hit(high,low),y);
    }
  }
});

test('cast shadows run away from the Sun and stay inside their terrain map',()=>{
  const sun=sunVector(site.sun), {data,width}=fieldShade(ground,rocks,sun).image;
  for(const {x,z} of rocks) {
    const row=Math.floor((z-10-(x-310)*sun.z/sun.x)*width/160);
    const shade=d=>data[row*width+Math.floor((x+d-310)*width/160)];
    assert.ok(shade(-4)>128);
    assert.ok(shade(4)<128);
    assert.equal(shade(8),0);
  }
  for(let i=0;i<width;i++)
    assert.equal(data[i]+data[data.length-1-i]+data[i*width]+data[(i+1)*width-1],0);
});

test('filtering softens a flat test shadow without moving its solar projection',()=>{
  const x=400,z=90,h=2,sun=sunVector(site.sun);
  const a=new Vector3(x-3,h,z-3),b=new Vector3(x+3,h,z-3);
  const c=new Vector3(x+3,h,z+3),d=new Vector3(x-3,h,z+3);
  const slab={x,z,radius:Math.hypot(3,3),centre:new Vector3(x,h,z),faces:[{a,b,c},{a,b:c,c:d}]};
  const {data,width}=fieldShade(flat,[slab],sun).image;
  const row=Math.floor((z-10-(x-310)*sun.z/sun.x)*width/160);
  const tip=x-3-h*sun.x/sun.y;
  const coverage=dx=>data[row*width+Math.floor((tip+dx-310)*width/160)]/255;
  near(coverage(0),.5,.08);
  near(coverage(-1),.16,.06);
  near(coverage(1),.84,.06);
  assert.equal(coverage(-4),0);
  assert.equal(coverage(4),1);
});

test('inclusive damage and crash limits, coupled envelope and corrective advice',()=>{
  for(const [key,low,high] of [['vertical',4,10],['horizontal',3,4],['tilt',6,12],['slope',6,12],['gap',.95,1.8]]) {
    for(const [x,want] of [[low-.0001,'SAFE LANDING'],[low,'SAFE LANDING'],[low+.0001,'DAMAGED LANDING'],
      [high-.0001,'DAMAGED LANDING'],[high,'DAMAGED LANDING'],[high+.0001,'CRASH']]) {
      const m=grade({...safe,hover:30,[key]:x});
      assert.equal(m.grade,want,key+' '+x);
      if(want!=='SAFE LANDING') assert.ok(m.hint && m.title);
    }
  }
  assert.equal(grade({...safe,vertical:8.5,horizontal:2}).grade,'DAMAGED LANDING');
  assert.equal(grade({...safe,vertical:8.5,horizontal:2.001}).grade,'CRASH');
});

test('a steep descent with little drift gets vertical advice even as the drift limit closes',()=>{
  for(const [vertical,horizontal,want] of [[10,0,'DAMAGED LANDING'],[10,.001,'CRASH'],
    [9.999,.01,'CRASH'],[9,1.5,'CRASH'],[10.001,.01,'CRASH']]) {
    const result=grade({...safe,vertical,horizontal});
    assert.equal(result.grade,want);
    assert.equal(result.cause,'vertical');
    assert.equal(result.title,'Hard vertical impact');
    assert.match(result.hint,/Tap Q earlier/);
    assert.doesNotMatch(report({...level,result},true),/Excessive horizontal drift|class="lesson"/);
  }
  assert.equal(grade({...safe,vertical:10,horizontal:2}).cause,'drift');
  assert.equal(grade({...safe,vertical:10,horizontal:.01,rock:true}).cause,'rock');
});

test('lead with the largest relative breach within the grade, keeping ties stable',()=>{
  for(const [changes,want] of [
    [{vertical:4.5,horizontal:3.75},'drift'],
    [{vertical:6,tilt:8},'vertical'],
    [{vertical:6,tilt:9},'vertical'],
    [{vertical:5,tilt:8,slope:10},'slope'],
    [{vertical:5,gap:1.6},'footing'],
    [{vertical:8.5,horizontal:3,tilt:16},'drift'], // 3/2 beats 16/12
    [{vertical:9,tilt:12.1},'tilt'], // crash takes precedence over damage
    [{vertical:12,horizontal:.01},'vertical'],
    [{vertical:12,horizontal:6},'drift'],
    [{vertical:12,tilt:17,gap:3},'footing'],
    [{vertical:12,horizontal:15,rock:true},'rock']
  ]) assert.equal(grade({...safe,...changes}).cause,want,JSON.stringify(changes));
});

test('reserve is flyable, depletion ends with trapped mass, boundary is separate',()=>{
  const s={...level,prop:trapped+reserve/2};
  step(s);
  assert.equal(assess(level,s,flat),undefined);
  s.prop=trapped+.001;
  step(s);
  assert.equal(assess(level,s,flat).cause,'fuel');
  near(s.prop,trapped);
  assert.equal(warning({...level,x:900,vx:10},ground),'EAST');
  assert.equal(warning({...level,x:900,vx:-10},ground),'');
  assert.equal(assess(level,{...level,x:1019},ground).grade,'OUTSIDE LANDING AREA');
});

test('ceiling uses local clearance, warns on a slow climb and permits recovery on a fast one',()=>{
  for(const height of [-70,80]) {
    const floor=()=>height;
    const at=feet=>({...level,y:height+feet*ft,vy:ft,down:-ft});
    assert.equal(warning(at(1799),floor),'');
    assert.equal(warning(at(1800),floor),'ALTITUDE');
    assert.equal(assess(at(1998),at(1999),floor),undefined);
    const result=assess(at(1999),at(2000),floor);
    assert.equal(result.grade,'OUTSIDE LANDING AREA');
    assert.equal(result.cause,'outside');
    assert.match(result.title,/2,000 ft/);
    assert.match(result.hint,/hold E/);
  }
  const f=run(ground,[[0,'KeyQ',true]],Infinity,assess);
  const s=f.state;
  let warned=false,peak=0;
  for(let tick=1;tick<=42*hz;tick++) {
    assert.equal(f.advance(tick*1000/hz),'');
    peak=Math.max(peak,(s.y-ground(s.x,s.z))/ft);
    if(!warned && warning(s,ground)==='ALTITUDE') {
      warned=true;
      const react=tick+2*hz;
      f.events.push([react,'KeyQ',false],[react,'KeyE',true]);
    }
  }
  assert.ok(warned && peak<2000 && s.vy<0);
});

test('top grade uses inclusive zone and speed limits, strictly more than 30 s and no mass test',()=>{
  const edge={...safe,vertical:1.7,horizontal:2.1,hover:30.000001,usable:0};
  for(const x of [-45,40]) for(const z of [-32,48])
    assert.equal(grade({...edge,x,z}).grade,'BETTER THAN ARMSTRONG');
  for(const change of [{vertical:1.700001},{horizontal:2.100001},{hover:30,usable:999},
    {hover:29.999999},{x:-45.001},{x:40.001},{z:-32.001},{z:48.001}])
    assert.equal(grade({...edge,...change}).grade,'SAFE LANDING',JSON.stringify(change));
  assert.equal(grade({...edge,gap:1}).grade,'DAMAGED LANDING');
  assert.equal(grade({...edge,rock:true}).grade,'CRASH');
});

test('only crash reports offer the successful landing replay, with or without a lesson',()=>{
  const html=(change,teach)=>report({...level,result:grade({...safe,...change})},teach);
  for(const teach of [true,false]) {
    for(const crash of [{horizontal:8},{vertical:11},{fuel:true}]) {
      assert.match(html(crash,teach),/<a href="\?replay=integrated">Watch a successful landing replay<\/a>/);
    }
    for(const other of [{outside:true},{vertical:5},{vertical:3},{}])
      assert.doesNotMatch(html(other,teach),/\?replay=/);
  }
});

test('only SAFE LANDING lists the outstanding top-grade conditions, using unrounded values',()=>{
  const html=change=>report({...level,result:grade({...safe,...change})});
  const outsideZone=html({x:41,vertical:2,horizontal:2.5,hover:30});
  assert.match(outsideZone,/┄ Dashed zone/);
  assert.match(outsideZone,/aria-label="Landing positions and dashed zone"/);
  assert.match(outsideZone,/Game rule · Safe in dashed zone/);
  assert.match(outsideZone,
    /<p>Still needed for BETTER THAN ARMSTRONG · Land in the dashed zone · Vertical ≤1.7 ft\/s · Drift ≤2.1 ft\/s · >30 s to reserve<\/p>/);
  assert.match(html({hover:30,vertical:1.7,horizontal:2.1}),/ARMSTRONG · >30 s to reserve<\/p>/);
  assert.match(html({vertical:1.700001}),/ARMSTRONG · Vertical ≤1.7 ft\/s<\/p>/);
  for(const change of [{},{vertical:5},{rock:true},{outside:true}])
    assert.doesNotMatch(html(change),/Still needed/);
});

test('registered original crop, off-map positions and dual units',()=>{
  near(pixel(0,0).u,639.899);
  near(pixel(550,104).u,2014.919,.01);
  near(pixel(550,104).v,900.025);
  assert.equal(pixel(-257,0).inside,false);
  assert.equal(pixel(0,257).inside,false);
  const html=report({...level,result:grade({...safe,x:822})});
  assert.match(html,/outside crop/);
  assert.doesNotMatch(html,/L34 0L/);
  assert.match(html,/1.00 ft\/s \/ 0.30 m\/s/);
});

test('within 100 ft only actual vertical magnitude sets band independent of tracking',()=>{
  for(const [v,band] of [[4,'OK'],[4.001,'HARD'],[10,'HARD'],[10.001,'FAST']]) {
    const s={...level,vy:-v*ft,down:v*ft,y:100*ft};
    assert.equal(instruments(s,flat).safety,band);
    assert.equal(instruments({...s,y:101*ft},flat).safety,'');
  }
});

test('all solid rocks clear conservative aperture, size and diversion time at reduced resolution',()=>{
  assert.equal(inside(.1,.6),false);
  assert.equal(inside(.85,.25),false); // Inside the nominal outline, under the metal stroke.
  assert.equal(inside(.83,.25),true);
  const samples=survey();
  assert.equal(samples.length,4*rocks.length);
  const fixed=samples.filter(r=>r.h===886 && !r.sway);
  const moving=samples.filter(r=>r.sway);
  assert.equal(moving.length,rocks.length);
  for(const [i,r] of moving.entries()) {
    const d=fixed[i];
    assert.deepEqual([r.x,r.t,r.last,r.warning],[d.x,d.t,d.last,d.warning]);
    near(r.width,d.width,.001);
    near(r.height,d.height,.001);
  }
  for(const r of samples) {
    assert.ok(r.width*.75>=6 && r.height*.75>=3);
    assert.ok(r.warning>r.divert && r.last-r.t>=1.9);
  }
});

test('major terrain hazards resolve in the window before the dust screen',()=>{
  for(const sample of bowls()) {
    assert.ok(sample.width*.75>=12 && sample.height*.75>=5);
    assert.ok(sample.warning>sample.divert);
  }
});

test('projected pad baselines recover local grade even under compound tilt',()=>{
  const pose={...level,pitch:-5*deg,roll:6*deg};
  const m=assess({...pose,y:3},{...pose,y:-2},(x,z)=>x*.08-z*.06);
  near(m.slope,Math.atan(.1)/deg);
});

test('landing replay stops on the marker through the solid field at both regular and irregular cadence',()=>{
  const a=run(ground,landingReplay,Infinity,assess),b=run(ground,landingReplay,Infinity,assess);
  assert.equal(a.advance(150000),'BETTER THAN ARMSTRONG');
  for(let t=0;t<150000;t+=119) b.advance(t);
  assert.deepEqual(a.state,b.state);
  assert.equal(a.state.tick,8137);
  near(a.state.prop,362.402693);
  near(a.state.result.hover,33.553705455);
  near(a.state.result.vertical,1);
  const html=report(a.state);
  assert.match(html,/BETTER THAN ARMSTRONG/);
  assert.doesNotMatch(html,/Burnable/);
  assert.match(html,/DPS total/);
  assert.match(html,/To reserve ≈<\/th><td>33\.6 s<\/td><td>≈ 30 s/);
  assert.match(html,/Game rule/);
  assert.match(html,/no speed tolerance/);
  assert.match(html,/43 s firing to 63.5 s hovering/);
  assert.ok(Math.hypot(a.state.x,a.state.z)<.01*ft);
  assert.ok(a.state.result.horizontal<.01);
  assert.equal(a.state.contact,true);
});

test('offset replay preserves the previous touchdown and benchmark is still airborne at 138 s',()=>{
  const a=run(ground,offsetReplay,Infinity,assess);
  assert.equal(a.advance(150000),'SAFE LANDING');
  assert.match(report(a.state),/<p>Still needed for BETTER THAN ARMSTRONG · Drift ≤2.1 ft\/s<\/p>/);
  assert.equal(a.state.tick,8346);
  near(a.state.prop,348.702609);
  near(Math.hypot(a.state.x,a.state.z)/ft,146.140044);
  const f=run(ground,replay,Infinity,assess);
  assert.equal(f.advance(138000),'');
  near(f.state.prop,353.030836);
  f.advance(150000);
  assert.equal(f.state.tick,8357);
});

test('first-attempt input traces over West select the correction for the impact direction',()=>{
  for(const [events,tick,cause,hint,keys] of [
    [[],2345,'drift',/AFT tilt was already slowing FWD drift.*levelling with W/,['W','S','W']],
    [[[0,'KeyS',true],[120,'KeyS',false]],2361,'drift',/Tilt FWD with W to slow AFT drift.*levelling with S/,['S','W','S']],
    [[[0,'KeyE',true],[1,'KeyE',false]],2146,'drift',/AFT tilt.*Use Q earlier.*levelling with W/,['W','S','W']]
  ]) {
    const f=run(ground,events,Infinity,assess);
    assert.equal(f.advance(50000),'CRASH');
    assert.equal(f.state.tick,tick);
    assert.equal(f.state.result.cause,cause);
    const html=report(f.state,true);
    assert.match(html,hint);
    assert.deepEqual([...html.matchAll(/<kbd>(.)<\/kbd>/g)].map(m=>m[1]),keys);
    assert.doesNotMatch(report(f.state,false),/class="lesson"/);
  }
});

test('corrective hints distinguish side drift from roll and the coupled impact limit',()=>{
  for(const [vz,vy,hint] of [[-5,-2,/Tilt LEFT with A to slow RIGHT drift.*levelling with D/],
    [5,-2,/Tilt RIGHT with D to slow LEFT drift.*levelling with A/],
    [2,-9,/High descent speed.*Use Q earlier/]]) {
    const s={...level,vz:vz*ft,vy:vy*ft};
    s.result=grade({...safe,...measures(s)});
    assert.equal(s.result.cause,'drift');
    assert.match(report(s,true),hint);
  }
});
