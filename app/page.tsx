import { redirect } from 'next/navigation';
import { identity } from '@/lib/supabase/server';

export default async function Home() {
  if (await identity()) redirect('/dashboard');
  redirect('/login');
}
