import {Vector3} from './vendor/three/r180/three.module.js';
import {deg,ft} from './flight.js';

// The result map places the historical descent stage at local (0,0).
// Heading stays west, so decreasing X is forward and decreasing Z is right.
export function bearing({x,z}) {
  const feet=Math.round(Math.hypot(x,z)/ft);
  const angle=feet?Math.atan2(z,x)/deg:0;
  const degrees=Math.round(Math.abs(angle));
  const direction=!feet?'ON SITE':!degrees?'AHEAD':degrees===180?'AFT':
    degrees+'° '+(angle>0?'RIGHT':'LEFT');
  return {angle,text:feet+' FT · '+direction};
}

// Work in fractions of the canvas around its centre. Intersect the ray
// to the target with the usable opening, including its sloping sides.
// Keep the signed depth until after clipping to avoid mirroring aft points.
export function projectSite(camera,point,chase,wide) {
  const p=point.clone().applyMatrix4(camera.matrixWorldInverse);
  const m=camera.projectionMatrix.elements;
  const x=p.x*m[0]/2,y=-p.y*m[5]/2;
  const slope=chase ? 0 : wide ? .09 : .461;
  const width=chase ? .48 : wide ? .464 : .446;
  const top=chase ? .08 : wide ? .1 : .15;
  const bottom=chase ? .95 : wide ? .92 : .89;
  let clip=Math.max((Math.abs(x)+slope*y)/(width-slope*.5),
    -y/(.5-top),y/(bottom-.5));
  // Keep the pointer clear of the range readout and contact light.
  if(chase || wide) {
    clip=Math.max(clip,Math.min(-x/.27,y/.37),Math.min(x/.37,-y/.39));
  } else if(x<0 && y>=x*.18) {
    // At the left dial the range panel reaches into the triangular margin.
    clip=Math.max(clip,-x/.254);
  }
  const depth=Math.max(clip,-p.z);
  if(depth<1e-8) return {u:.5,v:bottom,edge:true,angle:90};
  const u=.5+x/depth,v=.5+y/depth;
  const edge=-p.z<=clip;
  return {u,v,edge,angle:Math.atan2(y,x*camera.aspect)/deg};
}

export function marker(ground,doc=document) {
  const site=new Vector3(0,ground(0,0),0);
  const beacon=doc.getElementById('beacon'),nav=doc.getElementById('siteNav');
  const needle=doc.getElementById('siteNeedle'),range=doc.getElementById('siteRange');
  return (enabled,s,camera,w,h,chase,wide)=>{
    const hidden=!enabled;
    if(beacon.hidden!==hidden) beacon.hidden=nav.hidden=hidden;
    if(!enabled) return;
    const {angle,text}=bearing(s);
    if(range.textContent!==text) range.textContent=text;
    needle.setAttribute('transform','rotate('+angle+')');
    const target=projectSite(camera,site,chase,wide);
    beacon.setAttribute('data-edge',target.edge);
    beacon.setAttribute('style',`transform:translate(${w*target.u}px,${h*target.v}px) rotate(${target.edge?target.angle:0}deg)`);
  };
}
