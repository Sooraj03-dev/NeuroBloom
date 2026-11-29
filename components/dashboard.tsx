'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, Clock3, Flame, GraduationCap, Plus, Sprout, Target, UsersRound, ChevronRight, CodeXml, Flower2, CircleDashed, Check, NotebookPen, X, Timer } from 'lucide-react';
import type { Catalog } from '@/lib/catalog';
import { addDays, dateLabel, hours, learningStats, percent, weekPlan, weeklyTarget, type Snapshot } from '@/lib/learning';
import { Avatar, Blossom } from './brand';
import { CountUp } from './garden-motion';
import SakuraGarden from './sakura/SakuraGarden';
import { LogStudy, useStudy } from './study-workspace';
import { PartnerInvite, Kudos } from './partner-invite';
import { useBrowserState } from './browser-state';
import { Button, Progress } from './ui/primitives';
import { pageLink } from './navigation';
import { usePartner } from './partner';

export function MonthTimeline({catalog,snapshot,preview}:{catalog:Catalog;snapshot:Snapshot;preview:boolean}) {
  const stats=learningStats(catalog,snapshot);
  return <div className="timeline">
    {catalog.months.map(({month,title})=>{
      const courses=stats.courses.filter(course=>course.month===month);
      const complete=courses.length>0&&courses.every(c=>c.done===c.total&&c.total>0);
      const active=stats.current?.month===month;
      return <Link key={month} href={pageLink('roadmap',preview)+'#month-'+month} className={'timeline-month '+(active?'active ':'')+(complete?'complete':'')}
        title={title} aria-current={active?'step':undefined}>
        <span className="timeline-node">{complete?<Check size={17}/>:active?<Blossom size={18}/>:month}</span>
        <span>Month {month}</span><small>{title}</small>
      </Link>;
    })}
  </div>;
}

