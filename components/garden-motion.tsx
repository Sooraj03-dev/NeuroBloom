'use client';

import { useEffect, useRef, useState } from 'react';
import { growthLabel } from '@/lib/learning';

export function GrowthIcon({value}:{value:number}) {
  const stage=value===0?'Sprout':value<40?'Leafy stem':value<80?'Closed bud':'Sakura blossom';
  return <svg key={stage} role="img" aria-label={stage} className="growth-icon" viewBox="0 0 32 32" width="27" height="27"
    fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
    <path d={stage==='Sprout'?'M16 26Q17 21 16 17':'M15 28Q19 20 16 10'} stroke="#55785f"/>
    <path d="M16 21Q8 21 7 15Q14 14 16 21Z" fill="#bad3ac" stroke="#729774"/>
    <path d={stage==='Sprout'?'M16 18Q16 12 23 11Q23 17 16 18Z':'M17 18Q18 12 25 12Q24 18 17 18Z'} fill="#d5e5bf" stroke="#729774"/>
    {stage==='Leafy stem'&&<path d="M16 12Q10 10 11 4Q17 5 16 12Z" fill="#a5c797" stroke="#729774"/>}
    {stage==='Closed bud'&&<><path d="M16 15Q8 11 13 3Q23 5 20 12Q19 15 16 15Z" fill="#eaa1b5" stroke="#ae637c"/>
      <path d="M14 5Q18 7 17 12" stroke="#c77890"/></>}
    {stage==='Sakura blossom'&&<g transform="translate(16 10)">{[0,72,144,216,288].map(a=><path key={a} d="M0 1Q-7-2-4-7L-1-8L0-6L2-8Q7-7 5-3Q4 0 0 1Z"
      transform={'rotate('+a+')'} fill="#efb1c2" stroke="#ba748e" strokeWidth=".85"/>)}<circle r="2" fill="#e3ae52"/></g>}
  </svg>;
}

export function CountUp({value,format}:{value:number;format:'growth'|'hours'|'integer'}) {
  const [display,setDisplay]=useState(value);
  const last=useRef(0);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0;
    function settle() { cancelAnimationFrame(frame);last.current=value;setDisplay(value); }
    const from=last.current;
    if(media.matches||from===value)settle();
    else {
      const start=performance.now();
      const tick=(at:number)=>{
        const fraction=Math.min(1,(at-start)/650);
        last.current=fraction===1?value:from+(value-from)*(1-(1-fraction)**3);
        setDisplay(last.current);
        if(fraction<1)frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    }
    media.addEventListener('change',settle);
    return ()=>{cancelAnimationFrame(frame);media.removeEventListener('change',settle);};
  },[value]);
  const label=(v:number)=>format==='growth'?growthLabel(v):format==='hours'?
    (v>0&&v<60?Math.max(1,Math.round(v))+'m':Number((v/60).toFixed(1))+'h'):String(Math.round(v));
  return <><span aria-hidden="true">{label(display)}</span><span className="sr-only">{label(value)}</span></>;
}
