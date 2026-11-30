import { redirect } from 'next/navigation';
import { identity } from '@/lib/supabase/server';

type HomeSearchParams = {
  code?: string;
  token_hash?: string;
  type?: string;
  next?: string;
  error?: string;
  error_description?: string;
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const params = await searchParams;
  if (params.error || params.error_description) {
    redirect('/login?message=link');
  }
  if (params.code || params.token_hash) {
    const query = new URLSearchParams();
    if (params.code) query.set('code', params.code);
    if (params.token_hash) query.set('token_hash', params.token_hash);
    if (params.type) query.set('type', params.type);
    if (params.next) query.set('next', params.next);
    redirect('/auth/callback?' + query.toString());
  }
  if (await identity()) redirect('/dashboard');
  redirect('/login');
}
