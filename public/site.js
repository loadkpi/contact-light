import {sheetOpacity,sheetShader} from './dust.js?v=f3ab31583a';
import {sky} from './sky.js?v=66da5894be';
import {landerShadow,shadowShader} from './shadow.js';
import {scatter} from './surface.js?v=00ee88f7b9';
import * as THREE from './vendor/three/r180/three.module.js';

// East, up, south. Vertex heights relative to a tangent plane at -1928 m.
export function relief(site, bytes, light) {
  const count = light.length;
  const heights = new DataView(bytes);
  const position = new Float32Array(count*3);
  const indices = new Uint32Array(count*6);
  let offset = 0, used = 0;
  if (bytes.byteLength !== count*2) throw Error('Incomplete elevation grid');
  function triangle(a,b,c) {
    indices[used++] = a;
    indices[used++] = b;
    indices[used++] = c;
  }
  const grids = site.levels.map(([left,top,right,bottom,step]) => {
    const stride = (right-left)/step+1, start = offset;
    for (let z=top; z<=bottom; z+=step) {
      let sum = 0;
      for (let x=left; x<=right; x+=step) {
        sum += heights.getInt16(offset*2,true);
        const east = site.origin[0]+site.scale[0]*x;
        const south = site.origin[1]+site.scale[1]*z;
        const y = site.base+sum/(step<64 ? 100 : 10)+1928;
        position[3*offset] = east;
        position[3*offset+1] = y-(east*east+south*south)/(2*site.radius);
        position[3*offset+2] = south;
        offset++;
      }
    }
    const at = (x,z) => start+(z-top)/step*stride+(x-left)/step;
    return {left,top,right,bottom,step,at,stride};
  });
  if (offset!==count) throw Error('Unexpected terrain size');
  const ranges = [];
  let coreSeam;
  grids.forEach(({left,top,right,bottom,step,at,stride},k) => {
    const outer = grids[k+1], hole = grids[k-1];
    const pad = outer ? step : 0;
    // Keep contiguous blocks in one index buffer. Shared normals and joins
    // are still computed across the entire mesh before any view culling.
    const span = 96*step;
    for (let row=top+pad; row<bottom-pad; row+=span) {
      for (let col=left+pad; col<right-pad; col+=span) {
        const first=used;
        // Traverse narrow strips within a draw so the GPU can reuse
        // transformed vertices from the preceding row.
        const end=Math.min(col+span,right-pad);
        for(let strip=col;strip<end;strip+=8*step) {
          for (let z=row; z<Math.min(row+span,bottom-pad); z+=step) {
            for (let x=strip; x<Math.min(strip+8*step,end); x+=step) {
              if (hole && x>=hole.left && x<hole.right && z>=hole.top && z<hole.bottom) continue;
              const i = at(x,z);
              triangle(i,i+stride,i+1);
              triangle(i+1,i+stride,i+stride+1);
            }
          }
        }
        if (used>first) {
          const cols=(end-col)/step, rows=Math.min(96,(bottom-pad-row)/step);
          // Leave irregular tiles around the inner levels at full detail.
          const rectangle=used-first===6*cols*rows ? {stride,cols,rows} : null;
          ranges.push([first,used-first,rectangle]);
        }
      }
    }
    if (!outer) return;
    // Join the inset ring to the coarser perimeter with shared indices.
    // Walk clockwise in map coordinates, advancing the nearer next sample.
    function join(x,z,dx,dz,length) {
      const coarse = t => outer.at(x+dx*t,z+dz*t);
      const fine = t => at(x+dx*t-dz*step,z+dz*t+dx*step);
      let i=step,j=0;
      while (i<length-step || j<length) {
        if (i<length-step && i+step/2<=j+outer.step/2) {
          triangle(coarse(j),fine(i),fine(i+step));
          i+=step;
        } else {
          triangle(coarse(j),fine(i),coarse(j+outer.step));
          j+=outer.step;
        }
      }
    }
    const seam=used;
    join(left,top,1,0,right-left);
    join(right,top,0,1,bottom-top);
    join(right,bottom,-1,0,right-left);
    join(left,bottom,0,-1,bottom-top);
    if(!k) coreSeam=[seam,used];
    ranges.push([seam,used-seam]);
  });
  const grid = new THREE.BufferGeometry();
  grid.setIndex(new THREE.BufferAttribute(indices.subarray(0,used),1));
  grid.setAttribute('position',new THREE.BufferAttribute(position,3));
  grid.setAttribute('visibility',new THREE.BufferAttribute(light,1,true));
  grid.computeVertexNormals();
  westLighting(grid,grids[0],sunVector(site.sun));
  grid.userData.ranges=ranges;
  grid.userData.coreSeam=coreSeam;
  return grid;
}

