import {DataTexture,LinearFilter,LinearMipmapLinearFilter,Mesh,PlaneGeometry,
  ShaderMaterial} from './vendor/three/r180/three.module.js';
import {deg} from './flight.js';

// JPL Horizons, Tranquility Base, landing epoch. Elevation and azimuth
// in degrees, apparent equatorial diameters in arcseconds.
export const sun={angles:[10.703172,88.805494],diameter:1889.744};
export const earth={angles:[59.224389,272.195209],diameter:6782.707};

// Small illustrative coastlines in longitude/latitude. At normal chase
// resolution the entire globe is about 22 pixels across.
const america=[[-157,69],[-125,72],[-95,71],[-83,67],[-94,57],[-81,51],[-76,62],
  [-54,52],[-68,44],[-76,36],[-81,25],[-84,30],[-97,28],[-95,19],[-86,21],
  [-82,9],[-72,12],[-59,7],[-50,0],[-35,-6],[-40,-20],[-52,-32],[-68,-55],
  [-75,-48],[-72,-20],[-81,-5],[-77,7],[-93,14],[-110,24],[-124,43],
  [-126,51],[-150,61],[-165,60]];
function land(lon,lat) {
  let inside=false;
  for(let i=0,j=america.length-1;i<america.length;j=i++) {
    const [x,y]=america[i],[a,b]=america[j];
    if((y>lat)!==(b>lat) && lon<x+(a-x)*(lat-y)/(b-y)) inside=!inside;
  }
  return inside;
}

function globe() {
  const size=128, pixels=new Uint8ClampedArray(size*size*4);
  // Paint deterministic cloud bands on the visible hemisphere. North is
  // rotated clockwise in the tangent plane of the level lunar camera.
  const roll=69.7*deg,lat=-4.362867*deg;
  const sunLat=20.711885*deg,delta=-66.569951*deg;
  const sin=Math.sin,cos=Math.cos;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=(2*i+1)/size-1,y=(2*j+1)/size-1;
    const r2=x*x+y*y;
    if(r2>=1) continue;
    const z=Math.sqrt(1-r2);
    const east=x*cos(roll)-y*sin(roll),north=x*sin(roll)+y*cos(roll);
    const a=Math.asin(north*cos(lat)+z*sin(lat));
    const b=Math.atan2(east,z*cos(lat)-north*sin(lat));
    const lit=sin(a)*sin(sunLat)+cos(a)*cos(sunLat)*cos(b-delta);
    if(lit<=0) continue;
    const continent=land(b/deg-56.267453,a/deg);
    const u=east+sin(north*11+east*6)*.08,v=north+cos(east*8-north*4)*.105;
    const bands=sin(v*37+3*sin(u*6))+sin(19*u+v*9)+.6*cos(39*u-32*v)+
      .4*sin(v*110+u*52)+.25*cos(145*v-113*u);
    const cloud=Math.min(1,Math.max(0,.35+.44*bands+.65*Math.abs(north)**5));
    const light=Math.pow(lit,.38),rim=(1-z)**3;
    const base=continent?[117,138,103]:[24,90,163];
    const k=4*(j*size+i);
    for(let c=0;c<3;c++)
      pixels[k+c]=light*(base[c]*(1-cloud)+250*cloud+rim*(60+30*c));
    pixels[k+3]=255;
  }
  const map=new DataTexture(new Uint8Array(pixels.buffer),size,size);
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Orient a small tangent plane along each direction and keep it at the
// eye's origin. Far depth lets the terrain, cabin and vehicle occlude it.
// These are display colours only. Neither disc illuminates the scene.
export function sky(scene,direction) {
  const discs=[sun,earth].map(body=>{
    const axis=direction(body.angles);
    const radius=1000*Math.tan(body.diameter*deg/7200);
    const plane=new PlaneGeometry(2.5*radius,2.5*radius);
    const material=new ShaderMaterial({
      depthWrite:false,
      uniforms:body===earth?{globe:{value:globe()}}:{},
      vertexShader:`
        varying vec2 disc;
        void main(){
          disc=(uv-.5)*2.5;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position.z=gl_Position.w;
        }`,
      fragmentShader:body===earth?`
        uniform sampler2D globe;
        varying vec2 disc;
        void main(){
          if(length(disc)>1.) discard;
          gl_FragColor=vec4(texture2D(globe,.5+.5*disc).rgb,1.);
        }`:`
        varying vec2 disc;
        void main(){
          float r=length(disc),aa=.5*fwidth(r);
          float coverage=1.-smoothstep(1.-aa,1.+aa,r);
          gl_FragColor=vec4(vec3(1.,.976,.89)*coverage,1.);
        }`
    });
    const mesh=new Mesh(plane,material);
    mesh.lookAt(axis.clone().negate());
    mesh.renderOrder=90;
    scene.add(mesh);
    return {mesh,axis};
  });
  return camera=>{
    for(const {mesh,axis} of discs)
      mesh.position.copy(camera.position).addScaledVector(axis,1000);
  };
}
