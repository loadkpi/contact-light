import {axis,deg,ft,hz,gravity,exhaust,mass,takeover} from './flight.js';

export const duration=47;
// Clip second, descent ft/s, aft pitch degrees. See SOURCES.md for
// observed anchors vs interpolation. Ease into the exact P66 thrust.
const profile=[[0,47,31],[6,42,28],[25,26,20],[30,23,18],
  [38,19,15],[44,15,12],[47,10,6]];
function guidance(t) {
  const i=profile.findIndex(p=>p[0]>=t);
  const a=profile[Math.max(0,i-1)], b=profile[i];
  const span=b[0]-a[0] || 1, u=(t-a[0])/span;
  const blend=i===profile.length-1?u*u*(3-2*u):u;
  return {vy:-(a[1]+blend*(b[1]-a[1]))*ft,
    pitch:-(a[2]+blend*(b[2]-a[2]))*deg,roll:(-.6+t/duration)*deg};
}

// Keep tick zero and all positive ticks in the original manual timebase.
// Integrate the prescribed vertical speed and thrust direction backwards.
export function approach(ground) {
  const end=duration*hz, path=[];
  path[end]=takeover(ground);
  for(let i=end-1;i>=0;i--) {
    const next=path[i+1], s=guidance(i/hz);
    const [x,y,z]=axis(s);
    const a=(gravity+(next.vy-s.vy)*hz)/y;
    s.thrust=mass(next)*a/(1-a/(2*hz*exhaust));
    s.prop=next.prop+s.thrust/(hz*exhaust);
    s.down=-s.vy;
    s.vx=next.vx-x*a/hz;
    s.vz=next.vz-z*a/hz;
    for(const k of ['x','y','z']) s[k]=next[k]-(s['v'+k]+next['v'+k])/(2*hz);
    s.tick=i-end;
    path[i]=s;
  }
  return tick=>path[end+tick];
}

export function guidanceText(t) {
  if(t<8) return 'The intended site beyond West Crater is strewn with boulders. Fly past them.';
  if(t<15) return 'W S pitch · A D roll　 Tilt to accelerate. Release to hold that angle.';
  if(t<23) return 'Left dot shows drift · Right ball shows tilt　 Level flight keeps your drift.';
  if(t<31) return 'Tilt against drift to brake　 S slows forward motion. Watch FWD fall.';
  if(t<38) return 'Start levelling with W before FWD reaches zero. Watch AFT return to zero.';
  if(t<44) return 'Attitude hold　 Q E change Cmd by 1 ft/s · Vertical shows actual speed.';
  return 'Stand by for P66　 Clear West and the boulder field beyond it.';
}
