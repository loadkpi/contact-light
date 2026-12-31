import {shadowShader} from './shadow.js';
import {sheetShader} from './dust.js?v=f3ab31583a';
import {Vector3, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide, Ray, Triangle,
  DataTexture, RedFormat, LinearFilter, LinearMipmapLinearFilter, ShaderMaterial} from './vendor/three/r180/three.module.js';

// Selected DTM neighbourhoods from docs/candidates.json. Width and height
// in metres are reconstructed. No individual boulder has been surveyed.
// East, south, long axis and exposed height (m), yaw (degrees from
// east towards south), aspect, corner exponent, cap reach, buried fraction.
export const field=[
  [396.96, 21.79, 4.5,1.65,  14,.86,.92,.50,.12],
  [420.96, 47.79, 7.6,2.38,  68,.76,.49,.59,.08],
  [430.96, 73.79, 3.2,1.28, 133,.82,.56,.67,.50],
  [348.95,105.79, 7.3,2.16, 153,.85,.72,.46,.10],
  [422.96,121.79, 2.9,1.54,  41,.88,.96,.54,.15],
  [402.96,135.79, 4.9,1.66, 116,.69,.45,.63,.36],
  [380.96,147.79, 3.3,1.17,  26,.86,.62,.70,.50],
  [446.96,155.79, 4.7,1.79, 137,.84,.83,.40,.05]
];

function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Decorative fragments only. Rotate the long axis before sampling the
// ground. Lower the whole shoulder into the soil for partly buried chips.
export function stone(ground,x,z,rand) {
  const w=.035+.215*rand()**4, angular=rand()<.2;
  const n=angular?5:8, aspect=.45+.55*rand();
  const yaw=rand()*Math.PI,c=Math.cos(yaw),s=Math.sin(yaw);
  const height=w*(.22+.36*rand()), burial=rand()<.5?0:1/3+rand()/6;
  const h=height*(1-burial), centre=new Vector3(x,ground(x,z)+h,z);
  const slope=rand()*Math.PI*2, shoulder=.43+.42*rand();
  const base=[],rim=[],faces=[];
  for(let i=0;i<n;i++) {
    const a=(i+.28*rand())*Math.PI*2/n;
    const r=w*(.5-(angular?.18:.08)*rand());
    const u=r*Math.cos(a),v=r*aspect*Math.sin(a);
    const dx=u*c-v*s,dz=u*s+v*c;
    const floor=ground(x+dx,z+dz);
    base.push(new Vector3(x+dx,floor-height*(.12+burial),z+dz));
    const k=shoulder*(.8+.2*rand());
    const rise=height*(.58+.24*Math.cos(a-slope)+.12*rand()-burial);
    rim.push(new Vector3(x+dx*k,ground(x+dx*k,z+dz*k)+rise,z+dz*k));
  }
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    faces.push(new Triangle(base[i],rim[i],base[j]),new Triangle(base[j],rim[i],rim[j]),
      new Triangle(rim[i],centre,rim[j]));
  }
  const span=w*Math.hypot(s,aspect*c)*(1-.5*burial);
  return {x,z,w,h,faces,centre,span,burial};
}

