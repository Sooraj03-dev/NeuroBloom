'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei/core/OrbitControls';
import { Group, MathUtils, type PerspectiveCamera } from 'three';
import ProceduralSakuraTree from './ProceduralSakuraTree';
import FallingPetals from './FallingPetals';
import GardenBase from './GardenBase';
import type { GardenProps } from './garden-model';

type Props=GardenProps&{expanded:boolean;onOpen:(href:string)=>void;onReady:()=>void};
const target:[number,number,number]=[0,1.4,0];

function CameraRig({expanded}:{expanded:boolean}) {
  const camera=useThree(s=>s.camera) as PerspectiveCamera;
  const size=useThree(s=>s.size);
  const invalidate=useThree(s=>s.invalidate);
  const slope=.235;
  const polar=Math.PI/2-slope;
  useLayoutEffect(()=>{
    const aspect=size.width/Math.max(size.height,1);
    const share=expanded?1:.48;
    const frame=Math.max(4.55,5.9/Math.max(.1,aspect*share));
    const distance=frame/(2*Math.tan(MathUtils.degToRad(camera.fov/2)));
    const bearing=.16;
    camera.position.set(distance*Math.cos(slope)*Math.sin(bearing),target[1]+distance*Math.sin(slope),distance*Math.cos(slope)*Math.cos(bearing));
    camera.lookAt(...target);
    if(expanded)camera.clearViewOffset();
    else camera.setViewOffset(size.width,size.height,-size.width*.245,-size.height*.01,size.width,size.height);
    camera.updateProjectionMatrix();
    invalidate();
  },[camera,size.width,size.height,expanded,invalidate]);
  return <OrbitControls makeDefault target={target} enableZoom={expanded} enablePan={false}
    enableDamping dampingFactor={.09} rotateSpeed={expanded?.64:.38} zoomSpeed={.75}
    minDistance={2.1} maxDistance={25} minPolarAngle={expanded?.08:polar} maxPolarAngle={expanded?Math.PI-.08:polar}
    minAzimuthAngle={expanded?-Infinity:-.58} maxAzimuthAngle={expanded?Infinity:.78}/>;
}

function Scene({overallProgress,learningStreak,courses,burstAt,expanded,onOpen,still,onReady}:Props&{still:boolean}) {
  const scene=useRef<Group>(null);
  const gl=useThree(s=>s.gl);
  const [lost,setLost]=useState(false);
  const firstFrame=useRef(true);
  const hovering=useRef(false);
  useEffect(()=>{
    const el=gl.domElement;
    const onLoss=(event:Event)=>{event.preventDefault();setLost(true);};
    const enter=()=>{hovering.current=true;};
    const leave=()=>{hovering.current=false;};
    el.addEventListener('webglcontextlost',onLoss);
    el.addEventListener('pointerenter',enter);
    el.addEventListener('pointerleave',leave);
    return ()=>{
      el.removeEventListener('webglcontextlost',onLoss);
      el.removeEventListener('pointerenter',enter);
      el.removeEventListener('pointerleave',leave);
    };
  },[gl]);
  useFrame(({pointer},dt)=>{
    if(firstFrame.current){firstFrame.current=false;onReady();}
    if(!scene.current)return;
    const tilt=!still&&!expanded&&hovering.current;
    scene.current.rotation.y=MathUtils.damp(scene.current.rotation.y,tilt?pointer.x*.052:0,6,dt);
    scene.current.rotation.x=MathUtils.damp(scene.current.rotation.x,tilt?-pointer.y*.016:0,6,dt);
  });
  if(lost)throw new Error('Garden graphics context lost');
  return <>
    <hemisphereLight color="#fff0f5" groundColor="#4a2c36" intensity={1.8}/>
    <ambientLight color="#ffe9ef" intensity={.44}/>
    <directionalLight color="#fff1d7" intensity={2.55} position={[-3.4,6.3,4.8]} castShadow
      shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-radius={3} shadow-normalBias={.025} shadow-bias={-.00025}
      shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-far={17}/>
    <directionalLight color="#ffbdd6" intensity={1.8} position={[2.5,3.8,-4]}/>
    <CameraRig expanded={expanded}/>
    <group ref={scene}><GardenBase lit={learningStreak>0}/>
      <ProceduralSakuraTree progress={overallProgress} courses={courses} onOpen={onOpen} still={still} expanded={expanded}/>
      <FallingPetals burstAt={burstAt} still={still} expanded={expanded}/>
    </group>
  </>;
}

export default function SakuraCanvas(props:Props) {
  const host=useRef<HTMLDivElement>(null);
  const [still,setStill]=useState(true);
  const [active,setActive]=useState(true);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setStill(media.matches);
    update();
    media.addEventListener('change',update);
    let intersects=true;
    const visible=()=>setActive(intersects&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{intersects=entry.isIntersecting;visible();});
    if(host.current)observer.observe(host.current);
    document.addEventListener('visibilitychange',visible);
    return ()=>{observer.disconnect();media.removeEventListener('change',update);document.removeEventListener('visibilitychange',visible);};
  },[]);
  return <div ref={host} className={'sakura-canvas '+(props.expanded?'expanded':'banner')} role="group" aria-label="Interactive cherry blossom tree">
    <Canvas dpr={[1,2]} shadows="percentage" frameloop={!active?'never':still?'demand':'always'}
      camera={{position:[1,3,7],fov:34,near:.08,far:70}} gl={{alpha:true,antialias:true,powerPreference:'low-power'}}>
      <Scene {...props} still={still}/>
    </Canvas>
  </div>;
}
