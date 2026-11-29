import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, InstancedMesh, Object3D, Vector2 } from 'three';

function StoneLantern({lit}:{lit:boolean}) {
  const roof=useMemo(()=>[[.06,0],[.26,.015],[.32,.055],[.28,.082],[.2,.095],[.115,.16],[.088,.195],[.055,.21]]
    .map(([r,y])=>new Vector2(r,y)),[]);
  return <group position={[1.49,-.025,.65]} rotation-y={.36}>
    <mesh position-y={.055} castShadow receiveShadow><cylinderGeometry args={[.205,.25,.11,8]}/><meshStandardMaterial color="#a89a96" roughness={.96}/></mesh>
    <mesh position-y={.245} castShadow><cylinderGeometry args={[.098,.125,.3,8]}/><meshStandardMaterial color="#ad9d9d" roughness={.96}/></mesh>
    <mesh position-y={.426} castShadow><cylinderGeometry args={[.215,.145,.092,8]}/><meshStandardMaterial color="#bdaba6" roughness={.92}/></mesh>
    <mesh position-y={.586}><boxGeometry args={[.205,.245,.205]}/>
      <meshStandardMaterial color={lit?'#ffcf88':'#b3a29e'} emissive="#ffb347" emissiveIntensity={lit?1.65:0} roughness={.94}/></mesh>
    {[-1,1].flatMap(x=>[-1,1].map(z=><mesh key={x+','+z} position={[x*.119,.586,z*.119]} castShadow>
      <boxGeometry args={[.052,.256,.052]}/><meshStandardMaterial color="#998988" roughness={.96}/>
    </mesh>))}
    <mesh position-y={.705} castShadow><latheGeometry args={[roof,8]}/><meshStandardMaterial color="#aa9696" roughness={.96}/></mesh>
    <mesh position-y={.945} castShadow><sphereGeometry args={[.068,10,8]}/><meshStandardMaterial color="#b5a29d" roughness={.94}/></mesh>
    {lit&&<pointLight position={[0,.6,.12]} color="#ffb347" intensity={1.15} distance={1.45} decay={2}/>}
  </group>;
}

export default function GardenBase({lit}:{lit:boolean}) {
  const stones=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    if(!stones.current)return;
    const items=[
      [-1.39,-.01,.19,.35,.21,.25],[-1.17,-.012,.35,.22,.13,.17],[-.96,-.02,.43,.15,.08,.11],
      [1.42,-.025,-.37,.22,.13,.19],[1.68,-.025,-.29,.14,.075,.13],
      [.36,-.02,1.16,.18,.045,.15],[.72,-.014,1.06,.17,.05,.12],[1.02,-.017,.94,.16,.045,.13],
      [-.6,-.045,-.11,.57,.11,.36],[-.94,-.04,.05,.32,.09,.26]
    ];
    const pose=new Object3D();
    items.forEach(([x,y,z,sx,sy,sz],i)=>{
      pose.position.set(x,y,z);
      pose.rotation.set(.025,i*1.92,.015);
      pose.scale.set(sx,sy,sz);
      pose.updateMatrix();
      stones.current!.setMatrixAt(i,pose.matrix);
      stones.current!.setColorAt(i,new Color(i>7?'#b9bc9e':i<5?'#a79b9c':'#c5afa8'));
    });
    stones.current.instanceMatrix.needsUpdate=true;
    if(stones.current.instanceColor)stones.current.instanceColor.needsUpdate=true;
  },[]);
  return <>
    <group position-y={-.12} scale={[1,.15,.65]}>
      <mesh castShadow receiveShadow><cylinderGeometry args={[2.43,2.29,.94,80]}/><meshStandardMaterial color="#d5b6af" roughness={.98}/></mesh>
      <mesh position-y={.48} receiveShadow><cylinderGeometry args={[2.38,2.43,.12,80]}/><meshStandardMaterial color="#ead5c8" roughness={1}/></mesh>
    </group>
    {[1.4,1.58,1.76,1.94,2.12,2.3].map((r,i)=><mesh key={r} position={[0,-.035+i*.00025,0]} rotation-x={-Math.PI/2} scale={[1,.65,1]} receiveShadow>
      <ringGeometry args={[r,r+.014,80]}/><meshStandardMaterial color="#cfb8ad" roughness={1}/>
    </mesh>)}
    <instancedMesh ref={stones} args={[undefined,undefined,10]} castShadow receiveShadow>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.97} flatShading/>
    </instancedMesh>
    <StoneLantern lit={lit}/>
    <mesh rotation-x={-Math.PI/2} position-y={-.212} receiveShadow>
      <planeGeometry args={[32,32]}/><shadowMaterial transparent opacity={.105}/>
    </mesh>
  </>;
}
