import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Blossom } from '@/components/brand';
import { AuthForm } from '@/components/auth-form';
import { AuthHashHandler } from '@/components/auth-hash-handler';
import { Button } from '@/components/ui/primitives';
import { configured, safeNext } from '@/lib/config';
import { identity } from '@/lib/supabase/server';

const copy={
  login:{title:'Welcome back',description:'Sign in to pick up where you left off.'},
  'sign-up':{title:'Start learning',description:'Create an account to save progress and study with a friend.'},
  'forgot-password':{title:'Sign in with a code',description:'Forgot your password? Enter your email to get a one-time sign-in code.'},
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
      <section className="auth-card"><AuthHashHandler next={next}/><h1>{info.title}</h1><p>{info.description}</p>
        {!configured&&<p className="form-error">Account access needs a connected Supabase project.</p>}
        {message==='link'&&<p className="form-error">This email link is invalid or has expired. Sign in with a one-time code or try again.</p>}
        {mode==='reset-password'&&!session?<>
          <p className="form-error">Sign in with a one-time code first to choose a new password.</p>
          <Button asChild><Link href="/forgot-password?next=/reset-password">Sign in with a code</Link></Button>
        </>:<AuthForm mode={mode} next={next}/>}
        <div className="auth-links">
          {mode==='login'?<><Link href={'/forgot-password?next='+encodeURIComponent(next)}>Forgot password? Use a code</Link><Link href={'/sign-up?next='+encodeURIComponent(next)}>Create account</Link></>:
            session&&mode==='reset-password'?<Link href="/settings">Back to settings</Link>:
            <Link href={'/login?next='+encodeURIComponent(next)}>Back to sign in</Link>}
        </div>
        <Link className="preview-link" href="/preview/dashboard">Explore dashboard preview</Link>
      </section>
    </div>
    <div className="auth-art" aria-hidden="true"/>
  </main>;
}
