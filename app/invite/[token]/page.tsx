import Link from 'next/link';
import { notFound } from 'next/navigation';
import { identity } from '@/lib/supabase/server';
import { Blossom } from '@/components/brand';
import { AcceptInvite } from '@/components/auth-form';
import { Button } from '@/components/ui/primitives';

export default async function Invite({params}:{params:Promise<{token:string}>}) {
  const {token}=await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const session=await identity();
  const next=encodeURIComponent('/invite/'+token);
  return <main id="main-content" className="single-page"><section className="panel setup-panel">
    <span className="brand-icon"><Blossom/></span><h1>You’re invited to study together</h1>
    <p>Join a two-person study group to share progress and celebrate milestones.</p>
    {session?<AcceptInvite token={token}/>:<div className="inline-actions"><Button asChild><Link href={'/sign-up?next='+next}>Create an account</Link></Button>
      <Button asChild variant="outline"><Link href={'/login?next='+next}>Sign in</Link></Button></div>}
  </section></main>;
}
