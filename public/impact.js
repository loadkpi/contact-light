import {InstancedBufferGeometry,InstancedBufferAttribute,Mesh,PlaneGeometry,
  ShaderMaterial,Vector3,Quaternion,Euler} from './vendor/three/r180/three.module.js';
import {deg,gravity} from './flight.js';
import {eagle} from './eagle.js';

export const skipImpact=3;
const strike=.28, sideHit=2.35;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));

// Only the display copy moves. Sample the lower and side envelopes of the
// actual damaged mesh so that the resting contact follows the local relief.
function support(geometry,side,floor) {
  const pos=geometry.attributes.position;
  const bottom=new Map(),flank=new Map();
  for(let i=0;i<pos.count;i++) {
    const p=new Vector3().fromBufferAttribute(pos,i);
    const cell=v=>Math.round(v*3);
    const a=cell(p.x)*100+cell(p.z),b=cell(p.y)*100+cell(p.z);
    if(!bottom.has(a)||p.y<bottom.get(a).y) bottom.set(a,p);
    if(!flank.has(b)||side*p.x>side*flank.get(b).x) flank.set(b,p);
  }
  const points=[...bottom.values(),...flank.values()];
  const q=new Quaternion(),angle=new Euler(),v=new Vector3();
  return pose=>{
    q.setFromEuler(angle.set(-pose.pitch,Math.PI/2,-pose.roll,'YXZ'));
    let height=-Infinity;
    for(const p of points) {
      v.copy(p).applyQuaternion(q);
      const y=floor(pose.x+v.x,pose.z+v.z)-v.y;
      if(y>height) height=y;
    }
    return height;
  };
}

// A single depth-tested draw. Two radial fans of translucent patches follow
// short ballistic arcs, one at the feet and one where the cabin hits.
function impactDust(side) {
  const geometry=new InstancedBufferGeometry().copy(new PlaneGeometry());
  const seeds=[];
  for(let i=0;i<72;i++) {
    const angle=i*2.399963;
    seeds.push(Math.cos(angle),Math.sin(angle),(i*.618034)%1,(i*.38197+i*i*.137)%1);
  }
  geometry.instanceCount=seeds.length/4;
  geometry.setAttribute('seed',new InstancedBufferAttribute(new Float32Array(seeds),4));
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:{value:0},side:{value:side},second:{value:sideHit-strike}},
    vertexShader:`
      attribute vec4 seed;
      uniform float time,side,second;
      varying vec2 patchUV;
      varying vec3 cloud;
      void main(){
        float late=step(40.,float(gl_InstanceID));
        float t=max(0.,time-late*second-.12*seed.w);
        float speed=mix(.85,3.8,seed.z);
        vec2 d=seed.xy*(.65+t*speed);
        float rise=1.35+1.9*seed.w;
        float y=max(0.,t*(rise-${gravity/2}*t));
        vec3 p=vec3(d.x,y+.12,d.y-side*late*5.);
        float radius=.65+min(2.6,t*1.9)+seed.w*.7;
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=position.xy*radius*vec2(2.4,1.26);
        gl_Position=projectionMatrix*v;
        patchUV=uv*2.-1.;
        float fade=1.-smoothstep(.75,2.*rise/${gravity}+.5,t);
        cloud=vec3(.55+.16*seed.x+.06*seed.w,
          smoothstep(0.,.16,t)*fade*.56,seed.w*57.+t*.18);
      }`,
    fragmentShader:`
      varying vec2 patchUV;
      varying vec3 cloud;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float grain(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float r=dot(patchUV,patchUV);
        if(r>=1. || cloud.y<=0.) discard;
        vec2 p=patchUV*3.+cloud.z;
        float n=.6*grain(p)+.28*grain(p*2.7)+.12*grain(p*7.9);
        float a=(1.-smoothstep(0.,1.,r))*smoothstep(.14,.79,n);
        gl_FragColor=vec4(vec3(1.,.985,.957)*(cloud.x+.17*n),a*cloud.y);
      }`
  });
  const dust=new Mesh(geometry,material);
  dust.frustumCulled=false;
  dust.name='Impact dust';
  return dust;
}

export function impactShot(scene,s,ground) {
  const crash=s.result.grade==='CRASH';
  const side=Math.sign(Math.abs(s.roll)>3*deg?s.roll:-s.vz)||1;
  const geometry=eagle(true,{side,crash});
  const floor=ground.obstacles??ground;
  const rest=support(geometry,side,floor);
  const base=floor(s.x,s.z);
  const dust=crash?impactDust(side):null;
  if(dust) {
    dust.position.set(s.x,base,s.z);
    scene.add(dust);
  }
  // An engine-out result can be high above the site. Show just the last
  // metres of an illustrative drop, keeping the scored depletion point.
  const drop=s.result.pads?strike:.65;
  const height=s.result.pads?(crash ? .75 : .23):2.3;
  // Leave headroom for a raised cabin when a low pad strikes first.
  const tilt=Math.hypot(s.pitch,s.roll);
  const margin=3.6*tilt+(s.result.pads?0:2.3);
  const pose={thrust:0};
  function frame(camera,seconds) {
    const t=seconds-drop;
    const fall=clamp((t-.18)/(sideHit-strike-.18));
    const hit=Math.max(0,t-sideHit+strike);
    const settle=ease(t/.48);
    const buckle=14*deg*settle;
    const tip=crash?fall**1.65*(89*deg-buckle)-.072*Math.abs(Math.sin(hit*8))*Math.exp(-hit*3):0;
    pose.pitch=s.pitch*(1-settle);
    pose.roll=s.roll*(1-settle)+side*(buckle+tip);
    pose.x=s.x;
    pose.z=s.z-side*2.1*(1-Math.cos(tip));
    pose.y=rest(pose)+height*(1-clamp(seconds/drop)**2);
    if(dust) dust.material.uniforms.time.value=t;

    const focus=s.z-side*(crash?1.25+2.55*ease(fall):.65);
    const distance=Math.max(12.4,17/camera.aspect)+margin;
    const east=s.x+distance,north=focus-side*distance*.34;
    const ridge=floor(east,north);
    const eye=Math.max(base+5.25,Number.isFinite(ridge)?ridge+2:base);
    camera.position.set(east,eye,north);
    camera.lookAt(s.x,base+3.1+tilt*(1-settle)+.55*height*(1-clamp(seconds/drop)),focus);
    return pose;
  }
  function dispose() {
    geometry.dispose();
    if(dust) {
      scene.remove(dust);
      dust.geometry.dispose();
      dust.material.dispose();
    }
  }
  return {geometry,frame,dispose,duration:crash?5.5:5};
}