export function Dashboard({catalog,snapshot,preview}:{catalog:Catalog;snapshot:Snapshot;preview:boolean}) {
  const stats=learningStats(catalog,snapshot);
  const {current,module,next}=stats;
  const phase=catalog.phases.find(phase=>phase.id===current?.phase_id);
  const {openStudy,celebration,studyOpenedAt}=useStudy();
  const [dismissed,setDismissed]=useBrowserState('guide:'+snapshot.profile.id,false);
  const progress=current?percent(current.done,current.total):100;
  const partnerState=usePartner(snapshot,preview);
  const partner=partnerState.partners.find(p=>p.id!==snapshot.profile.id);
  const revisionDone=snapshot.revisions.filter(r=>r.completed_at&&r.completed_at.slice(0,10)>=stats.week&&r.completed_at.slice(0,10)<=stats.today).length;
  const projects=snapshot.projects.filter(p=>p.status==='Completed').length;
  const cards=[
    {label:'Overall progress',format:'growth' as const,value:stats.growth,meta:stats.done.size+' of '+stats.all+' items · study time included',icon:Target,tone:'rose',to:'roadmap'},
    {label:'Study this week',format:'hours' as const,value:stats.weekMinutes,meta:weeklyTarget(snapshot.profile)+' weekly target',icon:Clock3,tone:'lavender',to:'analytics'},
    {label:'Courses completed',format:'integer' as const,value:stats.completed,meta:'of '+catalog.courses.length+' courses on your roadmap',icon:GraduationCap,tone:'sage',to:'courses'},
    {label:'Learning streak',format:'integer' as const,value:stats.dayStreak,meta:stats.dayStreak===1?'day of consistent study':'days of consistent study',icon:Flame,tone:'peach',to:'planner'},
  ];
  return <div className="dashboard">
    <section className="welcome-hero">
      <SakuraGarden learnerId={snapshot.profile.id} overallProgress={stats.growth} learningStreak={stats.dayStreak} burstAt={studyOpenedAt}
        courses={stats.courses.map(c=>({id:c.id,title:c.title,phase:catalog.phases.find(p=>p.id===c.phase_id)?.position??1,
          progress:percent(c.done,c.total),href:pageLink('courses/'+c.id,preview)}))}/>
      <div className="hero-content">
        <p className="hero-date"><CalendarDays size={15}/>{dateLabel(stats.today,{weekday:'long',month:'long',day:'numeric'})}</p>
        <h1>Hello, {snapshot.profile.display_name.split(' ')[0]} <span className="hero-flower" aria-label="cherry blossom">🌸</span></h1>
        <p className="hero-subtitle">Every small step helps your knowledge blossom.</p>
        <div className="hero-actions">
          {current?<Button onClick={()=>openStudy({tab:'focus',courseId:current.id})}><BookOpen size={17}/> Continue learning</Button>:
            <Button asChild><Link href={pageLink('roadmap',preview)}>View roadmap</Link></Button>}
          <LogStudy/>
        </div>
      </div>
    </section>

    <div className="stat-grid">
      {cards.map(({label,value,meta,format,icon:Icon,tone,to},index)=><Link href={pageLink(to,preview)} className="stat-card" key={label}
        title={to==='roadmap'?'Completed learning items plus practice credit for up to 336 study hours. Finish all items to reach 100%.':undefined}
        style={{'--enter-delay':index*50+'ms'} as CSSProperties}>
        <div className="stat-top"><span className={'tile-icon tone-'+tone+(to==='planner'&&stats.dayStreak?' active-flame':'')}><Icon size={19}/>
          {to==='planner'&&celebration>0&&<span key={celebration} aria-hidden className="kudos-burst">{[0,1,2,3,4,5].map(n=><i key={n} style={{'--angle':n*60+'deg'} as CSSProperties}/>)}</span>}</span><span>{label}</span></div>
        <strong><CountUp value={value} format={format}/></strong>
        <small>{meta}</small>
        {to==='analytics'&&<div className="mini-week" aria-label="Days studied this week">{weekPlan.map((day,i)=>{
          const date=addDays(stats.week,i);
          const logged=snapshot.sessions.some(s=>s.study_date===date);
          return <span key={day.day} className={(logged?'studied ':'')+(date===stats.today?'today':'')}
            aria-label={day.day+(logged?', studied':', no session')} title={day.day+(logged?' · studied':'')}>{day.day[0]}</span>;
        })}</div>}
        {to==='roadmap'&&<Progress className="stat-progress" value={stats.growth} label="Overall progress"/>}
      </Link>)}
    </div>

    {!dismissed&&stats.growth===0&&<section className="quick-start" aria-label="Get started">
      <span className="guide-title"><Sprout size={18}/>Get started</span>
      <div className="guide-actions">
        {current&&next&&<Link href={pageLink('courses/'+current.id,preview)+'#'+module?.id}><BookOpen size={15}/>Open {next.title}</Link>}
        <button onClick={()=>openStudy({tab:'focus',courseId:current?.id})}><Timer size={15}/>25 min focus session</button>
        {!partner&&<PartnerInvite preview={preview} trigger={<button><UsersRound size={15}/>Invite a partner</button>}/>}
      </div>
      <button aria-label="Dismiss getting started guide" className="icon-button guide-close" onClick={()=>setDismissed(true)}><X size={16}/></button>
    </section>}

    <div className="dashboard-middle">
      <section className="panel current-panel">
        <div className="panel-head"><div><h2>Continue learning</h2><p>Pick up where you left off.</p></div><Link className="text-link" href={pageLink('courses',preview)}>All courses <ChevronRight size={15}/></Link></div>
        {current?<div className="current-course">
          <div className="course-overview">
            <span className="course-emblem"><CodeXml size={26}/></span>
            <div className="course-overview-info"><span className="phase-pill">Phase {phase?.position} · {phase?.short}</span>
              <h3><Link href={pageLink('courses/'+current.id,preview)}>{current.title}</Link></h3>
              <p>{current.provider} <span>·</span> Coursera</p>
            </div>
          </div>
          <div className="course-progress-line"><span>Course progress</span><strong>{progress}%</strong></div>
          <Progress value={progress} label="Course progress"/>
          {next&&<Link className="next-task" href={pageLink('courses/'+current.id,preview)+'#'+module?.id}>
            <span className="next-task-icon"><CircleDashed size={16}/></span><span><small>Next up · {module?.title}</small><strong>{next.title}</strong></span><ChevronRight size={17}/>
          </Link>}
        </div>:<div className="empty-state"><Blossom/> You’ve completed the roadmap.</div>}
      </section>

      <section className="panel together-panel">
        <div className="panel-head"><div><h2>Study together</h2><p>Share the journey with a friend.</p></div><span className="tile-icon tone-lavender"><UsersRound size={19}/></span></div>
        <div className="together-body">
          <div className="duo-avatar"><Avatar name={snapshot.profile.display_name} url={snapshot.profile.avatar_url} size="large"/>
            {partner?<Avatar name={partner.name} url={partner.avatar} size="large"/>:<span className="avatar avatar-large avatar-empty"><Plus size={20}/></span>}
            <span className="duo-blossom"><Flower2 size={16}/></span>
          </div>
          <h3>{partner?'Growing Together 🌸':'Room for one more'}</h3>
          <p>{partner?partner.name+' · '+hours(partner.study_days.filter(d=>d.study_date>=stats.week&&d.study_date<=stats.today).reduce((sum,d)=>sum+d.minutes,0))+' this week':
            'Invite a study partner to share milestones and stay in sync.'}</p>
          <div className="partner-actions">{partner?<><Button asChild variant="soft"><Link href={pageLink('study-together',preview)}><UsersRound size={16}/>View shared progress</Link></Button>
            <Kudos recipient={partner.id} viewer={snapshot.profile.id}/></>:<PartnerInvite preview={preview}/>}</div>
        </div>
      </section>
    </div>

    <section className="panel roadmap-panel">
      <div className="panel-head"><div><h2>Your learning roadmap</h2><p>Eight flexible months, from Python libraries to NLP engineering.</p></div><Link className="text-link" href={pageLink('roadmap',preview)}>View roadmap <ChevronRight size={15}/></Link></div>
      <MonthTimeline catalog={catalog} snapshot={snapshot} preview={preview}/>
    </section>

    <div className="dashboard-middle dashboard-bottom">
      <section className="panel">
        <div className="panel-head"><div><h2>This week</h2><p>{dateLabel(stats.week)} – {dateLabel(addDays(stats.week,6))} · {hours(stats.studyMinutes)} studied in total</p></div><Link className="text-link" href={pageLink('planner',preview)}>Open planner <ChevronRight size={15}/></Link></div>
        <div className="week-strip">{weekPlan.map((d,i)=>{
          const date=addDays(stats.week,i);
          const logged=snapshot.sessions.some(s=>s.study_date===date);
          return <Link key={d.day} href={pageLink('planner',preview)+'#'+d.day.toLowerCase()} title={d.type} className={(date===stats.today?'today ':'')+(i>4?'weekend':'')}>
            <span>{d.day.slice(0,3)}</span><b>{Number(date.slice(-2))}</b>{logged?<Check size={13}/>:i>4?<Sprout size={13}/>:<span className="week-dot"/>}
          </Link>;
        })}</div>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Learning milestones</h2><p>Small steps worth keeping track of.</p></div></div>
        <div className="milestone-links">
          <Link href={pageLink('courses',preview)}><BookOpen size={17}/><span>Topics completed</span><strong>{snapshot.topics.length}</strong></Link>
          <Link href={pageLink('revision',preview)}><NotebookPen size={17}/><span>Revisions this week</span><strong>{revisionDone}</strong></Link>
          <Link href={pageLink('projects',preview)}><Sprout size={17}/><span>Projects completed</span><strong>{projects}</strong></Link>
          {stats.upcoming[0]&&<Link href={pageLink('courses/'+stats.upcoming[0].course.id,preview)}><Target size={17}/><span>Next self-quiz</span><strong>Open</strong></Link>}
        </div>
      </section>
    </div>
  </div>;
}
