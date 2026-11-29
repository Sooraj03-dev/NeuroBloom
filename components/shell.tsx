'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Dialog, Popover } from 'radix-ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, ChevronDown, Flame, Menu, X, LogOut, UserRound, Settings } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import type { Snapshot } from '@/lib/learning';
import { growthLabel, learningStats } from '@/lib/learning';
import { signOut } from '@/lib/actions';
import { subscribeToLearningSignal } from '@/lib/supabase/learning-signal';
import { navGroups, pageLink } from './navigation';
import { Avatar, Blossom } from './brand';
import { CommandPalette } from './command-palette';
import { GrowthIcon } from './garden-motion';
import { Progress } from './ui/primitives';

export function Shell({section,catalog,snapshot,preview,children}:{section:string;catalog:Catalog;snapshot:Snapshot;preview:boolean;children:ReactNode}) {
  const [mobile,setMobile]=useState(false);
  const router=useRouter();
  const learner=snapshot.profile.id;
  useEffect(()=>{
    if(preview)return;
    return subscribeToLearningSignal('learner:'+learner,signal=>{
      if(signal==='changed')router.refresh();
    });
  },[learner,preview,router]);
  const stats=learningStats(catalog,snapshot);
  const items=navGroups.flatMap(group=>group.items);
  const selected=items.find(item=>item.slug===section);
  const nav=<>
    <Link className="brand" href={pageLink('dashboard',preview)} onClick={()=>setMobile(false)}>
      <span className="brand-icon"><Blossom size={24}/></span>
      <span><strong>NeuroBloom</strong><small>Learn together. Grow forever.</small></span>
    </Link>
    <nav className="side-nav" aria-label="Workspace">
      {navGroups.map(group=><div className="nav-group" key={group.label}>
        <p>{group.label}</p>
        {group.items.map(({slug,label,icon:Icon})=><Link key={slug} className={'nav-link '+(section===slug?'selected':'')}
          href={pageLink(slug,preview)} aria-current={section===slug?'page':undefined} onClick={()=>setMobile(false)}><Icon size={17}/><span>{label}</span></Link>)}
      </div>)}
    </nav>
    <Link href={pageLink('roadmap',preview)} className="side-progress" onClick={()=>setMobile(false)}>
      <span className="side-progress-title"><GrowthIcon value={stats.growth}/> My learning progress <strong>{growthLabel(stats.growth)}</strong></span>
      <Progress label="Overall learning growth" value={stats.growth}/>
    </Link>
  </>;
  return <div className="workspace">
    <aside className="sidebar">{nav}</aside>
    <div className="workspace-body">
      <header className="topbar">
        <div className="breadcrumb">
          <Dialog.Root open={mobile} onOpenChange={setMobile}>
            <Dialog.Trigger aria-label="Open navigation" className="icon-button mobile-menu"><Menu size={21}/></Dialog.Trigger>
            <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="mobile-drawer">
              <Dialog.Title className="sr-only">Workspace navigation</Dialog.Title>
              <Dialog.Description className="sr-only">Navigate NeuroBloom</Dialog.Description>
              <Dialog.Close aria-label="Close navigation" className="icon-button drawer-close"><X size={19}/></Dialog.Close>{nav}
            </Dialog.Content></Dialog.Portal>
          </Dialog.Root>
          <span className="breadcrumb-root">Workspace</span><span className="slash">/</span><span>{selected?.label??'Dashboard'}</span>
        </div>
        <div className="header-tools">
          <CommandPalette catalog={catalog} preview={preview}/>
          <Link className={'streak-chip '+(stats.dayStreak?'active-flame':'')} href={pageLink('analytics',preview)} title="Study streak"><Flame size={15}/><span>{stats.dayStreak} day{stats.dayStreak!==1?'s':''}</span></Link>
          <Popover.Root>
            <Popover.Trigger className="icon-button bell" aria-label="Notifications"><Bell size={19}/>{snapshot.activities.length>0&&<i/>}</Popover.Trigger>
            <Popover.Portal><Popover.Content align="end" sideOffset={12} className="popover notifications">
              <h3>Notifications</h3>
              {snapshot.activities.length?<ul>{snapshot.activities.slice(0,5).map((a,i)=><li key={a.created_at+i}><Blossom size={15}/><span>{a.label}<small>{new Date(a.created_at).toLocaleDateString('en-GB',{timeZone:snapshot.profile.timezone})}</small></span></li>)}</ul>:<p>Your learning activity will appear here.</p>}
            </Popover.Content></Popover.Portal>
          </Popover.Root>
          <div className="header-divider"/>
          <Popover.Root>
            <Popover.Trigger className="profile-trigger" aria-label="Profile menu">
              <Avatar name={snapshot.profile.display_name} url={snapshot.profile.avatar_url}/>
              <span>{snapshot.profile.display_name.split(' ')[0]}<small>{preview?'Guest preview':'My account'}</small></span><ChevronDown size={15}/>
            </Popover.Trigger>
            <Popover.Portal><Popover.Content align="end" sideOffset={10} className="popover profile-popover">
              {preview?<><Link href="/sign-up"><UserRound size={16}/> Create account</Link><Link href="/login"><LogOut size={16}/> Sign in</Link></>:<>
                <Link href="/profile"><UserRound size={16}/> My profile</Link><Link href="/settings"><Settings size={16}/> Account settings</Link>
                <form action={signOut}><button type="submit"><LogOut size={16}/> Sign out</button></form>
              </>}
            </Popover.Content></Popover.Portal>
          </Popover.Root>
        </div>
      </header>
      <main id="main-content" className="main-content">{children}</main>
    </div>
  </div>;
}
