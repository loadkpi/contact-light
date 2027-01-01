import {warning} from './touchdown.js';
import {faces} from './faces.js';
import {axis,deg,ft,seconds,usableSeconds} from './flight.js';
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Plane,Frustum,Matrix4} from './vendor/three/r180/three.module.js';

export const fov=74, depression=30;
export const sightY=angle=>.5+.5*Math.tan((angle-depression)*deg)/Math.tan(fov*deg/2);
export function pose(camera,s,cockpit=true) {
  camera.rotation.set(-s.pitch,Math.PI/2,-s.roll,'YXZ');
  camera.position.set(s.x,s.y,s.z);
  if(cockpit) camera.translateY(4);
  else camera.position.y+=4;
  camera.rotateX(-(cockpit?depression:26)*deg);
}

// Conservative envelope around the curved opening in normalized canvas coordinates.
export const darkTaper=.085, classicTaper=.46;
export function aperture(y,taper=classicTaper) {
  return .5-taper*y;
}

// Frustum side planes narrowed to the diagonal window edges. Cull only
// boxes wholly outside. Keep joins and partially covered blocks intact.
export function windowCull(camera,scene) {
  const tiles=scene.children.filter(m=>m.geometry?.boundingBox);
  const planes=[new Plane(),new Plane()];
  const frustum=new Frustum(),clip=new Matrix4();
  const slope=Math.tan(fov*deg/2);
  return (chase=false,taper=classicTaper)=>{
    camera.updateMatrixWorld();
    if(chase) {
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(const tile of tiles) {
        const box=tile.geometry.boundingBox;
        tile.visible=frustum.intersectsBox(box);
        const levels=tile.userData.levels;
        if(levels && tile.visible)
          tile.geometry=box.distanceToPoint(camera.position)>levels.range?levels.coarse:levels.full;
      }
      return;
    }
    for(let i=0;i<2;i++) {
      const plane=planes[i];
      plane.setComponents((i?1:-1)/camera.aspect,taper,-(1-taper)*slope,0)
        .normalize().applyMatrix4(camera.matrixWorld);
    }
    for(const tile of tiles) {
      if(tile.userData.levels) tile.geometry=tile.userData.levels.full;
      const box=tile.geometry.boundingBox;
      tile.visible=true;
      for(const plane of planes) {
        const {x,y,z}=plane.normal;
        if(x*(x>0?box.max.x:box.min.x)+y*(y>0?box.max.y:box.min.y)+
           z*(z>0?box.max.z:box.min.z)+plane.constant < -.01) tile.visible=false;
      }
    }
  };
}

// Depth only, in camera coordinates. Reject shading behind the two wide jambs.
export function baffle(camera,scene) {
  const geo=new BufferGeometry();
  const position=new Float32BufferAttribute(new Float32Array(36),3);
  geo.setAttribute('position',position);
  const mesh=new Mesh(geo,new MeshBasicMaterial({colorWrite:false,side:DoubleSide}));
  mesh.renderOrder=-1;
  camera.add(mesh);
  scene.add(camera);
  return (enabled=true,taper=classicTaper)=>{
    mesh.visible=enabled;
    if(!enabled) return;
    const h=Math.tan(fov*deg/2)*.5,w=h*camera.aspect;
    const vertices=[];
    for(const x of [-w,w]) {
      const a=2*x*aperture(0,taper),b=2*x*aperture(1,taper);
      vertices.push(x,h,-.5,a,h,-.5,b,-h,-.5,x,h,-.5,b,-h,-.5,x,-h,-.5);
    }
    position.array.set(vertices);
    position.needsUpdate=true;
    geo.computeBoundingSphere();
  };
}

