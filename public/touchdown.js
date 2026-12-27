import {axis,deg,ft} from './flight.js';

// Preview rules only. Called once at the existing point crossing.
export function touchdown(s) {
  const up=axis(s)[1];
  const tilt=Math.acos(Math.min(1,up))/deg;
  const measures=[
    ['Vertical',Math.abs(s.vy),5*ft,'ft/s',ft],
    ['Drift',Math.hypot(s.vx,s.vz),4*ft,'ft/s',ft],
    ['Tilt',tilt,8,'°',1]
  ];
  const passed=measures.every(([,value,limit])=>value<=limit+1e-10);
  const rows=measures.map(([label,value,limit,unit,scale])=>{
    const over=value>limit+1e-10;
    const displayed=(value/scale).toFixed(2);
    const mark=over && Number(displayed)<=limit/scale ? '>' : '';
    return label.padEnd(9)+ (mark+displayed).padStart(7)+' / '+(limit/scale)+' '+unit.padEnd(4)+(over?' OVER':'     ');
  });
  return [passed?'LANDED':'CRASHED','Touchdown / preview limits',...rows,'SPACE OR R TO RETRY'].join('\n');
}
