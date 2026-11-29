'use client';

import { useState, type RefCallback } from 'react';
import { Dialog } from 'radix-ui';
import Link from 'next/link';
import { BookOpen, Flower2, Maximize2, X } from 'lucide-react';
import { growthLabel } from '@/lib/learning';
import type { GardenCourse } from './garden-model';

type Props={open:boolean;setOpen:(open:boolean)=>void;stageRef:RefCallback<HTMLDivElement>;courses:GardenCourse[];
  progress:number;streak:number;fallback:boolean;previewProgress:number|null;onPreview:(value:number|null)=>void};

export default function TreeModal({open,setOpen,stageRef,courses,progress,streak,fallback,previewProgress,onPreview}:Props) {
  const [selected,setSelected]=useState('');
  const course=courses.find(c=>c.id===selected)??courses.find(c=>c.progress<100)??courses[0];
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger className="explore-tree"><Flower2 size={15} aria-hidden/>Explore 3D Tree<Maximize2 size={12} aria-hidden/></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="tree-scrim"/>
      <Dialog.Content className="tree-modal fixed inset-0 flex flex-col" onPointerDownOutside={e=>e.preventDefault()}>
        <header className="garden-heading flex items-start justify-between gap-4">
          <div><Dialog.Title>Your sakura garden</Dialog.Title>
            <Dialog.Description>{fallback?'Explore your tree’s course milestones below.':'Drag to orbit, scroll or pinch to zoom, and select a blossom to open its course.'}</Dialog.Description></div>
          <Dialog.Close className="garden-close" aria-label="Close sakura garden"><X size={20}/></Dialog.Close>
        </header>
        <div className="garden-stage relative min-h-0 flex-1" ref={stageRef}/>
        <footer className="garden-footer">
          <div className="garden-reading"><Flower2 size={21}/><span><strong>{growthLabel(progress)} {previewProgress===null?'overall growth':'preview bloom'}</strong>
            <small>{streak>0?'Lantern lit · '+streak+' day streak':'Lantern resting'}</small></span></div>
          {course&&<div className="garden-course"><label>Course milestones<select value={course.id} onChange={e=>setSelected(e.target.value)}>
            {courses.map(c=><option value={c.id} key={c.id}>Phase {c.phase} · {c.title} · {c.progress}%</option>)}
          </select></label><Link className="button button-primary" href={course.href} onClick={()=>setOpen(false)}><BookOpen size={15}/>Open course</Link></div>}
          {process.env.NODE_ENV==='development'&&<div className="bloom-preview"><label>Preview bloom <output>{Math.round(progress)}%</output>
            <input aria-label="Preview bloom" type="range" min={0} max={100} step={1} value={previewProgress??Math.round(progress)} onChange={e=>onPreview(Number(e.target.value))}/></label>
            {previewProgress!==null&&<button type="button" onClick={()=>onPreview(null)}>Use my progress</button>}</div>}
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
