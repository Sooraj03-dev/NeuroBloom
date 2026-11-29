'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Dialog, Tabs } from 'radix-ui';
import { BookOpen, Check, Clock, Flower, Pause, Play, RotateCcw, Timer, Volume2, VolumeX, X } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import { dateKey, learningStats, type Session, type Snapshot } from '@/lib/learning';
import { useBrowserState } from './browser-state';
import { Button } from './ui/primitives';
import { pageLink } from './navigation';

export type StudyOptions={tab?:'focus'|'manual';courseId?:string};
type TimerState={id:string;minutes:number;remaining:number;endsAt:number|null;courseId:string};
const remainingTime=(timer:TimerState,now:number)=>Math.max(0,timer.endsAt===null?timer.remaining:timer.endsAt-now);

function useBreeze(enabled:boolean) {
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    if (!enabled) return;
    let context:AudioContext|undefined;
    try {
      setUnavailable(false);
      context=new AudioContext();
      const buffer=context.createBuffer(1,context.sampleRate*4,context.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      const air=context.createBufferSource();
      air.buffer=buffer;
      air.loop=true;
      const filter=context.createBiquadFilter();
      filter.type='lowpass';
      filter.frequency.value=520;
      const gain=context.createGain();
      gain.gain.value=0;
      gain.gain.setTargetAtTime(.045,context.currentTime,.4);
      air.connect(filter).connect(gain).connect(context.destination);
      air.start();
      void context.resume().catch(()=>setUnavailable(true));
    } catch { setUnavailable(true); }
    return ()=>{if(context)void context.close().catch(()=>{});};
  },[enabled]);
  return unavailable;
}

