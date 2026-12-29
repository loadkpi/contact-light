import {SphereGeometry,Group,Mesh,ShaderMaterial} from './vendor/three/r180/three.module.js';
import {deg,maximum} from './flight.js';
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

// A trace at the skirt. Fade to zero at the silhouette and both ends,
// with just one layer of translucent colour and no light on the ground.
function exhaust() {
  const shape=new SphereGeometry(.5,16,12).translate(0,-.5,0);
  const material=new ShaderMaterial({
    uniforms:{power:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`
      varying float glow;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        float facing=max(0.,dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
        glow=facing*facing*(1.+position.y);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float power;
      varying float glow;
      void main(){
        gl_FragColor=vec4(.84,.76,.62,.09*power*glow);
      }`
  });
  const jet=new Mesh(shape,material);
  jet.position.y=skirt;
  return jet;
}

export function exterior(sun) {
  const body=new Group(),jet=exhaust();
  body.add(hull(sun),jet);
  function update(s) {
    body.position.set(s.x,s.y,s.z);
    orient(body,s);
    const power=Math.sqrt(Math.max(0,s.thrust)/maximum);
    jet.visible=power>0;
    jet.scale.y=.6+1.2*power;
    jet.material.uniforms.power.value=power;
  }
  return {body,update};
}
