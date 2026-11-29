'use client';

import { useState, type RefCallback } from 'react';
import { Dialog } from 'radix-ui';
import Link from 'next/link';
import { BookOpen, Flower, Maximize, RotateCcw, X } from 'kubai-icons-react/line';
import { growthLabel } from '@/lib/learning';
import type { GardenAtmosphere, GardenBreeze, GardenCourse } from './garden-model';

type Props={open:boolean;setOpen:(open:boolean)=>void;stageRef:RefCallback<HTMLDivElement>;courses:GardenCourse[];
  progress:number;streak:number;fallback:boolean;previewProgress:number|null;onPreview:(value:number|null)=>void;
  atmosphere:GardenAtmosphere;onAtmosphere:(value:GardenAtmosphere)=>void;breeze:GardenBreeze;onBreeze:(value:GardenBreeze)=>void};

export default function TreeModal({open,setOpen,stageRef,courses,progress,streak,fallback,previewProgress,onPreview,atmosphere,onAtmosphere,breeze,onBreeze}:Props) {
  const [selected,setSelected]=useState('');
  const course=courses.find(c=>c.id===selected)??courses.find(c=>c.progress<100)??courses[0];
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger className="explore-tree"><Flower size={15} aria-hidden/>Explore 3D Tree<Maximize size={12} aria-hidden/></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="tree-scrim"/>
      <Dialog.Content className="tree-modal fixed inset-0 flex flex-col" data-atmosphere={atmosphere} onPointerDownOutside={e=>e.preventDefault()}>
        <header className="garden-heading flex items-start justify-between gap-4">
          <div><Dialog.Title>Your sakura garden</Dialog.Title>
            <Dialog.Description>{fallback?'Explore your tree’s course milestones below.':'Drag to orbit, scroll or pinch to zoom, and select a blossom to open its course.'}</Dialog.Description></div>
          <Dialog.Close className="garden-close" aria-label="Close sakura garden"><X size={20}/></Dialog.Close>
        </header>
        <div className="garden-stage" ref={stageRef}/>
        <div className="garden-attribution">
          3D models (CC-BY-4.0):{' '}
          <a
            href="https://sketchfab.com/3d-models/japanese-cherry-tree-medium-poly-e0306a4402b44fa08f55aa58518dcb9c"
            target="_blank"
            rel="noreferrer"
          >
            Japanese Cherry Tree by Sereib
          </a>
          {' · '}
          <a
            href="https://sketchfab.com/3d-models/cherry-blossom-3da866e97fde4f9b90a5651f84b6bff9"
            target="_blank"
            rel="noreferrer"
          >
            Cherry Blossom by sam_designs
          </a>
          {' · '}
          <a
            href="https://sketchfab.com/3d-models/realistics-grass-06-b5956b7d4d1f4ff6ae1dd1320dab0d12"
            target="_blank"
            rel="noreferrer"
          >
            Grass by Digital screen official
          </a>
        </div>
        <footer className="garden-footer">
          <div className="garden-reading"><Flower size={21}/><span><strong>{growthLabel(progress)} {previewProgress===null?'overall growth':'preview bloom'}</strong>
            <small>{streak>0?'Lantern lit · '+streak+' day streak':'Lantern resting'}</small></span></div>
          {course&&<div className="garden-course"><label>Course milestones<select value={course.id} onChange={e=>setSelected(e.target.value)}>
            {courses.map(c=><option value={c.id} key={c.id}>Phase {c.phase} · {c.title} · {c.progress}%</option>)}
          </select></label><Link className="button button-primary" href={course.href} onClick={()=>setOpen(false)}><BookOpen size={15}/>Open course</Link></div>}
          <div className="garden-control-dock" aria-label="Sakura garden controls">
            <label>Atmosphere<select aria-label="Atmosphere" value={atmosphere} onChange={e=>onAtmosphere(e.target.value as GardenAtmosphere)}>
              <option value="morning">Morning Blossom</option><option value="sunset">Golden Sunset</option><option value="night">Yozakura Night</option>
            </select></label>
            <label>Breeze<select aria-label="Breeze intensity" value={breeze} onChange={e=>onBreeze(e.target.value as GardenBreeze)}>
              <option value="calm">Calm</option><option value="breezy">Breezy</option><option value="storm">Petal Storm</option>
            </select></label>
            <button type="button" className="garden-reset" aria-label="Reset camera" title="Reset camera" onClick={()=>window.dispatchEvent(new Event('neurobloom:reset-camera'))}><RotateCcw size={14}/></button>
          </div>
          <div className="bloom-preview"><label>Growth preview <output>{Math.round(previewProgress??progress)}%</output>
            <input aria-label="Preview bloom" type="range" min={0} max={100} step={1} value={previewProgress??Math.round(progress)} onChange={e=>onPreview(Number(e.target.value))}/></label>
            {previewProgress!==null&&<button type="button" onClick={()=>onPreview(null)}>Reset</button>}</div>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