// Wide broken slabs. A steep buried toe, chipped shoulder and broad tilted
// cap keep the silhouette blunt even when viewed down the shadow axis.
function block(ground,[x,z,w,h,yaw,aspect,cut,reach,burial],rand) {
  const centre=new Vector3(x,ground(x,z)+h,z);
  const n=12, toe=[],belt=[],rim=[],cap=[],faces=[];
  const angle=yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const slope=rand()*Math.PI*2, tilt=.12+.26*rand();
  const shape=v=>Math.sign(v)*Math.abs(v)**cut;
  const full=h/(1-burial);
  for(let i=0;i<n;i++) {
    const a=(i+rand()*.32)*Math.PI*2/n;
    const r=w*(.43+.08*rand());
    const u=r*shape(Math.cos(a)),v=r*aspect*shape(Math.sin(a));
    const dx=u*c-v*s,dz=u*s+v*c;
    const dip=.5+.5*Math.cos(a-slope);
    const floor=ground(x+dx,z+dz);
    // Sink the lower belt on embedded slabs. The exposed cap still
    // determines the crest and the top of the collision surface.
    toe.push(new Vector3(x+dx*.93,floor-full*(.14+burial),z+dz*.93));
    belt.push(new Vector3(x+dx,floor+full*(.21+.12*rand()-burial),z+dz));
    const k=.82+.16*rand();
    const drop=tilt*dip+.06*rand();
    rim.push(new Vector3(x+dx*k,centre.y-h*(drop+.14+.12*rand()),z+dz*k));
    const l=reach+.12*(.5-dip)+.08*(rand()-.5);
    cap.push(new Vector3(x+dx*l,centre.y-h*drop,z+dz*l));
  }
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    for(const [low,high] of [[toe,belt],[belt,rim],[rim,cap]]) {
      faces.push(new Triangle(low[i],high[i],low[j]),new Triangle(low[j],high[i],high[j]));
    }
    faces.push(new Triangle(cap[i],centre,cap[j]));
  }
  // Enclose every rotated vertex, including the buried skirt. The same
  // radius bounds vertical samples, swept contacts and the shadow scan.
  const radius=Math.max(...[...toe,...belt,...rim,...cap].map(p=>Math.hypot(p.x-x,p.z-z)));
  return {x,z,w,h,faces,centre,radius};
}

export function boulders(ground) {
  const rand=random(1969);
  return field.map(spec=>block(ground,spec,rand));
}

export function obstacleGround(ground,rocks) {
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3();
  function sample(x,z) {
    let y=ground(x,z);
    for(const rock of rocks) {
      if(Math.abs(x-rock.x)>rock.radius || Math.abs(z-rock.z)>rock.radius) continue;
      ray.origin.set(x,rock.centre.y+1,z);
      for(const {a,b,c} of rock.faces)
        if(ray.intersectTriangle(a,b,c,false,hit)) y=Math.max(y,hit.y);
    }
    return y;
  }
  // Fraction along a straight tick segment. Include grazing side hits.
  sample.hit=(p,q)=>{
    let t=Infinity;
    for(const rock of rocks) {
      if(Math.min(p.x,q.x)>rock.x+rock.radius || Math.max(p.x,q.x)<rock.x-rock.radius ||
         Math.min(p.z,q.z)>rock.z+rock.radius || Math.max(p.z,q.z)<rock.z-rock.radius) continue;
      ray.origin.copy(p);
      const length=ray.direction.subVectors(q,p).length();
      if(!length) continue;
      ray.direction.normalize();
      for(const {a,b,c} of rock.faces)
        if(ray.intersectTriangle(a,b,c,false,hit)) t=Math.min(t,p.distanceTo(hit)/length);
    }
    return t<=1?t:Infinity;
  };
  return sample;
}

// Soften the projected coverage once at load time. Use a centred Gaussian
// as for the crater light map, at a smaller scale for these narrow shadows.
// Scatter only from covered texels in the otherwise empty field.
function soften(mask,n,step) {
  const sigma=1/step, reach=Math.ceil(3*sigma);
  const weights=Array.from({length:2*reach+1},(_,i)=>Math.exp(-.5*((i-reach)/sigma)**2));
  const sum=weights.reduce((a,b)=>a+b);
  const temp=new Float32Array(mask.length),out=new Float32Array(mask.length);
  for(let i=0;i<mask.length;i++) if(mask[i]) {
    const x=i%n;
    for(let d=Math.max(-x,-reach);d<=Math.min(n-1-x,reach);d++)
      temp[i+d]+=weights[d+reach]*mask[i]/sum;
  }
  for(let i=0;i<mask.length;i++) if(temp[i]) {
    const y=Math.floor(i/n);
    for(let d=Math.max(-y,-reach);d<=Math.min(n-1-y,reach);d++)
      out[i+d*n]+=weights[d+reach]*temp[i]/sum;
  }
  for(let i=0;i<mask.length;i++) mask[i]=Math.round(out[i]);
}

