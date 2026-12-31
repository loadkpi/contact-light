import {deg,gravity,mass} from './flight.js';
import {fov,sightY} from './cockpit.js?v=6d597627a3';
import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,
  PlaneGeometry,Quaternion,ShaderMaterial,Vector3} from './vendor/three/r180/three.module.js';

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
const glass=.68;

// A's four quadratic corners in its 1000-unit SVG coordinates. Walk
// counterclockwise in camera space. The inward normal offsets each step
// of the casting perpendicular to the jamb, including around the corners.
function outline() {
  const left=[];
  function corner(ax,ay,bx,by,cx,cy) {
    for(let i=0;i<=24;i++) {
      const t=i/24,k=1-t;
      const dx=k*(bx-ax)+t*(cx-bx),dy=k*(by-ay)+t*(cy-by);
      const n=Math.hypot(dx,dy);
      left.push([k*k*ax+2*k*t*bx+t*t*cx,k*k*ay+2*k*t*by+t*t*cy,dy/n,-dx/n]);
    }
  }
  corner(70,45,25,45,56,116);
  corner(427,921,445,960,472,960);
  return left.concat(left.slice().reverse().map(([x,y,u,v])=>[1000-x,y,-u,v]));
}

// Coordinates are projected at the resting eye, with X scaled by the
// viewport aspect on the mesh. Depth is in metres forward from the eye.
function casting() {
  const vertices=[],finish=[],index=[];
  function vertex(x,y,d,tone,shine) {
    vertices.push((x/1000-.5)*d*span,(.5-y/1000)*d*span,-d);
    finish.push(tone,shine);
  }
  function band(outer,inner,a,b,shine) {
    const base=vertices.length/3;
    for(let i=0;i<outer.length;i++) {
      vertex(...outer[i],a,shine);
      vertex(...inner[i],b,shine);
      const p=base+2*i,q=base+2*((i+1)%outer.length);
      index.push(p,q,p+1,p+1,q,q+1);
    }
  }
  function cap(path,tone) {
    const base=vertices.length/3;
    for(const point of path) vertex(...point,tone,.1);
    for(let i=1;i<path.length-1;i++) index.push(base,base+i,base+i+1);
  }
  function finishGeometry() {
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
    geo.setAttribute('finish',new Float32BufferAttribute(finish,2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }
  return {band,cap,finishGeometry};
}

export function surroundGeometry() {
  const {band,cap,finishGeometry}=casting();
  const profile=outline();
  const ring=(d,inset)=>profile.map(([x,y,u,v])=>[x+inset*u,y+inset*v,d]);
  // Ribbed skin, shadow gap, retaining flange, inner slopes and glass seal.
  // Each pair of rings shares normals around corners but splits at creases.
  let edge=ring(.548,-900);
  for(const [d,inset,a,b,shine] of [
    [.548,-51,.32,.21,-1],[.548,-46,.21,.045,0],
    [.548,-43,.035,.025,0],[.502,-41,.16,.32,.25],
    [.498,-38,.4,.61,.86],[.499,-36,.32,.38,.28],
    [.5,-14,.38,.265,.36],[.5005,-12,.64,.59,1.1],
    [.51,-10,.24,.14,.12],[.517,-8,.055,.04,0],
    [.518,-6,.46,.62,.94],[.531,-3,.72,.56,.45],[.631,6,.56,.17,.18],
    [.632,8,.50,.39,.85],[.641,10,.12,.068,.12],
    [.665,14,.075,.035,0]
  ]) {
    const next=ring(d,inset);
    band(edge,next,a,b,shine);
    edge=next;
  }

  // Recessed seats and domed heads, evenly spaced along the flange.
  const path=ring(.5,-25);
  function rivet(x,y) {
    const circle=(r,d)=>Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8;
      // Hold the axis fixed in cabin space as the dome rises.
      const k=.499/d;
      return [500+(x-500+r*Math.cos(a)/2.16)*k,500+(y-500-r*Math.sin(a))*k,d];
    });
    let edge=circle(9,.4988);
    for(const [r,d,a,b,k] of [[6.5,.4987,.31,.05,0],[5.6,.4986,.05,.07,0],
      [5,.498,.14,.27,.25],[4.4,.4972,.29,.45,.5],[3.3,.4966,.46,.56,1.6],[2,.4963,.56,.6,1.7]]) {
      const next=circle(r,d);
      band(edge,next,a,b,k);
      edge=next;
    }
    cap(edge,.56);
  }
  const lengths=path.map(([x,y],i)=>{
    const [u,v]=path[(i+1)%path.length];
    return Math.hypot(2.16*(u-x),v-y);
  });
  const perimeter=lengths.reduce((sum,d)=>sum+d,0);
  const spacing=perimeter/Math.round(perimeter/112);
  let gap=spacing/2;
  for(let i=0;i<path.length;i++) {
    const [x,y]=path[i],[u,v]=path[(i+1)%path.length];
    const length=lengths[i];
    for(;gap<length;gap+=spacing) rivet(x+(u-x)*gap/length,y+(v-y)*gap/length);
    gap-=length;
  }
  return finishGeometry();
}

