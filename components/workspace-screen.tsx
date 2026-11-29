'use client';

import { notFound } from 'next/navigation';
import type { Catalog } from '@/lib/catalog';
import type { Snapshot } from '@/lib/learning';
import { Shell } from './shell';
import { Dashboard } from './dashboard';
import { CourseCatalog, CourseDetails, Roadmap, Planner, RevisionPage, ProjectsPage, NotesPage, Achievements, SettingsPage } from './learning-pages';
import { PartnerPage } from './partner';
import { Analytics } from './analytics';
import { StudyWorkspace, useStudy } from './study-workspace';

const pages={
  dashboard:Dashboard, roadmap:Roadmap, courses:CourseCatalog, planner:Planner, revision:RevisionPage,
  projects:ProjectsPage, 'study-together':PartnerPage, analytics:Analytics, achievements:Achievements,
  notes:NotesPage, settings:SettingsPage, profile:SettingsPage,
};

type ScreenProps={section:string;catalog:Catalog;snapshot:Snapshot;preview?:boolean;courseId?:string;initialPhase?:string};
export function WorkspaceScreen(props:ScreenProps) {
  return <StudyWorkspace key={props.snapshot.profile.id} catalog={props.catalog} snapshot={props.snapshot} preview={!!props.preview}>
    <ScreenContent {...props}/>
  </StudyWorkspace>;
}

function ScreenContent({section,catalog,preview=false,courseId,initialPhase}:ScreenProps) {
  const {snapshot}=useStudy();
  if (!Object.hasOwn(pages,section)) notFound();
  const Page=pages[section as keyof typeof pages];
  const course=courseId?catalog.courses.find(c=>c.id===courseId):null;
  if(courseId&&!course)notFound();
  const props={catalog,snapshot,preview};
  return <Shell section={section==='profile'?'settings':section} {...props}>{course?<CourseDetails key={course.id} {...props} course={course}/>:
    section==='profile'?<SettingsPage {...props} profileOnly/>:
    section==='courses'?<CourseCatalog {...props} key={initialPhase} initialPhase={initialPhase}/>:<Page {...props}/>}</Shell>;
}
