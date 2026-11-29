import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Blossom } from '@/components/brand';
import { AuthForm } from '@/components/auth-form';
import { configured, safeNext } from '@/lib/config';
import { identity } from '@/lib/supabase/server';

const copy={
  login:{title:'Welcome back',description:'Sign in to pick up where you left off.'},
  'sign-up':{title:'Start learning',description:'Create an account to save progress and study with a friend.'},
  'forgot-password':{title:'Reset your password',description:'We’ll send a reset link to the email you used to register.'},
  'reset-password':{title:'Choose a new password',description:'Use at least eight characters to secure your account.'},
};

export default async function Account({params,searchParams}:{params:Promise<{mode:string}>;searchParams:Promise<{next?:string;message?:string}>}) {
  const {mode}=await params;
  if (!Object.hasOwn(copy,mode)) notFound();
  const {next:destination,message}=await searchParams;
  const next=safeNext(destination);
  const session=await identity();
  if (session&&(mode==='login'||mode==='sign-up')) redirect(next);
  const info=copy[mode as keyof typeof copy];
  return <main id="main-content" className="auth-layout">
    <div className="auth-content"><Link className="brand" href="/welcome"><span className="brand-icon"><Blossom/></span><span><strong>NeuroBloom</strong><small>Learn together. Grow forever.</small></span></Link>
      <section className="auth-card"><h1>{info.title}</h1><p>{info.description}</p>
        {!configured&&<p className="form-error">Account access needs a connected Supabase project.</p>}
        {message==='link'&&<p className="form-error">This email link is invalid or has expired. Request a fresh link.</p>}
        {mode==='reset-password'&&!session?<p className="form-error">Open the password reset link from your email to continue.</p>:<AuthForm mode={mode} next={next}/>}
        <div className="auth-links">
          {mode==='login'?<><Link href="/forgot-password">Forgot password?</Link><Link href={'/sign-up?next='+encodeURIComponent(next)}>Create account</Link></>:
            <Link href={'/login?next='+encodeURIComponent(next)}>Back to sign in</Link>}
        </div>
        <Link className="preview-link" href="/preview/dashboard">Explore dashboard preview</Link>
      </section>
    </div>
    <div className="auth-art" aria-hidden="true"/>
  </main>;
}
