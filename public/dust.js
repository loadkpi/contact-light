import {axis,ft,hz} from './flight.js';

export const onset=100*ft, cutoff=.5, decay=3.9;
export function plume(s,ground,after=0) {
  const height=Math.max(0,s.y-ground(s.x,s.z));
  const strength=Math.min(1.35,(s.incomingThrust??s.thrust)/12800);
  if(!(height<onset && strength>0 && after<decay)) return null;
  const proximity=1-height/onset;
  const density=Math.min(1,strength*(.32*proximity**2+.73*proximity**8));
  // Intersect the exhaust axis with a horizontal plane at local ground.
  const [ax,up,az]=axis(s);
  // The powered sheet collapses rapidly. A much fainter moving layer
  // survives it. Fade that layer in display space, outside sheetOpacity.
  const tail=Math.max(0,after-cutoff)/(decay-cutoff);
  const residual=.26*sheetOpacity(density)*Math.min(1,after/.3)*(1-tail**1.5);
  return {density:density*Math.max(0,1-after/cutoff)**4,residual,after,
    time:(s.elapsed??s.tick/hz)+after,
    x:s.x-height*ax/up,z:s.z-height*az/up,vx:s.vx,vz:s.vz};
}

// Display response only. Let fine detail fade before the final few feet.
export function sheetOpacity(density) {
  return 1-(1-density)**6;
}

// Surface-space approximation of a thin sheet. The same modulation covers
// the soil and small chips. Tall hazards protrude above the sheet.
export const sheetShader=`
  uniform vec4 jet;
  // Main opacity, simulation time, residual opacity, seconds after cutoff.
  uniform vec4 dust;
  vec3 remnants(vec3 base,vec2 d,float r,float shadow) {
    // Trace patch coordinates back along the radial velocity. Clear the
    // centre from the inside out without spawning more dust at the skirt.
    float source=r-5.*dust.w;
    if(source<=0.) return base;
    vec2 q=d*(source/r);
    float haze=textureLod(grain,q/260.,0.).r;
    float wisps=textureLod(grain,q/910.,0.).r;
    float patchiness=smoothstep(.43,.64,.68*wisps+.32*haze);
    float weight=smoothstep(0.,6.,source)*(1.-smoothstep(18.,42.,source));
    float alpha=dust.z*patchiness*weight;
    return mix(base,vec3(.73,.71,.67)*(1.-.24*shadow),alpha);
  }
  vec3 sheet(vec3 base,vec3 p,vec2 shade) {
    if(dust.x+dust.z<=0.) return base;
    vec2 d=p.xz-jet.xy;
    float r=length(d);
    if(r>=68.) return base;
    // The source was behind the moving vehicle when this material left it.
    d+=jet.zw*min(.75,r/24.);
    r=max(.02,length(d));
    if(dust.z>0.) base=remnants(base,d,r,shade.y);
    if(dust.x<=0.) return base;
    // Warp two outward moving fronts with a slow, ground-space field.
    // Sample across each front in a different direction, avoiding angular
    // spokes and a persistent seam. Mip 1 of the soil grain is 256².
    float t=dust.y;
    float warp=textureLod(grain,(.28*d+vec2(.43,-.35)*t)/256.,1.).r-.5;
    float front=r+20.*warp;
    vec2 band=vec2((front-12.*t)*.14,dot(d,vec2(.32,.23))+warp);
    vec2 ripple=vec2(dot(d,vec2(-.41,.63))-warp,(front-16.*t)*.28);
    float broad=textureLod(grain,band/256.,1.).r-.5;
    float fine=textureLod(grain,ripple/512.,0.).r-.5;
    float flow=smoothstep(-.19,.095,broad+.38*fine+.63*warp);
    float centre=smoothstep(0.,6.,front);
    float spread=(1.-smoothstep(30.,68.,r))*(.72+.28*centre);
    float alpha=spread*dust.x*(.30+.70*flow);
    // Thick bands soften and lighten the shadow. Gaps reveal crisp soil.
    float dim=mix(.56*shade.x,.40*shade.y,smoothstep(.15,.95,alpha));
    float light=(.52+.064*flow+.21*broad+.07*fine)*(1.-dim);
    return mix(base,vec3(1.,.988,.97)*light,alpha);
  }`;
