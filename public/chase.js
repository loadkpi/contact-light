import {CylinderGeometry,DoubleSide,Group,Mesh,ShaderMaterial} from './vendor/three/r180/three.module.js';
import {deg,hz,maximum} from './flight.js';
import {eagle,orient,skirt} from './eagle.js';

export const chaseFov=54;
export function chasePose(camera,s) {
  // East and north of the fixed westbound heading. Keep the horizon stable.
  camera.position.set(s.x+16.8,s.y+12.6,s.z-10.5);
  camera.rotation.set(-18.5*deg,108*deg,0,'YXZ');
}

// Display-referred materials, with fixed local folds in the gold insulation.
// All subassemblies share one opaque draw and the site's original Sun.
function hull(sun) {
  return new Mesh(eagle(true),new ShaderMaterial({
    uniforms:{sun:{value:sun}},
    vertexShader:`
      attribute vec4 finish;
      varying vec4 paint;
      varying vec3 N,eye,p;
      void main(){
        paint=finish; p=position;
        N=mat3(modelMatrix)*normal;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform vec3 sun;
      varying vec4 paint;
      varying vec3 N,eye,p;
      void main(){
        vec3 n=normalize(N);
        if(paint.a>.5){
          vec3 folds=sin(p.zxy*24.+p.yzx*11.+sin(p.xyz*16.)*2.);
          n=normalize(n+.35*folds);
        }
        float incidence=max(dot(n,sun),0.);
        float shine=pow(max(0.,dot(n,normalize(sun+normalize(eye)))),18.);
        float light=.22+.12*abs(n.y)+.79*sqrt(incidence);
        vec3 col=light*paint.rgb+shine*mix(.12,.48,paint.a)*vec3(1.,.94,.76);
        gl_FragColor=vec4(col,1.);
      }`
  }));
}

// Faint expanding exhaust, clipped by the scene depth buffer. This is a
// visual throttle cue. The surface sheet still comes from the flight state.
function exhaustCone() {
  const shape=new CylinderGeometry(.54,2.2,1,32,1,true).translate(0,-.5,0);
  const material=new ShaderMaterial({
    uniforms:{power:{value:0},time:{value:0}},transparent:true,
    side:DoubleSide,depthWrite:false,
    vertexShader:`
      varying float along,edge;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        edge=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));
        along=-position.y;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float power,time;
      varying float along,edge;
      void main(){
        float fade=(1.-along)*(1.-along);
        float flux=.94+.06*sin(31.*along-22.*time);
        vec3 col=mix(vec3(.64,.79,1.),vec3(1.,.86,.64),fade);
        gl_FragColor=vec4(col,flux*power*fade*smoothstep(.04,.8,edge));
      }`
  });
  const cone=new Mesh(shape,material);
  cone.position.y=skirt;
  return cone;
}

export function exterior(sun) {
  const body=new Group(),jet=exhaustCone();
  body.add(hull(sun),jet);
  function update(s) {
    body.position.set(s.x,s.y,s.z);
    orient(body,s);
    const power=Math.sqrt(Math.max(0,s.thrust)/maximum);
    jet.visible=power>0;
    jet.scale.y=3+6*power;
    jet.material.uniforms.power.value=power;
    jet.material.uniforms.time.value=s.tick/hz;
  }
  return {body,update};
}
