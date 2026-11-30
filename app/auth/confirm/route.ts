import { type EmailOtpType } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { configured, safeNext } from '@/lib/config';
import { serverClient } from '@/lib/supabase/server';

export async function GET(request:NextRequest) {
  const token_hash=request.nextUrl.searchParams.get('token_hash');
  const type=request.nextUrl.searchParams.get('type') as EmailOtpType|null;
  if (configured&&token_hash&&type&&['email','magiclink','signup','recovery'].includes(type)) {
    const {error}=await (await serverClient()).auth.verifyOtp({token_hash,type});
    if (!error) return NextResponse.redirect(new URL(type==='recovery'?'/reset-password':safeNext(request.nextUrl.searchParams.get('next')),request.url));
  }
  return NextResponse.redirect(new URL('/login?message=link',request.url));
}
