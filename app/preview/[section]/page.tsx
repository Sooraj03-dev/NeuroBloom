import { WorkspaceScreen } from '@/components/workspace-screen';
import { previewCatalog } from '@/lib/catalog';
import { emptySnapshot } from '@/lib/learning';

export default async function Preview({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<{phase?:string}>}) {
  const {section}=await params;
  const {phase}=await searchParams;
  return <WorkspaceScreen section={section} initialPhase={phase} catalog={previewCatalog} snapshot={emptySnapshot()} preview/>;
}
