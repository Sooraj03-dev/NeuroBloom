'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock, BookOpen, Sprout, RotateCcw } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import { addDays, dateLabel, hours, learningStats, percent, weekStart, type Snapshot } from '@/lib/learning';
import { PageHeading, usePartner } from './partner';

const palette={pink:'#b84f72',sage:'#79a48a',lavender:'#a78ac9',line:'#eee5ec',text:'#786d7c'};
const tooltipStyle={border:'1px solid #eee5ec',borderRadius:12,color:'#493748',background:'#fff'};

export function Analytics({catalog,snapshot,preview}:{catalog:Catalog;snapshot:Snapshot;preview:boolean}) {
  const [range,setRange]=useState('30');
  const stats=learningStats(catalog,snapshot);
  const partnerState=usePartner(snapshot,preview);
  const partner=partnerState.partners.find(p=>p.id!==snapshot.profile.id);
  const today=stats.today;
  const timezone=snapshot.profile.timezone;
  const localDate=(stamp:string)=>new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(stamp));
  const checkItems=[...snapshot.topics,...snapshot.tasks];
  const allDates=[...snapshot.sessions.map(s=>s.study_date),...checkItems.map(t=>localDate(t.completed_at)),
    ...snapshot.revisions.flatMap(r=>r.completed_at?[localDate(r.completed_at)]:[]),...snapshot.projects.flatMap(p=>p.completed_on?[p.completed_on]:[]),today].sort();
  const since=range==='all'?allDates[0]:addDays(today,1-Number(range));
  const inWindow=(date:string)=>date>=since&&date<=today;
  const daily=snapshot.sessions.filter(s=>inWindow(s.study_date));
  const revisions=snapshot.revisions.filter(r=>r.completed_at&&inWindow(localDate(r.completed_at)));
  const completedProjects=snapshot.projects.filter(p=>p.status==='Completed'&&(range==='all'||(p.completed_on&&inWindow(p.completed_on))));
  const topicNow=snapshot.topics.filter(topic=>inWindow(localDate(topic.completed_at))).length;
  const completedDays=new Map(checkItems.map(item=>['topic_id' in item?item.topic_id:item.task_id,localDate(item.completed_at)]));
  const completions=catalog.courses.flatMap(c=>{
    const dates=c.modules.flatMap(m=>[...m.topics,...m.tasks].map(t=>completedDays.get(t.id)));
    return dates.length&&dates.every(Boolean)?[dates.sort().at(-1)!]:[];
  }).filter(inWindow);
  const step=range==='7'?1:range==='30'?5:range==='90'?10:Math.max(1,Math.ceil((Date.parse(today)-Date.parse(since))/86400000/15));
  const trend=[];
  for(let cursor=since;cursor<=today;cursor=addDays(cursor,step)) {
    const end=addDays(cursor,step-1)>today?today:addDays(cursor,step-1);
    trend.push({label:dateLabel(end),progress:percent(checkItems.filter(t=>localDate(t.completed_at)<=end).length,stats.all),
      hours:+(daily.filter(s=>s.study_date>=cursor&&s.study_date<=end).reduce((sum,s)=>sum+s.minutes,0)/60).toFixed(2),
      revisions:revisions.filter(r=>{const day=localDate(r.completed_at!);return day>=cursor&&day<=end;}).length});
  }
  const monthlyMap=new Map<string,number>();
  for (const session of daily) {
    const month=session.study_date.slice(0,7);
    monthlyMap.set(month,(monthlyMap.get(month)??0)+session.minutes);
  }
  const monthly=[...monthlyMap.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([m,minutes])=>({label:dateLabel(m+'-01',{month:'short',year:'2-digit'}),hours:+(minutes/60).toFixed(2)}));
  const week=weekStart(today);
  const comparison=Array.from({length:7},(_,i)=>{
    const date=addDays(week,i);
    return {label:dateLabel(date,{weekday:'short'}),
      you:+(snapshot.sessions.filter(s=>s.study_date===date).reduce((sum,s)=>sum+s.minutes,0)/60).toFixed(2),
      partner:+((partner?.study_days.find(s=>s.study_date===date)?.minutes??0)/60).toFixed(2)};
  });
  const outputs=[{label:'Topics',number:topicNow},{label:'Courses',number:completions.length},{label:'Revisions',number:revisions.length},{label:'Projects',number:completedProjects.length}];
  const cards=[
    {label:'Study time',value:hours(daily.reduce((s,d)=>s+d.minutes,0)),icon:Clock,tone:'rose'},
    {label:'Topics completed',value:topicNow,icon:BookOpen,tone:'lavender'},
    {label:'Revisions complete',value:revisions.length,icon:RotateCcw,tone:'sage'},
    {label:'Projects completed',value:completedProjects.length,icon:Sprout,tone:'peach'}
  ];
  return <div className="section-stack">
    <PageHeading title="Analytics" description="See how your study sessions translate into consistent progress.">
      <select value={range} onChange={e=>setRange(e.target.value)} aria-label="Analytics date range">
        <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 3 months</option><option value="all">All time</option>
      </select>
    </PageHeading>
    <div className="stat-grid">{cards.map(({label,value,icon:Icon,tone})=><div className="stat-card" key={label}><div className="stat-top"><span className={'tile-icon tone-'+tone}><Icon size={19}/></span>{label}</div><strong>{value}</strong></div>)}</div>
    <div className="two-grid">
      <Chart title="Overall progress" description="Percentage of the roadmap checklist complete.">
        <LineChart data={trend}><CartesianGrid vertical={false} stroke={palette.line}/><XAxis dataKey="label" tick={{fill:palette.text,fontSize:12}}/><YAxis unit="%" domain={[0,100]} width={46}/>
          <Tooltip contentStyle={tooltipStyle}/><Line strokeWidth={3} type="monotone" dataKey="progress" name="Progress" stroke={palette.pink}/></LineChart>
      </Chart>
      <Chart title="Weekly study hours" description={partner?'This week with your study partner.':'Your study time this week.'}>
        <BarChart data={comparison}><CartesianGrid vertical={false} stroke={palette.line}/><XAxis dataKey="label" tick={{fill:palette.text,fontSize:12}}/><YAxis unit="h" width={42}/>
          <Tooltip contentStyle={tooltipStyle}/>{partner&&<Legend/>}<Bar dataKey="you" name="You" fill={palette.pink} radius={[5,5,0,0]}/>{partner&&<Bar dataKey="partner" name={partner.name} fill={palette.lavender} radius={[5,5,0,0]}/>}</BarChart>
      </Chart>
      <Chart title="Monthly study hours" description="Time logged each month in the selected range.">
        <BarChart data={monthly}><CartesianGrid vertical={false} stroke={palette.line}/><XAxis dataKey="label"/><YAxis unit="h" width={44}/>
          <Tooltip contentStyle={tooltipStyle}/><Bar dataKey="hours" name="Study hours" fill={palette.lavender} radius={[5,5,0,0]}/></BarChart>
      </Chart>
      <Chart title="Completion by activity" description="Topics, full courses, revisions and portfolio projects.">
        <BarChart data={outputs}><CartesianGrid vertical={false} stroke={palette.line}/><XAxis dataKey="label"/><YAxis allowDecimals={false} width={38}/>
          <Tooltip contentStyle={tooltipStyle}/><Bar dataKey="number" name="Completed" fill={palette.sage} radius={[5,5,0,0]}/></BarChart>
      </Chart>
      <Chart title="Revision consistency" description="Completed revision sessions in the selected range.">
        <LineChart data={trend}><CartesianGrid vertical={false} stroke={palette.line}/><XAxis dataKey="label"/><YAxis allowDecimals={false} width={38}/>
          <Tooltip contentStyle={tooltipStyle}/><Line strokeWidth={3} type="monotone" dataKey="revisions" name="Completed revisions" stroke={palette.sage}/></LineChart>
      </Chart>
    </div>
  </div>;
}

function Chart({title,description,children}:{title:string;description:string;children:React.ReactElement}) {
  return <section className="panel chart-panel"><div className="panel-head"><div><h2>{title}</h2><p>{description}</p></div></div>
    <div className="chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>{children}</ResponsiveContainer></div>
  </section>;
}
