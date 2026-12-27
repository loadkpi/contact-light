// Fixed index, scrolling scale. Altitude rises upwards, descent downwards.
function tape(el,spacing) {
  el.innerHTML='<g></g><path fill="#ffb24c" d="M0 -5L12 0L0 5Z"/>';
  let previous;
  return value=>{
    const ticks=el.firstElementChild;
    if(!ticks) return;
    if(!Number.isFinite(value)) { ticks.innerHTML=''; previous=undefined; return; }
    const base=Math.round(value/spacing);
    if(base!==previous) {
      let marks='';
      for(let i=-2;i<=2;i++) {
        const label=(base+i)*spacing;
        if(spacing>0 && label<0) continue;
        marks+='<path stroke="#ebe4cf" d="M11 '+(-22*i)+'h13m-13 11h6"/>'+
          '<text x="42" y="'+(5-22*i)+'">'+label+'</text>';
      }
      ticks.innerHTML=marks;
      previous=base;
    }
    ticks.setAttribute('transform','translate(0 '+22*(value/spacing-base)+')');
  };
}

export function faces(el) {
  let ticks='',ring='';
  for(let angle=0;angle<360;angle+=5) {
    const length=angle%30===0?12:angle%10===0?7:4;
    ring+='<path stroke="#dbd6bc" transform="rotate('+angle+')" d="M0 -79v-'+length+'"/>';
  }
  for(const angle of [0,90,180,270]) {
    ticks+='<g transform="rotate('+angle+')" stroke="#e8e4d3"><path d="M0 0V-73"/>';
    for(let i=1;i<=10;i++) ticks+='<path d="M-4 '+(-7*i)+'h8" stroke-width="'+(i%5?1:3)+'"/>';
    ticks+='</g>';
  }
  el('scales').innerHTML=ticks;
  el('bezel').innerHTML=ring;
  const height=tape(el('feetTape'),10),rate=tape(el('rateTape'),-1);
  return s=>{
    height(s.clearance);
    rate(s.down);
    el('fore').setAttribute('transform','translate(0 '+s.y+')');
    el('side').setAttribute('transform','translate('+s.x+' 0)');
    const lamp=el('match');
    if(lamp.textContent!==s.match) lamp.textContent=s.match;
    if(lamp.dataset?.state!==s.colour) lamp.setAttribute('data-state',s.colour);
  };
}
