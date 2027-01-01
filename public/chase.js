import {Euler,Vector3,SphereGeometry,Group,Mesh,ShaderMaterial} from './vendor/three/r180/three.module.js';
import {deg,maximum} from './flight.js';
import {eagle,orient,skirt} from './eagle.js';

export const chaseFov=54;
// Preserve the original off-centre framing. Express the boom from a pivot
// 3 m above the flight datum in the resting camera's local coordinates.
const boom=new Vector3(16.8,9.6,-10.5).applyEuler(new Euler(18.5*deg,-108*deg,0,'ZXY'));
export function chasePose(camera,s,{yaw=0,lift=0}={}) {
  // East and north of the fixed westbound heading. Keep the horizon stable.
  // At the lower end of the boom travel, pan up in place. Continuing
  // the orbit through the ground would put the eye below the lander.
  const travel=Math.max(-12,lift);
  camera.rotation.set((-18.5-travel)*deg,(108+yaw)*deg,0,'YXZ');
  if(!yaw && !lift) camera.position.set(s.x+16.8,s.y+12.6,s.z-10.5);
  else camera.position.set(s.x,s.y+3,s.z).add(boom.clone().applyQuaternion(camera.quaternion));
  if(lift<travel) camera.rotation.x=(-18.5-lift)*deg;
}

export function chaseOrbit(canvas,enabled,frozen,draw) {
  let drag,home;
  const orbit={yaw:0,lift:0,get dragging(){return !!drag;},release,reset,advance};
  function release() {
    home=null;
    if(!drag) return;
    const {id}=drag;
    drag=null;
    if(canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function reset() {
    release();
    orbit.yaw=orbit.lift=0;
  }
  // Use the existing display loop. Inspection while paused never advances
  // a simulation tick or starts a second animation clock.
  function advance(now) {
    if(drag) return true;
    if(!orbit.yaw && !orbit.lift) return false;
    home??={start:now,yaw:orbit.yaw,lift:orbit.lift};
    const t=Math.min(1,(now-home.start)/450);
    const k=1-t*t*(3-2*t);
    orbit.yaw=home.yaw*k;
    orbit.lift=home.lift*k;
    if(t===1) reset();
    return true;
  }
  canvas.addEventListener('contextmenu',e=>{
    if(enabled()) e.preventDefault();
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!enabled() || drag || e.pointerType==='touch' || (e.button!==0 && e.button!==2)) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    // Track the initiating button even if a second button is pressed mid-drag.
    drag={id:e.pointerId,mask:e.button===0?1:2,x:e.clientX,y:e.clientY};
    home=null;
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId) return;
    if(!(e.buttons&drag.mask)) return release();
    const yaw=orbit.yaw+(drag.x-e.clientX)*480/canvas.clientWidth;
    orbit.yaw=frozen() ? (yaw%360+540)%360-180 : Math.max(-180,Math.min(180,yaw));
    // Keep fine control looking down at the landing site. Use a faster
    // sweep toward the sky, reversible even when a drag crosses neutral.
    const offset=orbit.lift/(orbit.lift<0?260:100)+(drag.y-e.clientY)/canvas.clientHeight;
    orbit.lift=Math.max(-86,Math.min(42,offset*(offset<0?260:100)));
    drag.x=e.clientX;
    drag.y=e.clientY;
    if(frozen()) draw();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId) release();});
  }
  return orbit;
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
  const body=new Group(),jet=exhaust(),model=hull(sun),intact=model.geometry;
  body.add(model,jet);
  function update(s,geometry=intact) {
    model.geometry=geometry;
    body.position.set(s.x,s.y,s.z);
    orient(body,s);
    const power=Math.sqrt(Math.max(0,s.thrust)/maximum);
    jet.visible=power>0;
    jet.scale.y=.6+1.2*power;
    jet.material.uniforms.power.value=power;
  }
  return {body,update};
}
