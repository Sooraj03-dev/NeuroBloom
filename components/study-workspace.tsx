'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Flower, Plus } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import { updateLearning } from '@/lib/actions';
import type { Session, Snapshot } from '@/lib/learning';
import { useBrowserState } from './browser-state';
import { StudyDialog, type StudyOptions } from './study-dialog';
import { Button } from './ui/primitives';

type DemoData=Pick<Snapshot,'sessions'|'topics'|'tasks'>;
const emptyDemo:DemoData={sessions:[],topics:[],tasks:[]};
type StudyTools={
  snapshot:Snapshot;
  openStudy:(options?:StudyOptions)=>void;
  removePreviewSession:(id:string)=>void;
  markPreviewItem:(kind:'topic'|'task',id:string,status:'pending'|'completed'|'revised')=>void;
  celebration:number;
  studyOpenedAt:number;
};
const StudyContext=createContext<StudyTools|null>(null);

export function useStudy() {
  const context=useContext(StudyContext);
  if (!context) throw new Error('Study workspace is unavailable');
  return context;
}

export function StudyWorkspace({catalog,snapshot,preview,children}:{catalog:Catalog;snapshot:Snapshot;preview:boolean;children:ReactNode}) {
  const [demo,setDemo]=useBrowserState('guest-learning',emptyDemo);
  const [options,setOptions]=useState<StudyOptions|null>(null);
  const [notice,setNotice]=useState('');
  const [celebration,setCelebration]=useState(0);
  const [studyOpenedAt,setStudyOpenedAt]=useState(0);
  const trigger=useRef<HTMLElement|null>(null);
  const router=useRouter();
  const current=preview?{...snapshot,...demo}:snapshot;
  useEffect(()=>{
    if(!celebration)return;
    const timeout=window.setTimeout(()=>setNotice(''),3900);
    return ()=>window.clearTimeout(timeout);
  },[celebration]);

  function openStudy(request:StudyOptions={}) {
    trigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    setStudyOpenedAt(performance.now());
    setOptions(request);
  }
  function markPreviewItem(kind:'topic'|'task',id:string,status:'pending'|'completed'|'revised') {
    const completed_at=new Date().toISOString();
    setDemo(prev=>{
      if (kind==='topic') {
        const topics=prev.topics.filter(t=>t.topic_id!==id);
        if (status!=='pending') topics.push({topic_id:id,status,completed_at});
        return {...prev,topics};
      }
      const tasks=prev.tasks.filter(t=>t.task_id!==id);
      if (status!=='pending') tasks.push({task_id:id,completed_at});
      return {...prev,tasks};
    });
  }
  async function save(session:Session) {
    if (preview) {
      setDemo(prev=>({...prev,sessions:[session,...prev.sessions.filter(s=>s.id!==session.id)]}));
    } else {
      const fields=new FormData();
      for (const [key,value] of Object.entries({id:session.id,course:session.course_id??'',date:session.study_date,
        minutes:session.minutes,category:session.category,note:session.note??''})) fields.set(key,String(value));
      const result=await updateLearning('log-session',{},fields);
      if (result.error) throw new Error(result.error);
      router.refresh();
    }
    setNotice(session.minutes+' min added to your study journal');
    setCelebration(n=>n+1);
  }
  return <StudyContext.Provider value={{snapshot:current,openStudy,markPreviewItem,celebration,studyOpenedAt,
    removePreviewSession:id=>setDemo(prev=>({...prev,sessions:prev.sessions.filter(s=>s.id!==id)}))}}>
    {children}
    {options&&<StudyDialog options={options} catalog={catalog} snapshot={current} preview={preview} save={save}
      close={()=>setOptions(null)} restoreFocus={()=>{if(trigger.current?.isConnected)trigger.current.focus();}}/>}
    <div className="session-status" role="status" aria-live="polite">{notice&&<span key={celebration}><Flower size={17}/>{notice}</span>}</div>
  </StudyContext.Provider>;
}

export function LogStudy({variant='outline'}:{variant?:'outline'|'primary'|'soft'}) {
  const {openStudy}=useStudy();
  return <Button variant={variant} onClick={()=>openStudy()}><Plus size={16}/> Log study time</Button>;
}