export function StudyDialog({options,catalog,snapshot,preview,close,restoreFocus,save}:{
  options:StudyOptions;catalog:Catalog;snapshot:Snapshot;preview:boolean;close:()=>void;restoreFocus:()=>void;
  save:(session:Session)=>Promise<void>;
}) {
  const [tab,setTab]=useState(options.tab??'focus');
  const [timer,setTimer]=useBrowserState<TimerState|null>('focus:'+snapshot.profile.id,null);
  const [preset,setPreset]=useState('25');
  const [custom,setCustom]=useState('30');
  const [course,setCourse]=useState(options.courseId??timer?.courseId??learningStats(catalog,snapshot).current?.id??'');
  const [now,setNow]=useState(Date.now);
  const [sound,setSound]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  const manualId=useRef('');
  const saving=useRef(false);
  const minutes=timer?.minutes??Number(preset==='custom'?custom:preset);
  const validMinutes=Number.isInteger(minutes)&&minutes>=1&&minutes<=720;
  const remaining=timer?remainingTime(timer,now):validMinutes?minutes*60000:0;
  const running=timer?.endsAt!=null&&remaining>0;
  const elapsed=timer?Math.floor((timer.minutes*60000-remaining)/60000):0;
  const seconds=Math.ceil(remaining/1000);
  const today=dateKey(new Date(),snapshot.profile.timezone);
  const unavailable=useBreeze(sound&&running);
  useEffect(()=>{
    if (!running) return;
    const tick=()=>setNow(Date.now());
    const id=window.setInterval(tick,250);
    document.addEventListener('visibilitychange',tick);
    return ()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};
  },[running]);
  function toggleTimer() {
    if (!validMinutes) return;
    const at=Date.now();
    setNow(at);
    setError('');
    if (!timer) {
      setTimer({id:crypto.randomUUID(),minutes,remaining:minutes*60000,endsAt:at+minutes*60000,courseId:course});
    } else {
      const left=remainingTime(timer,at);
      setTimer({...timer,remaining:left,endsAt:timer.endsAt===null?at+left:null});
    }
  }
  async function record(session:Session,focus:boolean) {
    if(saving.current)return;
    saving.current=true;
    setPending(true);
    setError('');
    try {
      await save(session);
      if(focus)setTimer(null);
      close();
    } catch (failure) {
      setError(failure instanceof Error?failure.message:'Your session could not be saved. Try again.');
    } finally { saving.current=false;setPending(false); }
  }
  function submitManual(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    manualId.current||=crypto.randomUUID();
    void record({id:manualId.current,minutes:Number(fields.get('minutes')),category:String(fields.get('category')),
      course_id:String(fields.get('course'))||null,note:String(fields.get('note')).trim(),study_date:String(fields.get('date'))},false);
  }
  const courseOptions=<><option value="">General study</option>{catalog.courses.map(c=><option value={c.id} key={c.id}>{c.title}</option>)}</>;
  const focusCourse=timer?.courseId??course;
  return <Dialog.Root open onOpenChange={open=>{if(!open&&!pending)close();}}>
    <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog study-dialog"
      onCloseAutoFocus={e=>{e.preventDefault();restoreFocus();}}>
      <div className="dialog-heading-icon"><Timer size={21}/></div>
      <Dialog.Title>Study time</Dialog.Title>
      <Dialog.Description>{preview?'Try a session here. Your preview journal is saved in this browser.':'Set aside focus time or add a session to your private journal.'}</Dialog.Description>
      <Dialog.Close className="icon-button dialog-close" aria-label="Close study timer" disabled={pending}><X size={18}/></Dialog.Close>
      <Tabs.Root value={tab} onValueChange={v=>{setTab(v as typeof tab);setError('');}}>
        <Tabs.List className="study-tabs" aria-label="Study time entry">
          <Tabs.Trigger value="focus"><Timer size={16}/>Focus timer</Tabs.Trigger>
          <Tabs.Trigger value="manual"><Clock size={16}/>Log manual time</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="focus" className="focus-content">
          <div className="timer-face">
            <div className="timer-presets" role="group" aria-label="Timer duration">
              {['25','50','custom'].map(value=><button key={value} disabled={!!timer} aria-pressed={timer?
                (value==='custom'?![25,50].includes(minutes):Number(value)===minutes):preset===value}
                onClick={()=>setPreset(value)}>{value==='custom'?'Custom':value+' min'}</button>)}
            </div>
            {preset==='custom'&&!timer&&<label className="custom-minutes">Minutes<input type="number" min={1} max={720} value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
            <div className="timer-clock" role="timer" aria-label="Time remaining">{String(Math.floor(seconds/60)).padStart(2,'0')}<span>:</span>{String(seconds%60).padStart(2,'0')}</div>
            <span className="timer-caption"><Flower size={15}/>{!timer?'Ready to focus':remaining===0?'Session complete':running?'Focusing':'Paused'}</span>
            <div className="timer-controls">
              {remaining>0&&<Button disabled={!validMinutes||pending} onClick={toggleTimer}>{running?<Pause size={16}/>:<Play size={16}/>}
                {running?'Pause':timer?'Resume':'Start focus'}</Button>}
              {timer&&<Button variant="outline" disabled={pending} onClick={()=>{setTimer(null);setNow(Date.now());setError('');}}><RotateCcw size={15}/>Reset</Button>}
            </div>
          </div>
          <div className="field-form"><label>Course<select value={focusCourse} disabled={!!timer} onChange={e=>setCourse(e.target.value)}>{courseOptions}</select></label></div>
          <div className="timer-extras">
            <button className="quiet-action" aria-pressed={sound} onClick={()=>setSound(!sound)}>{sound?<Volume2 size={16}/>:<VolumeX size={16}/>}Breeze sound {sound?'on':'off'}</button>
            {focusCourse&&<Link className="text-link" href={pageLink('courses/'+focusCourse,preview)} onClick={close}><BookOpen size={15}/>Open course</Link>}
          </div>
          {unavailable&&sound&&<p role="status">Audio is unavailable in this browser.</p>}
          {timer&&<div className="save-focus"><p>{elapsed>0?'Finished for now? Add the minutes you studied.':'You can close this window while your timer runs.'}</p>
            {elapsed>0&&<Button disabled={pending} onClick={()=>void record({id:timer.id,minutes:elapsed,category:'Learning',
              study_date:timer.endsAt&&remaining===0?dateKey(new Date(timer.endsAt),snapshot.profile.timezone):today,course_id:timer.courseId||null},true)}>
              <Check size={16}/>{pending?'Saving…':'Log '+elapsed+' min'}</Button>}</div>}
        </Tabs.Content>
        <Tabs.Content value="manual"><form className="field-form" onSubmit={submitManual}>
          <div className="form-grid"><label>Duration in minutes<input name="minutes" type="number" min={1} max={720} defaultValue={25} required/></label>
            <label>Date<input name="date" type="date" max={today} defaultValue={today} required/></label></div>
          <label>Course<select name="course" defaultValue={course}>{courseOptions}</select></label>
          <label>Activity<select name="category">{['Learning','Coding','Revision','Project'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Session note (optional)<textarea name="note" maxLength={500} rows={2} placeholder="What did you work on?"/></label>
          <Button type="submit" disabled={pending}><Check size={16}/>{pending?'Saving…':'Save session'}</Button>
        </form></Tabs.Content>
      </Tabs.Root>
      {error&&<p className="form-error" role="alert">{error}</p>}
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
