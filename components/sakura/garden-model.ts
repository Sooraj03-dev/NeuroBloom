import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type GardenCourse={id:string;title:string;phase:number;progress:number;href:string};
export type GardenProps={overallProgress:number;learningStreak:number;courses:GardenCourse[];burstAt:number};

export function seededRandom(seed:number) {
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}

type Limb={curve:CatmullRomCurve3;radius:number;tip:number};
type FlowerSite={position:Vector3;tilt:number;turn:number;roll:number;size:number;rank:number;color:Color};
const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);

// Keep the same tree through renders, progress updates and camera changes.
export function growTree() {
  const random=seededRandom(8417);
  const limbs:Limb[]=[];
  const sites:FlowerSite[]=[];
  const anchors:Vector3[]=[];
  const colors=['#fbd1dd','#f4aac1','#fff0f3','#e9a0b8','#f9bdce'];
  function limb(points:Vector3[],radius:number,tip:number) {
    const curve=new CatmullRomCurve3(points);
    limbs.push({curve,radius,tip});
    return curve;
  }
  function scatter(curve:CatmullRomCurve3,count:number) {
    for(let i=0;i<count;i++){
      const at=curve.getPointAt(.16+random()*.83);
      at.add(v((random()-.5)*.19,random()*.16,(random()-.5)*.19));
      sites.push({position:at,tilt:-.85+(random()-.5)*1.35,turn:random()*Math.PI*2,roll:random()*6.28,
        size:.65+random()*.49,rank:random(),color:new Color(colors[Math.floor(random()*colors.length)])});
    }
  }
  function fork(parent:CatmullRomCurve3,depth:number,radius:number,length:number) {
    const count=depth===2?3:2;
    const heading=parent.getTangentAt(.85);
    for(let i=0;i<count;i++){
      const start=parent.getPointAt(.34+(i+.25+random()*.4)/count*.62);
      const yaw=Math.atan2(heading.z,heading.x)+(i%2?1:-1)*(.4+random()*1.05);
      const reach=length*(.78+random()*.36);
      const drift=v(Math.cos(yaw)*reach,reach*(.3+random()*.57),Math.sin(yaw)*reach);
      const middle=start.clone().addScaledVector(drift,.53);
      middle.y-=.09*depth;
      const end=start.clone().add(drift);
      const twig=limb([start,middle,end],radius,radius*(depth===1?.16:.48));
      scatter(twig,depth===1?11:6);
      if(depth===2)fork(twig,1,radius*.48,length*.64);
    }
  }
  const trunk=limb([v(-.17,0,.07),v(-.33,.48,.08),v(-.16,1,.02),v(.12,1.33,-.07),
    v(.34,1.83,-.15),v(.24,2.19,-.12),v(.48,2.52,-.18)],.235,.027);
  // Older scaffold limbs sweep outwards before their younger shoots turn up.
  const crowns=[
    [-1.64,1.48,.25], [1.4,1.62,.64], [-.95,1.97,-.96], [.81,2.01,-1.14],
    [-.85,2.31,.38], [1.43,2.12,-.15], [-.16,2.49,.77], [.48,2.76,-.28]
  ];
  crowns.forEach(([x,y,z],i)=>{
    const start=trunk.getPointAt(.27+i*.086);
    const end=v(x,y,z);
    const bend=start.clone().lerp(end,.46);
    bend.y-=.15;
    bend.z+=(random()-.5)*.28;
    const branch=limb([start,bend,end.clone().lerp(bend,.22).add(v(0,-.1,0)),end],.106-i*.007,.026);
    anchors.push(branch.getPointAt(.83),branch.getPointAt(.54));
    scatter(branch,4);
    fork(branch,2,.034,.53+random()*.16);
  });
  anchors.push(trunk.getPointAt(.92));
  for(let i=0;i<6;i++){
    const theta=i*Math.PI/3;
    limb([v(-.18,.19,.07),v(-.17+.26*Math.cos(theta),.055,.07+.26*Math.sin(theta)),
      v(-.17+.57*Math.cos(theta),-.025,.07+.57*Math.sin(theta))],.095,.009);
  }
  sites.sort((a,b)=>a.rank-b.rank);
  return {limbs,sites,anchors};
}
export type TreeModel=ReturnType<typeof growTree>;

export function barkGeometry(limbs:Limb[]) {
  const point=new Vector3(),center=new Vector3();
  const tubes=limbs.map(({curve,radius,tip})=>{
    const segments=radius>.08?16:7;
    const sides=radius>.08?8:5;
    const tube=new TubeGeometry(curve,segments,1,sides,false);
    const positions=tube.attributes.position;
    for(let ring=0;ring<=segments;ring++){
      const t=ring/segments;
      curve.getPointAt(t,center);
      const width=tip+(radius-tip)*(1-t)**1.2;
      for(let side=0;side<=sides;side++){
        const index=ring*(sides+1)+side;
        point.fromBufferAttribute(positions,index).sub(center).multiplyScalar(width).add(center);
        positions.setXYZ(index,point.x,point.y,point.z);
      }
    }
    tube.computeVertexNormals();
    return tube;
  });
  const bark=mergeGeometries(tubes);
  tubes.forEach(t=>t.dispose());
  return bark;
}

export function petalGeometry() {
  // A shallow, closed clay shell. Twenty-four triangles retain the notched silhouette even at full bloom.
  const rim=[[0,0],[.021,.019],[.039,.047],[.043,.074],[.03,.093],[.014,.098],
    [0,.086],[-.015,.099],[-.032,.091],[-.042,.072],[-.039,.047],[-.021,.019]];
  const vertices=rim.flatMap(([x,y])=>[x,y,2.1*y*y]);
  const front=rim.length,back=front+1;
  vertices.push(0,.055,.022,0,.055,-.001);
  const indices:number[]=[];
  rim.forEach((_,i)=>{
    const next=(i+1)%rim.length;
    indices.push(front,i,next,back,next,i);
  });
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function blossomGeometry() {
  const petal=petalGeometry();
  const ring=Array.from({length:5},(_,i)=>petal.clone().rotateZ(i*Math.PI*2/5));
  const flower=mergeGeometries(ring);
  petal.dispose();
  ring.forEach(g=>g.dispose());
  return flower;
}
