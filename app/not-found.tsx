import Link from 'next/link';
import { Blossom } from '@/components/brand';
import { Button } from '@/components/ui/primitives';

export default function NotFound() {
  return <main id="main-content" className="single-page"><section className="panel setup-panel">
    <span className="brand-icon"><Blossom/></span><h1>Page not found</h1>
    <p>This page or invitation may have moved or expired.</p><Button asChild><Link href="/dashboard">Back to dashboard</Link></Button>
  </section></main>;
}
