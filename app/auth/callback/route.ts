import { NextRequest, NextResponse } from 'next/server';
import { configured, safeNext, siteUrl } from '@/lib/config';
import { serverClient } from '@/lib/supabase/server';

export async function GET(request:NextRequest) {
  const code=request.nextUrl.searchParams.get('code');
  const token_hash=request.nextUrl.searchParams.get('token_hash');
  const type=request.nextUrl.searchParams.get('type');
  const next=safeNext(request.nextUrl.searchParams.get('next'));
  if (configured) {
    const {auth}=await serverClient();
    if (token_hash&&(type==='email'||type==='recovery')) {
      const {error}=await auth.verifyOtp({token_hash,type});
      if (!error) return NextResponse.redirect(new URL(type==='recovery'?'/reset-password':next,siteUrl));
    } else if (code) {
      const {error}=await auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next,siteUrl));
    }
  }
  return NextResponse.redirect(new URL('/login?message=link',siteUrl));
}
