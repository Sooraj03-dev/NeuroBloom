import { useId } from 'react';
import { growthLabel } from '@/lib/learning';

// Inline with the first paint, including when the graphics driver is unavailable.
export default function SakuraIllustration({progress,lit}:{progress:number;lit:boolean}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const branches=[[147,98,-25,1.2],[180,89,-9,1],[205,64,12,.93],[247,61,19,.88],
    [279,78,31,.96],[301,98,46,.85],[195,107,-19,.71],[235,89,10,.65]];
  return <svg className="sakura-illustration" viewBox="60 0 315 218" role="img" aria-label={'Illustrated sakura garden, '+growthLabel(progress)+' growth. Lantern '+(lit?'lit':'resting')+'.'}>
    <defs>
      <linearGradient id={id+'sand'} x2="0.9" y2="1"><stop stopColor="#f9ede1"/><stop offset="1" stopColor="#e6cbbe"/></linearGradient>
      <linearGradient id={id+'wood'}><stop stopColor="#584047"/><stop offset=".65" stopColor="#79575e"/><stop offset="1" stopColor="#4a333b"/></linearGradient>
      <g id={id+'twig'} fill="none" stroke="#79525d" strokeLinecap="round"><path d="M0 0Q-8-17-20-26T-39-48M-17-24Q-16-37-22-43M-30-35Q-41-35-47-45M-8-14Q-1-28-4-40" strokeWidth="1.4"/>
        <path d="M0 0Q12-20 25-25T42-44M19-22Q19-34 25-40M30-30Q41-26 51-34" strokeWidth="1.2"/></g>
      <g id={id+'flower'}>{[0,72,144,216,288].map(r=><path key={r} transform={'rotate('+r+')'} fill="#ecadbe" stroke="#d78ba4" strokeWidth=".45" d="M0 1Q-5-4-3-6L-1-7L0-5L2-7Q7-4 0 1Z"/>)}<circle r="1.2" fill="#dcaa68"/></g>
    </defs>
    <ellipse cx="218" cy="199" rx="124" ry="12" fill="#bc8c9c" opacity=".15"/>
    <path d="M89 179Q98 158 213 153Q329 151 347 177L343 185Q328 201 219 203Q109 203 93 187Z" fill="#d8b8af"/>
    <ellipse cx="218" cy="177" rx="130" ry="22" fill={'url(#'+id+'sand)'}/>
    {[.58,.69,.8,.91].map(s=><ellipse key={s} cx="218" cy="177" rx={130*s} ry={22*s} fill="none" stroke="#cdb5a9" strokeWidth=".7"/>)}
    <path d="M170 180Q187 167 182 148Q177 128 188 110Q203 95 207 77Q210 58 223 40Q222 63 218 78Q214 103 201 121Q190 139 197 156Q202 169 214 177Q191 173 170 180Z" fill={'url(#'+id+'wood)'}/>
    <g fill="none" strokeLinecap="round" stroke="#6b4952">
      <path d="M189 139Q181 118 162 116Q140 111 139 96M194 123Q210 110 238 112Q266 113 301 98" strokeWidth="5.8"/>
      <path d="M192 122Q174 105 180 89M204 96Q186 81 205 64M212 86Q232 79 247 61M232 111Q258 103 279 78M200 124Q219 103 235 89M151 112L147 98" strokeWidth="3.8"/>
    </g>
    {branches.map(([x,y,angle,scale],i)=><g key={i} transform={'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')'}>
      <use href={'#'+id+'twig'}/>
      {[[-39,-48],[-22,-43],[-47,-45],[-4,-40],[42,-44],[25,-40],[51,-34]].map(([bx,by],j)=>{
        const rank=((i*31+j*17)%57)/57;
        if(rank>progress/100+.2)return null;
        return progress>0&&rank<progress/100?<use key={j} href={'#'+id+'flower'} x={bx} y={by}/>:
          <ellipse key={j} cx={bx} cy={by} rx="1.65" ry="2.5" fill="#ce849c"/>;
      })}
    </g>)}
    <g transform="translate(284 175)" strokeLinejoin="round"><path d="M-11 1L-10-3H-5L-3-17H4L5-3H10L12 1Z" fill="#b19b9a"/>
      <path d="M-8-18H8V-32H-8Z" fill={lit?'#ffb347':'#c1adab'} stroke="#9e8989" strokeWidth="2.5"/>
      <path d="M-14-32Q-7-34-2-39H3Q7-34 15-32L12-30H-11Z" fill="#a99699"/><circle cy="-41" r="3" fill="#baa5a3"/></g>
    <path d="M122 177Q128 164 141 169L151 178Z" fill="#b6ac9f"/><path d="M143 180Q151 170 159 179Z" fill="#beaeb0"/>
  </svg>;
}
