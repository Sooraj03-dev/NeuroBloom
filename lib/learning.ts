import type { Catalog, Course, Module } from './catalog';

export type Profile = {id:string; display_name:string; avatar_url:string|null; degree:string; specialization:string;
  weekly_minutes:number; weekly_minutes_ceiling:number; daily_minutes:number; timezone:string; learning_start:string};
export type Session = {id:string; course_id:string|null; minutes:number; category:string; study_date:string; note?:string|null};
export type Revision = {id:string; topic_id:string; round:number; scheduled_for:string; confidence:number; difficult:boolean; completed_at:string|null};
export type Project = {id:string; template_id:string|null; title:string; description:string; skills:string; languages:string;
  libraries:string; dataset:string; repository:string; status:string; started_on:string|null; completed_on:string|null;
  metrics:string; screenshots:string; documentation:string; shared:boolean};
export type Note = {id:string; course_id:string|null; title:string; body:string; updated_at:string};
export type Partner = {id:string; name:string; avatar:string|null; topics:number; tasks:number; completed_courses:string[];
  study_days:{study_date:string;minutes:number}[]; today:string; revisions:number; projects:number; shared_projects:string[];
  achievements:{title:string;earned_at:string}[]};
export type Snapshot = {profile:Profile;
  topics:{topic_id:string; status:'completed'|'revised'; completed_at:string}[];
  tasks:{task_id:string; completed_at:string}[]; sessions:Session[]; revisions:Revision[];
  notes:Note[]; projects:Project[]; goals:{week_of:string;item:string}[];
  achievements:{code:string;title:string;earned_at:string}[];
  activities:{event:string;label:string;created_at:string}[]; group_id:string|null; partners:Partner[]};

export const weekPlan = [
  {day:'Monday', type:'New learning', tasks:['Watch a course lesson','Summarise new concepts','Update the module checklist']},
  {day:'Tuesday', type:'Programming', tasks:['Practise with a Python library','Implement an ML algorithm','Review and test your code']},
  {day:'Wednesday', type:'New learning', tasks:['Watch a course lesson','Work on an assignment','Attempt a quiz']},
  {day:'Thursday', type:'Mathematics & concepts', tasks:['Solve a mathematical problem','Review a difficult concept','Verify the result in Python']},
  {day:'Friday', type:'Project development', tasks:['Run a project experiment','Record model results','Commit progress to GitHub']},
  {day:'Saturday', type:'Weekly revision', tasks:['Review the week’s notes','Redo a coding problem','Reattempt missed questions','Finish a pending assignment']},
  {day:'Sunday', type:'Assessment & revision', tasks:['Take a self-assessment','Revise one coding concept','Review mistakes','Plan next week']},
];
export const careerTasks = [
  'Publish a reproducible project with data and setup instructions',
  'Write a README that explains the problem, metrics and limitations',
  'Pin three relevant repositories on GitHub',
  'Practise explaining one project in an interview',
  'Review core ML concepts and complete a mock interview',
  'Tailor your résumé and shortlist internship opportunities',
];
export const badges = [
  {code:'first-topic', title:'First Blossom', goal:'Complete or revise your first topic.'},
  {code:'first-session', title:'Steady Beginnings', goal:'Log your first study session.'},
  {code:'first-revision', title:'Deepened Roots', goal:'Finish your first scheduled revision.'},
  {code:'first-project', title:'Portfolio in Bloom', goal:'Complete your first portfolio project.'},
];

export function dateKey(date = new Date(), zone = 'Asia/Kolkata') {
  const format = new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
  return format.format(date);
}
export function addDays(day:string, n:number) {
  const date = new Date(day+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+n);
  return date.toISOString().slice(0,10);
}
export function weekStart(day:string) {
  return addDays(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7));
}
export function dateLabel(day:string, options:Intl.DateTimeFormatOptions={month:'short',day:'numeric'}) {
  return new Intl.DateTimeFormat('en-GB',{...options,timeZone:'UTC'}).format(new Date(day.slice(0,10)+'T12:00:00Z'));
}
export function hours(minutes:number) {
  return Number((minutes/60).toFixed(1))+'h';
}
export function weeklyTarget(profile:Profile) {
  const {weekly_minutes,weekly_minutes_ceiling}=profile;
  return weekly_minutes===weekly_minutes_ceiling?hours(weekly_minutes):hours(weekly_minutes).slice(0,-1)+'–'+hours(weekly_minutes_ceiling);
}
export function percent(done:number,total:number) {
  if (!total) return 0;
  return done===total?100:Math.min(99,Math.floor(done/total*100));
}
// Coursework determines completion. Practice can contribute up to one fifth of the remaining distance.
export function growthProgress(done:number,total:number,minutes:number) {
  if (!total) return 0;
  if (done>=total) return 100;
  const coursework=done/total;
  const practice=Math.min(minutes/(32*630),1);
  return Math.min(99.99,(coursework+(1-coursework)*practice*.2)*100);
}

