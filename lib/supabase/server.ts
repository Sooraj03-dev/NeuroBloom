import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { configured, supabaseKey, supabaseUrl } from '@/lib/config';

export const serverClient = cache(async () => {
  if (!configured) throw Error('Supabase configuration is missing.');
  const jar = await cookies();
  return createServerClient(supabaseUrl!, supabaseKey!, { cookies: {
    getAll: () => jar.getAll(),
    setAll: (list) => {
      try { list.forEach(({name,value,options}) => jar.set(name,value,options)); }
      catch { /* Proxy refreshes sessions before Server Components render. */ }
    },
  } });
});

export const identity = cache(async () => {
  if (!configured) return null;
  const { data } = await (await serverClient()).auth.getClaims();
  return data?.claims?.sub ?? null;
});

export async function requireIdentity(next = '/dashboard') {
  const id = await identity();
  if (!id) redirect('/login?next='+encodeURIComponent(next));
  return { id, db: await serverClient() };
}
