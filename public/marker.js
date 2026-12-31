import {Mesh,PlaneGeometry,ShaderMaterial,Vector3} from './vendor/three/r180/three.module.js';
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

// The chase beam is a screen-sized billboard at the site's actual depth.
// Split at the ring centre so its lower half can lie on the soil instead
// of sinking into it. Depth testing clips against the same hull and gear
// that draw Eagle, including the open spaces between struts.
function chaseBeam(site) {
  // Match the cockpit SVG viewBox, with positive Y pointing up.
  const shape=new PlaneGeometry(80,80,1,2);
  const position=shape.attributes.position;
  for(let i=0;i<position.count;i++) {
    const y=position.getY(i);
    if(y) position.setY(i,y>0?68:-12);
  }
  const beam=new Mesh(shape,new ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,
    uniforms:{unit:{value:0}},
    vertexShader:`
      uniform float unit;
      varying vec2 p;
      void main(){
        p=position.xy;
        vec4 eye=modelViewMatrix[3];
        vec2 shift=p*unit*(-eye.z);
        eye.xy+=shift;
        gl_Position=projectionMatrix*eye;
        // Intersect the lower vertices' sight lines with the horizontal
        // plane at the site. Keep clip w fixed for undistorted artwork.
        float height=cameraPosition.y-modelMatrix[3].y;
        if(shift.y<0. && height>0.)
          gl_Position.z-=projectionMatrix[3].z*shift.y*viewMatrix[1].y/height;
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 q=abs(p);
        vec2 radii=vec2(19.,6.);
        vec2 ellipse=p/radii;
        float ring=abs(length(ellipse)-1.)*length(ellipse)/max(.001,length(ellipse/radii));
        float diamond=abs(q.x+abs(p.y-55.)-7.)*.7071;
        float shaft=max(q.x,max(-p.y,p.y-46.));
        float d=min(min(ring,diamond),min(shaft,length(p)-2.));
        float aa=max(.5,fwidth(d)*.5);
        float ink=1.-smoothstep(1.2-aa,1.2+aa,d);
        float glow=1.-smoothstep(1.,5.,d);
        gl_FragColor=vec4(mix(vec3(0.,.12,.13),vec3(.525,1.,1.),ink),max(ink,glow*.9));
      }`
  }));
  beam.name='Armstrong marker';
  beam.position.copy(site);
  beam.frustumCulled=false; // projectSite already checks the usable aperture
  return beam;
}

export function marker(ground,scene,doc=document) {
  let beam;
  const site=new Vector3(0,ground(0,0),0);
  const beacon=doc.getElementById('beacon'),nav=doc.getElementById('siteNav');
  const needle=doc.getElementById('siteNeedle'),range=doc.getElementById('siteRange');
  return (enabled,s,camera,w,h,chase,wide)=>{
    const target=enabled && projectSite(camera,site,chase,wide);
    const inScene=enabled && chase && !target.edge;
    const hidden=!enabled;
    if(nav.hidden!==hidden) nav.hidden=hidden;
    const hideOverlay=hidden || inScene;
    if(beacon.hidden!==hideOverlay) beacon.hidden=hideOverlay;
    if(beam) beam.visible=inScene;
    if(!enabled) return;
    const {angle,text}=bearing(s);
    if(range.textContent!==text) range.textContent=text;
    needle.setAttribute('transform','rotate('+angle+')');
    if(inScene) {
      if(!beam) {
        beam=chaseBeam(site);
        scene.add(beam);
      }
      // Same min(4.5vw,8vh) as the cockpit, with an 82vh chase canvas.
      const size=Math.min(.045*w,.08*h/.82);
      beam.material.uniforms.unit.value=2*size/(80*h*camera.projectionMatrix.elements[5]);
      return;
    }
    beacon.setAttribute('data-edge',target.edge);
    beacon.setAttribute('style',`transform:translate(${w*target.u}px,${h*target.v}px) rotate(${target.edge?target.angle:0}deg)`);
  };
}
