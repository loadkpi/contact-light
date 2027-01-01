import {BoxGeometry,BufferGeometry,CylinderGeometry,Float32BufferAttribute,
  Matrix4,SphereGeometry,Vector3} from './vendor/three/r180/three.module.js';
import {radius as gearRadius,padRadius} from './touchdown.js';
import {ft} from './flight.js';

export const skirt=19*ft/12;
export function orient(object,s) {
  object.rotation.set(-s.pitch,Math.PI/2,-s.roll,'YXZ');
}

// Pad plane origin, +Y up, -Z forward. Keep one set of envelope dimensions
// and strut endpoints for the light map and the detailed, single-draw hull.
export function eagle(detailed=false,damage=null) {
  const vertices=[],finish=[];
  const h=(10+7/12)*ft, top=(22+11/12)*ft;
  const radius=(13+10/12)*ft/2, tank=(14+1/12)*ft/2-.45;
  const gold=0xd29942,amber=0x9c5e28,white=0xe4e1d6,metal=0xa7a9a4,
    dark=0x303136,black=0x17181a,silver=0xd6d9d4;
  function add(shape,x,y,z,tint,foil=0) {
    const points=shape.translate(x,y,z).toNonIndexed().attributes.position;
    for(const n of points.array) vertices.push(n);
    if(detailed) for(let i=0;i<points.count;i++)
      finish.push((tint>>16)/255,(tint>>8&255)/255,(tint&255)/255,foil);
  }
  function box(x,y,z,w,height,depth,tint,yaw=0,foil=0) {
    add(new BoxGeometry(w,height,depth).rotateY(yaw),x,y,z,tint,foil);
  }
  function rod(a,b,r,tint=metal,tip=r) {
    const start=new Vector3(...a),end=new Vector3(...b);
    const dir=end.clone().sub(start);
    const tube=new CylinderGeometry(tip,r,dir.length(),detailed?10:6);
    const axis=new Vector3(0,1,0);
    const angle=axis.angleTo(dir);
    if(angle===Math.PI) tube.rotateX(angle);
    else if(angle>0) tube.applyMatrix4(new Matrix4().makeRotationAxis(axis.cross(dir).normalize(),angle));
    add(tube,...start.lerp(end,.5).toArray(),tint,tint===gold?1:0);
  }

  add(new CylinderGeometry(radius,radius,1.8,8).rotateY(Math.PI/8),0,h-.9,0,gold,1);
  add(new CylinderGeometry(.33,.65,1,detailed?16:12),0,skirt+.5,0,dark);
  add(new CylinderGeometry(1.13,1.13,2.4,12).rotateX(Math.PI/2),0,h+1.32,-.65,metal);
  box(0,h+1.08,1.05,2.62,2.12,1.55,white);
  box(0,h+2.49,-.2,1.18,.54,1.55,dark);
  rod([.62,h+2,.5],[.62,top-.24,.5],.055);
  add(new CylinderGeometry(.42,.14,.26,detailed?16:12).rotateZ(.75),.62,top-.38,.5,white);
  for(const sign of [-1,1]) {
    const x=sign*tank;
    add(new CylinderGeometry(.45,.45,1.45,8),x,h+1.1,.12,metal);
    if(!detailed) {
      box(sign*1.72,h+.94,-1.34,.44,.34,.47,black);
      continue;
    }
    for(const z of [-1,1]) {
      const base=[sign*1.72,h+.94,1.34*z];
      // Outboard reaction-control clusters and triangular support frames.
      box(...base,.45,.36,.45,amber,0,1);
      rod([sign*1.1,h+.38,z],base,.05,black);
      rod([sign*1.1,h+1.48,z],base,.045,metal);
      for(const [a,b,c] of [[sign,0,0],[0,1,0],[0,-1,0],[0,0,z]])
        rod(base,[base[0]+a*.5,base[1]+b*.5,base[2]+c*.5],.036,dark,.15);
    }
    add(new SphereGeometry(.45,12,8),x,h+1.83,.12,metal);
    for(const dy of [.56,1.62]) rod([x,h+dy,.12],[x,h+dy+.09,.12],.46,black);
    rod([x,h+.90,.12],[x,h+1.49,.12],.46,dark);
    rod([x,h+1.84,.12],[x,h+2.32,.12],.10,dark);
    rod([x,h+2.31,.12],[sign*.57,h+2.47,.12],.045,silver);
    box(sign*1.32,h+1.23,1,.05,1.73,1.11,dark);
    for(let i=0;i<5;i++) box(sign*1.36,h+1.46,1.02+i*.12,.04,.74,.065,metal);
    rod([sign*1.38,h+.16,1.66],[sign*1.38,h+2.14,.42],.048,silver);
    box(sign*1.08,h+1.15,1.84,.43,1.94,.08,black);
    box(sign*.5,h+1.38,1.85,.88,1.26,.085,metal);
    box(sign*.5,h+.39,1.85,.88,.53,.085,dark);
    box(sign*1.11,h+1.81,1.89,.23,.33,.06,silver);
    for(const y of [.2,.7,1.47]) box(sign*1.1,h+y,1.897,.27,.078,.04,metal);
    box(sign*.50,h+1.61,-1.79,.65,.49,.18,black);
    rod([sign*.81,h+2,.96],[sign*.81,h+3.03,.96],.026,metal);
    rod([sign*.81,h+2.98,.96],[sign*1.3,h+3.28,.96],.021,white);
    rod([sign*.81,h+2.98,.96],[sign*.33,h+3.28,.96],.021,white);
  }
  if(detailed) {
    // Layered insulation panels, tie strips, deck and equipment bay.
    for(const dy of [-1.76,-.32,-.05])
      add(new CylinderGeometry(radius+.02,radius+.02,.09,8).rotateY(Math.PI/8),0,h+dy,0,black);
    for(let i=0;i<8;i++) {
      const yaw=i*Math.PI/4, x=Math.sin(yaw),z=Math.cos(yaw);
      box(x*1.97,h-1,z*1.97,1.55,1.26,.07,i%2?gold:amber,yaw,1);
      for(const u of [-.72,.72])
        box(x*2.02+z*u,h-.96,z*2.02-x*u,.055,1.39,.04,dark,yaw);
      box(x*2.03,h-.49,z*2.03,1.45,.055,.04,black,yaw);
      if(i%2) box(x*2.04,h-.87,z*2.04,.94,.46,.05,black,yaw);
      else box(x*2.02,h-.92,z*2.02,.52,1.18,.14,gold,yaw,1);
    }
    box(0,h+2.16,1.17,2.61,.08,1.31,dark);
    box(0,h+2.23,1.27,1.20,.09,.75,metal);
    for(let i=0;i<5;i++) box(0,h+2.29,1.02+i*.12,1.06,.04,.058,dark);
    box(0,h+2.12,1.84,2.63,.085,.11,black);
    for(let i=0;i<6;i++) box(-.49,h+1.11+i*.106,1.901,.65,.046,.03,dark);
    box(.48,h+1.50,1.905,.64,.78,.03,dark);
    for(let i=0;i<4;i++) box(.48,h+1.23+i*.18,1.93,.53,.105,.04,metal);
    for(const x of [-.8,-.25,.25,.8])
      rod([x,h+.4,1.88],[x,h+.4,1.95],.077,silver);
    rod([-.91,h+.69,1.92],[.91,h+.69,1.92],.035,white);
    rod([0,h+2.63,-.12],[0,h+2.94,-.12],.51,silver);
    rod([0,h+2.94,-.12],[0,h+3,-.12],.44,black);
    rod([.62,top-.38,.5],[.35,top-.08,.5],.025,white);
    rod([-.58,h+2.35,.35],[-1.28,h+2.78,.76],.045,black);
    rod([-1.28,h+2.78,.76],[-1.43,h+2.88,.85],.17,white,.49);
    for(const y of [.04,.15,.25])
      rod([0,skirt+y,0],[0,skirt+y+.035,0],.67-.32*y,silver);
  }
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const r=gearRadius;
    const foot=[r*x,.12,r*z], mount=[1.62*x,h-.18,1.62*z];
    if(x===damage?.side) {
      // The impact cut uses a separate mesh. Keep the struts attached at
      // the deck and hinge the outer section back around a buckled knee.
      const knee=damage.crash?[2.1*x,1.02,.16]:[3.18*x,.94,0];
      const end=damage.crash?[1.6*x,.14,1.1]:[4.8*x,1.42,0];
      rod(mount,knee,.16,gold);
      rod(knee,end,.115,gold);
      for(const sign of [-1,1]) {
        rod([1.7*x,1.5,sign],knee,.065,silver);
        rod([1.7*x,1.5,sign],mount,.049,dark);
      }
      add(new SphereGeometry(.21,10,8),...knee,dark);
      add(new CylinderGeometry(.24,padRadius,.16,12).rotateZ(x*.27),
        end[0],end[1]-.06,end[2],gold,1);
      continue;
    }
    add(new CylinderGeometry(.24,padRadius,.16,12),r*x,.08,r*z,gold,1);
    rod(mount,foot,.098,gold);
    const along=t=>mount.map((v,i)=>v+(foot[i]-v)*t);
    const knee=detailed?along(.72):[3.56*x,.94,3.56*z];
    for(const sign of [-1,1]) {
      const a=[1.7*x+sign*z,1.5,1.7*z-sign*x];
      rod(a,knee,.064,silver);
      if(detailed) {
        rod(a,mount,.049,dark);
        rod(a,[2.45*x,h-.35,2.45*z],.045,metal);
      }
    }
    if(!detailed) continue;
    rod(along(.18),along(.76),.16,gold);
    for(const t of [.21,.59,.74,.89]) rod(along(t),along(t+.045),.17,black);
    rod(along(.81),along(.9),.116,silver);
    rod(foot,[r*x,.23,r*z],.185,dark);
    if(z===-1) {
      const rail=(t,u)=>[u,along(t)[1],along(t)[2]-.21];
      for(const u of [-.31,.31]) rod(rail(.14,u),rail(.82,u),.035,metal);
      for(let i=0;i<9;i++) {
        const t=.17+i*.077;
        rod(rail(t,-.31),rail(t,.31),.032,metal);
      }
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
  if(detailed) {
    geo.setAttribute('finish',new Float32BufferAttribute(finish,4));
    geo.computeVertexNormals();
  }
  return geo;
}