// At West's flanks, grazing incidence and occlusion reinforce small ridges
// into long dark fingers. Filter their combined light once on the 2 m grid.
// Leave the far wall, actual surface normals and height samples intact.
function westLighting(grid, core, sun) {
  const {normal,visibility}=grid.attributes;
  const patch=new Uint8Array(2*normal.count);
  const size=161, centre=80, step=core.step;
  const at=(i,j)=>core.at(550+(i-centre)*step,104+(j-centre)*step);
  const light=new Float32Array(size*size);
  const n=new THREE.Vector3();
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const k=at(i,j);
    const d=Math.max(0,n.fromBufferAttribute(normal,k).dot(sun));
    light[j*size+i]=visibility.getX(k)*d/(d+.18);
  }
  // Grayscale closing with a 20 m disk fills narrow projections of shade.
  const disk=[];
  for(let y=-10;y<=10;y++) for(let x=-10;x<=10;x++) {
    if(x*x+y*y<=100) disk.push(y*size+x);
  }
  function extrema(input,margin,op,initial) {
    const out=new Float32Array(input.length);
    for(let j=margin;j<size-margin;j++) for(let i=margin;i<size-margin;i++) {
      const k=j*size+i;
      let v=initial;
      for(const delta of disk) v=op(v,input[k+delta]);
      out[k]=v;
    }
    return out;
  }
  const closed=extrema(extrema(light,10,Math.max,0),20,Math.min,1);
  const fade=THREE.MathUtils.smoothstep;
  for(let j=25;j<size-25;j++) for(let i=25;i<size-25;i++) {
    const x=Math.abs(i-centre)*step, z=Math.abs(j-centre)*step;
    const weight=fade(z,26,48)*(1-fade(z,82,108))*(1-fade(x,58,98));
    if(!weight) continue;
    let total=0, sum=0;
    for(let y=-5;y<=5;y++) for(let dx=-5;dx<=5;dx++) {
      const w=Math.exp(-(dx*dx+y*y)/(2*1.6**2));
      sum+=w*closed[(j+y)*size+i+dx];
      total+=w;
    }
    const k=2*at(i,j);
    patch[k]=Math.round(255*sum/total);
    patch[k+1]=Math.round(255*weight);
  }
  grid.setAttribute('westLight',new THREE.BufferAttribute(patch,2,true));
}

export function sunVector([elevation,azimuth]) {
  const e=elevation*Math.PI/180, a=azimuth*Math.PI/180;
  return new THREE.Vector3(Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a));
}

