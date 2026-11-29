import { WorkspaceScreen } from '@/components/workspace-screen';
import { SetupPanel } from '@/components/setup-panel';
import { loadWorkspace } from '@/lib/workspace';
import { safeNext } from '@/lib/config';

export default async function Section({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<{phase?:string}>}) {
  const {section}=await params;
  const {phase}=await searchParams;
  const workspace=await loadWorkspace(safeNext('/'+section));
  return workspace?<WorkspaceScreen section={section} initialPhase={phase} {...workspace}/>:<SetupPanel/>;
}
