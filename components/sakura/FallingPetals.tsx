'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, DoubleSide, InstancedMesh, Object3D } from 'three';
import { petalGeometry, seededRandom } from './garden-model';

export default function FallingPetals({burstAt,still,expanded}:{burstAt:number;still:boolean;expanded:boolean}) {
  const mesh=useRef<InstancedMesh>(null);
  const geometry=useMemo(petalGeometry,[]);
  const pose=useMemo(()=>new Object3D(),[]);
  const size=useThree(s=>s.size);
  const particles=useMemo(()=>{
    const random=seededRandom(7923);
    return Array.from({length:46},()=>({x:(random()-.5)*4.5,y:1.85+random()*1.38,z:(random()-.4)*2.5,
      speed:(random()-.35)*2.5,spin:random()*5+1,phase:random()*6.28,delay:random()*.45,size:.55+random()*.62,
      color:new Color().setHSL(.94+random()*.035,.56,.72+random()*.18)}));
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>{
    if(!mesh.current)return;
    particles.forEach((p,i)=>mesh.current!.setColorAt(i,p.color));
    if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true;
  },[particles]);
  useFrame(()=>{
    if(!mesh.current)return;
    const t=(performance.now()-burstAt)/1000;
    mesh.current.visible=!still&&burstAt>0&&t>=0&&t<3;
    if(!mesh.current.visible)return;
    particles.forEach((p,i)=>{
      const age=Math.max(0,t-p.delay);
      // Integrated drag limits sideways travel and terminal descent.
      const drag=1-Math.exp(-age*1.1);
      const width=Math.max(5.8/.48,4.12*size.width/Math.max(size.height,1));
      const x=expanded?p.x:(p.x/4.5-.245)*width;
      pose.position.set(x+p.speed*drag+.15*Math.sin(p.phase+age*2),p.y+.45*drag-1.6*(age-drag/1.1),p.z+.24*Math.sin(p.phase+age*2.4));
      pose.rotation.set(p.phase+age*p.spin,age*2+p.phase,age*p.spin*.67);
      pose.scale.setScalar(p.size*Math.min(age*8,1,(3-t)*2.8));
      pose.updateMatrix();
      mesh.current!.setMatrixAt(i,pose.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[geometry,undefined,particles.length]} frustumCulled={false} visible={false}>
    <meshStandardMaterial side={DoubleSide} roughness={.9} emissive="#e28ea7" emissiveIntensity={.12}/>
  </instancedMesh>;
}
