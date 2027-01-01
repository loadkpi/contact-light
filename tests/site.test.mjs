import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {REVISION, Vector3} from '../public/vendor/three/r180/three.module.js';
import {relief, unpack} from '../public/site.js';

const read = path => readFileSync(new URL('../'+path, import.meta.url));
test('offline Three r180 and all published assets match manifests', () => {
  assert.equal(REVISION, '180');
  for (const file of ['inputs.sha256','assets.sha256']) {
    for (const line of read(file).toString().trim().split('\n')) {
      const [hash,path] = line.split('  ');
      if (path.startsWith('public/')) {
        assert.equal(createHash('sha256').update(read(path)).digest('hex'),hash);
      }
    }
  }
});

import {siteCamera, views, soil, sunVector, fragmentShader} from '../public/site.js';
import {Mesh, Raycaster, Vector2} from '../public/vendor/three/r180/three.module.js';

const asset = name => read('public/assets/'+name);
test('phone entry wins over inspection routes, even with an inconsistent mobile hint',()=>{
  const head=read('public/index.html').toString().match(/<script>([\s\S]*?)<\/script>/)[1];
  for(const [userAgent,mobile,phone] of [
    ['iPhone',false,true],['iPod',undefined,true],['Android 14 Mobile',undefined,true],
    ['Chrome',true,true],['Linux x86_64',false,false],['Macintosh',undefined,false]
  ]) {
    let redirected=false;
    const globals={
      navigator:{userAgent,userAgentData:mobile===undefined?undefined:{mobile}},
      location:{hash:'#west',search:'',replace(){redirected=true;}},
      addEventListener(){},document:{createElement:()=>({}),head:{append(link){link.onload();}}}
    };
    assert.equal(runInNewContext(head+'\nphone',globals),phone,userAgent);
    assert.equal(redirected,!phone);
  }
});

test('public documentation links to the deployed game, including replay and inspection routes',()=>{
  const game='https://loadkpi.github.io/contact-light/';
  for(const file of ['README.md','docs/DAY-7.md','docs/PLAN.md','docs/RELEASE.md']) {
    const doc=read(file).toString();
    assert.ok(doc.includes(']('+game),file);
    assert.doesNotMatch(doc,/https?:\/\/(?:localhost|127\.0\.0\.1)\b/i,file);
  }
  const readme=read('README.md').toString();
  for(const route of ['?replay=integrated','?flight=replay','#west','#compare'])
    assert.ok(readme.includes(']('+game+route+')'),route);
});

test('the briefing explains the radio and marker and the clock has a reserve warning',()=>{
  const html=read('public/index.html').toString();
  const intro=html.slice(html.indexOf('<div id="intro">'),html.indexOf('<section id="report"'));
  assert.match(intro,/Apollo 11 radio calls differ.*NASA’s postflight estimate and your fuel burn/);
  assert.match(intro,/Blue marker.*Armstrong’s landing site.*optional, unscored/);
  assert.match(html,/id="reserveWarning" hidden>IN RESERVE · LAND NOW\.<\/h2>/);
});

