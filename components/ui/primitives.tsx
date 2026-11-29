import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

export function cn(...classes:ClassValue[]) { return twMerge(clsx(classes)); }

export function Button({asChild,variant='primary',className,...props}:ComponentProps<'button'> & {asChild?:boolean;variant?:'primary'|'outline'|'ghost'|'soft'}) {
  const Component=asChild?Slot.Root:'button';
  return <Component className={cn('button','button-'+variant,className)} {...props}/>;
}

export function Progress({value,label,className}:{value:number;label:string;className?:string}) {
  const progress=Math.min(100,Math.max(value,0));
  const accessibleValue=Number(progress.toFixed(2));
  return <div className={cn('progress',className)} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100}
    aria-valuenow={accessibleValue} aria-valuetext={progress>0&&accessibleValue===0?'Under 0.01%':accessibleValue+'%'}>
    <span style={{width:progress+'%',minWidth:progress>0?'2px':undefined}}/></div>;
}
