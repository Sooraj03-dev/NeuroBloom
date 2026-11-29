'use client';

import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import TreeModal from './TreeModal';
import SakuraIllustration from './SakuraIllustration';
import type { GardenAtmosphere, GardenBreeze, GardenProps } from './garden-model';

const SakuraCanvas=lazy(()=>import('./SakuraCanvas'));

class GardenBoundary extends Component<{children:ReactNode;fallback:ReactNode;onFailure:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onFailure();}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}

export default function SakuraGarden(props:GardenProps&{learnerId:string}) {
  const [expanded,setExpanded]=useState(false);
  const [banner,setBanner]=useState<HTMLDivElement|null>(null);
  const [garden,setGarden]=useState<HTMLDivElement|null>(null);
  const [host,setHost]=useState<HTMLDivElement|null>(null);
  const [ready,setReady]=useState(false);
  const [failed,setFailed]=useState(false);
  const [previewProgress,setPreview]=useState<number|null>(null);
  const [growthBurst,setGrowthBurst]=useState(0);
  const [atmosphere,setAtmosphere]=useState<GardenAtmosphere>('morning');
  const [breeze,setBreeze]=useState<GardenBreeze>('calm');
  const router=useRouter();
  const progress=previewProgress??props.overallProgress;
  const lastProgress=useRef<number|null>(null);
  const priorPreview=useRef<number|null>(null);
  useEffect(()=>{
    // Wait for the guest journal to hydrate before comparing with the previous dashboard visit.
    const frame=requestAnimationFrame(()=>{
      const key='neurobloom:garden-growth:'+props.learnerId;
      let previous=lastProgress.current;
      try {
        const stored=sessionStorage.getItem(key);
        if(previous===null&&stored!==null)previous=Number(stored);
        sessionStorage.setItem(key,String(props.overallProgress));
      } catch { /* The current visit still works with restricted browser storage. */ }
      if(previous!==null&&props.overallProgress>previous)setGrowthBurst(performance.now());
      lastProgress.current=props.overallProgress;
    });
    return ()=>cancelAnimationFrame(frame);
  },[props.learnerId,props.overallProgress]);
  useEffect(()=>{
    if(previewProgress!==null&&previewProgress>(priorPreview.current??props.overallProgress))setGrowthBurst(performance.now());
    priorPreview.current=previewProgress;
  },[previewProgress,props.overallProgress]);
  useEffect(()=>{
    const el=document.createElement('div');
    el.className='garden-renderer';
    setHost(el);
  },[]);
  // Move one canvas between the banner and focus-trapped dialog without allocating a second GPU scene.
  useLayoutEffect(()=>{
    const destination=expanded&&garden?garden:banner;
    if(!host||!destination)return;
    destination.appendChild(host);
    return ()=>{host.remove();};
  },[expanded,garden,banner,host]);
  const poster=<SakuraIllustration progress={progress} lit={props.learningStreak>0}/>;
  return <>
    <div className="garden-banner-stage" ref={setBanner}>{!host&&poster}</div>
    <TreeModal open={expanded} setOpen={setExpanded} stageRef={setGarden} courses={props.courses} progress={progress}
      streak={props.learningStreak} fallback={failed} previewProgress={previewProgress} onPreview={setPreview}
      atmosphere={atmosphere} onAtmosphere={setAtmosphere} breeze={breeze} onBreeze={setBreeze}/>
    {host&&createPortal(<GardenBoundary fallback={poster} onFailure={()=>setFailed(true)}>
      <Suspense fallback={poster}>
        {!ready&&poster}
        <SakuraCanvas {...props} expanded={expanded} overallProgress={progress} burstAt={Math.max(props.burstAt,growthBurst)} atmosphere={atmosphere} breeze={breeze}
          onReady={()=>setReady(true)} onOpen={href=>{setExpanded(false);router.push(href);}}/>
      </Suspense>
    </GardenBoundary>,host)}
  </>;
}
