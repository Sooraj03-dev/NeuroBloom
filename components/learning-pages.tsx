'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronDown, ChevronRight, ExternalLink, Search, Sprout, Check, NotebookPen, CalendarDays, Plus, Trash2, Pencil, Clock3, Award, FolderGit2, BriefcaseBusiness, Settings2, RotateCcw } from 'lucide-react';
import type { Catalog, Course, Template } from '@/lib/catalog';
import { addDays, badges, careerTasks, checklist, courseCounts, dateLabel, hours, learningStats, moduleCounts, percent, weekPlan, weekStart, weeklyTarget, type Snapshot, type Note, type Project, type Revision } from '@/lib/learning';
import { Avatar, Blossom } from './brand';
import { Button, Progress } from './ui/primitives';
import { ChecklistRow, Form, FormDialog, SimpleAction } from './forms';
import { MonthTimeline } from './dashboard';
import { LogStudy, useStudy } from './study-workspace';
import { PageHeading } from './partner';
import { pageLink, phaseIcons } from './navigation';

type PageProps={catalog:Catalog;snapshot:Snapshot;preview:boolean};

function Empty({children,icon}:{children:React.ReactNode;icon?:React.ReactNode}) {
  return <div className="empty-state">{icon??<Blossom/>}<p>{children}</p></div>;
}

function CourseCard({course,catalog,snapshot,preview}:{course:Course}&PageProps) {
  const phase=catalog.phases.find(p=>p.id===course.phase_id);
  const Icon=phaseIcons[course.phase_id as keyof typeof phaseIcons]??BookOpen;
  const {total,done}=courseCounts(course,checklist(snapshot));
  return <Link className="panel course-card" href={pageLink('courses/'+course.id,preview)}>
    <div className="course-card-top"><span className={'tile-icon tone-'+(phase?.color??'rose')}><Icon size={21}/></span><ChevronRight size={17}/></div>
    <span className="phase-pill">Month {course.month} · {phase?.short}</span><h2>{course.title}</h2><p>{course.provider}</p>
    <div className="course-progress-line"><span>{done} of {total} items</span><strong>{percent(done,total)}%</strong></div>
    <Progress value={percent(done,total)} label={course.title+' progress'}/>
  </Link>;
}

