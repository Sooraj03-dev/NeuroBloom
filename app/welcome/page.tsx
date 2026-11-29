import Link from 'next/link';
import { Blossom } from '@/components/brand';
import { Button } from '@/components/ui/primitives';
import { BookOpen, UsersRound, Sprout } from 'kubai-icons-react/line';

export default function Welcome() {
  return <main id="main-content" className="welcome-page">
    <header><Link className="brand" href="/welcome"><span className="brand-icon"><Blossom/></span><strong>NeuroBloom</strong></Link>
      <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
    </header>
    <section className="public-hero">
      <div><h1>Learn together.<br/>Grow forever.</h1><p>Build practical AI and machine learning skills with a flexible eight-month roadmap and a friend by your side.</p>
      <div className="inline-actions"><Button asChild><Link href="/sign-up">Create an account</Link></Button>
        <Button asChild variant="outline"><Link href="/preview/dashboard">Explore the dashboard</Link></Button></div></div>
    </section>
    <div className="three-grid welcome-features">
      <section className="panel"><span className="tile-icon tone-rose"><BookOpen size={21}/></span><h2>Follow a clear roadmap</h2><p>17 Coursera courses, from Python libraries and maths to NLP and LLM engineering.</p></section>
      <section className="panel"><span className="tile-icon tone-sage"><Sprout size={21}/></span><h2>Build a portfolio</h2><p>Apply each phase to projects you can document on GitHub and discuss in interviews.</p></section>
      <section className="panel"><span className="tile-icon tone-lavender"><UsersRound size={21}/></span><h2>Study with a friend</h2><p>Use separate accounts and see each other’s shared milestones and study hours live.</p></section>
    </div>
  </main>;
}
