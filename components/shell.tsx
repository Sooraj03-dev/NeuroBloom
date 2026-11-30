'use client';

import { useEffect, type ReactNode } from 'react';
import { Popover } from 'radix-ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, ChevronDown, Flame, LogOut, UserRound, Settings } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import type { Snapshot } from '@/lib/learning';
import { growthLabel, learningStats } from '@/lib/learning';
import { signOut } from '@/lib/actions';
import { subscribeToLearningSignal } from '@/lib/supabase/learning-signal';
import { navGroups, pageLink } from './navigation';
import { Avatar, Blossom } from './brand';
import { useBrowserState } from './browser-state';
import { CommandPalette } from './command-palette';
import { SakuraBranchSidebar } from './sakura-branch-nav';
import { SakuraNavigation } from './sakura-navigation';

export function Shell({section,catalog,snapshot,preview,children}:{section:string;catalog:Catalog;snapshot:Snapshot;preview:boolean;children:ReactNode}) {
  const router=useRouter();
  const learner=snapshot.profile.id;
  useEffect(()=>{
    if(preview)return;
    return subscribeToLearningSignal('learner:'+learner,signal=>{
      if(signal==='changed')router.refresh();
    });
  },[learner,preview,router]);
  const [collapsed,setCollapsed]=useBrowserState('sidebar-collapsed',false);
  const stats=learningStats(catalog,snapshot);
  const items=navGroups.flatMap(group=>group.items);
  const selected=items.find(item=>item.slug===section);
  return <div className={'workspace'+(collapsed?' sidebar-collapsed':'')}>
    <div className="ambient-canvas" aria-hidden="true">
      <div className="ambient-orb ambient-orb-pink"/>
      <div className="ambient-orb ambient-orb-lavender"/>
      <div className="ambient-orb ambient-orb-sage"/>
      <svg className="ambient-petal" style={{top:'14%',right:'7%'}} width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 21C6 16.5 4.2 8.8 8.2 4.3C9.7 2.6 11.1 3.7 12 5.4C12.9 3.7 14.3 2.6 15.8 4.3C19.8 8.8 18 16.5 12 21Z"/>
      </svg>
      <svg className="ambient-petal" style={{bottom:'18%',right:'19%',animationDelay:'-5s'}} width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 21C6 16.5 4.2 8.8 8.2 4.3C9.7 2.6 11.1 3.7 12 5.4C12.9 3.7 14.3 2.6 15.8 4.3C19.8 8.8 18 16.5 12 21Z"/>
      </svg>
      <svg className="ambient-petal" style={{top:'52%',left:'22%',animationDelay:'-9s'}} width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 21C6 16.5 4.2 8.8 8.2 4.3C9.7 2.6 11.1 3.7 12 5.4C12.9 3.7 14.3 2.6 15.8 4.3C19.8 8.8 18 16.5 12 21Z"/>
      </svg>
    </div>
    <SakuraBranchSidebar section={section} catalog={catalog} snapshot={snapshot} preview={preview} collapsed={collapsed} onToggleCollapse={()=>setCollapsed(c=>!c)}/>
    <div className="workspace-body">
      <header className="topbar">
        <div className="breadcrumb">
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
    <SakuraNavigation section={section} preview={preview}/>
  </div>;
}