export function CourseCatalog(props:PageProps & {initialPhase?:string}) {
  const [phase,setPhase]=useState(()=>props.catalog.phases.some(p=>p.id===props.initialPhase)?props.initialPhase!:'all');
  const [query,setQuery]=useState('');
  const courses=props.catalog.courses.filter(c=>(phase==='all'||c.phase_id===phase)&&
    [c.title,c.provider,...c.modules.flatMap(m=>m.topics.map(t=>t.title))].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="section-stack">
    <PageHeading title="Coursera Courses" description="Your curated AI and machine learning course library."/>
    <div className="filter-bar">
      <label className="search-field"><Search size={18}/><input aria-label="Filter courses" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a course or topic"/></label>
      <label className="sr-only" htmlFor="phase-filter">Phase</label>
      <select id="phase-filter" value={phase} onChange={e=>setPhase(e.target.value)}><option value="all">All phases</option>{props.catalog.phases.map(p=><option value={p.id} key={p.id}>{p.title}</option>)}</select>
    </div>
    {courses.length?<div className="three-grid">{courses.map(c=><CourseCard key={c.id} {...props} course={c}/>)}</div>:
      <section className="panel"><Empty>No courses match your search.</Empty></section>}
  </div>;
}

export function CourseDetails({course,...props}:{course:Course}&PageProps) {
  const {catalog,snapshot,preview}=props;
  const stats=learningStats(catalog,snapshot);
  const done=stats.done;
  const phase=catalog.phases.find(p=>p.id===course.phase_id);
  const courseProgress=courseCounts(course,done);
  const current=course.modules.find(m=>{const count=moduleCounts(m,done);return count.done<count.total;})?.id??course.modules[0]?.id;
  const [opened,setOpened]=useState(()=>new Set([current]));
  const phaseLink=phase?.specialization_url;
  return <div className="section-stack">
    <Link href={pageLink('courses',preview)} className="text-link">All Coursera courses</Link>
    <section className="panel course-hero"><span className="phase-pill">Month {course.month} · {phase?.short}</span>
      <h1>{course.title}</h1><p className="course-byline">{course.provider}{course.instructor?' · '+course.instructor:''}{course.target_weeks?' · '+course.target_weeks+' week target':''}</p>
      <p>{course.description}</p>
      <div className="inline-actions"><Button asChild><a href={course.url} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Open on Coursera</a></Button>
        {phaseLink&&<Button variant="outline" asChild><a href={phaseLink} target="_blank" rel="noreferrer">View specialization</a></Button>}
      </div>
      <div className="course-progress-line"><span>{courseProgress.done} of {courseProgress.total} items completed</span><strong>{percent(courseProgress.done,courseProgress.total)}%</strong></div>
      <Progress value={percent(courseProgress.done,courseProgress.total)} label="Course checklist progress"/>
    </section>
    <section className="section-stack">
      <div className="panel-head"><div><h2>Learning checklist</h2><p>Work through the topics, then complete the practice, self-quiz and revision.</p></div></div>
      {course.modules.map(m=>{
        const count=moduleCounts(m,done);
        const expanded=opened.has(m.id);
        return <section className="panel module" key={m.id} id={m.id}>
          <button className="module-heading" type="button" aria-expanded={expanded} aria-controls={m.id+'-body'} onClick={()=>setOpened(previous=>{
            const next=new Set(previous);
            if(next.has(m.id))next.delete(m.id);else next.add(m.id);
            return next;
          })}><span className={'tile-icon '+(count.done===count.total?'tone-sage':'tone-lavender')}>{count.done===count.total?<Check size={18}/>:<BookOpen size={18}/>}</span>
          <span><b>{m.title}</b><small>{count.done} of {count.total} items</small></span><ChevronDown className={expanded?'rotated':''} size={18}/></button>
          {expanded&&<div className="module-body" id={m.id+'-body'}>
            <h3>Topics</h3>{m.topics.map(t=><ChecklistRow key={t.id} id={t.id} title={t.title} status={snapshot.topics.find(p=>p.topic_id===t.id)?.status??'pending'} preview={preview}/>)}
            <h3>Practice & revision</h3>{m.tasks.map(t=><ChecklistRow key={t.id} id={t.id} title={t.kind[0].toUpperCase()+t.kind.slice(1)+' · '+t.title}
              status={done.has(t.id)?'completed':'pending'} intent="task" preview={preview}/>)}
          </div>}
        </section>;
      })}
    </section>
    <NotesPage {...props} course={course}/>
  </div>;
}

export function Roadmap(props:PageProps) {
  const stats=learningStats(props.catalog,props.snapshot);
  return <div className="section-stack">
    <PageHeading title="My Learning Roadmap" description="Eight flexible months of Python, mathematics, ML and language engineering."/>
    <section className="panel">
      <div className="panel-head"><div><h2>Your eight-month plan</h2><p>Month {stats.effortMonth} · {stats.onTrack?'On track for your planned pace':'Earlier coursework is still open'}</p></div><span className="phase-pill">{stats.progress}% complete</span></div>
      <MonthTimeline {...props}/>
    </section>
    <div className="phase-strip">{props.catalog.phases.map(phase=><Link href={pageLink('courses',props.preview)+'?phase='+phase.id} className={'phase-pill tone-'+phase.color} key={phase.id}>{phase.short}</Link>)}</div>
    {props.catalog.months.map(m=><section id={'month-'+m.month} key={m.month} className="section-stack">
      <div className="panel-head"><div><span className="phase-pill">Month {m.month}</span><h2>{m.title}</h2><p>{m.focus}</p></div></div>
      <div className="three-grid">{props.catalog.courses.filter(c=>c.month===m.month).map(c=><CourseCard key={c.id} course={c} {...props}/>)}</div>
    </section>)}
  </div>;
}

export function Planner(props:PageProps) {
  const {removePreviewSession}=useStudy();
  const {catalog,snapshot,preview}=props;
  const stats=learningStats(catalog,snapshot);
  const [offset,setOffset]=useState(0);
  const start=addDays(weekStart(stats.today),offset*7);
  const end=addDays(start,6);
  const list=snapshot.sessions.filter(s=>s.study_date>=start&&s.study_date<=end);
  const logged=list.reduce((sum,s)=>sum+s.minutes,0);
  const done=new Set(snapshot.goals.filter(g=>g.week_of===start).map(g=>g.item));
  return <div className="section-stack">
    <PageHeading title="Weekly Planner" description="Study on weekdays and set aside the weekend for revision and assessment.">
      <LogStudy variant="primary"/>
    </PageHeading>
    <section className="panel">
      <div className="panel-head"><div><h2>{dateLabel(start)} – {dateLabel(end)}</h2><p>{hours(logged)} studied · {weeklyTarget(snapshot.profile)} weekly target · {snapshot.profile.daily_minutes} min/day plan</p></div>
        <div className="inline-actions"><Button variant="outline" onClick={()=>setOffset(x=>x-1)}>Previous</Button><Button variant="outline" onClick={()=>setOffset(x=>x+1)}>Next</Button></div>
      </div>
      <Progress value={Math.min(100,Math.round(logged/snapshot.profile.weekly_minutes*100))} label="Weekly study target minimum"/>
    </section>
    <div className="planner-grid">{weekPlan.map((day,i)=><section id={day.day.toLowerCase()} className={'panel day-card '+(i>4?'revision-day':'')} key={day.day}>
      <div className="panel-head"><div><h2>{day.day}</h2><p>{day.type}</p></div><span className="phase-pill">{dateLabel(addDays(start,i))}</span></div>
      {day.tasks.map((task,j)=><ChecklistRow key={start+task} id={i+'-'+j} title={task} status={done.has(i+'-'+j)?'completed':'pending'} preview={preview} intent="goal" extra={{week:start,item:i+'-'+j}}/>)}
    </section>)}</div>
    <section className="panel">
      <div className="panel-head"><div><h2>Study journal</h2><p>Sessions logged for this week.</p></div></div>
      {list.length?list.map(s=><div className="record-row" key={s.id}><span className="tile-icon tone-lavender"><Clock3 size={17}/></span>
        <div><h3>{s.category} · {s.minutes} min</h3><p>{dateLabel(s.study_date)}{s.course_id?' · '+catalog.courses.find(c=>c.id===s.course_id)?.title:''}</p>{s.note&&<p className="journal-note">{s.note}</p>}</div>
        {preview?<Button variant="ghost" onClick={()=>removePreviewSession(s.id)}>Remove</Button>:<SimpleAction label="Remove" variant="ghost" intent="delete-session" values={{id:s.id}} confirm="Remove this study log?"/>}
      </div>):<Empty icon={<Clock3/>}>No sessions logged this week.</Empty>}
    </section>
  </div>;
}

export function RevisionPage({catalog,snapshot,preview}:PageProps) {
  const stats=learningStats(catalog,snapshot);
  const topics=catalog.courses.flatMap(c=>c.modules.flatMap(m=>m.topics.map(t=>({...t,course:c.title}))));
  const [filter,setFilter]=useState('pending');
  const list=snapshot.revisions.filter(r=>filter==='all'||(filter==='pending'&&!r.completed_at)||(filter==='completed'&&r.completed_at)||(filter==='difficult'&&r.difficult));
  const date=addDays(stats.today,7);
  const scheduledThisWeek=snapshot.revisions.filter(r=>r.scheduled_for>=stats.week&&r.scheduled_for<=addDays(stats.week,6));
  const doneThisWeek=scheduledThisWeek.filter(r=>r.completed_at).length;
  function revisionForm(close:()=>void,revision?:Revision) {
    return <Form intent="revision" onSuccess={close} submit={revision?'Update revision':'Schedule revision'}>
      <input type="hidden" name="id" value={revision?.id??''}/>
      <label>Topic<select required name="topic" defaultValue={revision?.topic_id??''}><option value="" disabled>Choose a topic</option>{topics.map(t=><option value={t.id} key={t.id}>{t.title} · {t.course}</option>)}</select></label>
      <div className="form-grid">
        <label>Revision round<select name="round" defaultValue={revision?.round??1}><option value="1">First revision</option><option value="2">Second revision</option><option value="3">Third revision</option></select></label>
        <label>Scheduled date<input type="date" required name="date" defaultValue={revision?.scheduled_for??date}/></label>
      </div>
      <label>Confidence<select name="confidence" defaultValue={revision?.confidence??3}>{[1,2,3,4,5].map(v=><option key={v} value={v}>{v} / 5</option>)}</select></label>
      <label className="check-label"><input type="checkbox" name="difficult" defaultChecked={revision?.difficult}/> Flag as difficult</label>
    </Form>;
  }
  return <div className="section-stack">
    <PageHeading title="Revision Centre" description="Schedule repeat reviews and keep track of the topics that need more practice.">
      <FormDialog preview={preview} label="Schedule revision" icon={<Plus size={17}/>} title="Schedule a revision">{close=>revisionForm(close)}</FormDialog>
    </PageHeading>
    <section className="panel">
      <div className="panel-head"><div><h2>This week’s revision</h2><p>{doneThisWeek} of {scheduledThisWeek.length} scheduled reviews complete</p></div><span className="tile-icon tone-sage"><RotateCcw size={20}/></span></div>
      <Progress value={percent(doneThisWeek,scheduledThisWeek.length)} label="Weekly revision completion"/>
    </section>
    <div className="filter-tabs" role="group" aria-label="Revision filter">{['pending','completed','difficult','all'].map(value=><Button key={value} variant={filter===value?'soft':'ghost'} onClick={()=>setFilter(value)} aria-pressed={filter===value}>{value[0].toUpperCase()+value.slice(1)}</Button>)}</div>
    <section className="panel">
      {list.length?list.map(r=>{
        const topic=topics.find(t=>t.id===r.topic_id);
        return <div className="record-row revision-row" key={r.id}>
          <span className={'tile-icon '+(r.completed_at?'tone-sage':'tone-rose')}>{r.completed_at?<Check size={17}/>:<CalendarDays size={17}/>}</span>
          <div><h3>{topic?.title??'Topic'}</h3><p>Round {r.round} · {dateLabel(r.scheduled_for)} · Confidence {r.confidence}/5{r.difficult?' · Difficult':''}{r.completed_at?' · Completed '+dateLabel(r.completed_at):''}</p></div>
          <div className="inline-actions">
            <ChecklistRow id={r.id} title={r.completed_at?'Done':'Complete'} intent="revision-complete" status={r.completed_at?'completed':'pending'} preview={preview}/>
            <FormDialog label="Edit" variant="ghost" title="Edit revision" icon={<Pencil size={15}/>}>{close=>revisionForm(close,r)}</FormDialog>
            <SimpleAction label="Remove" variant="ghost" intent="revision-delete" values={{id:r.id}} confirm="Remove this revision record?"/>
          </div>
        </div>;
      }):<Empty>No {filter==='all'?'':filter+' '}revisions yet.</Empty>}
    </section>
  </div>;
}

export function NotesPage({catalog,snapshot,preview,course}:PageProps & {course?:Course}) {
  const notes=snapshot.notes.filter(n=>!course||n.course_id===course.id);
  function noteForm(close:()=>void,note?:Note) {
    return <Form intent="note" onSuccess={close} submit="Save note">
      <input type="hidden" name="id" value={note?.id??''}/>
      <label>Title<input name="title" maxLength={160} required defaultValue={note?.title}/></label>
      <label>Course<select name="course" defaultValue={note?.course_id??course?.id??''}><option value="">General note</option>{catalog.courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <label>Note<textarea name="body" rows={7} required maxLength={30000} defaultValue={note?.body}/></label>
    </Form>;
  }
  return <section className={course?'panel section-stack':'section-stack'}>
    {course?<div className="panel-head"><div><h2>Private course notes</h2><p>Capture ideas from this course.</p></div>
      <FormDialog label="New note" title="New course note" variant="outline" preview={preview} icon={<Plus size={17}/>}>{close=>noteForm(close)}</FormDialog></div>:
      <PageHeading title="Notes" description="Keep a private notebook for concepts, experiments and questions.">
        <FormDialog label="New note" title="New note" preview={preview} icon={<Plus size={17}/>}>{close=>noteForm(close)}</FormDialog>
      </PageHeading>}
    {notes.length?<div className="two-grid">{notes.map(n=><article key={n.id} className="panel note-card">
      <span className="phase-pill">{n.course_id?catalog.courses.find(c=>c.id===n.course_id)?.title:'General'}</span>
      <h2>{n.title}</h2><details><summary>Read note</summary><p className="note-body">{n.body}</p></details>
      <div className="inline-actions"><FormDialog label="Edit" title="Edit note" variant="outline" icon={<Pencil size={15}/>}>{close=>noteForm(close,n)}</FormDialog>
        <SimpleAction label="Delete" intent="note-delete" values={{id:n.id}} variant="ghost" icon={<Trash2 size={15}/>} confirm="Permanently delete this note?"/></div>
    </article>)}</div>:
    <div className={course?'':'panel'}><Empty icon={<NotebookPen/>}>Saved notes will appear here.</Empty></div>}
  </section>;
}

function ProjectFields({close,project,template}:{close:()=>void;project?:Project;template?:Template}) {
  return <Form intent="project" submit="Save project" onSuccess={close}>
    <input type="hidden" name="id" value={project?.id??''}/><input type="hidden" name="template" value={template?.id??''}/>
    <label>Title<input maxLength={160} required name="title" defaultValue={project?.title??template?.title}/></label>
    <label>Description<textarea rows={2} name="description" defaultValue={project?.description??template?.description}/></label>
    <div className="form-grid">
      <label>Skills<input name="skills" defaultValue={project?.skills??template?.skills}/></label><label>Languages<input name="languages" defaultValue={project?.languages??'Python'}/></label>
      <label>Libraries<input name="libraries" defaultValue={project?.libraries??template?.libraries}/></label><label>Dataset<input name="dataset" defaultValue={project?.dataset}/></label>
      <label>GitHub repository<input type="url" name="repository" placeholder="https://github.com/…" defaultValue={project?.repository}/></label>
      <label>Status<select name="status" defaultValue={project?.status??'Planned'}><option>Planned</option><option>In progress</option><option>Completed</option></select></label>
      <label>Started<input type="date" name="start" defaultValue={project?.started_on??''}/></label><label>Completed<input type="date" name="completion" defaultValue={project?.completed_on??''}/></label>
    </div>
    <label>Evaluation metrics<textarea name="metrics" rows={2} defaultValue={project?.metrics}/></label>
    <label>Screenshot links<textarea name="screenshots" rows={2} defaultValue={project?.screenshots}/></label>
    <label>Documentation<textarea name="documentation" rows={3} defaultValue={project?.documentation}/></label>
    <label className="check-label"><input type="checkbox" name="shared" defaultChecked={project?.shared}/> Share the title as a milestone once completed</label>
  </Form>;
}

export function ProjectsPage({catalog,snapshot,preview}:PageProps) {
  const [filter,setFilter]=useState('all');
  const selectedTemplates=new Set(snapshot.projects.map(p=>p.template_id));
  const suggested=catalog.projects.filter(p=>!selectedTemplates.has(p.id));
  const mine=snapshot.projects.filter(p=>filter==='all'||p.status===filter);
  const savedCareer=new Set(snapshot.goals.filter(g=>g.week_of==='2000-01-03').map(g=>g.item));
  return <div className="section-stack">
    <PageHeading title="Project Portfolio" description="Turn your learning into reproducible projects and a stronger GitHub portfolio.">
      <FormDialog label="New project" title="New portfolio project" preview={preview} icon={<Plus size={17}/>}>{close=><ProjectFields close={close}/>}</FormDialog>
    </PageHeading>
    {!!snapshot.projects.length&&<section className="section-stack">
      <div className="panel-head"><div><h2>My projects</h2><p>{snapshot.projects.filter(p=>p.status==='Completed').length} completed</p></div>
        <select aria-label="Project status" value={filter} onChange={e=>setFilter(e.target.value)}>{['all','Planned','In progress','Completed'].map(s=><option value={s} key={s}>{s==='all'?'All statuses':s}</option>)}</select></div>
      <div className="three-grid">{mine.map(p=><article className="panel project-card" key={p.id}>
        <span className="phase-pill">{p.status}</span><h2>{p.title}</h2><p>{p.description}</p>
        {!!p.repository&&/^https:\/\/(www\.)?github\.com\//.test(p.repository)&&<a className="text-link" href={p.repository} target="_blank" rel="noreferrer">Open repository <ExternalLink size={14}/></a>}
        <details className="project-details"><summary>Project details</summary><dl>{[
          ['Skills',p.skills],['Languages',p.languages],['Libraries',p.libraries],['Dataset',p.dataset],
          ['Started',p.started_on&&dateLabel(p.started_on)],['Completed',p.completed_on&&dateLabel(p.completed_on)],
          ['Evaluation metrics',p.metrics],['Documentation',p.documentation],['Screenshot links',p.screenshots]
        ].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
        <div className="inline-actions"><FormDialog label="Edit project" title="Edit project" variant="outline" icon={<Pencil size={15}/>}>{close=><ProjectFields project={p} close={close}/>}</FormDialog>
          <SimpleAction label="Delete" intent="project-delete" values={{id:p.id}} variant="ghost" confirm="Permanently delete this project?"/></div>
      </article>)}</div>
      {!mine.length&&<div className="panel"><Empty>No projects with this status.</Empty></div>}
    </section>}
    {!!suggested.length&&<section className="section-stack">
      <div className="panel-head"><div><h2>Project ideas</h2><p>Start with a brief and make it your own.</p></div></div>
      <div className="three-grid">{suggested.map(t=><article className="panel project-card" key={t.id}>
        <span className="tile-icon tone-lavender"><FolderGit2 size={19}/></span><h2>{t.title}</h2><p>{t.description}</p><small>{t.libraries}</small>
        <FormDialog label="Start project" title={t.title} variant="outline" preview={preview}>{close=><ProjectFields template={t} close={close}/>}</FormDialog>
      </article>)}</div>
    </section>}
    <section className="panel">
      <div className="panel-head"><div><h2>Internship readiness</h2><p>{savedCareer.size} of {careerTasks.length} steps complete</p></div><span className="tile-icon tone-sage"><BriefcaseBusiness size={20}/></span></div>
      {careerTasks.map((item,i)=><ChecklistRow key={item} id={'career-'+i} title={item} status={savedCareer.has('career-'+i)?'completed':'pending'} intent="goal" preview={preview} extra={{week:'2000-01-03',item:'career-'+i}}/>)}
    </section>
  </div>;
}

export function Achievements({snapshot}:PageProps) {
  const unlocked=snapshot.achievements;
  const available=[...badges,...unlocked.filter(a=>a.code.startsWith('course-')).map(a=>({code:a.code,title:a.title,goal:'Completed the course checklist.'}))];
  return <div className="section-stack"><PageHeading title="Achievements" description="Celebrate the progress you’ve earned along the way."/>
    <div className="three-grid">{available.map((badge,i)=>{
      const record=unlocked.find(a=>a.code===badge.code);
      return <section className="panel badge-card" key={badge.code}>
        <span className={'tile-icon tone-'+(['rose','lavender','sage','peach'][i%4])}>{record?<Blossom size={24}/>:<Award size={23}/>}</span>
        <h2>{badge.title}</h2><p>{badge.goal}</p><span className="phase-pill">{record?'Earned '+dateLabel(record.earned_at):'In progress'}</span>
      </section>;
    })}</div>
  </div>;
}

export function SettingsPage({snapshot,preview,profileOnly=false}:PageProps &{profileOnly?:boolean}) {
  const p=snapshot.profile;
  return <div className="section-stack">
    <PageHeading title={profileOnly?'My Profile':'Settings'} description="Personalise your learning profile and study targets."/>
    <section className="panel settings-panel">
      <div className="panel-head"><div className="settings-avatar"><Avatar name={p.display_name} url={p.avatar_url} size="large"/><div><h2>{p.display_name}</h2><p>{p.specialization}</p></div></div><Settings2 size={20}/></div>
      {preview?<Button asChild><Link href="/sign-up">Create an account to personalise</Link></Button>:<Form intent="profile" submit="Save profile">
        <div className="form-grid">
          <label>Display name<input name="name" required maxLength={80} defaultValue={p.display_name}/></label>
          <label>Avatar URL<input type="url" name="avatar" defaultValue={p.avatar_url??''} placeholder="https://…"/></label>
          <label>Degree<input required name="degree" defaultValue={p.degree}/></label><label>Specialization<input required name="specialization" defaultValue={p.specialization}/></label>
          <label>Learning start date<input required type="date" name="start" defaultValue={p.learning_start}/></label><label>Time zone<input required name="timezone" defaultValue={p.timezone}/></label>
          <label>Weekly target minimum (minutes)<input required type="number" min="60" max="2520" name="weekly" defaultValue={p.weekly_minutes}/></label>
          <label>Weekly target maximum (minutes)<input required type="number" min="60" max="2520" name="weeklyMax" defaultValue={p.weekly_minutes_ceiling}/></label>
          <label>Daily study target (minutes)<input required type="number" min="15" max="360" name="daily" defaultValue={p.daily_minutes}/></label>
        </div>
      </Form>}
    </section>
    {!preview&&!profileOnly&&<section className="panel settings-panel"><div className="panel-head"><div><h2>Account access</h2><p>Request a password reset link for your account.</p></div></div><Button asChild variant="outline"><Link href="/forgot-password">Reset password</Link></Button></section>}
  </div>;
}
