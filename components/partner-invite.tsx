'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Dialog } from 'radix-ui';
import { Check, Copy, Flower, Link2, Plus, X } from 'kubai-icons-react/line';
import { updateLearning } from '@/lib/actions';
import { Avatar } from './brand';
import { Button } from './ui/primitives';
import { useBrowserState } from './browser-state';

export function Kudos({recipient,viewer='guest'}:{recipient?:string;viewer?:string}) {
  const day=new Date().toISOString().slice(0,10);
  const [sent,setSent]=useBrowserState('blossom:'+viewer+':'+(recipient??'sample')+':'+day,false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  async function send() {
    setPending(true);
    setError('');
    try {
      if(recipient) {
        const form=new FormData();
        form.set('id',recipient);
        const result=await updateLearning('kudos',{},form);
        if(result.error)throw new Error(result.error);
      }
      setSent(true);
    } catch(failure) { setError(failure instanceof Error?failure.message:'Try sending again.'); }
    finally { setPending(false); }
  }
  return <div><button className={'kudos-action '+(sent?'sent':'')} disabled={sent||pending} onClick={()=>void send()}>
    <Flower size={16}/>{sent?'Blossom sent':pending?'Sending…':'Send kudos'}</button>
    {error&&<p className="form-error" role="alert">{error}</p>}</div>;
}

export function SamplePartner() {
  return <div className="sample-partner"><span className="sample-label">Partner preview</span>
    <div className="sample-person"><Avatar name="Mira S"/><div><strong>Mira</strong><p>Studying NumPy arrays · 50 min today</p></div></div>
    <Kudos/>
  </div>;
}

export function PartnerInvite({preview,label='Invite a study partner',trigger}:{preview:boolean;label?:string;trigger?:ReactNode}) {
  const [link,setLink]=useState('');
  const [pending,setPending]=useState(false);
  const [copied,setCopied]=useState(false);
  const [error,setError]=useState('');
  const input=useRef<HTMLInputElement>(null);
  async function generate() {
    setPending(true);
    setError('');
    try {
      const result=await updateLearning('invite-create',{},new FormData());
      if(!result.invite)throw new Error(result.error??'Try creating the invitation again.');
      setLink(result.invite);
    } catch(failure) { setError(failure instanceof Error?failure.message:'The invitation could not be created.'); }
    finally { setPending(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link);setCopied(true);setError(''); }
    catch { input.current?.focus();input.current?.select();setError('Copy the selected link with your keyboard.'); }
  }
  return <Dialog.Root onOpenChange={open=>{
    if(open){setCopied(false);setError('');setLink(preview?window.location.origin+'/preview/study-together#partner-preview':'');}
  }}>
    <Dialog.Trigger asChild>{trigger??<Button variant="soft"><Plus size={16}/>{label}</Button>}</Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog invite-dialog">
      <div className="dialog-heading-icon"><Flower size={21}/></div>
      <Dialog.Title>Invite a study partner</Dialog.Title>
      <Dialog.Description>{preview?'Share this sample workspace, or create an account to invite a friend to your own.':'Create a single-use link for your friend. Each new link replaces the previous one and expires after 72 hours.'}</Dialog.Description>
      <Dialog.Close className="icon-button dialog-close" aria-label="Close invitation"><X size={18}/></Dialog.Close>
      <SamplePartner/>
      {link?<div className="invite-link"><label>{preview?'Preview link':'Invitation link'}<input readOnly ref={input} value={link} onFocus={e=>e.target.select()}/></label>
        <Button variant="outline" onClick={()=>void copy()}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'Copied':'Copy link'}</Button></div>:
        <Button disabled={pending} onClick={()=>void generate()}><Link2 size={16}/>{pending?'Creating…':'Create invitation link'}</Button>}
      {preview&&<Link className="text-link signup-invite" href="/sign-up">Create an account to invite a friend</Link>}
      {error&&<p className="form-error" role="alert">{error}</p>}
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