// Bevels, stepped backing plates and front skins for A's two dial housings.
// The faces remain at A's CSS coordinates, even as the window moves.
export function housings() {
  const {band,cap,finishGeometry}=casting();
  for(const centre of [122,878]) {
    function box(pad,d) {
      const w=100+pad,top=468/.82-pad*2,bottom=808/.82+pad*2;
      const rx=5+pad*.36,ry=rx*2;
      const points=[];
      for(let i=0;i<4;i++) {
        const x=centre+(i===0||i===3?w-rx:rx-w),y=i<2?top+ry:bottom-ry;
        for(let j=0;j<=6;j++) {
          const a=(i+j/6)*Math.PI/2;
          points.push([x+rx*Math.cos(a),y-ry*Math.sin(a),d]);
        }
      }
      return points;
    }
    let edge=box(12,.487);
    for(const [pad,d,a,b,k] of [[9,.485,.13,.035,0],[7,.466,.14,.23,.22],
      [6,.465,.39,.45,.5],[4,.46,.15,.12,.16],[1,.434,.19,.33,.25],
      [-1,.433,.53,.42,.45],[-3,.432,.27,.32,.12]]) {
      const next=box(pad,d);
      band(edge,next,a,b,k);
      edge=next;
    }
    cap(edge,.32);
  }
  return finishGeometry();
}

function metal(sun) {
  return new ShaderMaterial({
    uniforms:{sun:{value:sun}},side:DoubleSide,
    vertexShader:`
      attribute vec2 finish;
      uniform vec3 sun;
      varying vec3 normalEye,lightEye,eye;
      varying vec2 paint,p;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        normalEye=normalMatrix*normal;
        lightEye=mat3(viewMatrix)*sun;
        eye=-mv.xyz;
        p=position.xy;
        paint=finish;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 normalEye,lightEye,eye;
      varying vec2 paint,p;
      void main(){
        vec3 n=normalize(normalEye),l=normalize(lightEye),v=normalize(eye);
        float diffuse=max(0.,dot(n,l));
        float h=max(0.,dot(n,normalize(l+v)));
        float highlight=.8*pow(h,40.)+.2*pow(h,8.);
        float tone=paint.x;
        if(paint.y<0.) {
          float grooves=sin(510.*(p.x-.66*p.y));
          tone*=.91-.17*length(p)+.20*p.y-.105*smoothstep(.86,1.,grooves);
        }
        vec3 fill=vec3(.34,.38,.42)*(.91+.24*n.y);
        vec3 lit=vec3(1.,.959,.86)*(.68*diffuse+.10*max(0.,-n.y));
        vec3 colour=tone*(fill+lit)+vec3(1.,.96,.89)*max(0.,paint.y)*highlight*.74;
        float grain=fract(52.982*fract(dot(p,vec2(123.54,87.33))))-.5;
        colour+=.022*grain;
        gl_FragColor=vec4(colour,1.);
      }`
  });
}

// Keep the centre clear. A soft, off-axis reflection of the illuminated
// inner surround falls on the periphery of the pane.
function pane(sun) {
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{sun:{value:sun}},
    vertexShader:`
      uniform vec3 sun;
      varying vec2 p,screen;
      varying vec3 lightEye;
      void main(){
        p=uv-.5;
        lightEye=mat3(viewMatrix)*sun;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        screen=.5*gl_Position.xy/gl_Position.w;
      }`,
    fragmentShader:`
      varying vec2 p,screen;
      varying vec3 lightEye;
      void main(){
        float edge=abs(p.x)-.461*p.y;
        float side=smoothstep(.214,.249,edge)*smoothstep(.2245,.244,abs(screen.x)-.461*screen.y);
        float top=smoothstep(.38,.435,screen.y);
        float glint=exp(-55.*pow(abs(p.x-.15*p.y+.24+.12*lightEye.y),2.));
        float weight=(.55+.45*lightEye.z)*(.085*side+.048*top+.14*max(side,top)*glint);
        gl_FragColor=vec4(.92,.9,.82,weight);
      }`
  });
  const mesh=new Mesh(new PlaneGeometry(glass*span,glass*span),material);
  mesh.position.z=-glass;
  return mesh;
}

// Project the original vector marks at CSS resolution on the moving
// glass. The plane stays parallel to the camera, so this is exact.
export function glassTransform(offset,aspect) {
  const depth=glass-offset.z,k=glass/depth;
  const x=500*(1-k)+1000*offset.x/(depth*span*aspect);
  const y=500*(1-k)-1000*offset.y/(depth*span);
  return `matrix(${k} 0 0 ${k} ${x} ${y})`;
}

export function surround(camera,sun) {
  const frame=new Group(),rim=new Mesh(surroundGeometry(),metal(sun));
  const panels=new Mesh(housings(),rim.material);
  const marks=document.getElementById('glassMarks'),etch=document.getElementById('etch');
  const light=new Vector3(),rotation=new Quaternion();
  const style=document.querySelector('main').style;
  frame.renderOrder=-2;
  frame.add(rim,pane(sun),panels);
  camera.add(frame);
  return {
    frame,
    align(s,sway) {
      frame.scale.x=camera.aspect;
      if(sway) moveEye(camera,s,frame);
      else frame.position.set(0,0,0);
      marks.setAttribute('transform',glassTransform(frame.position,camera.aspect));
      panels.position.copy(frame.position).negate();
      panels.position.x/=camera.aspect;
      etch.setAttribute('gradientTransform',`translate(0 ${1000*sightY(-s.pitch/deg)+9})`);
      light.copy(sun).applyQuaternion(rotation.copy(camera.quaternion).invert());
      style.setProperty('--light-x',light.x);
      style.setProperty('--light-y',light.y);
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
