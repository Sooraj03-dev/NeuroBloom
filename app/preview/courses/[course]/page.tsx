import { WorkspaceScreen } from '@/components/workspace-screen';
import { previewCatalog } from '@/lib/catalog';
import { emptySnapshot } from '@/lib/learning';

export default async function PreviewCourse({params}:{params:Promise<{course:string}>}) {
  const {course}=await params;
  return <WorkspaceScreen section="courses" courseId={course} catalog={previewCatalog} snapshot={emptySnapshot()} preview/>;
}
