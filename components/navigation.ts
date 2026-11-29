import { LayoutDashboard, Map, BookOpen, CalendarDays, RotateCcw, FolderKanban, UsersRound, ChartNoAxesCombined, Award, NotebookPen, Settings, CodeXml, Sigma, GitFork, Network, Sparkles, MessageSquareText } from 'lucide-react';

export const navGroups = [
  {label:'WORKSPACE',items:[
    {slug:'dashboard',label:'Dashboard',icon:LayoutDashboard},
    {slug:'roadmap',label:'My Learning Roadmap',icon:Map},
    {slug:'courses',label:'Coursera Courses',icon:BookOpen},
    {slug:'planner',label:'Weekly Planner',icon:CalendarDays},
    {slug:'revision',label:'Revision Centre',icon:RotateCcw},
    {slug:'projects',label:'Project Portfolio',icon:FolderKanban},
  ]},
  {label:'GROWTH',items:[
    {slug:'study-together',label:'Study Together',icon:UsersRound},
    {slug:'analytics',label:'Analytics',icon:ChartNoAxesCombined},
    {slug:'achievements',label:'Achievements',icon:Award},
  ]},
  {label:'PERSONAL',items:[
    {slug:'notes',label:'Notes',icon:NotebookPen},
    {slug:'settings',label:'Settings',icon:Settings},
  ]},
];
export const phaseIcons = {python:CodeXml,math:Sigma,ml:GitFork,deep:Network,genai:Sparkles,nlp:MessageSquareText};
export function pageLink(slug:string,preview:boolean) {
  if (preview) return slug==='dashboard'?'/':'/preview/'+slug;
  return '/'+slug;
}
