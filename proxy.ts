import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { configured, supabaseKey, supabaseUrl } from '@/lib/config';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request});
  if (!configured || !request.cookies.getAll().some(({name}) => name.startsWith('sb-'))) return response;
  const db = createServerClient(supabaseUrl!, supabaseKey!, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll: (list, headers) => {
      list.forEach(({name,value}) => request.cookies.set(name,value));
      response = NextResponse.next({request});
      list.forEach(({name,value,options}) => response.cookies.set(name,value,options));
      Object.entries(headers ?? {}).forEach(([name,value]) => response.headers.set(name,value));
    },
  } });
  await db.auth.getClaims();
  return response;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp)$).*)'] };
