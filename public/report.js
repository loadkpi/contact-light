import {deg,ft,hz} from './flight.js';
import {zone,armstrong} from './touchdown.js';

// HIB edge coordinates, north up. Keep markers separate from image data.
export function pixel(x,z) {
  const pitch=.4*Math.cos(.67416*deg)/Math.cos(.6*deg);
  const u=639.899+x/pitch,v=640.025+z/.4;
  return {u,v,inside:u>=0 && u<2560 && v>=0 && v<1280};
}
const fixed=n=>n.toFixed(1);
const distance=m=>fixed(Math.abs(m)/ft)+' ft / '+fixed(Math.abs(m))+' m';
const offset=(x,z)=>distance(x)+(x<0?' W':' E')+'　'+distance(z)+(z<0?' N':' S');
const speed=v=>v.toFixed(2)+' ft/s / '+(v*ft).toFixed(2)+' m/s';
const mass=kg=>fixed(kg/.45359237)+' lb / '+fixed(kg)+' kg';

function map(m,replay) {
  const p=pixel(m.x,m.z),lm=pixel(0,0);
  const a=pixel(zone.west,zone.north),b=pixel(zone.east,zone.south);
  return `<div class="plate">
    <img src="./assets/result.png" alt="Unretouched 2011 LROC orbital photograph">
    <svg viewBox="0 0 2560 1280" fill="none" stroke-width="6" aria-label="Landing positions and comparison area">
      <rect x="${a.u}" y="${a.v}" width="${b.u-a.u}" height="${b.v-a.v}" stroke="#fff" stroke-dasharray="16 14"/>
      <circle cx="${lm.u}" cy="${lm.v}" r="50" stroke="white"/>
      ${p.inside?`<path transform="translate(${p.u} ${p.v})" stroke="#ffb24c" stroke-width="10" d="M0 -34L34 0L0 34L-34 0Z"/>`:''}
      <path d="M100 1170v30h250v-30M2420 202V84l-29 54m29-54 29 54" stroke="white"/>
      <text x="225" y="1143">100 m</text><text x="2420" y="270">N</text>
      <text x="2015" y="948">WEST CRATER</text>
    </svg>
    <div class="detail" style="${p.u<620 && p.v<650?'left:45%':''}">EAGLE · 4×</div>
  </div>
  <div class="legend">○ Apollo 11　┄ Clear area　<b>${p.inside?'◇ ':''}${replay?'Replay':'Your'} position${p.inside?'':' outside crop'}</b></div>
  <p>From Eagle　${offset(m.x,m.z)}</p>
  <small>2011 LROC HIB · NASA / GSFC / ASU · Markings over original image</small>`;
}

// Use the dominant component of the impact, in the same axes as the gauges.
// The diagram is an example of one axis, not a reconstruction of the flight.
function correction(s) {
  const {cause,vertical,horizontal}=s.result;
  if(cause!=='drift' && cause!=='tilt') return;
  const tilt=cause==='tilt';
  const x=tilt?s.pitch:-s.vx, z=tilt?s.roll:-s.vz;
  const lateral=Math.abs(z)>Math.abs(x), reverse=(lateral?z:x)<0;
  const [direction,accelerate,brake,opposite]=lateral?
    (reverse?['LEFT','A','D','RIGHT']:['RIGHT','D','A','LEFT']):
    (reverse?['AFT','S','W','FWD']:['FWD','W','S','AFT']);
  const angle=(lateral?s.roll:s.pitch)/deg*(reverse?-1:1);
  let hint;
  if(tilt) hint=`Use ${brake} to unwind ${direction} tilt. Release at zero and check both pitch and roll before contact.`;
  else if(vertical>7 && horizontal<=3)
    hint='High descent speed left little room for drift. Use Q earlier to get DOWN to 4 ft/s or less.';
  else {
    const start=angle<-.05?
      `${opposite} tilt was already slowing ${direction} drift. ${vertical>4?'Use Q earlier to buy time. ':''}`:
      `Tilt ${opposite} with ${brake} to slow ${direction} drift. `;
    hint=start+`Start levelling with ${accelerate} before ${direction} reaches zero.`;
  }
  return {hint,direction,accelerate,brake,reverse};
}

