import 'server-only';
import { cache } from 'react';
import { requireIdentity } from './supabase/server';
import type { Catalog } from './catalog';
import type { Snapshot } from './learning';

export const loadWorkspace = cache(async (next?:string) => {
  const {db}=await requireIdentity(next);
  const [catalog, snapshot] = await Promise.all([db.rpc('learning_catalog'),db.rpc('learning_snapshot')]);
  if (catalog.error || snapshot.error || !snapshot.data?.profile || !catalog.data?.courses?.length) return null;
  return { catalog: catalog.data as Catalog, snapshot: snapshot.data as Snapshot };
});
