import { type EmailOtpType } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { configured, safeNext } from '@/lib/config';
import { serverClient } from '@/lib/supabase/server';

const otpTypes = new Set<EmailOtpType>(['email', 'magiclink', 'signup', 'recovery']);

export async function GET(request:NextRequest) {
  const code=request.nextUrl.searchParams.get('code');
  const token_hash=request.nextUrl.searchParams.get('token_hash');
  const type=request.nextUrl.searchParams.get('type') as EmailOtpType|null;
  const next=safeNext(request.nextUrl.searchParams.get('next'));
  if (configured) {
    const {auth}=await serverClient();
    if (token_hash&&type&&otpTypes.has(type)) {
      const {error}=await auth.verifyOtp({token_hash,type});
      if (!error) return NextResponse.redirect(new URL(type==='recovery'?'/reset-password':next,request.url));
    } else if (code) {
      const {error}=await auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next,request.url));
    }
  }
  return NextResponse.redirect(new URL('/login?message=link',request.url));
}
