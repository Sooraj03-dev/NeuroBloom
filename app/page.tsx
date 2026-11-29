import { redirect } from 'next/navigation';
import { WorkspaceScreen } from '@/components/workspace-screen';
import { previewCatalog } from '@/lib/catalog';
import { emptySnapshot } from '@/lib/learning';
import { identity } from '@/lib/supabase/server';

export default async function Home() {
  if (await identity()) redirect('/dashboard');
  return <WorkspaceScreen section="dashboard" catalog={previewCatalog} snapshot={emptySnapshot()} preview/>;
}
