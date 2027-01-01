// Local east, up, south. SI and radians except at the input/display boundary.
// See SOURCES.md for reconstruction, engine envelope and reserve definitions.
export const ft = .3048, deg = Math.PI/180, hz = 60;
const lb = .45359237, design = 10500*lb*9.80665;
export const gravity = 1.62, exhaust = 305*9.80665;
export const minimum = .1*design, maximum = .6*design;
const landed = 16153.2*lb, residual = 770*lb;
const hoverFlow = landed*gravity/exhaust;
export const trapped = residual-50*hoverFlow, reserve = 20*hoverFlow;
const inert = landed-residual;
export const mass = s => inert+s.prop;
const hoverUntil = (s,remaining) => Math.max(0,exhaust/gravity*Math.log(mass(s)/(inert+trapped+remaining)));
export const seconds = s => hoverUntil(s,reserve);
export const usableSeconds = s => hoverUntil(s,0);

export function takeover(ground) {
  const x = 2700*ft, z = 400*ft;
  const s = {tick:0,x,z,y:ground(x,z)+410*ft,vx:-50*ft,vy:-10*ft,vz:-2*ft,
    pitch:-6*deg,roll:.4*deg,down:10*ft,
    prop:residual+landed*Math.expm1((138*gravity*1.01+3)/exhaust)};
  s.thrust = demand(s);
  return s;
}

// Positive pitch leans forward (west), positive roll leans right (north).
export function axis({pitch,roll}) {
  return [-Math.sin(pitch)*Math.cos(roll),Math.cos(pitch)*Math.cos(roll),-Math.sin(roll)];
}
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
function demand(s,up=axis(s)[1]) {
  const acceleration = gravity+(-s.down-s.vy)/2;
  // Solve T * up = (mass - half a tick of flow) * acceleration.
  if (acceleration<=0) return minimum;
  return clamp(mass(s)*acceleration/(up+acceleration/(2*hz*exhaust)),minimum,maximum);
}

export function step(s,{pitch=0,roll=0,pulse=0}={}) {
  const dt = 1/hz;
  s.down += pulse*ft;
  for (const [field,input] of [['pitch',pitch],['roll',roll]]) {
    s[field] = clamp(s[field]+input*6*deg*dt,-45*deg,45*deg);
  }
  const [x,y,z] = axis(s);
  const fuel = Math.max(0,s.prop-trapped);
  s.thrust = Math.min(demand(s,y),fuel*exhaust/dt);
  const burn = s.thrust*dt/exhaust;
  const a = s.thrust/(mass(s)-burn/2);
  for (const [field,acc] of [['x',x*a],['y',y*a-gravity],['z',z*a]]) {
    const v = 'v'+field;
    s[field] += (s[v]+acc*dt/2)*dt;
    s[v] += acc*dt;
  }
  s.prop -= burn;
  s.tick++;
}

// Tick numbers refer to the state immediately before applying an input.
export function controls() {
  const held = new Map();
  let pulse = 0;
  const direction = k => k==='KeyQ' ? -1 : k==='KeyE' ? 1 : 0;
  return {
    change(tick,key,pressed) {
      if (!pressed) held.delete(key);
      else if (!held.has(key)) {
        held.set(key,tick);
        pulse += direction(key);
      }
    },
    read(tick) {
      const active = (a,b) => Number(held.has(a)||held.has(b));
      for (const [key,start] of held) {
        const age = tick-start;
        if (age>=24 && (age-24)%9===0) pulse += direction(key);
      }
      const result = {pitch:active('KeyW','ArrowUp')-active('KeyS','ArrowDown'),
        roll:active('KeyD','ArrowRight')-active('KeyA','ArrowLeft'),pulse};
      pulse = 0;
      return result;
    }
  };
}

export const endTick = 138*hz;
export const replay = [
  [0,'KeyW',true],[20,'KeyW',false],[30,'KeyA',true],[34,'KeyA',false],
  [960,'KeyQ',true],[1040,'KeyQ',false],
  [3000,'KeyS',true],[3060,'KeyS',false],
  [4800,'KeyW',true],[4900,'KeyW',false],
  [5700,'KeyQ',true],[5701,'KeyQ',false]
];

export function run(ground,events=[],limit=Infinity,assess=null) {
  const state = takeover(ground), keys = controls(), checkpoints = [];
  let cursor = 0, stopped = '';
  return {state,events,checkpoints,
    advance(ms) {
      const target = Math.min(limit,Math.floor(ms*hz/1000+1e-9));
      while (!stopped && state.tick<target) {
        while (cursor<events.length && events[cursor][0]===state.tick) keys.change(...events[cursor++]);
        const before=assess && {...state};
        step(state,keys.read(state.tick));
        const floor = ground(state.x,state.z);
        if(assess) {
          const result=assess(before,state,ground);
          if(result) {
            state.result=result;
            stopped=result.grade;
          }
        } else if (!Number.isFinite(floor)) stopped = 'Outside detailed terrain';
        else if (state.y<=floor) stopped = 'Surface';
        else if (state.tick===limit) stopped = 'Replay complete';
        if (stopped || state.tick%(30*hz)===0) checkpoints.push({...state});
      }
      return stopped;
    }
  };
}

// Preserve the earlier safe flight for comparing recorded measurements.
export const offsetReplay=[...replay,[6000,'KeyA',true],[6060,'KeyA',false],
  [6060,'KeyD',true],[6120,'KeyD',false]];

// Separate demonstration aimed at the mapped LM. Apply ordinary key edges
// at 60 Hz. The final counter-tilt cancels drift before the last 9 ft.
export const landingReplay=[
  [0,'KeyW',true],[20,'KeyW',false],[30,'KeyA',true],[34,'KeyA',false],
  [90,'KeyD',true],[106,'KeyD',false],
  [960,'KeyQ',true],[1040,'KeyQ',false],
  [1470,'KeyA',true],[1486,'KeyA',false],
  [3187,'KeyA',true],[3193,'KeyS',true],[3203,'KeyA',false],[3253,'KeyS',false],
  [4889,'KeyW',true],[4989,'KeyW',false],[4996,'KeyD',true],[5012,'KeyD',false],
  [5700,'KeyQ',true],[5701,'KeyQ',false],
  [7294,'KeyA',true],[7324,'KeyA',false],[7331,'KeyS',true],[7401,'KeyS',false],
  [7534,'KeyD',true],[7564,'KeyD',false],[7575,'KeyW',true],[7645,'KeyW',false]
];