export function growthLabel(value:number) {
  if (value>0&&value<.01) return '<0.01%';
  if (value<1) return Number(value.toFixed(2))+'%';
  return Number((Math.floor(value*10)/10).toFixed(1))+'%';
}
export function streak(days:string[],today:string) {
  const done = new Set(days);
  let day = done.has(today)?today:addDays(today,-1);
  let count=0;
  while(done.has(day)) {count++;day=addDays(day,-1);}
  return count;
}
export function checklist(snapshot:Snapshot) {
  return new Set([...snapshot.topics.map(t=>t.topic_id),...snapshot.tasks.map(t=>t.task_id)]);
}
export function moduleCounts(module:Module, done:Set<string>) {
  const items=[...module.topics,...module.tasks];
  return {total:items.length,done:items.filter(t=>done.has(t.id)).length};
}
export function courseCounts(course:Course,done:Set<string>) {
  return course.modules.reduce((all,m)=>{
    const count=moduleCounts(m,done);
    return {total:all.total+count.total,done:all.done+count.done};
  },{total:0,done:0});
}
export function learningStats(catalog:Catalog,snapshot:Snapshot) {
  const done=checklist(snapshot);
  const courses=catalog.courses.map(course=>({...course,...courseCounts(course,done)}));
  const current=courses.find(course=>course.done<course.total);
  const module=current?.modules.find(m=>{const count=moduleCounts(m,done);return count.done<count.total;});
  const next=module&&[...module.topics,...module.tasks].find(t=>!done.has(t.id));
  const all=courses.reduce((sum,c)=>sum+c.total,0);
  const completed=courses.filter(c=>c.done===c.total&&c.total>0).length;
  const today=dateKey(new Date(),snapshot.profile.timezone);
  const week=weekStart(today);
  const studyMinutes=snapshot.sessions.reduce((sum,s)=>sum+s.minutes,0);
  const weekMinutes=snapshot.sessions.filter(s=>s.study_date>=week&&s.study_date<=today).reduce((sum,s)=>sum+s.minutes,0);
  const dayStreak=streak(snapshot.sessions.map(s=>s.study_date),today);
  const start=new Date(snapshot.profile.learning_start+'T12:00:00Z');
  const effortMonth=Math.max(1,Math.min(8,Math.floor((Date.parse(today+'T12:00:00Z')-start.getTime())/2629746000)+1));
  const expected=courses.filter(c=>c.month<effortMonth).reduce((sum,c)=>sum+c.total,0);
  const finishedInPlan=courses.filter(c=>c.month<effortMonth).reduce((sum,c)=>sum+c.done,0);
  const upcoming=courses.flatMap(c=>c.modules.flatMap(m=>m.tasks.filter(t=>t.kind==='quiz'&&!done.has(t.id)).map(t=>({...t,course:c}))));
  return {current,module,next,all,done,completed,courses,today,week,studyMinutes,weekMinutes,dayStreak,effortMonth,upcoming,
    progress:percent(done.size,all),growth:growthProgress(done.size,all,studyMinutes),onTrack:finishedInPlan>=expected};
}

export function emptySnapshot(): Snapshot {
  return {profile:{id:'preview',display_name:'Sooraj',avatar_url:null,degree:'BTech in Artificial Intelligence and Machine Learning',
    specialization:'NLP & LLM Engineering',weekly_minutes:630,weekly_minutes_ceiling:840,daily_minutes:105,timezone:'Asia/Kolkata',learning_start:dateKey()},
    topics:[],tasks:[],sessions:[],revisions:[],notes:[],projects:[],goals:[],achievements:[],activities:[],group_id:null,partners:[]};
}
