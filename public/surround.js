import {deg,gravity,mass} from './flight.js';
import {fov,sightY} from './cockpit.js?v=0c07c94d29';
import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Group,Mesh,
  MeshBasicMaterial,PlaneGeometry,SRGBColorSpace,ShaderMaterial,Vector3} from './vendor/three/r180/three.module.js';

// Camera axes, metres. A bounded lean against tilt and thrust, evaluated
// directly from flight state so jumps, pause and replay cadence agree.
export function eyeShift(s,out=new Vector3()) {
  // The landing view freezes the incoming pose, including at engine cutoff.
  const thrust=(s.incomingThrust??s.thrust)/mass(s);
  const vertical=thrust*Math.cos(s.pitch)*Math.cos(s.roll)-gravity;
  return out.set(
    -.022*Math.tanh((1+thrust/gravity)*Math.sin(s.roll)),
    -.017*Math.tanh(2.5*s.pitch+vertical*.45),
    .009*Math.tanh((1+thrust/gravity)*Math.sin(s.pitch))
  );
}

const span=2*Math.tan(fov*deg/2);
const glass=.61;

// Normalized projected coordinates at the resting eye. Unproject each
// cross-section at its own depth, then scale X by the current aspect.
export function surroundGeometry() {
  const vertices=[],finish=[],index=[];
  function vertex(u,v,d,tone) {
    vertices.push((u-.5)*d*span,(.5-v)*d*span,-d);
    finish.push(tone);
  }
  function ring(d,inset) {
    const corners=[],radius=.065;
    const top=.012+inset,bottom=.992-inset;
    for(const [side,y,sign] of [[-1,top,1],[-1,bottom,-1],[1,bottom,-1],[1,top,1]]) {
      for(let j=0;j<=12;j++) {
        const a=(side===-sign?j:12-j)*Math.PI/24;
        const v=y+sign*radius*(1-Math.cos(a));
        const u=.5+side*(.486-.07*v-inset*.5-radius*.5*(1-Math.sin(a)));
        corners.push([u,v,d]);
      }
    }
    return corners;
  }
  // Duplicate rings at creases so only the radiused corners share normals.
  function band(outer,inner,a,b=a,closed=true) {
    const base=finish.length;
    for(let i=0;i<outer.length;i++) {
      vertex(...outer[i],a);
      vertex(...inner[i],b);
      if(!closed && i===outer.length-1) break;
      const p=base+2*i,q=base+2*((i+1)%outer.length);
      index.push(p,q,p+1,p+1,q,q+1);
    }
  }
  // Cabin skin, rolled lip, reveal, recess and glass seal.
  let edge=ring(.495,-.35);
  for(const [depth,inset,start,end] of [
    [.495,-.005,.026,.057],[.49,0,.11,.17],[.49,.004,.12,.15],
    [.491,.007,.32,.24],[.502,.011,.15,.13],[.57,.039,.36,.15],
    [.581,.041,.05,.04],[.585,.045,.17,.13],[.585,.047,.24,.21],
    [.594,.049,.13,.09],[.604,.054,.055,.04]
  ]) {
    const next=ring(depth,inset);
    band(edge,next,start,end);
    edge=next;
  }
  // The instrument coaming stands forward of the lower sill.
  const rail=(v,d)=>[[-.15,v,d],[1.15,v,d]];
  let last=rail(.947,.48);
  for(const [v,d,a,b] of [[.956,.425,.29,.12],[.961,.424,.29,.24],
    [.968,.421,.18,.11],[1.2,.421,.056,.018]]) {
    const next=rail(v,d);
    band(next,last,a,b,false);
    last=next;
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geo.setAttribute('tone',new Float32BufferAttribute(finish,1));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function metal(sun) {
  return new ShaderMaterial({
    uniforms:{sun:{value:sun}},side:DoubleSide,
    vertexShader:`
      attribute float tone;
      uniform vec3 sun;
      varying vec3 normalEye,lightEye,eye;
      varying float grey;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        normalEye=normalMatrix*normal;
        lightEye=mat3(viewMatrix)*sun;
        eye=-p.xyz;
        grey=tone;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 normalEye,lightEye,eye;
      varying float grey;
      void main(){
        vec3 n=normalize(normalEye),l=normalize(lightEye),v=normalize(eye);
        float diffuse=max(0.,dot(n,l));
        float highlight=pow(max(0.,dot(n,normalize(l+v))),32.);
        vec3 colour=grey*(vec3(.22,.25,.28)+vec3(1.,.945,.84)*diffuse*(.72+.65*highlight));
        gl_FragColor=vec4(colour,1.);
      }`
  });
}

// Only the etched strip needs transparent fragments. Use D's angular ticks.
function sight() {
  const canvas=document.createElement('canvas');
  canvas.width=416;
  canvas.height=2000;
  const ctx=canvas.getContext('2d');
  ctx.scale(2.6,2);
  ctx.translate(80,0);
  ctx.font='bold 18px monospace';
  ctx.textBaseline='middle';
  ctx.beginPath();
  ctx.moveTo(0,1000*sightY(-2));
  ctx.lineTo(0,1000*sightY(61));
  for(let a=0;a<=60;a+=2) {
    const y=sightY(a)*1000,len=a%10?10:24;
    ctx.moveTo(-len,y);
    ctx.lineTo(len,y);
    if(a===0||a===40) for(const side of [-1,1]) {
      ctx.moveTo(side*54,y-6);
      ctx.lineTo(side*54,y+6);
      ctx.lineTo(side*76,y+6);
      ctx.lineTo(side*76,y-6);
    }
  }
  ctx.strokeStyle='#fff9df88';
  ctx.lineWidth=4;
  ctx.stroke();
  ctx.strokeStyle=ctx.fillStyle='#16150f';
  ctx.lineWidth=2.1;
  ctx.stroke();
  for(let a=0;a<=60;a+=10) {
    const y=sightY(a)*1000;
    ctx.strokeStyle='#fff9df99';
    ctx.lineWidth=2;
    ctx.strokeText(a,29,y);
    ctx.fillText(a,29,y);
  }
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  const plane=new Mesh(new PlaneGeometry(.208*glass*span,glass*span),
    new MeshBasicMaterial({map,transparent:true,opacity:.9,depthWrite:false}));
  plane.position.z=-glass;
  return plane;
}

export function surround(camera,sun) {
  const frame=new Group(),rim=new Mesh(surroundGeometry(),metal(sun));
  frame.renderOrder=-2;
  frame.add(rim,sight());
  camera.add(frame);
  return {
    frame,
    align(s,sway) {
      rim.scale.x=camera.aspect;
      if(sway) moveEye(camera,s,frame);
      else frame.position.set(0,0,0);
    }
  };
}

// Counter-translate the camera child to keep the window on the vehicle.
export function moveEye(camera,s,frame) {
  const offset=eyeShift(s,frame?.position);
  camera.translateX(offset.x);
  camera.translateY(offset.y);
  camera.translateZ(offset.z);
  if(frame) offset.negate();
}
