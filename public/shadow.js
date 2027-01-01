import {LinearMipmapLinearFilter,Matrix4,Mesh,OrthographicCamera,Scene,ShaderMaterial,
  Vector3,WebGLRenderTarget} from './vendor/three/r180/three.module.js';
import {eagle,orient} from './eagle.js';

export {eagle};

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
  const intact=model.geometry;
  let pitch,roll;
  return (s,geometry=intact)=>{
    uniforms.shadowOrigin.value.set(s.x,s.y,s.z);
    if(pitch===s.pitch && roll===s.roll && geometry===model.geometry) return;
    model.geometry=geometry;
    pitch=s.pitch;
    roll=s.roll;
    model.rotation.set(-pitch,Math.PI/2,-roll,'YXZ');
    renderer.setRenderTarget(map);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
  };
}

// One projection, two receivers. The soil keeps its original edge. The
// dust can use a wider footprint from the same cached mip chain.
export const shadowShader=`
  uniform mat4 lightMatrix;
  uniform vec3 shadowOrigin;
  uniform sampler2D landerMap;
  float coverage(vec3 light,float lod) {
    // Red stores coverage, green stores coverage-weighted nearest depth.
    vec2 sampleRG=textureLod(landerMap,light.xy,lod).rg;
    return light.z*sampleRG.r>sampleRG.g ? sampleRG.r : 0.;
  }
  vec2 blocked(vec3 position,float opacity) {
    vec3 light=(lightMatrix*vec4(position-shadowOrigin,1.)).xyz*.5+.5;
    if(any(greaterThan(abs(light.xy-.5),vec2(.5)))) return vec2(0.);
    // Widen the filter with separation along the sun ray.
    float separation=max(0.,(light.z-.5)*24.);
    float lod=clamp(log2(1.+.15*separation),0.,7.);
    float ground=coverage(light,lod);
    float diffuse=ground;
    if(opacity>0. && lod<3.8) diffuse=coverage(light,3.8);
    return vec2(ground,diffuse);
  }
`;
