import {deg,ft,hz} from './flight.js';
import {zone} from './touchdown.js';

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

function map(m) {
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
  <div class="legend">○ Apollo 11　┄ Clear area　<b>${p.inside?'◇ Your position':'Your position outside crop'}</b></div>
  <p>From Eagle　${offset(m.x,m.z)}</p>
  <small>2011 LROC HIB · NASA / GSFC / ASU · Markings over original image</small>`;
}

// Static sequence remains readable without motion. The thrust vector rotates
// with attitude. The length of the horizontal arrow represents speed.
function lesson() {
  return '<div class="lesson">'+[['W · Tilt',18,30],['Release · Hold',18,61],
    ['S · Brake',-18,40],['W · Level early',0,5]].map(([label,angle,v],i)=>
    `<div style="animation-delay:${i}s"><svg viewBox="0 0 140 76" stroke-width="3" fill="none">
      <path transform="rotate(${angle} 44 47)" d="M44 48V8l-6 10m6-10 6 10M29 49h30l-5-14H34Z" stroke="#eee"/>
      <path d="M44 64h${v}l-5 -4m5 4-5 4" stroke="#ffc376"/></svg>${label}</div>`).join('')+
    '<span>White · thrust<br>Amber · velocity<br>Level holds drift</span></div>';
}

export function report(s,teach) {
  const m=s.result, impact=!!m.pads;
  const row=(label,you,apollo)=>`<tr><th>${label}</th><td>${you}</td><td>${apollo}</td></tr>`;
  const angle=a=>fixed(Math.abs(a)/deg)+'°';
  return `<div class="kicker">EAGLE　 /　 P66　 + ${(s.elapsed??s.tick/hz).toFixed(2)} s　 /　
    ${s.contact?'<span>● PAD CONTACT</span>　 AUTO CUTOFF':m.fuel?'ENGINE OUT':'FLIGHT ENDED'}</div>
    <h1>${m.grade}</h1>
    <h3>${m.title}</h3><p>${m.hint}</p>
    <div class="columns"><div>
    <table><thead><tr><th>${impact?'Impact':'In flight'}</th><th>Your flight</th><th>Apollo 11 ≈</th></tr></thead><tbody>
    ${row('Vertical',speed(m.vertical),speed(1.7))}
    ${row('Horizontal',speed(m.horizontal),speed(2.1))}
    ${row('P66 time',fixed(s.elapsed??s.tick/hz)+' s','137.9 s')}
    ${row('DPS total',mass(s.prop),mass(770*.45359237))}
    ${row('Burnable ≈',mass(m.usable),'Unverified')}
    ${row('To reserve ≈',fixed(m.hover)+' s','≈ 30 s¹')}
    </tbody></table>
    <p>Pitch ${angle(s.pitch)} ${Math.abs(s.pitch)<.0008?'':s.pitch>0?'FWD':'AFT'}　 Roll ${angle(s.roll)} ${Math.abs(s.roll)<.0008?'':s.roll>0?'R':'L'}　 Tilt ${fixed(m.tilt)}°</p>
    <p>Drift　${speed(Math.abs(s.vx)/ft)} ${s.vx>0?'aft':'fwd'}<br>　　　${speed(Math.abs(s.vz)/ft)} ${s.vz>0?'left':'right'}</p>
    ${m.pads?`<p>Slope ${fixed(m.slope)}°　 Pad gap ${distance(m.gap)}</p>`:''}
    <small>NASA mission report · Pad speeds, cutoff inventory. ¹ Postflight depletion estimate less 20 s. Your clock assumes level hover. Fuel scoring unavailable.</small>
    </div><div>${map(m)}</div></div>
    ${teach?lesson():''}
    <strong>SPACE　 RETRY FROM TAKEOVER</strong>`;
}
