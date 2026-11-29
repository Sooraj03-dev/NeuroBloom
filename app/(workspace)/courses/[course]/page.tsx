import { WorkspaceScreen } from '@/components/workspace-screen';
import { SetupPanel } from '@/components/setup-panel';
import { loadWorkspace } from '@/lib/workspace';
import { safeNext } from '@/lib/config';

export default async function Course({params}:{params:Promise<{course:string}>}) {
  const {course}=await params;
  const workspace=await loadWorkspace(safeNext('/courses/'+course));
  return workspace?<WorkspaceScreen section="courses" courseId={course} {...workspace}/>:<SetupPanel/>;
}
