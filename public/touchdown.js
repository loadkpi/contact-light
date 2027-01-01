import {Vector3} from './vendor/three/r180/three.module.js';
import {axis,deg,ft,hz,seconds,trapped,gravity,minimum,mass} from './flight.js';

export const radius=167.57*ft/12, padRadius=1.5*ft;
const leg=[[1,0],[0,1],[-1,0],[0,-1]]; // forward, right, aft, left
function ring(r,y=0) {
  return Array.from({length:8},(_,i)=>[r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),y]);
}
const samples=[[0,0,0],...ring(padRadius)];
const gear=leg.flatMap(([f,r])=>samples.map(([a,b])=>[f*radius+a,r*radius+b,0]));
const structure=[[0,0,19*ft/12],...ring(.65,19*ft/12),...ring(1.95,1.35)];
export function points(s) {
  const forward=new Vector3(-Math.cos(s.pitch),-Math.sin(s.pitch),0);
  const up=new Vector3(...axis(s));
  const right=new Vector3().crossVectors(forward,up);
  return [...gear,...structure].map(([f,r,h])=>new Vector3(s.x,s.y,s.z)
    .addScaledVector(forward,f).addScaledVector(right,r).addScaledVector(up,h));
}

// Game boundary in metres above the same terrain point as the clearance dial.
const ceiling=2000*ft;
export function warning(s,ground,clearance=s.y-ground(s.x,s.z)) {
  // At high climb rates, allow time to reverse the command and coast to a
  // stop under lunar gravity with the engine still at minimum throttle.
  const up=Math.max(0,s.vy,-s.down);
  const margin=Math.max(200*ft,7*up+up*up/(2*(gravity-minimum/mass(s))));
  if(clearance>=ceiling-margin) return 'ALTITUDE';
  for(const k of ['x','z']) {
    const v=s['v'+k];
    // Give fast outward motion a braking-distance margin too.
    const d=Math.sign(v)*(40+Math.max(Math.abs(v)*15,
      Math.abs(v)*4.5+v*v/(2*gravity*Math.tan(15*deg))));
    if(d && !Number.isFinite(ground(s.x+(k==='x'?d:0),s.z+(k==='z'?d:0))))
      return k==='x'?(v>0?'EAST':'WEST'):(v>0?'SOUTH':'NORTH');
  }
  return '';
}

// Linear swept path for each sample. Ground is affine between triangle
// boundaries. Test the rock mesh independently, including side crossings.
export function crossing(p,q,ground) {
  const rock=ground.obstacles?.hit(p,q)??Infinity;
  let gap=p.y-(ground.obstacles??ground)(p.x,p.z),last=0;
  if(gap<=0) return 0;
  const point=new Vector3();
  for(const t of [...(ground.cuts?.(p,q)??[]),1]) {
    point.lerpVectors(p,q,t);
    const d=point.y-ground(point.x,point.z);
    if(d<=0) return Math.min(rock,last+(t-last)*gap/(gap-d));
    gap=d;
    last=t;
  }
  return rock;
}

