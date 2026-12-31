import {DataTexture,RedFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from './vendor/three/r180/three.module.js';

// A signed contrast map, pinned to east/south metres. Deposit small clusters
// across tile edges as well so their shadows wrap without a seam.
export function scatter() {
  let seed=1107;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const n=1024, data=new Uint8Array(n*n).fill(128);
  function stamp(cx,cy,r,pit) {
    const skew=rand()-.5, aspect=.65+.5*rand();
    const yaw=pit?0:Math.PI*rand(),c=Math.cos(yaw),s=Math.sin(yaw);
    const exposure=pit?1:.4+.6*rand(), lobes=3+Math.floor(rand()*5);
    const width=pit?1:.5+.5*rand();
    for(let j=Math.floor(cy-2*r);j<=cy+2*r;j++) {
      for(let i=Math.floor(cx-4*r);i<=cx+2*r;i++) {
        const y=(j-cy)/(r*aspect),x=(i-cx)/r+skew*y;
        const d=Math.hypot(x,y);
        const k=(j&1023)*n+(i&1023);
        if(pit) {
          // Shallow hollows have a sun-facing western inner slope.
          if(d<1.4) data[k]=128-68*x*Math.exp(-14*(d-.72)**2)+27*x*Math.exp(-42*(d-1.08)**2);
        } else {
          const u=c*x+s*y,v=(c*y-s*x)/width;
          const edge=1+.14*Math.sin(lobes*Math.atan2(v,u));
          if(u*u+v*v<edge*edge) {
            const light=x>.1+skew*.5?85+40*rand():-55+30*rand();
            data[k]=128+exposure*light;
          } else if(x<0 && (x+1.25*exposure)**2/2+y*y<.8)
            data[k]=128-105*exposure;
        }
      }
    }
  }
  for(let i=0;i<80;i++) stamp(rand()*n,rand()*n,4+rand()**3*16,true);
  for(let i=0;i<400;i++) {
    const x=rand()*n,y=rand()*n;
    stamp(x,y,1+rand()**4*2.8,false);
    for(let j=0;j<12;j++) stamp(x+rand()*50-25,y+rand()*50-25,.55+rand()**3*1.35,false);
  }
  const map=new DataTexture(data,n,n,RedFormat);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.needsUpdate=true;
  return map;
}
