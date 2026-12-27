import {ground} from './ground.mjs';
import {run,replay,gravity,deg,ft} from '../public/flight.js';
import {pose,fov} from '../public/cockpit.js';
import {PerspectiveCamera, Vector3} from '../public/vendor/three/r180/three.module.js';
import {boulders} from '../public/rocks.js';

// Interior subset of the straight jambs, conservative against all panel
// boxes. Restrict to the shared unobstructed centre at instrument height.
export function inside(u,v) {
  return v>.12 && v<.91 && Math.abs(u-.5)<.48-.461*v &&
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
export function survey() {
  const rocks=boulders(ground),results=[];
  const layouts=[[1920,886],[1478,1037],[1920,1037]];
  for(const [w,h] of layouts) {
    const camera=new PerspectiveCamera(fov,w/h,.25,85000);
    for(const rock of rocks) {
      const trial=run(ground,replay);
      let arrival,first,last;
      const points=rock.faces.flatMap(({a,b,c})=>[a,b,c]).filter(p=>p.y>=ground(p.x,p.z));
      for(let i=0;i<500;i++) {
        const t=i/10;
        trial.advance(i*100);
        const s=trial.state;
        if(s.x<=rock.x || s.y-ground(s.x,s.z)<100*ft) {arrival=t;break;}
        pose(camera,s);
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
      results.push({...first,x:rock.x,last,arrival,warning:arrival-first?.t});
    }
  }
  return results;
}
if(import.meta.main) console.table(survey().map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(2)]))));
