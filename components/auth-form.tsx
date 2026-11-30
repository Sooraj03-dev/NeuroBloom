'use client';

import { useActionState, useState } from 'react';
import { authenticate, updateLearning } from '@/lib/actions';
import { Button } from '@/components/ui/primitives';
import { LoaderCircle, UsersRound } from 'kubai-icons-react/line';

export function AuthForm({mode,next}:{mode:string;next:string}) {
  const [state,action,pending]=useActionState(authenticate.bind(null,mode),{});
  const [stepOverride,setStepOverride]=useState<'request'|'verify'|null>(null);
  const [email,setEmail]=useState('');
  const [code,setCode]=useState('');
  const reset=mode==='reset-password';
  const forgot=mode==='forgot-password';
  const signUp=mode==='sign-up';
  if (forgot) {
    const step=stepOverride??state.step??'request';
    const verifying=step==='verify';
    return <form className="field-form" action={action} onSubmit={()=>setStepOverride(null)}>
      <input type="hidden" name="next" value={next}/>
      <label>Email address<input type="email" name="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>
      {verifying&&<>
        <label>One-time code<input type="text" name="code" value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" minLength={4} maxLength={12} required placeholder="Enter 6-digit code"/></label>
        <small className="text-[12px] leading-snug text-[#6D5E69]">Only see a sign-in link and no code? Click the link in your email directly, or add <code>{'{{ .Token }}'}</code> to Supabase → Authentication → Email Templates → Magic Link.</small>
        <label className="check-label"><input type="checkbox" name="setPassword" defaultChecked={next==='/reset-password'}/>Set a new password after signing in</label>
      </>}
      {state.error&&<p role="alert" className="form-error">{state.error}</p>}{state.success&&<p role="status" className="form-success">{state.success}</p>}
      {verifying?<>
        <Button type="submit" name="intent" value="verify-code" disabled={pending}>{pending&&<LoaderCircle size={17} className="spin"/>}{pending?'Verifying…':'Verify code & sign in'}</Button>
        <div className="auth-links">
          <button type="submit" name="intent" value="send-code" formNoValidate className="text-link" disabled={pending}>Resend code</button>
          <button type="button" className="text-link" onClick={()=>{setStepOverride('request');setCode('');}}>Use a different email</button>
        </div>
      </>:<>
        <Button type="submit" name="intent" value="send-code" disabled={pending}>{pending&&<LoaderCircle size={17} className="spin"/>}{pending?'Please wait…':'Send sign-in code'}</Button>
        <button type="button" className="text-link" onClick={()=>setStepOverride('verify')}>I already have a code</button>
      </>}
    </form>;
  }
  const title=reset?'Update password':signUp?'Create account':'Sign in';
  return <form className="field-form" action={action}>
    <input type="hidden" name="next" value={next}/>
    {signUp&&<label>Display name<input name="name" autoComplete="name" placeholder="Your name" maxLength={80} required/></label>}
    {!reset&&<label>Email address<input type="email" name="email" autoComplete="email" required placeholder="you@example.com"/></label>}
    <label>{reset?'New password':'Password'}<input type="password" name="password" minLength={8} maxLength={128} required
      autoComplete={mode==='login'?'current-password':'new-password'} placeholder={mode==='login'?'Your password':'At least 8 characters'}/></label>
    {reset&&<label>Confirm password<input type="password" name="confirmation" autoComplete="new-password" minLength={8} maxLength={128} required/></label>}
    {state.error&&<p role="alert" className="form-error">{state.error}</p>}{state.success&&<p role="status" className="form-success">{state.success}</p>}
    <Button type="submit" disabled={pending}>{pending&&<LoaderCircle size={17} className="spin"/>}{pending?'Please wait…':title}</Button>
  </form>;
}

export function AcceptInvite({token}:{token:string}) {
  const [state,action,pending]=useActionState(updateLearning.bind(null,'invite-accept'),{});
  return <form action={action} className="field-form"><input type="hidden" name="token" value={token}/>
    {state.error&&<p role="alert" className="form-error">{state.error}</p>}
    <Button type="submit" disabled={pending}><UsersRound size={17}/>{pending?'Joining…':'Accept invitation'}</Button>
  </form>;
}