export function soil() {
  let seed=19690720;
  const random = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const width=512, pixels=new Uint8Array(width*width);
  for (let i=0;i<pixels.length;i++) pixels[i]=65+random()*126;
  // Small chips with sunward highlights and attached lee shadows.
  for (let i=0;i<850;i++) {
    const x=Math.floor(random()*width), y=Math.floor(random()*width), r=1+3*random()**4;
    for (let v=-4;v<=4;v++) for (let u=-9;u<=4;u++) {
      const j=((y+v+width)%width)*width+(x+u+width)%width;
      if (u*u+v*v<r*r) pixels[j]=u>0?245:100;
      else if ((u+1.3*r)**2+v*v<r*r) pixels[j]=30;
    }
  }
  const t=new THREE.DataTexture(pixels,width,width,THREE.RedFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;
  t.magFilter=THREE.LinearFilter;
  t.minFilter=THREE.LinearMipmapLinearFilter;
  t.needsUpdate=true;
  return t;
}

export const vertexShader = `
  #ifdef WEST_ROCK
    attribute vec3 bed;
    varying vec3 soilBed;
  #else
    attribute float visibility;
    attribute vec2 westLight;
  #endif
  varying vec3 p, n;
  varying float lit;
  varying vec2 filtered;
  void main(){
    p=position; n=normal;
    #ifdef WEST_ROCK
      soilBed=bed;
      lit=1.;
      filtered=vec2(0.);
    #else
      lit=visibility; filtered=westLight;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
export const fragmentShader = `
  uniform sampler2D detail, region, grain;
  #ifdef LOCAL_SCATTER
    // Soften fine texture as it recedes during flight.
    const float groundBias=.35, grainBias=.65;
    uniform sampler2D stones,fieldShade;
    uniform bool chase;
    ${sheetShader}
  #else
    const float groundBias=0., grainBias=0.;
  #endif
  #ifdef LANDER_SHADOW
    ${shadowShader}
  #endif
  uniform vec3 sun;
  varying vec3 p, n;
  varying float lit;
  varying vec2 filtered;
  #ifdef WEST_ROCK
    varying vec3 soilBed;
    // Sample the same regolith at broader scales to break up highlights.
    // These world-space variations affect light only, never the silhouette.
    vec3 wear(vec3 q) {
      return vec3(texture2D(grain,q.zy).r,texture2D(grain,q.xz).r,
                  texture2D(grain,q.xy).r)-.5;
    }
  #endif
  float edge(vec2 uv) {
    vec2 d=min(uv,1.-uv);
    return smoothstep(.0,.08,min(d.x,d.y));
  }
  // Inverse of coordinates() in scripts/terrain.py. Evaluate in world space
  // so changes of mesh density never move the photo or its mip gradients.
  const vec2 reach=vec2(4608.,2688.);
  vec2 regionalUV(vec2 offset) {
    const vec2 inner=vec2(944.,672.), bend=vec2(1088.,704.);
    const vec2 limit=inner+(reach-inner)*bend/(reach-inner+bend);
    vec2 extra=max(abs(offset)-inner,0.);
    return .5+(offset-sign(offset)*extra*extra/(extra+bend))/(2.*limit);
  }
  float soilAt(vec3 q,vec3 w) {
    #ifdef LOCAL_SCATTER
      // The exterior sees the top surface from above, even at contact.
      // A single ground projection keeps the unmasked view affordable.
      #ifndef WEST_ROCK
        if(chase) return texture2D(grain,q.xz,grainBias).r-.5;
      #endif
    #endif
    return dot(w,vec3(texture2D(grain,q.zy,grainBias).r,texture2D(grain,q.xz,grainBias).r,
                      texture2D(grain,q.xy,grainBias).r))-.5;
  }
  void main(){
    vec2 uv=(p.xz+vec2(512.,409.6))/vec2(1638.4,819.2);
    vec2 offset=p.xz-vec2(1440.,112.);
    vec2 wide=regionalUV(offset);
    // Let the regional photo dissolve over the distant relief, with no
    // straight border across the view when looking back at the approach.
    vec2 radial=offset/reach;
    float coverage=1.-smoothstep(.30,1.,dot(radial,radial));
    float base=138./255.;
    float albedo=mix(base,texture2D(region,vec2(wide.x,1.-wide.y),groundBias).r,coverage);
    albedo=mix(albedo,texture2D(detail,vec2(uv.x,1.-uv.y),groundBias).r,edge(uv));
    vec3 normalDir=normalize(n);
    #ifdef WEST_ROCK
      vec3 rock=vec3(p.x+.57*p.y,p.y-.37*p.z,p.z+.59*p.x-.72*p.y);
      vec3 flakes=wear(rock/390.)+.65*wear(rock/124.)+.32*wear(rock/36.);
      vec3 slope=normalize(vec3(soilBed.x,1.,soilBed.y));
      float exposed=smoothstep(.04,.67,soilBed.z+.88*flakes.y);
      normalDir=normalize(normalDir+.72*flakes);
    #endif
    vec3 w=pow(abs(normalDir),vec3(4.));
    w/=dot(w,vec3(1.));
    // Reduce the orbital contrast at magnifications above source resolution.
    float nearField=1.-smoothstep(15.,125.,distance(cameraPosition,p));
    albedo=mix(albedo,base,.48*nearField);
    vec3 q=vec3(.8*p.x+.6*p.z,p.y,.8*p.z-.6*p.x);
    float grit=.38*soilAt(p/6.7,w)+.23*soilAt(p/1.53,w)
              +.25*soilAt(q/23.1,w)+.14*soilAt(p/64.7,w);
    #ifdef LOCAL_SCATTER
      // Keep distinct stones as drift cues while calming the noise between them.
      grit*=.68;
      float relief=texture2D(stones,p.xz/32.,groundBias).r-128./255.;
      #ifdef WEST_ROCK
        relief*=1.-smoothstep(.0,.22,soilBed.z);
        grit+=exposed*(.21*flakes.z-.017);
      #endif
      grit+=.82*relief*(1.-smoothstep(20.,75.,distance(cameraPosition,p)));
    #endif
    float incidence=max(0.,dot(normalDir,sun));
    float daylight=lit*incidence/(incidence+.18);
    daylight=mix(daylight,filtered.x,filtered.y);
    #ifdef LOCAL_SCATTER
      vec2 field=p.xz-vec2(310.,10.);
      field.y-=field.x*sun.z/sun.x;
      float shadow=.60*texture2D(fieldShade,field/160.).r;
      #ifdef WEST_ROCK
        // Blend light at the dusty foot rather than bending the rock
        // normal into the soil, which would add a bright rim.
        float groundLight=max(0.,dot(slope,sun));
        groundLight=groundLight/(groundLight+.18)*(1.-shadow);
        daylight=mix(groundLight,.22+.56*pow(incidence,.81),exposed);
      #else
        daylight*=1.-shadow;
      #endif
    #endif
    vec2 shade=vec2(0.);
    #ifdef LANDER_SHADOW
      shade=blocked(p,dust.x+dust.z);
      daylight*=1.-shade.x;
    #endif
    albedo=mix(albedo,base,.44*filtered.y);
    float value=(.48+.85*(albedo-base)+grit)*(.42+1.22*daylight);
    // Display-referred grey, with a soft shoulder and a small warm bias.
    value=min(value,.62)+.26*(1.-exp(-max(0.,value-.62)/.26));
    vec3 colour=vec3(1.,.981,.952)*value;
    #ifdef LOCAL_SCATTER
      // Keep local relief legible in the cockpit before the sheet veils it.
      colour=1.16*colour-.075;
      #ifdef WEST_ROCK
        colour=mix(sheet(colour,p,shade),colour,exposed);
      #else
        colour=sheet(colour,p,shade);
      #endif
    #endif
    gl_FragColor=vec4(colour,1.);
  }`;

export const views = {
  approach:[2100,550,100, 440,-20,90],
  west:[795,275,104, 550,-23,104],
  rim:[665,48,103, 540,-17,103],
  close:[122,34,-5, 72,-3,-5],
  soil:[14,6,0, 5,0,0]
};

export function siteCamera(aspect,name='west') {
  const camera = new THREE.PerspectiveCamera(35,aspect,name==='soil' ? .1 : 1,85000);
  const [x,y,z,...target]=views[name];
  camera.position.set(x,y,z);
  camera.lookAt(...target);
  camera.zoom=Math.max(1,aspect/1.85);
  camera.updateProjectionMatrix();
  return camera;
}

export async function unpack(response) {
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

// A second index for distant terrain in the wider, unmasked view. Reuse
// the original samples and normals. Keep every tile boundary vertex so
// adjacent tiles can independently switch without cracks or skirts.
function distantGrid(part,{stride,cols,rows}) {
  const first=part.index.array[part.drawRange.start], y=part.attributes.position;
  const indices=[];
  let error=0;
  function midpoint(i,d) {
    error=Math.max(error,Math.abs(y.getY(i)-(y.getY(i-d)+y.getY(i+d))*.5));
  }
  for(let strip=0;strip<cols;strip+=16) for(let j=0;j<rows;j+=2) {
    for(let i=strip;i<Math.min(cols,strip+16);i+=2) {
      const a=first+j*stride+i, b=a+2*stride, c=b+2, d=a+2;
      const m=a+stride+1;
      if(i && j && i+2<cols && j+2<rows) {
        indices.push(a,b,d,d,b,c);
        midpoint(m,stride-1);
      } else {
        // Split just the outside edges of the four-triangle fan.
        if(i===0) indices.push(a,a+stride,m,a+stride,b,m);
        else indices.push(a,b,m);
        if(j+2===rows) indices.push(b,b+1,m,b+1,c,m);
        else indices.push(b,c,m);
        if(i+2===cols) indices.push(c,d+stride,m,d+stride,d,m);
        else indices.push(c,d,m);
        if(j===0) indices.push(d,a+1,m,a+1,a,m);
        else indices.push(d,a,m);
      }
      if(i) midpoint(a+stride,stride);
      if(j) midpoint(a+1,1);
    }
  }
  const coarse=new THREE.BufferGeometry();
  coarse.attributes=part.attributes;
  coarse.setIndex(indices);
  coarse.boundingBox=part.boundingBox;
  coarse.boundingSphere=part.boundingSphere;
  return {full:part,coarse,range:Math.max(650,1000*error)};
}

export function blocks(grid,material,allowDistant=false) {
  const point=new THREE.Vector3();
  return grid.userData.ranges.map(([start,count,rect])=>{
    const part=new THREE.BufferGeometry();
    part.attributes=grid.attributes;
    part.setIndex(grid.index);
    part.setDrawRange(start,count);
    const box=new THREE.Box3();
    for(let i=start;i<start+count;i++)
      box.expandByPoint(point.fromBufferAttribute(grid.attributes.position,grid.index.array[i]));
    part.boundingBox=box;
    part.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    const tile=new THREE.Mesh(part,material);
    if(allowDistant && rect && !(rect.cols%2 || rect.rows%2))
      tile.userData.levels=distantGrid(part,rect);
    return tile;
  });
}

export async function renderSite(canvas,cockpit=false) {
  const params = new URLSearchParams(location.search);
  const mode = params.get("flight");
  const flying=cockpit || mode==="1" || mode==="replay";
  const context=canvas.getContext('webgl2',{antialias:!flying || (cockpit && params.get("aa")!=="0")});
  if (!context) throw Error('Enable WebGL 2 to see the landing site.');
  const renderer=new THREE.WebGLRenderer({canvas,context});
  const load=async file=>{
    const response=await fetch('./assets/'+file);
    if (!response.ok) throw Error('Missing '+file);
    return unpack(response);
  };
  const loader=new THREE.TextureLoader();
  const [site,bytes,light,detail,region]=await Promise.all([
    fetch('./assets/site.json').then(r=>r.json()),load('height.pack'),load('light.pack'),
    loader.loadAsync('./assets/detail.webp'),loader.loadAsync('./assets/region.webp?v=45881b9806')
  ]);
  const grain=soil();
  for (const map of [grain,detail,region]) map.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
  const uniforms={detail:{value:detail},region:{value:region},grain:{value:grain},sun:{value:sunVector(site.sun)}};
  const scene=new THREE.Scene();
  const grid=relief(site,bytes,new Uint8Array(light));
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms});
  let shadow;
  if(cockpit && params.get('shadow')!=='0') {
    material.defines.LANDER_SHADOW=1;
    shadow=landerShadow(renderer,uniforms);
    // Aggregate the occasional light pass with the main flight draw.
    renderer.info.autoReset=false;
  }
  if(cockpit) {
    material.defines.LOCAL_SCATTER=1;
    uniforms.stones={value:scatter()};
    canvas.dataset.aa=String(context.getContextAttributes().antialias);
  }
  if (flying) {
    // The compressed outskirts of the regional map also have long, thin
    // sample footprints. Keep full filtering on the close landing strip.
    region.anisotropy=Math.min(4,region.anisotropy);
    grain.anisotropy=Math.min(4,grain.anisotropy);
    scene.add(...blocks(grid,material,cockpit));
    const {fly} = await import("./pilot.js?v=66f26d8b2c");
    const scale=params.get("scale") ?? (cockpit?"0.75":"1");
    const ground=coreHeight(site,grid);
    if(cockpit) {
      const {scenery}=await import('./rocks.js?v=13d5583919');
      uniforms.jet={value:new THREE.Vector4()};
      uniforms.dust={value:new THREE.Vector4()};
      uniforms.chase={value:false};
      const decorate=scenery(scene,ground,material);
      ground.decorate=(s,flow,chase)=>{
        uniforms.chase.value=chase;
        uniforms.dust.value.set(sheetOpacity(flow?.density??0),flow?.time??0,
          flow?.residual??0,flow?.after??0);
        if(flow) uniforms.jet.value.set(flow.x,flow.z,flow.vx,flow.vz);
        decorate(s);
      };
    }
    const replay=params.get('replay');
    const automatic=cockpit && ['landing','integrated','offset'].includes(replay)?replay:
      mode==="replay" || params.has("replay");
    const approach=cockpit && (automatic==='integrated' || (!automatic && !params.has('compare')));
    let audio=null;
    if(cockpit) {
      const {radio}=await import('./radio.js');
      audio=radio(()=>document.querySelector('#silent').hidden=false);
    }
    fly(canvas,renderer,scene,ground,automatic,scale==="0.75" ? .75 : 1,cockpit,audio,shadow,approach,
      {chase:params.get('view')==='chase',sway:params.get('sway')!=='0',
        marker:params.get('marker')!=='0',sun:uniforms.sun.value,sky:cockpit ? sky(scene,sunVector) : null});
    canvas.dataset.ready="true";
    return;
  }
  scene.add(new THREE.Mesh(grid,material));
  function draw(){
    const {clientWidth:w,clientHeight:h}=canvas;
    renderer.setSize(w,h,false);
    const name=location.hash.slice(1);
    renderer.render(scene,siteCamera(w/h,Object.hasOwn(views,name)?name:'west'));
  }
  draw();
  window.addEventListener('resize',draw);
  window.addEventListener('hashchange',draw);
  canvas.dataset.ready='true';
}

// Same diagonal as relief(). Stay inside the innermost unstitched cells.
export function coreHeight(site,geometry) {
  const [left,top,right,bottom,step] = site.levels[0];
  const cols = (right-left)/step, rows = (bottom-top)/step;
  const p = geometry.attributes.position;
  const ground = (x,z) => {
    const u = ((x-site.origin[0])/site.scale[0]-left)/step;
    const v = ((z-site.origin[1])/site.scale[1]-top)/step;
    const i = Math.floor(u), j = Math.floor(v);
    if (i<1 || j<1 || i>=cols-1 || j>=rows-1) return NaN;
    const a = j*(cols+1)+i, b = a+cols+1;
    const du = u-i, dv = v-j;
    if (du+dv<=1) return p.getY(a)*(1-du-dv)+p.getY(a+1)*du+p.getY(b)*dv;
    return p.getY(b+1)*(du+dv-1)+p.getY(a+1)*(1-dv)+p.getY(b)*(1-du);
  };
  // Approach only. Keep the manual boundary and swept gear grid intact.
  // The track enters from the east, across the joined 8 m and 2 m grids.
  const [west,north,east,,spacing]=site.levels[1];
  ground.approach=(x,z)=>{
    const local=ground(x,z);
    if(Number.isFinite(local)) return local;
    const X=(x-site.origin[0])/site.scale[0],Z=(z-site.origin[1])/site.scale[1];
    if(X<right-step || X>=east-spacing || Z<=top+step || Z>=bottom-step) return NaN;
    if(X<right) {
      const ray=new THREE.Ray(new THREE.Vector3(x,1000,z),new THREE.Vector3(0,-1,0));
      const [a,b,c,hit]=Array.from({length:4},()=>new THREE.Vector3());
      const [start,end]=geometry.userData.coreSeam;
      for(let i=start;i<end;i+=3) {
        a.fromBufferAttribute(p,geometry.index.getX(i));
        b.fromBufferAttribute(p,geometry.index.getX(i+1));
        c.fromBufferAttribute(p,geometry.index.getX(i+2));
        if(ray.intersectTriangle(a,b,c,false,hit)) return hit.y;
      }
      return NaN;
    }
    const u=(X-west)/spacing,v=(Z-north)/spacing,i=Math.floor(u),j=Math.floor(v);
    const stride=(east-west)/spacing+1;
    const a=(cols+1)*(rows+1)+j*stride+i,b=a+stride;
    const du=u-i,dv=v-j;
    return du+dv<=1?p.getY(a)*(1-du-dv)+p.getY(a+1)*du+p.getY(b)*dv:
      p.getY(b+1)*(du+dv-1)+p.getY(a+1)*(1-dv)+p.getY(b)*(1-du);
  };
  // Every triangle edge lies on an integer grid line in u, v or u+v.
  ground.cuts=(p,q)=>{
    const u=a=>(a.x-site.origin[0])/site.scale[0]/step;
    const v=a=>(a.z-site.origin[1])/site.scale[1]/step;
    const cuts=[];
    for(const coord of [u,v,a=>u(a)+v(a)]) {
      const a=coord(p), b=coord(q);
      for(let i=Math.floor(Math.min(a,b))+1;i<Math.max(a,b);i++) cuts.push((i-a)/(b-a));
    }
    return cuts.sort((a,b)=>a-b);
  };
  return ground;
}
