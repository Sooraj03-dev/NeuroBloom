'use client';

import { useActionState } from 'react';
import { authenticate, updateLearning } from '@/lib/actions';
import { Button } from '@/components/ui/primitives';
import { LoaderCircle, UsersRound } from 'kubai-icons-react/line';

export function AuthForm({mode,next}:{mode:string;next:string}) {
  const [state,action,pending]=useActionState(authenticate.bind(null,mode),{});
  const reset=mode==='reset-password';
  const forgot=mode==='forgot-password';
  const signUp=mode==='sign-up';
  const title=reset?'Update password':forgot?'Send reset link':signUp?'Create account':'Sign in';
  return <form className="field-form" action={action}>
    <input type="hidden" name="next" value={next}/>
    {signUp&&<label>Display name<input name="name" autoComplete="name" placeholder="Your name" maxLength={80} required/></label>}
    {!reset&&<label>Email address<input type="email" name="email" autoComplete="email" required placeholder="you@example.com"/></label>}
    {!forgot&&<label>{reset?'New password':'Password'}<input type="password" name="password" minLength={8} maxLength={128} required
      autoComplete={mode==='login'?'current-password':'new-password'} placeholder={mode==='login'?'Your password':'At least 8 characters'}/></label>}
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