test('release pages keep media out of speculative requests and link credits',()=>{
  const index=read('public/index.html').toString();
  const markup=index.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  assert.doesNotMatch(markup,/\b(?:src|href)\s*=\s*["'][^"']*\.(mp4|mp3|js|css)\b/i);
  assert.match(markup,/<video\b[^>]*controls[^>]*playsinline/);
  assert.equal(asset('descent.mp4').toString('ascii',4,8),'ftyp');
  for(const file of ['index.html','inspect.html']) {
    const page=read('public/'+file).toString();
    assert.match(page,/href="\.\/vendor\/three\/r180\/LICENSE"/);
    assert.ok(page.includes('href="https://github.com/loadkpi/contact-light"'));
    assert.ok(page.includes('href="https://github.com/loadkpi/contact-light/blob/main/SOURCES.md"'));
    for(const credit of ['LROC','LOLA','DVIDS 32156','Not affiliated with NASA']) assert.ok(page.includes(credit));
  }
});

test('cache versions match the shipped bytes, including nested imports',()=>{
  for(const file of readdirSync(new URL('../public/',import.meta.url))) {
    if(!/\.(js|html)$/.test(file)) continue;
    for(const [,path,version] of read('public/'+file).toString().matchAll(/\.\/([\w./-]+)\?v=(\w+)/g)) {
      const digest=createHash('sha256').update(read('public/'+path)).digest('hex');
      assert.equal(version,digest.slice(0,10),file+' → '+path);
    }
  }
});

test('AUTO coverage fits the existing texture, sample count and desktop transfer budget',()=>{
  const image=asset('region.webp');
  assert.equal(image.toString('ascii',8,16),'WEBPVP8 ');
  assert.deepEqual([image.readUInt16LE(26),image.readUInt16LE(28)],[4096,2560]);
  const stamp=createHash('sha256').update(image).digest('hex').slice(0,10);
  assert.ok(read('public/site.js').includes('region.webp?v='+stamp));
  for(const name of ['detail','region']) {
    assert.equal(fragmentShader.split('texture2D('+name+',').length-1,1);
  }
  let bytes=0;
  for(const file of readdirSync(new URL('../public/',import.meta.url),{recursive:true})) {
    if(!/\.(js|css|html|pack|webp|json|mp3|png)$/.test(file)) continue;
    if(['inspect.html','style.css'].includes(file)) continue;
    const body=read('public/'+file);
    bytes+=/\.(js|css|html|json)$/.test(file)?gzipSync(body,{level:9}).length:body.length;
  }
  assert.ok(bytes<10_000_000,bytes+' gzip bytes through results');
});

const site = JSON.parse(asset('site.json'));
const decode = file => unpack(new Response(asset(file)));
const grid = relief(site,await decode('height.pack'),new Uint8Array(await decode('light.pack')));
const mesh = new Mesh(grid);
const {position, normal, visibility} = grid.attributes;
const point = (r,c) => new Vector3().fromBufferAttribute(position,r*1025+c);

test('metres, north first, true relief and corrected stage', () => {
  assert.equal(position.count,1518176);
  assert.ok(point(0,0).x < -1023 && point(0,0).z < -768);
  assert.ok(point(768,1024).x > 1024 && point(768,1024).z > 767);
  assert.ok(Math.abs(point(384,512).y)<.2);
  // Day 1 row 8374+205 and columns 1562+[180,243,280]
  for(const col of [725,825]) assert.ok(point(437,col).y-point(437,788).y>20);
  assert.ok(visibility.getX(437*1025+788)<.2);
  assert.ok(visibility.getX(384*1025+512)>.9);
});

test('entire mesh faces up, no open internal edges or overlap at resolution changes', () => {
  const edges=new Float64Array(grid.index.count);
  const a=grid.index.array, n=position.count;
  let area=0, boundary=0;
  for(let i=0;i<a.length;i+=3) {
    const p=a[i], q=a[i+1], r=a[i+2];
    const x=position.getX(p), z=position.getZ(p);
    const twice=(position.getZ(q)-z)*(position.getX(r)-x)-(position.getX(q)-x)*(position.getZ(r)-z);
    if (!(twice>0 && normal.getY(p)>0 && Number.isFinite(position.getY(p)))) assert.fail(i.toString());
    area+=twice/2;
    edges[i]=Math.min(p,q)*n+Math.max(p,q);
    edges[i+1]=Math.min(q,r)*n+Math.max(q,r);
    edges[i+2]=Math.min(r,p)*n+Math.max(r,p);
  }
  edges.sort();
  const [l,t,r,b,s]=site.levels.at(-1);
  const x=v=>Math.fround(site.origin[0]+site.scale[0]*v);
  const z=v=>Math.fround(site.origin[1]+site.scale[1]*v);
  for(let i=0;i<edges.length;i++){
    if(edges[i]===edges[i+1]) {i++; continue;}
    const p=Math.floor(edges[i]/n), q=edges[i]%n;
    assert.ok([x(l),x(r)].some(v=>position.getX(p)===v && position.getX(q)===v) ||
              [z(t),z(b)].some(v=>position.getZ(p)===v && position.getZ(q)===v));
    boundary++;
  }
  assert.equal(boundary,2*(r-l+b-t)/s);
  assert.ok(Math.abs(area-(x(r)-x(l))*(z(b)-z(t)))<1);
  assert.ok(x(l)<0 && x(r)>9144 && z(t)<-1000 && z(b)>1000);
});

test('inspection cameras hit ground across desktop framing', () => {
  const ray = new Raycaster();
  for (const name in views) {
    const camera=siteCamera(1.85,name);
    camera.updateMatrixWorld();
    for(const [x,y] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]]) {
      ray.setFromCamera(new Vector2(x,y),camera);
      const hit=ray.intersectObject(mesh)[0];
      assert.ok(hit && hit.distance<camera.far, [name,x,y].join(','));
      if (name==='west' && !x) assert.ok(hit.point.y< -15);
    }
  }
});