export const zone={west:-45,east:40,north:-32,south:48};
// Game thresholds in ft/s and level-hover seconds to reserve at cutoff.
// Use the unrounded measurements. See SOURCES.md, feedback 085.
export const armstrong={vertical:1.7,horizontal:2.1,toReserve:50-20};
const topGrade='BETTER THAN ARMSTRONG';
export function successfulLanding(grade) {
  return grade==='SAFE LANDING' || grade===topGrade;
}
function remainingGoals(m) {
  const goals=[];
  if(!(m.x>=zone.west && m.x<=zone.east && m.z>=zone.north && m.z<=zone.south))
    goals.push('Land in the dashed zone');
  if(!(m.vertical<=armstrong.vertical)) goals.push(`Vertical ≤${armstrong.vertical} ft/s`);
  if(!(m.horizontal<=armstrong.horizontal)) goals.push(`Drift ≤${armstrong.horizontal} ft/s`);
  if(!(m.hover>armstrong.toReserve)) goals.push(`>${armstrong.toReserve} s to reserve`);
  return goals;
}
export function measures(s) {
  return {x:s.x,z:s.z,vertical:Math.abs(s.vy)/ft,horizontal:Math.hypot(s.vx,s.vz)/ft,
    tilt:Math.acos(Math.min(1,axis(s)[1]))/deg,usable:s.prop-trapped,hover:seconds(s)};
}
const advice={
  vertical:['Hard vertical impact','Tap Q earlier. Allow several seconds for DOWN to fall to 4 ft/s or less.'],
  drift:['Excessive horizontal drift','Tilt against the velocity dot. Start levelling before it reaches centre.'],
  tilt:['Excessive tilt','Return both attitude readings toward zero before contact.'],
  slope:['Steep ground','Carry past the crater rim and descend over a broad, level patch.'],
  footing:['Uneven pad support','Avoid broken ground. Level the pad plane before touchdown.'],
  rock:['Boulder strike','Stay high until clear of the long rock shadows beyond West Crater.'],
  structure:['Underbody strike','Clear ridges and boulders before lowering the engine skirt.'],
  fuel:['Usable propellant exhausted','Begin the final descent sooner. Zero on the clock means reserve.'],
  outside:['Left the mapped terrain','Brake opposite your drift when the boundary warning appears.']
};
function worstBreach(limits) {
  let worst='',ratio=0;
  for(const [cause,value,limit,scale=limit] of limits) {
    if(value>limit+1e-9 && value/scale>ratio) {
      worst=cause;
      ratio=value/scale;
    }
  }
  return worst;
}
export function grade(m) {
  const {vertical:v,horizontal:h,tilt,slope,gap}=m;
  const envelope=Math.max(0,Math.min(4,4*(10-v)/3));
  // When the envelope closes, any drift still fails. Use its full 4 ft/s
  // scale for ranking so a trace of drift cannot mask a hard impact.
  const crash=m.outside?'outside':m.fuel?'fuel':m.rock?'rock':m.structure?'structure':
    worstBreach([['vertical',v,10],['drift',h,envelope,envelope || 4],
      ['tilt',tilt,12],['slope',slope,12],['footing',gap,1.8]]);
  // Only a steep descent can make less than half the normal drift limit
  // a crash. Coach the descent in that case, keeping the grade unchanged.
  const crashCause=crash==='drift' && h<2?'vertical':crash;
  const cause=crashCause || worstBreach([['vertical',v,4],['drift',h,3],
    ['tilt',tilt,6],['slope',slope,6],['footing',gap,.95]]);
  const [title,hint]=advice[cause]??['All four pads within support limits',''];
  const result={...m,cause,title,hint,grade:m.outside?'OUTSIDE LANDING AREA':crash?'CRASH':
    cause?'DAMAGED LANDING':'SAFE LANDING'};
  if(result.grade==='SAFE LANDING') {
    const goals=remainingGoals(m);
    if(goals.length) result.hint=`Still needed for ${topGrade} · ${goals.join(' · ')}`;
    else result.grade=topGrade;
  }
  return result;
}

function support(s,ground) {
  const world=points(s),floor=ground.obstacles??ground;
  const pads=leg.map((_,i)=>{
    const pad=world.slice(i*9,i*9+9),p=pad[0];
    return {x:p.x,z:p.z,height:ground(p.x,p.z),clearance:Math.min(...pad.map(a=>a.y-floor(a.x,a.z)))};
  });
  const gap=Math.max(...pads.map(p=>p.clearance))-Math.min(...pads.map(p=>p.clearance));
  // Use projected baselines. Pitch and roll shorten them and can skew
  // their horizontal projections away from a right angle.
  const baseline=(a,b)=>new Vector3(a.x-b.x,a.height-b.height,a.z-b.z);
  const normal=baseline(pads[0],pads[2]).cross(baseline(pads[1],pads[3]));
  const slope=Math.atan2(Math.hypot(normal.x,normal.z),Math.abs(normal.y))/deg;
  const rock=world.some(p=>floor(p.x,p.z)>ground(p.x,p.z)+.0001 && p.y-floor(p.x,p.z)<.001);
  return {pads,slope,gap,rock};
}

export function assess(before,s,ground) {
  // Margin covers the whole rotating footprint and the DTM seam.
  if(![[-6,-6],[6,6]].every(([x,z])=>Number.isFinite(ground(s.x+x,s.z+z))))
    return grade({...measures(s),outside:true});
  const clearance=s.y-ground(s.x,s.z);
  if(clearance>=ceiling) {
    return {...grade({...measures(s),outside:true}),
      title:'Reached the 2,000 ft clearance limit',
      hint:'Release Q and hold E earlier to slow the climb and start descending.'};
  }
  // Broad phase for the shipped relief.
  let t=Infinity,structure=false;
  if(Math.min(before.y-ground(before.x,before.z),clearance)<20) {
    const from=points(before),to=points(s);
    for(let i=0;i<from.length;i++) {
      const hit=crossing(from[i],to[i],ground);
      if(hit<t) {t=hit;structure=i>=gear.length;}
    }
  }
  if(t<=1) {
    for(const k of ['x','y','z','vx','vy','vz','pitch','roll','prop'])
      s[k]=before[k]+t*(s[k]-before[k]);
    s.elapsed=(before.tick+t)/hz;
    s.contact=!structure;
    s.incomingThrust=s.thrust;
    s.thrust=0;
    return grade({...measures(s),...support(s,ground),structure,fuel:s.prop<=trapped});
  }
  if(s.prop<=trapped) {
    s.thrust=0;
    return grade({...measures(s),fuel:true});
  }
}
