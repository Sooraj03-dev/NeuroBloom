import { type Metadata } from 'next';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import './globals.css';
import './dashboard.css';
import './sakura.css';

export const metadata: Metadata = {
  title:{default:'NeuroBloom',template:'%s · NeuroBloom'},
  description:'Build practical AI and machine learning skills, one study session at a time.',
  icons:{icon:'/blossom.svg'},
};

export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {
  return <html lang="en"><body><a className="skip" href="#main-content">Skip to content</a>{children}</body></html>;
}