test('historical sun in east/up/south axes, bounded highlights and repeatable grain',()=>{
  const v=sunVector(site.sun);
  assert.ok(v.distanceTo(new Vector3(.982397,.185667,-.020578))<1e-6);
  assert.match(fragmentShader,/min\(value,\.62\)\+\.26/);
  assert.deepEqual(soil().image.data,soil().image.data);
});

test('lossless result map covers the stage and West, radio unchanged',()=>{
  const png=asset('result.png');
  assert.equal(png.readUInt32BE(16),2560);
  assert.equal(png.readUInt32BE(20),1280);
  assert.equal(createHash('sha256').update(asset('radio.mp3')).digest('hex'),
    '2c75c9ec495cc3b5c4fbb53289eb50954bcbbaa796cd2fe68e996f8917403b70');
});

test('West shadow crosses the far wall smoothly between grid samples', () => {
  const edge=[];
  for(let row=414;row<=458;row++) {
    const light=col=>visibility.getX(row*1025+col);
    let col=740;
    while(col<800 && light(col)>.5) col++;
    assert.ok(col>740 && col<800);
    edge.push(col-1+(light(col-1)-.5)/(light(col-1)-light(col)));
  }
  // Reject spikes and long runs locked to the same grid column.
  for(let i=2;i<edge.length;i++) {
    assert.ok(Math.abs(edge[i]-2*edge[i-1]+edge[i-2])<.3);
    if(i>=8) {
      const span=edge.slice(i-8,i+1);
      assert.ok(Math.max(...span)-Math.min(...span)>.1);
    }
  }
});

test('West flank lighting has continuous edges and spares the central wall',()=>{
  const patch=grid.attributes.westLight;
  const sun=sunVector(site.sun), n=new Vector3();
  function daylight(k) {
    const d=Math.max(0,n.fromBufferAttribute(normal,k).dot(sun));
    const direct=visibility.getX(k)*d/(d+.18);
    return direct+(patch.getX(k)-direct)*patch.getY(k);
  }
  for(const side of [-1,1]) {
    const edge=[];
    for(let col=774;col<=808;col++) {
      const centre=436*1025+col;
      assert.equal(patch.getY(centre),0);
      // Walk outwards from the floor to the first half-lit sample.
      let cells=0;
      while(cells<55 && daylight(centre+side*cells*1025)<.22) cells++;
      assert.ok(cells>=20 && cells<50);
      edge.push(cells);
    }
    for(let i=1;i<edge.length;i++) {
      assert.ok(Math.abs(edge[i]-edge[i-1])<=2);
    }
  }
});

import {coreHeight} from '../public/site.js';
import {run,replay,endTick,ft,mass,hz} from '../public/flight.js';
const ground = coreHeight(site,grid);
test('takeover and mapped flight track fit the native core, triangle heights match rays',()=>{
  const r = run(ground,replay,endTick);
  const s = r.state;
  assert.equal(s.x,2700*ft);
  assert.equal(s.z,400*ft);
  assert.equal(s.y-ground(s.x,s.z),410*ft);
  assert.ok(mass(s)>7800 && mass(s)<8000);
  assert.ok(ground(550,104)<-20);
  assert.ok(Number.isNaN(ground(1025,0)));
  for (const ms of [0,19000,138000]) {
    r.advance(ms);
    const ray = new Raycaster(new Vector3(s.x,300,s.z),new Vector3(0,-1,0));
    const hit = ray.intersectObject(mesh)[0];
    assert.ok(Math.abs(hit.point.y-ground(s.x,s.z))<.0001);
    if (ms===19000) assert.ok(Math.hypot(s.x-550,s.z-104)<30);
  }
  assert.equal(s.tick,endTick);
  assert.ok(Math.abs(s.prop-770*.45359237)<10);
  assert.ok(s.y-ground(s.x,s.z)>0);
});
test('restart and cadence-independent checkpoints over rendered terrain',()=>{
  function play(pattern) {
    const r = run(ground,replay,endTick);
    let elapsed = 0, i = 0;
    while (elapsed<138000) {
      elapsed += pattern[i++%pattern.length];
      r.advance(elapsed);
    }
    assert.equal(r.advance(140000),'Replay complete');
    return r.checkpoints;
  }
  const expected = play([1000/60]);
  for (const pattern of [[1000/60],[1000/30],[1000/144],[7,52,16,203,5]]) {
    assert.deepEqual(play(pattern),expected);
  }
  const rows = [[30,418.927235,53.102253,103.454846,797.590588],
    [60,127.837854,34.807884,84.988127,671.454584],
    [90,45.562084,16.519884,66.521408,546.879107],
    [120,25.234494,5.244826,48.054688,424.848809],
    [138,13.037939,-.241576,36.974657,353.030836]];
  assert.equal(expected.length,rows.length);
  rows.forEach(([time,...values],i)=>{
    const s = expected[i];
    assert.equal(s.tick,time*hz);
    values.forEach((v,j)=>assert.ok(Math.abs(v-[s.x,s.y,s.z,s.prop][j])<1e-6));
  });
});

