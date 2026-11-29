import source from './catalog-source.json';

export type Phase = {id:string; position:number; title:string; short:string; color:string; description:string; specialization_url:string|null};
export type Month = {month:number; title:string; focus:string};
export type Topic = {id:string; position:number; title:string};
export type Task = Topic & {kind:'assignment'|'quiz'|'revision'};
export type Module = {id:string; position:number; title:string; topics:Topic[]; tasks:Task[]};
export type Course = {
  id:string; phase_id:string; month:number; position:number; title:string; provider:string; instructor:string|null;
  url:string; description:string; target_weeks:number|null; modules:Module[];
};
export type Template = {id:string; position:number; title:string; description:string; skills:string; libraries:string};
export type Catalog = {phases:Phase[]; months:Month[]; courses:Course[]; projects:Template[]};

type CourseSource = [string,string,number,string,string,string,string,string,[string,string,string,string][]];
export const previewCatalog: Catalog = {
  phases:source.phases.map((v,i)=>({...v,position:i+1,specialization_url:v.specialization_url??null})),
  months:source.months.map((v,i)=>({...v,month:i+1})),
  projects:source.projects.map(([id,title,description,skills,libraries],i)=>({id,position:i+1,title,description,skills,libraries})),
  courses:(source.courses as CourseSource[]).map(([id,phase_id,month,title,provider,instructor,path,description,modules],i)=>({
    id,phase_id,month,title,provider,instructor,description,position:i+1,
    target_weeks:id==='python-data'?2:null,url:'https://www.coursera.org/learn/'+path,
    modules:modules.map(([name,topics,assignment,quiz],j)=>{
      const module = id+'-'+(j+1);
      return {
        id:module, position:j+1, title:name,
        topics:topics.split('|').map((topic,k)=>({id:module+'-t'+(k+1),title:topic,position:k+1})),
        tasks:(['assignment','quiz','revision'] as const).map((kind,k)=>({id:module+'-'+kind,kind,position:k+1,
          title:[assignment,quiz,'Recall the key ideas in '+name.toLowerCase()+' and redo one exercise from memory.'][k]}))
      };
    })
  })),
};