// Bake a sheared terrain visibility map once. Rows follow the sun azimuth.
// Carry only the highest rock horizon westward. A rise can emerge from
// shade, and the original regolith shading stays visible in the shadow.
export function fieldShade(ground,rocks,sun) {
  const n=1024,step=160/n,data=new Uint8Array(n*n);
  const sample=obstacleGround(ground,rocks);
  const skew=sun.z/sun.x,drop=step*sun.y/sun.x;
  for(const {x,z,radius} of rocks) {
    const pad=Math.ceil(radius*Math.hypot(1,skew)/step)+1;
    const col=Math.floor((x-310)/step),row=Math.floor((z-10-(x-310)*skew)/step);
    for(let j=row-pad;j<=row+pad;j++) {
      let height=-Infinity;
      for(let i=col+pad;i>=col-180;i--) {
        const east=(i+.5)*step,X=310+east,Z=10+(j+.5)*step+east*skew;
        const y=ground(X,Z);
        if(i>=col-pad) {
          const top=sample(X,Z);
          if(top>y) height=Math.max(height,top);
        }
        if(height>y) data[j*n+i]=255;
        height-=drop;
      }
    }
  }
  soften(data,n,step);
  const texture=new DataTexture(data,n,n,RedFormat);
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

// Preserve broad fracture planes while softening shared edges. Reflectance
// varies over the surface using the same stationary grain as the soil.
function fieldMesh(rocks,uniforms) {
  const pos=[],norm=[],albedo=[];
  for(const {faces,centre,h} of rocks) {
    const sums=new Map(),normal=new Vector3();
    for(const t of faces) {
      t.getNormal(normal);
      for(const p of [t.a,t.b,t.c]) {
        if(!sums.has(p)) sums.set(p,new Vector3());
        sums.get(p).add(normal);
      }
    }
    for(const v of sums.values()) v.normalize();
    for(const t of faces) {
      t.getNormal(normal);
      for(const p of [t.a,t.b,t.c]) {
        pos.push(p.x,p.y,p.z);
        norm.push(...normal.clone().lerp(sums.get(p),.18).normalize().toArray());
        albedo.push(.66+.34*Math.min(1,Math.max(0,1+(p.y-centre.y)/h)*1.8));
      }
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new Float32BufferAttribute(norm,3));
  geo.setAttribute('albedo',new Float32BufferAttribute(albedo,1));
  geo.computeBoundingBox();
  return new Mesh(geo,new ShaderMaterial({uniforms,
    vertexShader:`
      attribute float albedo;
      varying vec3 p,n;
      varying float tone;
      void main(){
        p=position; n=normal; tone=albedo;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 sun;
      uniform sampler2D grain;
      varying vec3 p,n;
      varying float tone;
      void main(){
        // Let the sunward face stand apart from the shallow top plane.
        // Fine mottling should not compete with the fracture edges.
        float d=max(0.,dot(normalize(n),sun));
        vec2 q=vec2(p.z+.37*p.x,p.y-.65*p.x);
        float grit=.12*(texture2D(grain,q/32.).r-.5)
                  +.07*(texture2D(grain,q/8.).r-.5);
        float value=tone*(.25+.63*pow(d,.78)+grit);
        gl_FragColor=vec4(vec3(1.,.981,.952)*value,1.);
      }`
  }));
}

// Batch opaque facets and their contact shadows. Faces use flat lighting
// in display greys converted to linear attributes for MeshBasicMaterial.
const grey=new Vector3();
function batch(rocks,ground,sun,material) {
  const pos=[],rgb=[];
  function face(a,b,c,value) {
    const v=Math.pow((value+.055)/1.055,2.4);
    for(const p of [a,b,c]) {
      pos.push(p.x,p.y,p.z);
      rgb.push(v,v*.96,v*.9);
    }
  }
  for(const {faces,x,z,span,h} of rocks) {
    for(const t of faces) {
      const d=Math.max(0,t.getNormal(grey).dot(sun));
      face(t.a,t.b,t.c,.225+.54*d/(d+.26));
    }
    const n=4;
    let prev;
    for(let i=0;i<=n;i++) {
      const u=i/n-.5, dz=span*u;
      const end=h*sun.x/sun.y*Math.sqrt(1-4*u*u);
      const line=[];
      const steps=2;
      for(let j=0;j<=steps;j++) {
        const d=end*j/steps,X=x-d,Z=z+dz-d*sun.z/sun.x;
        const p=new Vector3(X,ground(X,Z)+.002,Z);
        line.push(p);
        if(prev && j) {
          face(prev[j-1],prev[j],p,.20);
          face(prev[j-1],line[j-1],p,.20);
        }
      }
      prev=line;
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
  geo.computeBoundingBox();
  return new Mesh(geo,material);
}

export function scenery(scene,ground,uniforms) {
  const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
  material.onBeforeCompile=shader=>{
    const {grain,jet,dust,landerMap,lightMatrix,shadowOrigin}=uniforms;
    if(landerMap) Object.assign(shader.uniforms,{landerMap,lightMatrix,shadowOrigin});
    Object.assign(shader.uniforms,{grain,jet,dust});
    shader.vertexShader='varying vec3 soilPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nsoilPoint=position;');
    shader.fragmentShader='varying vec3 soilPoint; uniform sampler2D grain;\n'+sheetShader+
      (landerMap?shadowShader:'vec2 blocked(vec3 p,float opacity){return vec2(0.);}\n')+
      shader.fragmentShader.replace('#include <colorspace_fragment>',
        '#include <colorspace_fragment>\nfloat veil=dust.x+dust.z;\ngl_FragColor.rgb=sheet(gl_FragColor.rgb,soilPoint,veil>0.?blocked(soilPoint,veil):vec2(0.));');
  };
  const rocks=boulders(ground);
  const sun=uniforms.sun.value;
  uniforms.fieldShade={value:fieldShade(ground,rocks,sun)};
  scene.add(fieldMesh(rocks,uniforms));
  ground.obstacles=obstacleGround(ground,rocks);
  const tiles=new Map();
  // Fixed world seeds. Evict outside a bounded neighbourhood. Chips
  // enter at subpixel to few-pixel size, never switch collision modes.
  let previous='';
  return s=>{
    const a=Math.floor(s.x/24),b=Math.floor(s.z/24);
    const key=s.tick<0 || s.y-ground(s.x,s.z)>65?'high':a+','+b;
    if(previous===key) return;
    previous=key;
    const keep=new Set();
    if(key!=='high') for(let i=a-2;i<=a+2;i++) for(let j=b-2;j<=b+2;j++) {
      const id=i+','+j;
      keep.add(id);
      if(tiles.has(id)) continue;
      const rand=random((Math.imul(i,374761393)^Math.imul(j,668265263))>>>0);
      const chips=[];
      for(let k=0;k<8;k++) {
        const x=(i+rand())*24,z=(j+rand())*24;
        for(let m=0;m<6;m++) {
          const X=x+rand()*4-2,Z=z+rand()*4-2;
          if(!Number.isFinite(ground(X,Z)) || !Number.isFinite(ground(X-2,Z-2)) ||
             !Number.isFinite(ground(X+2,Z+2))) continue;
          chips.push(stone(ground,X,Z,rand));
        }
      }
      if(chips.length) {
        const mesh=batch(chips,ground,sun,material);
        tiles.set(id,mesh);
        scene.add(mesh);
      }
    }
    for(const [id,mesh] of tiles) if(!keep.has(id)) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      tiles.delete(id);
    }
  };
}
