'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei/web/Html';
import { Color, Group, InstancedMesh, MathUtils, Object3D, Vector3 } from 'three';
import { barkGeometry, blossomGeometry, growTree, type GardenCourse, type TreeModel } from './garden-model';

function Flowers({tree,progress,still}:{tree:TreeModel;progress:number;still:boolean}) {
  const buds=useRef<InstancedMesh>(null);
  const flowers=useRef<InstancedMesh>(null);
  const centers=useRef<InstancedMesh>(null);
  const shape=useMemo(blossomGeometry,[]);
  const pose=useMemo(()=>new Object3D(),[]);
  const last=useRef(-1);
  const target=MathUtils.clamp(progress/100,0,1);
  const invalidate=useThree(s=>s.invalidate);
  useEffect(()=>()=>shape.dispose(),[shape]);
  useLayoutEffect(()=>{invalidate();},[target,still,invalidate]);
  useFrame((_,delta)=>{
    if(!buds.current||!flowers.current||!centers.current)return;
    if(last.current===target)return;
    const value=still||last.current<0?target:MathUtils.damp(last.current,target,7,Math.min(delta,.1));
    const bloom=Math.abs(value-target)<.0001?target:value;
    last.current=bloom;
    let budCount=0,flowerCount=0;
    for(const site of tree.sites){
      if(site.rank>bloom*1.12+.035)break;
      const open=MathUtils.smoothstep(bloom*1.12-site.rank,-.012,.1)*(bloom===0?0:1);
      pose.position.copy(site.position);
      pose.rotation.set(site.tilt,site.turn,site.roll);
      if(open<.88){
        const r=site.size*(.018+.024*(1-open));
        pose.scale.set(r,r*1.38,r);
        pose.updateMatrix();
        buds.current.setMatrixAt(budCount++,pose.matrix);
      }
      if(open>.001){
        pose.scale.setScalar(site.size*open*(.8+.43*bloom));
        pose.updateMatrix();
        flowers.current.setMatrixAt(flowerCount,pose.matrix);
        flowers.current.setColorAt(flowerCount,site.color);
        pose.translateZ(.012*open);
        pose.scale.multiplyScalar(.015);
        pose.updateMatrix();
        centers.current.setMatrixAt(flowerCount++,pose.matrix);
      }
    }
    buds.current.count=budCount;
    flowers.current.count=centers.current.count=flowerCount;
    for(const batch of [buds.current,flowers.current,centers.current])batch.instanceMatrix.needsUpdate=true;
    if(flowers.current.instanceColor)flowers.current.instanceColor.needsUpdate=true;
  });
  return <>
    <instancedMesh ref={buds} args={[undefined,undefined,tree.sites.length]} frustumCulled={false}>
      <sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#dc93aa" roughness={.83} emissive="#ad5679" emissiveIntensity={.09}/>
    </instancedMesh>
    <instancedMesh ref={flowers} args={[shape,undefined,tree.sites.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={.91} emissive="#e681a6" emissiveIntensity={.11}/>
    </instancedMesh>
    <instancedMesh ref={centers} args={[undefined,undefined,tree.sites.length]} frustumCulled={false}>
      <icosahedronGeometry args={[1,0]}/><meshStandardMaterial color="#edbc74" roughness={.9}/>
    </instancedMesh>
  </>;
}

function Milestones({tree,courses,onOpen,expanded}:{tree:TreeModel;courses:GardenCourse[];onOpen:(href:string)=>void;expanded:boolean}) {
  const nodes=useRef<InstancedMesh>(null),targets=useRef<InstancedMesh>(null);
  const rings=useRef<InstancedMesh>(null);
  const [hover,setHover]=useState<number|null>(null);
  const size=useThree(s=>s.size);
  const canvas=useThree(s=>s.gl.domElement);
  const count=Math.min(tree.anchors.length,courses.length);
  useLayoutEffect(()=>{
    if(!nodes.current||!targets.current||!rings.current)return;
    const pose=new Object3D();
    for(let i=0;i<count;i++){
      pose.position.copy(tree.anchors[i]);
      pose.position.y+=.055;
      pose.rotation.z=i%2?.35:-.35;
      pose.scale.set(.064,.087,.064).multiplyScalar(i===hover?1.45:1);
      pose.updateMatrix();
      nodes.current.setMatrixAt(i,pose.matrix);
      nodes.current.setColorAt(i,new Color(courses[i].progress===100?'#fbb66d':'#dc819e'));
      pose.scale.setScalar(i===hover?.12:.093);
      pose.updateMatrix();
      rings.current.setMatrixAt(i,pose.matrix);
      pose.scale.setScalar(.14);
      pose.updateMatrix();
      targets.current.setMatrixAt(i,pose.matrix);
    }
    for(const mesh of [nodes.current,targets.current,rings.current]){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    if(nodes.current.instanceColor)nodes.current.instanceColor.needsUpdate=true;
  },[tree,courses,count,hover]);
  useEffect(()=>{
    if(hover===null)return;
    canvas.style.cursor='pointer';
    return ()=>{canvas.style.cursor='';};
  },[canvas,hover]);
  function point(e:ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    setHover(e.instanceId??null);
  }
  const course=hover===null?null:courses[hover];
  return <>
    <instancedMesh ref={nodes} args={[undefined,undefined,count]}>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial emissive="#f49bb1" emissiveIntensity={.28} roughness={.62}/>
    </instancedMesh>
    <instancedMesh ref={rings} args={[undefined,undefined,count]} visible={expanded||hover!==null}>
      <torusGeometry args={[1,.055,5,24]}/><meshBasicMaterial color="#ffd9df" transparent opacity={.83}/>
    </instancedMesh>
    <instancedMesh ref={targets} args={[undefined,undefined,count]} onPointerMove={point} onPointerOver={point}
      onPointerOut={()=>setHover(null)} onClick={e=>{e.stopPropagation();if(e.delta<5&&e.instanceId!==undefined)onOpen(courses[e.instanceId].href);}}>
      <sphereGeometry args={[1,8,6]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false}/>
    </instancedMesh>
    {hover!==null&&course&&<Html position={tree.anchors[hover]} zIndexRange={[3,1]} style={{pointerEvents:'none'}}
      calculatePosition={(obj,camera)=>{
        const p=obj.getWorldPosition(new Vector3()).project(camera);
        const w=Math.min(205,size.width-12);
        const x=MathUtils.clamp((p.x+1)*size.width/2-w/2,6,size.width-w-6);
        const y=MathUtils.clamp((1-p.y)*size.height/2-87,expanded?66:4,Math.max(6,size.height-96));
        return [x,y];
      }}>
      <div className="tree-tooltip" style={{width:Math.min(205,size.width-12)}}><small>Phase {course.phase}</small><strong>{course.title}</strong><span>{course.progress}% complete</span></div>
    </Html>}
  </>;
}

export default function ProceduralSakuraTree({progress,courses,onOpen,still,expanded}:{
  progress:number;courses:GardenCourse[];onOpen:(href:string)=>void;still:boolean;expanded:boolean;
}) {
  const tree=useMemo(growTree,[]);
  const bark=useMemo(()=>barkGeometry(tree.limbs),[tree]);
  const canopy=useRef<Group>(null);
  useEffect(()=>()=>bark.dispose(),[bark]);
  useFrame(({clock})=>{
    if(!canopy.current)return;
    const time=clock.elapsedTime;
    canopy.current.rotation.z=still?0:Math.sin(time*.72)*.012;
    canopy.current.rotation.x=still?0:Math.sin(time*.51+.6)*.007;
  });
  return <group ref={canopy}>
    <mesh geometry={bark} castShadow receiveShadow><meshStandardMaterial color="#553943" roughness={.96}/></mesh>
    <Flowers tree={tree} progress={progress} still={still}/>
    <Milestones tree={tree} courses={courses} onOpen={onOpen} expanded={expanded}/>
  </group>;
}