function lesson({direction,accelerate,brake,reverse}) {
  const frames=[
    ['accelerate',accelerate,'Accelerate',0,1,0,.25],
    ['hold',null,'Hold tilt',1,1,.25,.75],
    ['brake',brake,'Brake',1,-1,.75,.25],
    ['level',accelerate,'Level early',-1,0,.25,0]
  ];
  return `<div class="lesson">
    <div><b>${direction} example ${reverse?'←':'→'}</b><br>White · thrust<br><span>Amber · velocity</span></div>
    ${frames.map(([phase,key,label,from,to,start,end],i)=>`
      <div class="stage ${phase}" style="--delay:${i*1.5}s;--from:${from*22}deg;--to:${to*22}deg;--start:${start};--end:${end}">
        <svg viewBox="-94 -58 188 92" fill="none" stroke-width="3" aria-hidden="true">
          <g transform="scale(${reverse?-1:1} 1)">
            <path d="M0 -55V0M-37 14H37" stroke="#828886" stroke-width="1.5" stroke-dasharray="4 4"/>
            <g class="craft" stroke="#fff9e9">
              <path d="M0 -9V-52l-6 10m6-10 6 10M-16 5h32l-5-14h-22ZM-12 5l-8 9h-5M12 5l8 9h5"/>
            </g>
            <path class="motion" d="M0 26H84l-9-6m9 6-9 6" stroke="#ffc376" vector-effect="non-scaling-stroke"/>
          </g>
        </svg>
        ${key?`<kbd>${key}</kbd>`:'Release ·'} ${label}
      </div>`).join('')}
    <div>Release at level.<br>Any drift left<br>will continue.</div>
  </div>`;
}

export function report(s,teach,replay=false) {
  const m=s.result, impact=!!m.pads, tip=correction(s);
  const row=(label,you,apollo)=>`<tr><th>${label}</th><td>${you}</td><td>${apollo}</td></tr>`;
  const angle=a=>fixed(Math.abs(a)/deg)+'°';
  return `<div class="kicker">${replay?'<span>REPLAY</span>　 /　 ':''}EAGLE　 /　 P66　 + ${(s.elapsed??s.tick/hz).toFixed(2)} s　 /　
    ${s.contact?'<span>● PAD CONTACT</span>　 AUTO CUTOFF':m.fuel?'ENGINE OUT':'FLIGHT ENDED'}</div>
    <h1>${m.grade}</h1>
    <h3>${m.title}</h3><p>${tip?.hint??m.hint}</p>
    <div class="columns"><div>
    <table><thead><tr><th>${impact?'Impact':'In flight'}</th><th>${replay?'Replay':'Your flight'}</th><th>Apollo 11 ≈</th></tr></thead><tbody>
    ${row('Vertical',speed(m.vertical),speed(armstrong.vertical))}
    ${row('Horizontal',speed(m.horizontal),speed(armstrong.horizontal))}
    ${row('P66 time',fixed(s.elapsed??s.tick/hz)+' s','137.9 s')}
    ${row('DPS total',mass(s.prop),mass(770*.45359237))}
    ${row('To reserve ≈',fixed(m.hover)+' s','≈ '+armstrong.toReserve+' s¹')}
    </tbody></table>
    <p>Pitch ${angle(s.pitch)} ${Math.abs(s.pitch)<.0008?'':s.pitch>0?'FWD':'AFT'}　 Roll ${angle(s.roll)} ${Math.abs(s.roll)<.0008?'':s.roll>0?'R':'L'}　 Tilt ${fixed(m.tilt)}°</p>
    <p>Drift　${speed(Math.abs(s.vx)/ft)} ${s.vx>0?'aft':'fwd'}<br>　　　${speed(Math.abs(s.vz)/ft)} ${s.vz>0?'left':'right'}</p>
    ${m.pads?`<p>Slope ${fixed(m.slope)}°　 Pad gap ${distance(m.gap)}</p>`:''}
    <small>¹ Game rule · Safe in dashed zone, vertical ≤${armstrong.vertical} ft/s, drift ≤${armstrong.horizontal} ft/s and &gt;${armstrong.toReserve} s to reserve at level hover.
    NASA gives no speed tolerance. At cutoff, 50 s calculated to depletion (45 s indicated) − 20 s reserve = 30 s.
    Other NASA estimates at landing range from 43 s firing to 63.5 s hovering.</small>
    </div><div>${map(m,replay)}</div></div>
    ${teach && tip?lesson(tip):''}
    <footer>
      <strong>SPACE　 ${replay?'FLY':'RETRY'} FROM TAKEOVER</strong>
      ${m.grade==='CRASH'?'<a href="?replay=integrated">Watch a successful landing replay</a>':''}
    </footer>`;
}
