import {ground} from './ground.mjs';
import {plume} from '../public/dust.js';
import {assess} from '../public/touchdown.js';
import {run,replay,landingReplay,hz,gravity,deg,ft} from '../public/flight.js';
import {moveEye} from '../public/surround.js';
import {pose,fov} from '../public/cockpit.js';
import {PerspectiveCamera, Vector3} from '../public/vendor/three/r180/three.module.js';
import {boulders} from '../public/rocks.js';

// The outermost metal stroke extends 34.5 SVG units normal to the jambs,
// about 38 horizontally. Stay inside its inner edge in every cabin.
export function inside(u,v) {
  return v>.12 && v<.91 && Math.abs(u-.5)<.455-.461*v &&
    (v<.35 || Math.abs(u-.5)<.21);
}
function visible(eye,p) {
  const a=new Vector3();
  for(const t of ground.cuts(eye,p)) {
    a.lerpVectors(eye,p,t);
    if(a.y<=ground(a.x,a.z)) return false;
  }
  return p.y>=ground(p.x,p.z);
}
export function avoidance(speed) {
  const delay=2+15/6, a=gravity*Math.tan(15*deg);
  return {stop:delay*speed+speed*speed/(2*a),divert:delay+Math.sqrt(2*10/a)};
}
// A, D and locked E share one projection. The last row uses E's moving eye.
// Ignore extra peripheral visibility beyond the common opening.
const layouts=[[1920,886],[1478,1037],[1920,1037],[1920,886,1]];
export function survey() {
  const rocks=boulders(ground),results=[];
  for(const [w,h,sway=0] of layouts) {
    const camera=new PerspectiveCamera(fov,w/h,.25,85000);
    for(const rock of rocks) {
      const trial=run(ground,replay);
      let arrival,first,last;
      // Shared vertices need just one sight line. Require the upper body
      // itself to resolve, without counting the low skirt or the shadow.
      const vertices=new Set(rock.faces.flatMap(({a,b,c})=>[a,b,c]));
      const points=[...vertices].filter(p=>p.y-ground(p.x,p.z)>=rock.h*.45);
      for(let i=0;i<500;i++) {
        const t=i/10;
        trial.advance(i*100);
        const s=trial.state;
        if(s.x<=rock.x || plume(s,ground)) {arrival=t;break;}
        pose(camera,s);
        if(sway) moveEye(camera,s);
        camera.updateMatrixWorld();
        const uv=points.map(p=>p.clone().project(camera));
        if(!uv.every(p=>p.z<1 && inside(.5+.5*p.x,.5-.5*p.y))) continue;
        const span=k=>Math.max(...uv.map(p=>p[k]))-Math.min(...uv.map(p=>p[k]));
        const width=w*span('x')/2,height=h*span('y')/2;
        if(.75*width<6 || .75*height<3 || !points.every(p=>visible(camera.position,p))) continue;
        const speed=Math.hypot(s.vx,s.vz);
        first??={w,h,x:rock.x,t,width,height,speed,range:camera.position.distanceTo(rock.centre),...avoidance(speed)};
        last=t;
      }
      results.push({...first,sway,x:rock.x,last,arrival,warning:arrival-first?.t});
    }
  }
  return results;
}
if(import.meta.main) console.table(survey().map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(2)]))));

// Sample visible points across the bowls, rather than pretending the
// centre is always visible through the near rim. Exclude the dust interval.
export function bowls() {
  const rows=[];
  for(const [x,z,r] of [[550,104,75],[65,-10,15]]) {
    const patch=[];
    let maxSlope=0;
    for(let i=x-r;i<=x+r;i+=2) for(let j=z-r;j<=z+r;j+=2) {
      if(Math.hypot(i-x,j-z)>r) continue;
      const slope=Math.atan(Math.hypot(ground(i+4,j)-ground(i-4,j),
        ground(i,j+4)-ground(i,j-4))/8)/deg;
      maxSlope=Math.max(maxSlope,slope);
      if(slope>6) patch.push(new Vector3(i,ground(i,j),j));
    }
    for(const [w,h,sway=0] of layouts) {
      const camera=new PerspectiveCamera(fov,w/h,.25,85000);
      const f=run(ground,replay);
      let first;
      for(let i=0;i<1400;i++) {
        const t=i/10;
        f.advance(i*100);
        const s=f.state;
        if(s.x<=x || plume(s,ground)) {
          rows.push({x,w,h,sway,maxSlope,...first,until:t,warning:t-first?.t});
          break;
        }
        if(first) continue;
        pose(camera,s);
        if(sway) moveEye(camera,s);
        camera.updateMatrixWorld();
        const uv=[];
        for(const a of patch) {
          const p=a.clone().project(camera);
          if(p.z<1 && inside(.5+.5*p.x,.5-.5*p.y) && visible(camera.position,a)) uv.push(p);
        }
        if(uv.length<10) continue;
        const span=k=>Math.max(...uv.map(p=>p[k]))-Math.min(...uv.map(p=>p[k]));
        const width=w*span('x')/2,height=h*span('y')/2;
        if(.75*width<12 || .75*height<5) continue;
        const speed=Math.hypot(s.vx,s.vz);
        first={t,width,height,speed,range:camera.position.distanceTo(new Vector3(x,ground(x,z),z)),...avoidance(speed)};
      }
    }
  }
  return rows;
}
if(import.meta.main) console.table(bowls().map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(2)]))));

// Report first crossings of density thresholds, not a visibility model
// for the human observer. Actual alpha varies with radius and streaks.
export function obscuration() {
  const f=run(ground,landingReplay,Infinity,assess),rows=[];
  for(let i=0;i<150*hz;i++) {
    const stop=f.advance(1000*i/hz),s=f.state;
    const flow=plume(s,ground);
    if(flow && (stop || flow.density>=[0,.1,.25,.5,.75][rows.length]))
      rows.push({time:s.elapsed??i/hz,ft:(s.y-ground(s.x,s.z))/ft,density:flow.density});
    if(stop) break;
  }
  return rows.map(row=>({...row,remaining:rows.at(-1).time-row.time}));
}
if(import.meta.main) console.table(obscuration());