import {blocks} from '../public/site.js';
import {pose,fov,windowCull,darkTaper} from '../public/cockpit.js';
import {PerspectiveCamera,Scene,Frustum,Matrix4} from '../public/vendor/three/r180/three.module.js';

test('shared contiguous blocks, visible West and continuous cockpit replay sight lines',()=>{
  const scene=new Scene(),tiles=blocks(grid);
  scene.add(...tiles);
  let count=0;
  for(const {geometry:g} of tiles) {
    assert.equal(g.index,grid.index);
    assert.equal(g.attributes.normal,grid.attributes.normal);
    assert.equal(g.drawRange.start,count);
    count+=g.drawRange.count;
  }
  assert.equal(count,grid.index.count);
  const c=new PerspectiveCamera(fov,1920/886,.25,85000);
  const cull=windowCull(c,scene);
  const r=run(ground,replay,endTick);
  for(const time of [0,9,30,90,112,138]) {
    r.advance(time*1000);
    pose(c,r.state);
    cull();
    const fr=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    const visible=tiles.filter(m=>m.visible && fr.intersectsObject(m));
    const submitted=visible.reduce((sum,m)=>sum+m.geometry.drawRange.count/3,0);
    assert.ok(submitted<count/3);
    console.log(time,'s',visible.length,'terrain draws',submitted,'triangles');
    if(time<10) {
      const west=new Vector3(550,ground(550,104),104).project(c);
      assert.ok(Math.abs(west.x)<.2 && Math.abs(west.y)<.8 && west.z<1);
    }
    function checkGround(x,y,meshes) {
      const ray=new Raycaster();
      ray.setFromCamera(new Vector2(x,y),c);
      const candidates=meshes.filter(m=>ray.ray.intersectsBox(m.geometry.boundingBox));
      assert.ok(ray.intersectObjects(candidates,false).length>0);
    }
    for(const [x,y] of [[0,0],[.2,-.4],[-.2,-.4],[0,-.8]]) checkGround(x,y,visible);
    cull(false,darkTaper);
    const wide=tiles.filter(m=>m.visible && fr.intersectsObject(m));
    assert.ok(visible.every(m=>m.visible));
    for(const x of [-.78,.78]) checkGround(x,-.75,wide);
  }
});

import {measures,grade} from '../public/touchdown.js';
import {scatter} from '../public/surface.js';
test('unlimited run coasts from unchanged replay to a playable point landing',()=>{
  const flight=run(ground,replay);
  assert.equal(flight.advance(138000),'');
  assert.equal(flight.state.tick,endTick);
  assert.equal(flight.advance(150000),'Surface');
  assert.equal(flight.state.tick,8371);
  assert.equal(grade(measures(flight.state)).grade,'DAMAGED LANDING');
  const handsOff=run(ground);
  assert.equal(handsOff.advance(50000),'Surface');
  assert.equal(grade(measures(handsOff.state)).grade,'CRASH');
});
test('surface references are repeatable and include highlights and shadows',()=>{
  const first=scatter().image.data;
  assert.deepEqual(scatter().image.data,first);
  assert.ok(first.some(x=>x>200) && first.some(x=>x<50));
});

