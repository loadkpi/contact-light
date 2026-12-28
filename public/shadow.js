import {radius as gearRadius,padRadius} from './touchdown.js';
import {BoxGeometry,BufferGeometry,CylinderGeometry,Float32BufferAttribute,
  LinearMipmapLinearFilter,Matrix4,Mesh,OrthographicCamera,Scene,ShaderMaterial,
  Vector3,WebGLRenderTarget} from './vendor/three/r180/three.module.js';
import {ft} from './flight.js';

// Local origin at the flight point. +Y up, -Z forward. See SOURCES.md
// for measured envelopes versus the reconstructed interior of the outline.
export function eagle() {
  const vertices=[];
  const h=(10+7/12)*ft, pad=padRadius;
  function add(shape,x,y,z) {
    const points=shape.translate(x,y,z).toNonIndexed().attributes.position;
    for(const n of points.array) vertices.push(n);
  }
  function rod(a,b,r) {
    const start=new Vector3(...a),end=new Vector3(...b);
    const dir=end.clone().sub(start);
    const tube=new CylinderGeometry(r,r,dir.length(),6);
    const axis=new Vector3(0,1,0);
    const angle=axis.angleTo(dir);
    if(angle>0) tube.applyMatrix4(new Matrix4().makeRotationAxis(axis.cross(dir).normalize(),angle));
    add(tube,...start.lerp(end,.5).toArray());
  }
  const radius=(13+10/12)*ft/2;
  add(new CylinderGeometry(radius,radius,1.8,8).rotateY(Math.PI/8),0,h-.9,0);
  add(new CylinderGeometry(.33,.65,1,12),0,19*ft/12+.5,0);
  // Transverse pressure cabin, aft equipment bay, tanks and roof aerials.
  add(new CylinderGeometry(1.13,1.13,2.4,12).rotateX(Math.PI/2),0,h+1.32,-.65);
  add(new BoxGeometry(2.62,2.12,1.55),0,h+1.08,1.05);
  add(new BoxGeometry(1.18,.54,1.55),0,h+2.49,-.2);
  const top=(22+11/12)*ft;
  rod([.62,h+2,.5],[.62,top-.24,.5],.055);
  add(new CylinderGeometry(.42,.14,.26,12).rotateZ(.75),.62,top-.38,.5);
  for(const sign of [-1,1]) {
    const x=sign*((14+1/12)*ft/2-.45);
    add(new CylinderGeometry(.45,.45,1.45,8).rotateX(Math.PI/2),x,h+1.1,.12);
    add(new BoxGeometry(.44,.34,.47),sign*1.72,h+1.96,-1.34);
  }
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const r=gearRadius;
    add(new CylinderGeometry(.24,pad,.16,12),r*x,.08,r*z);
    rod([1.62*x,h-.18,1.62*z],[r*x,.12,r*z],.098);
    for(const sign of [-1,1]) {
      rod([1.7*x+sign*z,1.5,1.7*z-sign*x],[3.56*x,.94,3.56*z],.064);
    }
  }
  return new BufferGeometry().setAttribute('position',new Float32BufferAttribute(vertices,3));
}

export function lightCamera(sun) {
  const camera=new OrthographicCamera(-8,8,8,-8,1,25);
  camera.position.copy(sun).multiplyScalar(13);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  return camera;
}

// Translation cancels in light space. Only update the small light map on rotation.
export function landerShadow(renderer,uniforms) {
  const map=new WebGLRenderTarget(512,512,{generateMipmaps:true,minFilter:LinearMipmapLinearFilter});
  const camera=lightCamera(uniforms.sun.value);
  const scene=new Scene();
  const model=new Mesh(eagle(),new ShaderMaterial({
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(1.,gl_FragCoord.z,0.,1.);}'
  }));
  scene.add(model);
  uniforms.shadowOrigin={value:new Vector3()};
  uniforms.lightMatrix={value:new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)};
  uniforms.landerMap={value:map.texture};
  let pitch,roll;
  return s=>{
    uniforms.shadowOrigin.value.set(s.x,s.y,s.z);
    if(pitch===s.pitch && roll===s.roll) return;
    pitch=s.pitch;
    roll=s.roll;
    model.rotation.set(-pitch,Math.PI/2,-roll,'YXZ');
    renderer.setRenderTarget(map);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
  };
}

// The ground and dust share the same projected silhouette.
export const shadowShader=`
  uniform mat4 lightMatrix;
  uniform vec3 shadowOrigin;
  uniform sampler2D landerMap;
  float blocked(vec3 position) {
    vec3 light=(lightMatrix*vec4(position-shadowOrigin,1.)).xyz*.5+.5;
    if(any(greaterThan(abs(light.xy-.5),vec2(.5)))) return 0.;
    // Red stores coverage, green stores coverage-weighted nearest depth.
    // Widen the filter with separation along the sun ray.
    float separation=max(0.,(light.z-.5)*24.);
    float lod=clamp(log2(1.+.15*separation),0.,7.);
    vec2 sampleRG=textureLod(landerMap,light.xy,lod).rg;
    return light.z*sampleRG.r>sampleRG.g ? sampleRG.r : 0.;
  }
`;