const fixed=n=>Math.abs(n).toFixed(1);
const rate=n=>Math.abs(n)<.05?'LEVEL 0.0':(n>0?'DOWN ':'UP ')+fixed(n);
const signed=(n,pos,neg)=> (Math.abs(n)<.05?'–':n>0?pos:neg)+' '+fixed(n);
export function instruments(s,ground) {
  const clearance=s.y-ground(s.x,s.z);
  const agl=clearance/ft;
  const f=-s.vx/ft,r=-s.vz/ft,speed=Math.hypot(f,r);
  // Sign of the horizontal velocity dotted with the thrust direction.
  const [x,,z]=axis(s);
  const along=s.thrust?x*s.vx+z*s.vz:0;
  const trend=Math.abs(along)<1e-9?'steady':along<0?'falling':'rising';
  // Radial compression retains direction and a readable near-zero scale.
  const k=71/(speed+3);
  const pitch=s.pitch/deg,roll=s.roll/deg;
  const down=-s.vy/ft;
  const error=down-s.down/ft;
  const gap=Math.abs(error);
  const colour=gap<=.5+1e-9?'green':gap<=2+1e-9?'yellow':'red';
  let match='MATCH';
  if(colour!=='green') {
    if(Math.abs(s.down/ft)<.05) match=down>0?'DOWN':'UP';
    else match=error*Math.sign(s.down)>0?'FAST':'SLOW';
  }
  const safety=agl<=100?(Math.abs(down)<=4+1e-9?'OK':Math.abs(down)<=10+1e-9?'HARD':'FAST'):'';
  const fuel=Math.floor(seconds(s)),inReserve=fuel===0 && !s.result;
  const left=inReserve?usableSeconds(s):0;
  const clock=left>0?(left<1?'<1':'≈'+Math.round(left))+' s hover':String(fuel);
  return {safety,contact:!!s.contact,inReserve,edge:warning(s,ground,clearance),down,clearance:Math.max(0,agl),colour,match,agl:Number.isFinite(agl)?fixed(Math.max(0,agl)):'—',actual:rate(-s.vy/ft),cmd:rate(s.down/ft),
    locked:!!s.result,speed:fixed(speed),trend,drift:signed(f,'FWD','AFT')+'  '+signed(r,'R','L'),x:r*k,y:-f*k,
    tilt:(Math.abs(pitch)<.05 && Math.abs(roll)<.05?'LEVEL':signed(pitch,'FWD','AFT')+'  '+signed(roll,'R','L')),
    pitch,roll,fuel:clock,fuelBand:fuel===0?'red':fuel<=30?'amber':'normal'};
}

