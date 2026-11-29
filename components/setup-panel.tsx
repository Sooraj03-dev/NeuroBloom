import Link from 'next/link';
import { Blossom } from './brand';
import { Button } from './ui/primitives';

export function SetupPanel() {
  return <main id="main-content" className="single-page"><section className="panel setup-panel">
    <span className="brand-icon"><Blossom size={25}/></span><h1>Your workspace is being set up</h1>
    <p>NeuroBloom could reach account access, but the learning tables are unavailable. Apply the Supabase migrations and catalogue seed, then try again.</p>
    <div className="inline-actions"><Button asChild><a href="/dashboard">Try again</a></Button>
    <Button asChild variant="outline"><Link href="/welcome">Back to NeuroBloom</Link></Button></div>
  </section></main>;
}