import {eagle,lightCamera,landerShadow} from '../public/shadow.js';
import {axis} from '../public/flight.js';
test('four feet, two stages and aerial fit the light map for any body tilt',()=>{
  const geometry=eagle();
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  assert.ok(Math.abs(min.y)<1e-6 && Math.abs(max.y-22.91667*ft)<.05);
  for(const coord of ['x','z']) assert.ok(Math.abs(max[coord]-min[coord]-2*(167.57/12+1.5)*ft)<1e-5);
  const position=geometry.attributes.position;
  const p=new Vector3();
  for(let i=0;i<position.count;i++) assert.ok(p.fromBufferAttribute(position,i).length()<8);
});
test('light rays run west across actual terrain and body rotation invalidates the cached pass',()=>{
  const sun=sunVector(site.sun), camera=lightCamera(sun);
  const s=run(ground,replay).state;
  const v=new Vector3(0,3,0), projected=v.clone().project(camera);
  const ray=new Raycaster(v.clone().add(new Vector3(s.x,s.y,s.z)),sun.clone().negate());
  const hit=ray.intersectObject(new Mesh(grid))[0].point;
  assert.ok(hit.x<s.x && hit.z>s.z);
  const uv=hit.sub(new Vector3(s.x,s.y,s.z)).project(camera);
  assert.ok(Math.hypot(projected.x-uv.x,projected.y-uv.y)<1e-7 && uv.z>projected.z);
  const uniforms={sun:{value:sun}};
  let draws=0,target;
  const cast=landerShadow({setRenderTarget:t=>target=t,render:scene=>{
    assert.equal(target.width,512);
    const up=new Vector3(0,1,0).applyQuaternion(scene.children[0].quaternion);
    assert.ok(up.distanceTo(new Vector3(...axis(s)))<1e-9);
    draws++;
  }},uniforms);
  cast(s);
  s.x-=20;
  cast(s);
  assert.equal(draws,1);
  assert.equal(uniforms.shadowOrigin.value.x,s.x);
  s.roll+=.3;
  cast(s);
  assert.equal(draws,2);
  assert.equal(target,null);
});

test('chase detail levels retain every boundary edge, restore original cockpit geometry',()=>{
  const tiles=blocks(grid,undefined,true), scene=new Scene();
  scene.add(...tiles);
  const c=new PerspectiveCamera(54,1920/886,.25,85000);
  const cull=windowCull(c,scene);
  const groundLevel=grid.attributes.position;
  let reduced=0;
  for(const [i,tile] of tiles.entries()) {
    const levels=tile.userData.levels;
    if(!levels) continue;
    const {full,coarse,range}=levels;
    assert.ok(range>=650);
    assert.equal(coarse.attributes.position,groundLevel);
    assert.ok(coarse.index.count<full.drawRange.count);
    const [start,,{stride,cols,rows}]=grid.userData.ranges[i];
    const first=full.index.array[start];
    const edges=new Set();
    function edge(a,b) {
      // Cancel opposite oriented edges. Add the expected perimeter backwards.
      const forward=a*position.count+b,reverse=b*position.count+a;
      if(!edges.delete(reverse)) {
        assert.ok(!edges.has(forward));
        edges.add(forward);
      }
    }
    const idx=coarse.index.array;
    for(let k=0;k<idx.length;k+=3) {
      const a=idx[k],b=idx[k+1],d=idx[k+2];
      assert.ok((position.getZ(b)-position.getZ(a))*(position.getX(d)-position.getX(a))>
        (position.getX(b)-position.getX(a))*(position.getZ(d)-position.getZ(a)));
      edge(a,b); edge(b,d); edge(d,a);
    }
    for(let j=0;j<rows;j++) {
      const a=first+j*stride;
      edge(a+stride,a);
      edge(a+cols,a+cols+stride);
    }
    for(let j=0;j<cols;j++) {
      const a=first+j;
      edge(a,a+1);
      edge(a+rows*stride+1,a+rows*stride);
    }
    assert.equal(edges.size,0);
    reduced++;
  }
  assert.ok(reduced>0);
  c.position.set(800,125,120);
  c.rotation.set(-.32,1.88,0,'YXZ');
  cull(true);
  assert.ok(tiles.some(t=>t.visible && t.geometry===t.userData.levels?.coarse));
  for(const t of tiles) if(t.visible && t.geometry.boundingBox.distanceToPoint(c.position)<=650)
    assert.equal(t.geometry.index,grid.index);
  cull(false);
  for(const t of tiles) assert.equal(t.geometry.index,grid.index);
});
