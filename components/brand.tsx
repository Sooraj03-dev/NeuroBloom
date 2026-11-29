import Image from 'next/image';
import { Flower2, UserRound } from 'lucide-react';

export function Blossom({size=25}:{size?:number}) {
  return <Flower2 size={size} strokeWidth={1.7} aria-hidden/>;
}

export function Avatar({name,url,size='normal'}:{name:string;url?:string|null;size?:'small'|'normal'|'large'}) {
  return <span className={'avatar avatar-'+size} title={name}>
    {url?<Image unoptimized src={url} alt="" width={48} height={48} referrerPolicy="no-referrer"/>:
      name ? name.trim().split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join('') : <UserRound size={18}/>}
  </span>;
}
