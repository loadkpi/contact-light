import {ft,hz} from './flight.js';

export const onset=100*ft, decay=2.4;
export function plume(s,ground,after=0) {
  const height=Math.max(0,s.y-ground(s.x,s.z));
  const strength=Math.min(1.35,(s.incomingThrust??s.thrust)/12800);
  if(!(height<onset && strength>0 && after<decay)) return null;
  const proximity=1-height/onset;
  const density=Math.min(1,strength*(.32*proximity**2+.73*proximity**8));
  return {density:density*(1-after/decay)**2,time:(s.elapsed??s.tick/hz)+after,
    x:s.x,z:s.z,vx:s.vx,vz:s.vz};
}

// Display response only. Let fine detail fade before the final few feet.
export function sheetOpacity(density) {
  return 1-(1-density)**6;
}

// Surface-space approximation of a thin sheet. The same modulation covers
// the soil and small chips. Tall hazards protrude above the sheet.
export const sheetShader=`
  uniform vec4 jet;
  uniform vec2 dust;
  vec3 sheet(vec3 base,vec3 p,float shade) {
    if(dust.x<=0.) return base;
    vec2 d=p.xz-jet.xy;
    float r=length(d);
    if(r>=68.) return base;
    // The source was behind the moving vehicle when this material left it.
    d+=jet.zw*min(.75,r/24.);
    r=max(.02,length(d));
    float theta=atan(d.y,d.x)/6.2831853;
    float t=dust.y;
    // Repeat across the angle seam. Angular frequencies are integral.
    float broad=textureLod(grain,vec2(theta,(r-16.*t)/300.)+vec2(.13,t*.004),3.).r;
    float streak=textureLod(grain,vec2(theta,(r-23.*t)/1400.),2.).r;
    float fine=textureLod(grain,vec2(2.*theta+.003*broad,(r-31.*t)/640.),0.).r;
    float flow=clamp(.49+6.*(broad-.5)+2.4*(streak-.5)+.23*(fine-.5),0.,1.);
    float spread=(1.-smoothstep(30.,68.,r))*smoothstep(.35,2.4,r);
    float alpha=spread*dust.x*(.925+.075*flow);
    float light=(.49+.14*flow)*(1.-.56*shade);
    return mix(base,vec3(1.,.988,.97)*light,alpha);
  }`;