export function panel(doc=document) {
  const el=id=>doc.getElementById(id);
  const updateFaces=faces(el);
  const outline='M70 45 H930 Q975 45 944 116 L573 921 Q555 960 528 960 H472 Q445 960 427 921 L56 116 Q25 45 70 45Z';
  let marks='',ladder='';
  for(let a=0;a<=60;a+=2) {
    const y=sightY(a)*1000,len=a%10?5:12;
    marks+='<path d="M'+(500-len)+' '+y+'h'+2*len+'"/>';
    if(a%10===0) marks+='<text style="font-size:16px;fill:#18150e;stroke:none" x="524" y="'+(y+5)+'">'+a+'</text>';
    if(a===0||a===40) for(const sign of [-1,1])
      marks+='<path fill="none" d="M'+(500+sign*36)+' '+(y-6)+'v12h'+sign*18+'v-12"/>';
  }
  for(let a=-40;a<=40;a+=10) if(a) {
    const y=1.5*a;
    ladder+='<path class="'+(a>0?'dark':'light')+'" stroke="#eee9dc" d="M-18 '+y+'h36"/>';
    if(a%20===0) ladder+='<text class="'+(a>0?'dark':'light')+'" x="34" y="'+(y+4)+'">'+Math.abs(a)+'</text>';
  }
  el('horizon').insertAdjacentHTML('beforeend',ladder);
  const strokes=['#080a0b','#55595a','#262a2c','#161819','#696964','#222426','#080a0a'];
  el('frame').innerHTML=`<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
    <defs>
      <linearGradient id="etch" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-1" y2="1">
        <stop stop-color="#dfdac9"/><stop offset="1" stop-color="#161714"/>
      </linearGradient>
      <linearGradient id="metal" x2=".28" y2="1">
        <stop stop-color="#181a1b"/><stop offset=".5" stop-color="#454a4c"/><stop offset="1" stop-color="#202427"/>
      </linearGradient>
      <linearGradient id="flange" x2="1" y2=".2">
        <stop stop-color="#181a19"/><stop offset=".45" stop-color="#5a5c56"/><stop offset="1" stop-color="#242623"/>
      </linearGradient>
      <g id="web">
        <path d="M0 113L400 1000H0Z" fill="#222523"/>
        <path d="M0 189L375 1000H0Z" fill="url(#flange)" stroke="#101110" stroke-width="6"/>
        <path d="M0 248L350 1000H0Z" fill="#313433" stroke="#181a19" stroke-width="3"/>
        <path d="M0 292L313 969H0" fill="#242626" stroke="#141414" stroke-width="6"/>
        <path d="M28 369V955H304M51 410V937H289" fill="none" stroke="#4d504b" stroke-width="3"/>
        <path d="M23 367V951H302M46 409V933H287" fill="none" stroke="#111312" stroke-width="6"/>
        <path d="M8 167L383 992" stroke="#0d0e0d" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 100"/>
      </g>
      <pattern id="rib" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path stroke="#000" opacity=".14" stroke-width="2" d="M0 0V12"/>
      </pattern>
    </defs>
    <g class="metal-frame">
      <path d="M0 0H1000V1000H0Z ${outline}" fill="url(#metal)" fill-rule="evenodd"/>
      <path d="M0 0H1000V1000H0Z ${outline}" fill="url(#rib)" fill-rule="evenodd"/>
      <g class="bracing"><use href="#web"/><use href="#web" transform="translate(1000 0) scale(-1 1)"/></g>
      ${strokes.map((color,i)=>`<path d="${outline}" fill="none" stroke="${color}" stroke-width="${[69,65,58,43,32,28,12][i]}"/>`).join('')}
      <path d="${outline}" fill="none" stroke="#82837a" stroke-dasharray="2 53" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path class="dark-frame" fill="#060809" fill-rule="evenodd"
      d="M0 0H1000V1002H0Z M38 14H962 Q992 14 988 60 L910 932 Q905 986 875 986 H125 Q95 986 90 932 L12 60 Q8 14 38 14Z"/>
    <g id="glassMarks" stroke="#191913" stroke-width="1.25" fill="none" opacity=".83" style="filter:drop-shadow(0 1px 1px #fffa)">
      <path d="M500 ${1000*sightY(-2)}V${1000*sightY(61)}"/>${marks}
    </g></svg>`;
  return s=>{
    updateFaces(s);
    el('lamp').setAttribute('data-on',s.contact);
    el('safety').textContent=s.safety;
    el('actual').parentElement?.setAttribute('data-band',s.safety);
    el('fuel').setAttribute('data-band',s.fuelBand);
    el('reserveWarning').hidden=!s.inReserve;
    const hideAuto=!s.countdown;
    if(el('auto').hidden!==hideAuto) el('auto').hidden=hideAuto;
    if(s.countdown && el('countdown').textContent!==s.countdown)
      el('countdown').textContent=s.countdown;
    const reminder=s.message??(s.edge==='ALTITUDE'?'2,000 FT CLEARANCE LIMIT　 RELEASE Q · HOLD E TO SLOW CLIMB':
      s.edge?'APPROACHING '+s.edge+' LIMIT　 BRAKE AGAINST DRIFT':
      'Drift '+s.trend+'　 W S Pitch　 A D Roll　 Release holds tilt · Level before zero　 Q E Less / more down　 V View　 M Marker　 Esc Pause　 R Retry');
    if(el('keys').textContent!==reminder) {
      el('keys').textContent=reminder;
      el('keys').setAttribute('data-alert',!!s.edge || s.locked);
    }
    for(const id of ['agl','actual','cmd','speed','drift','tilt','fuel'])
      if(el(id).textContent!==s[id]) el(id).textContent=s[id];
    el('dot').setAttribute('transform',`translate(${s.x} ${s.y})`);
    el('horizon').setAttribute('transform',`rotate(${-s.roll}) translate(0 ${-1.5*s.pitch})`);
  };
}
