'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

const eventName='neurobloom-storage';
const memory=new Map<string,string>();

function subscribe(listener:()=>void) {
  window.addEventListener('storage',listener);
  window.addEventListener(eventName,listener);
  return ()=>{
    window.removeEventListener('storage',listener);
    window.removeEventListener(eventName,listener);
  };
}

// Subscribe to the serialized value so server rendering and first hydration agree.
export function useBrowserState<T>(key:string,initial:T) {
  const storageKey='neurobloom:v1:'+key;
  const read=useCallback(()=>{
    if (memory.has(storageKey)) return memory.get(storageKey)!;
    try { return localStorage.getItem(storageKey); } catch { return null; }
  },[storageKey]);
  const raw=useSyncExternalStore(subscribe,read,()=>null);
  const decode=useCallback((value:string|null):T=>{
    try { return value===null?initial:JSON.parse(value)??initial; } catch { return initial; }
  },[initial]);
  const value=useMemo(()=>decode(raw),[decode,raw]);
  const set=useCallback((update:T|((prev:T)=>T))=>{
    const next=typeof update==='function'?(update as (prev:T)=>T)(decode(read())):update;
    const serialized=JSON.stringify(next);
    try { localStorage.setItem(storageKey,serialized);memory.delete(storageKey); }
    catch { memory.set(storageKey,serialized); }
    window.dispatchEvent(new Event(eventName));
  },[storageKey,read,decode]);
  return [value,set] as const;
}
