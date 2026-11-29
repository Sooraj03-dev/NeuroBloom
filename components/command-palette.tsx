'use client';

import { useEffect, useRef, useState } from 'react';
import { Dialog } from 'radix-ui';
import { useRouter } from 'next/navigation';
import { BookOpen, CornerDownLeft, Plus, Search, X } from 'kubai-icons-react/line';
import type { Catalog } from '@/lib/catalog';
import { navGroups, pageLink } from './navigation';
import { useStudy } from './study-workspace';

export function CommandPalette({catalog,preview}:{catalog:Catalog;preview:boolean}) {
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0);
  const [shortcut,setShortcut]=useState('Ctrl K');
  const input=useRef<HTMLInputElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const launchStudy=useRef(false);
  const {openStudy}=useStudy();
  const router=useRouter();
  useEffect(()=>{
    if(/Mac|iPhone|iPad/.test(navigator.platform))setShortcut('⌘ K');
    const onKey=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
        e.preventDefault();
        if(document.querySelector('[role="dialog"]:not(.command-dialog)'))return;
        setQuery('');setActive(0);setOpen(v=>!v);
      }
    };
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  },[]);
  const commands=[
    {title:'Log study time',path:'@study',meta:'Action',icon:Plus},
    ...navGroups.flatMap(g=>g.items.map(i=>({title:i.label,path:i.slug,meta:'Workspace',icon:i.icon}))),
    ...catalog.courses.map(c=>({title:c.title,path:'courses/'+c.id,meta:c.provider,icon:BookOpen}))
  ];
  const matches=commands.filter(c=>(c.title+' '+c.meta).toLowerCase().includes(query.trim().toLowerCase()));
  function execute(path:string) {
    if(path==='@study')launchStudy.current=true;
    else router.push(pageLink(path,preview));
    setOpen(false);
  }
  useEffect(()=>{
    if(open)document.getElementById('command-option-'+active)?.scrollIntoView({block:'nearest',behavior:'instant'});
  },[active,open,query]);
  return <Dialog.Root open={open} onOpenChange={v=>{setOpen(v);setQuery('');setActive(0);}}>
    <Dialog.Trigger ref={trigger} className="search-trigger" aria-label="Open command palette"><Search size={16}/><span>Search or jump to…</span><kbd>{shortcut}</kbd></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog command-dialog"
      onOpenAutoFocus={e=>{e.preventDefault();input.current?.focus();}} onCloseAutoFocus={e=>{
        if(launchStudy.current){e.preventDefault();launchStudy.current=false;trigger.current?.focus();openStudy();}
      }}>
      <Dialog.Title>Search NeuroBloom</Dialog.Title><Dialog.Description className="sr-only">Find an action, page or course. Use the arrow keys and Enter to select.</Dialog.Description>
      <Dialog.Close className="icon-button dialog-close" aria-label="Close search"><X size={18}/></Dialog.Close>
      <label className="search-field"><Search size={18}/><input ref={input} role="combobox" aria-label="Search commands and courses" aria-controls="command-options"
        aria-autocomplete="list" aria-expanded={true} aria-activedescendant={matches[active]?'command-option-'+active:undefined}
        value={query} placeholder="Search actions, pages or courses…" onChange={e=>{setQuery(e.target.value);setActive(0);}}
        onKeyDown={e=>{
          if(!matches.length)return;
          if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(i=>(i+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length);}
          if(e.key==='Enter'){e.preventDefault();execute(matches[active].path);}
        }}/></label>
      <div role="listbox" aria-label="Commands" className="command-options" id="command-options">
        {matches.map(({title,path,meta,icon:Icon},i)=><button type="button" role="option" key={path} tabIndex={-1}
          id={'command-option-'+i} aria-selected={i===active} onMouseEnter={()=>setActive(i)} onClick={()=>execute(path)}>
          <Icon size={17}/><span>{title}<small>{meta}</small></span>{i===active&&<CornerDownLeft size={14}/>}</button>)}
      </div>
      {!matches.length&&<p role="status">No matching actions, pages or courses.</p>}
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
