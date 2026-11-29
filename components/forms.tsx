'use client';

import { useActionState, useEffect, useOptimistic, useState, useTransition, type ReactNode } from 'react';
import { Dialog } from 'radix-ui';
import Link from 'next/link';
import { Check, RotateCcw, X, LoaderCircle } from 'kubai-icons-react/line';
import { updateLearning, type Feedback } from '@/lib/actions';
import { Button } from './ui/primitives';
import { useStudy } from './study-workspace';

export function Form({intent,children,submit='Save',onSuccess,className}:{intent:string;children:ReactNode;submit?:string;onSuccess?:()=>void;className?:string}) {
  const [state,action,pending]=useActionState(updateLearning.bind(null,intent),{} as Feedback);
  const [,start]=useTransition();
  useEffect(()=>{if(state.success)onSuccess?.();},[state,onSuccess]);
  return <form action={action} className={className??'field-form'} onSubmit={event=>{
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    start(()=>action(fields));
  }}>
    {children}
    {state.error&&<p role="alert" className="form-error">{state.error}</p>}
    {state.success&&!onSuccess&&<p role="status" className="form-success">{state.success}</p>}
    <Button type="submit" disabled={pending}>{pending&&<LoaderCircle size={16} className="spin"/>}{pending?'Saving…':submit}</Button>
  </form>;
}

export function FormDialog({label,title,description,icon,preview,children,variant='primary'}:{
  label:string;title:string;description?:string;icon?:ReactNode;preview?:boolean;variant?:'primary'|'outline'|'ghost'|'soft';
  children:(close:()=>void)=>ReactNode
}) {
  const [open,setOpen]=useState(false);
  if(preview) return <Button asChild variant={variant}><Link href="/sign-up">{icon}{label}</Link></Button>;
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild><Button variant={variant}>{icon}{label}</Button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog">
      <Dialog.Title>{title}</Dialog.Title>
      <Dialog.Description className={description?'':'sr-only'}>{description??title}</Dialog.Description>
      <Dialog.Close aria-label="Close" className="icon-button dialog-close"><X size={18}/></Dialog.Close>
      {open&&children(()=>setOpen(false))}
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}

type Status='completed'|'revised'|'pending';
export function ChecklistRow({id,title,status,intent='topic',preview,extra={}}:{
  id:string;title:string;status:Status;intent?:string;preview?:boolean;extra?:Record<string,string>
}) {
  const [current,setCurrent]=useOptimistic(status);
  const {markPreviewItem}=useStudy();
  const guestChecklist=preview&&(intent==='topic'||intent==='task');
  const [error,setError]=useState('');
  const [pending,start]=useTransition();
  function toggle(value:Status) {
    if(guestChecklist) {
      markPreviewItem(intent,id,value);
      return;
    }
    const form=new FormData();
    form.set('id',id);form.set('status',value);form.set('complete',String(value!=='pending'));
    Object.entries(extra).forEach(([key,v])=>form.set(key,v));
    start(async()=>{
      setError('');setCurrent(value);
      const result=await updateLearning(intent,{},form);
      if(result.error)setError(result.error);
    });
  }
  return <div className="checklist-row">
    {preview&&!guestChecklist?<Link href="/sign-up" title="Create an account to save this item" className="check-label"><span className="check-square"/>{title}</Link>:
      <label className="check-label"><input type="checkbox" checked={current!=='pending'} disabled={pending} onChange={e=>toggle(e.target.checked?'completed':'pending')}/><span>{title}</span></label>}
    {intent==='topic'&&<button type="button" className={'revised-button '+(current==='revised'?'revised':'')} disabled={pending}
      onClick={()=>toggle(current==='revised'?'pending':'revised')} aria-label={current==='revised'?'Clear revised status for '+title:'Mark '+title+' as revised'}>
      {current==='revised'?<Check size={13}/>:<RotateCcw size={13}/>} {current==='revised'?'Revised':'Mark revised'}</button>}
    {error&&<small className="form-error" role="alert">{error}</small>}
  </div>;
}

export function SimpleAction({label,intent,values,variant='outline',icon,confirm}:{label:string;intent:string;values?:Record<string,string>;
  variant?:'primary'|'outline'|'ghost'|'soft';icon?:ReactNode;confirm?:string}) {
  const [state,action,pending]=useActionState(updateLearning.bind(null,intent),{});
  return <form action={action} onSubmit={e=>{if(confirm&&!window.confirm(confirm))e.preventDefault();}} className="simple-action">
    {Object.entries(values??{}).map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
    <Button variant={variant} disabled={pending} type="submit">{pending?<LoaderCircle size={15} className="spin"/>:icon}{label}</Button>
    {state.error&&<small role="alert" className="form-error">{state.error}</small>}
  </form>;
}
