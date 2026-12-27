import {Vector3, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide, Ray, Triangle} from './vendor/three/r180/three.module.js';

// Selected DTM neighbourhoods from docs/candidates.json. Width and height
// in metres are reconstructed. No individual boulder has been surveyed.
export const field=[
  [396.96,21.79,4.6,2.1],[420.96,47.79,5,2.3],[430.96,73.79,4.8,2],
  [348.95,105.79,5.2,2.4],[422.96,121.79,5.1,2.2],[402.96,135.79,4.7,2],
  [380.96,147.79,5,2.1],[446.96,155.79,5,2.2]
];

function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Closed skirt below the ground, broken shoulder and tilted crown.
// One triangle list serves rendering, shadowing and the swept contact tests.
export function stone(ground,[x,z,w,h],rand) {
  const centre=new Vector3(x,ground(x,z)+h,z);
  const base=[],rim=[],faces=[];
  const phase=rand()*6;
  for(let i=0;i<7;i++) {
    const a=phase+(i+rand()*.32)*Math.PI*2/7,r=w*(.43+.1*rand());
    const dx=r*Math.cos(a),dz=r*Math.sin(a)*.87;
    const floor=ground(x+dx,z+dz);
    base.push(new Vector3(x+dx,floor-h*.24,z+dz));
    const k=.48+rand()*.39;
    rim.push(new Vector3(x+dx*k,centre.y-h*(.12+rand()*.43),z+dz*k));
  }
  for(let i=0;i<7;i++) {
    const j=(i+1)%7;
    faces.push(new Triangle(base[i],rim[i],base[j]),new Triangle(base[j],rim[i],rim[j]),
      new Triangle(rim[i],centre,rim[j]));
  }
  return {x,z,w,h,faces,centre};
}

export function boulders(ground) {
  const rand=random(1969);
  return field.map(spec=>stone(ground,spec,rand));
}

export function obstacleGround(ground,rocks) {
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3();
  function sample(x,z) {
    let y=ground(x,z);
    for(const rock of rocks) {
      if(Math.abs(x-rock.x)>3 || Math.abs(z-rock.z)>3) continue;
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
      if(Math.min(p.x,q.x)>rock.x+3 || Math.max(p.x,q.x)<rock.x-3 ||
         Math.min(p.z,q.z)>rock.z+3 || Math.max(p.z,q.z)<rock.z-3) continue;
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
  for(const {faces,x,z,w,h} of rocks) {
    for(const t of faces) {
      const d=Math.max(0,t.getNormal(grey).dot(sun));
      face(t.a,t.b,t.c,.225+.54*d/(d+.26));
    }
    // Trace lee silhouette across terrain in narrow strips for large rocks.
    // Tiny chips use a tapered footprint instead.
    const large=w>1, n=large?36:4;
    const ray=new Ray(new Vector3(),sun),hit=new Vector3();
    let prev;
    for(let i=0;i<=n;i++) {
      const u=i/n-.5, dz=w*u*.86;
      let end=0;
      if(large) {
        for(let d=0;d<25;d+=.12) {
          const X=x-d,Z=z+dz-d*sun.z/sun.x;
          ray.origin.set(X,ground(X,Z),Z);
          if(faces.some(t=>ray.intersectTriangle(t.a,t.b,t.c,false,hit))) end=d;
        }
      } else end=h*sun.x/sun.y*Math.sqrt(1-4*u*u);
      const line=[];
      const steps=large?48:2;
      for(let j=0;j<=steps;j++) {
        const d=end*j/steps,X=x-d,Z=z+dz-d*sun.z/sun.x;
        const p=new Vector3(X,ground(X,Z)+(large?.012:.002),Z);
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

export function scenery(scene,ground,sun) {
  const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
  const rocks=boulders(ground);
  scene.add(batch(rocks,ground,sun,material));
  ground.obstacles=obstacleGround(ground,rocks);
  const tiles=new Map();
  // Fixed world seeds. Evict outside a bounded neighbourhood. Chips
  // enter at subpixel to few-pixel size, never switch collision modes.
  let previous='';
  return s=>{
    const a=Math.floor(s.x/24),b=Math.floor(s.z/24);
    const key=s.y-ground(s.x,s.z)>65?'high':a+','+b;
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
        for(let m=0;m<5;m++) {
          const X=x+rand()*4-2,Z=z+rand()*4-2,w=.045+.24*rand()**3;
          if(!Number.isFinite(ground(X,Z)) || !Number.isFinite(ground(X-2,Z-2)) ||
             !Number.isFinite(ground(X+2,Z+2))) continue;
          chips.push(stone(ground,[X,Z,w,w*(.25+.23*rand())],rand));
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
