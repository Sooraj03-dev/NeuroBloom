'use client';

import { useEffect, useState } from 'react';
import { UsersRound, Sprout } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import { growthLabel, growthProgress, hours, streak, weekStart, type Snapshot, type Partner } from '@/lib/learning';
import { PartnerInvite, Kudos, SamplePartner } from './partner-invite';
import { subscribeToLearningSignal } from '@/lib/supabase/learning-signal';
import { Avatar, Blossom } from './brand';
import { Progress } from './ui/primitives';
import { SimpleAction } from './forms';

export function usePartner(snapshot:Snapshot,preview:boolean) {
  const [live,setLive]=useState<{source:string;group_id:string|null;partners:Partner[]}|null>(null);
  const [connected,setConnected]=useState(false);
  const group=snapshot.group_id;
  useEffect(()=>{
    if (preview||!group) return;
    let active=true;
    let generation=0;
    const refresh=async()=>{
      const request=++generation;
      try {
        const res=await fetch('/api/partner',{cache:'no-store'});
        if (res.ok) {
          const data=await res.json();
          if(active&&request===generation)setLive({...data,source:group});
        }
      } catch { /* Socket reconnect and visibility refresh retry transient errors. */ }
    };
    const unsubscribe=subscribeToLearningSignal('study-group:'+group,signal=>{
      if(signal!=='changed')setConnected(signal==='connected');
      if(signal!=='disconnected')void refresh();
    });
    const onVisible=()=>{if(!document.hidden)void refresh();};
    window.addEventListener('focus',onVisible);
    document.addEventListener('visibilitychange',onVisible);
    return ()=>{
      active=false;
      window.removeEventListener('focus',onVisible);
      document.removeEventListener('visibilitychange',onVisible);
      unsubscribe();
    };
  },[group,preview]);
  return { ...(group&&live?.source===group?live:{group_id:group,partners:snapshot.partners}),connected:!!group&&connected };
}

export function PageHeading({title,description,children}:{title:string;description:string;children?:React.ReactNode}) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children}</div>;
}

export function PartnerPage({catalog,snapshot,preview}:{catalog:Catalog;snapshot:Snapshot;preview:boolean}) {
  const state=usePartner(snapshot,preview);
  const pairs=[...state.partners].sort((a,b)=>Number(b.id===snapshot.profile.id)-Number(a.id===snapshot.profile.id));
  const total=catalog.courses.flatMap(c=>c.modules).reduce((sum,m)=>sum+m.topics.length+m.tasks.length,0);
  return <div className="section-stack">
    <PageHeading title="Study Together" description="Share progress, study hours and milestones with one learning partner."/>
    <section className="panel partner-banner">
      <span className="tile-icon tone-rose"><Blossom size={24}/></span><div><h2>Growing Together 🌸</h2>
      <p>{pairs.length===2?'Celebrate each other’s progress as you work through the roadmap.':'Invite a friend to start a two-person learning group.'}</p></div>
      {state.group_id&&<span className="phase-pill">{state.connected?'Live updates':'Connecting…'}</span>}
    </section>
    {pairs.length<2&&<section className="panel invite-panel">
      <div className="duo-avatar"><Avatar name={snapshot.profile.display_name} url={snapshot.profile.avatar_url} size="large"/><span className="avatar avatar-large avatar-empty"><UsersRound size={21}/></span></div>
      <h2>Invite a study partner</h2><p>Send your friend a single-use invitation. It expires after 72 hours.</p>
      <PartnerInvite preview={preview}/>
      {pairs.length===1&&<SimpleAction label="Revoke outstanding invitation" intent="invite-revoke" variant="ghost" confirm="Revoke your outstanding invitation?"/>}
    </section>}
    {preview&&<section id="partner-preview" className="panel"><SamplePartner/></section>}
    {pairs.length===2&&<div className="partner-grid">{pairs.map(person=>{
      const week=weekStart(person.today);
      const days=person.study_days.filter(d=>d.study_date>=week&&d.study_date<=person.today);
      const current=catalog.courses.find(c=>!person.completed_courses.includes(c.id));
      const phase=catalog.phases.find(p=>p.id===current?.phase_id);
      const progress=growthProgress(person.topics+person.tasks,total,person.study_days.reduce((n,d)=>n+d.minutes,0));
      return <section className="panel partner-card" key={person.id}>
        <div className="partner-card-head"><Avatar name={person.name} url={person.avatar} size="large"/><div><h2>{person.name}</h2><p>{person.id===snapshot.profile.id?'You':'Study partner'}</p></div><strong>{growthLabel(progress)}</strong></div>
        <Progress value={progress} label={person.name+' overall progress'}/>
        <p>{phase?phase.title+' · '+current?.title:'Roadmap completed'}</p>
        {person.id!==snapshot.profile.id&&<Kudos recipient={person.id} viewer={snapshot.profile.id}/>}
        <dl className="data-grid">
          <div><dt>Topics</dt><dd>{person.topics}</dd></div><div><dt>Courses</dt><dd>{person.completed_courses.length}</dd></div>
          <div><dt>This week</dt><dd>{hours(days.reduce((sum,d)=>sum+d.minutes,0))}</dd></div><div><dt>Days this week</dt><dd>{days.length}</dd></div>
          <div><dt>Revisions</dt><dd>{person.revisions}</dd></div><div><dt>Projects</dt><dd>{person.projects}</dd></div>
          <div><dt>Streak</dt><dd>{streak(person.study_days.map(d=>d.study_date),person.today)} days</dd></div>
        </dl>
        {!!person.achievements.length&&<div className="milestone-list"><h3>Milestones</h3>{person.achievements.map((item,i)=><span key={i}><Blossom size={15}/> {item.title}</span>)}</div>}
        {!!person.shared_projects.length&&<div className="milestone-list"><h3>Shared projects</h3>{person.shared_projects.map((item,i)=><span key={i}><Sprout size={15}/> {item}</span>)}</div>}
      </section>;
    })}</div>}
    {state.group_id&&<div><SimpleAction label="Leave study group" intent="group-leave" variant="outline" confirm="Leave your study group? Your personal learning progress will be kept."/></div>}
  </div>;
}
