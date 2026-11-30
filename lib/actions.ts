'use server';

import { randomBytes, randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { configured, safeNext, siteUrl } from '@/lib/config';
import { identity, serverClient } from '@/lib/supabase/server';
import { careerTasks, dateKey, weekPlan, weekStart } from '@/lib/learning';

async function activeOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  if (origin) {
    try {
      const parsed = new URL(origin);
      const siteHost = new URL(siteUrl).host;
      const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(parsed.host);
      const isVercelPreview = parsed.protocol === 'https:' && /^[a-z0-9-]+\.vercel\.app$/i.test(parsed.hostname);
      if (parsed.host === siteHost || isLocal || isVercelPreview) {
        return parsed.origin;
      }
    } catch { /* Fall back to configured canonical siteUrl. */ }
  }
  return siteUrl;
}

export type Feedback = { error?:string; success?:string; invite?:string; expires?:string; step?:'request'|'verify'; email?:string };
const text = (form:FormData,key:string,max=2000) => String(form.get(key)??'').trim().slice(0,max);
const checked = (form:FormData,key:string) => form.get(key)==='on' || form.get(key)==='true';
const validDay = (value:string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Date.parse(value) === Date.parse(value+'T00:00:00Z') && new Date(value).toISOString().slice(0,10)===value;
const uuid = (value:string) => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

export async function authenticate(mode:string,_prev:Feedback,form:FormData):Promise<Feedback> {
  if (!configured) return {error:'Connect a Supabase project to enable account access.'};
  const db = await serverClient();
  const email=text(form,'email',240).toLowerCase();
  const password=String(form.get('password')??'');
  const next=safeNext(text(form,'next',150));
  if (mode==='forgot-password') {
    const intent=text(form,'intent',24);
    const verifying=intent==='verify-code'||(!intent&&form.has('code'));
    if (verifying) {
      if (!email.includes('@')) return {error:'Enter the email address for your account.',step:'verify',email};
      const token=text(form,'code',32).replace(/\s+/g,'');
      if (!/^[a-z0-9]{4,12}$/i.test(token)) return {error:'Enter the verification code from your email.',step:'verify',email};
      const {data,error}=await db.auth.verifyOtp({email,token,type:'email'});
      if (error||!data.session) return {error:'That code is invalid or has expired. Request a new code and try again.',step:'verify',email};
      redirect(checked(form,'setPassword')?'/reset-password':next);
    }
    if (!email.includes('@')) return {error:'Enter a valid email address.',step:'request',email};
    const origin=await activeOrigin();
    const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:origin+'/auth/callback?next='+encodeURIComponent(next)}});
    if (error) {
      if (error.code==='otp_disabled'||/signups not allowed/i.test(error.message)) {
        return {error:'No confirmed account was found for that email address.',step:'request',email};
      }
      if (error.status===429||error.code==='over_email_send_rate_limit'||/rate limit|once every|security purposes/i.test(error.message)) {
        return {error:'Please wait a minute before requesting another code.',step:'request',email};
      }
      return {error:error.message||'We could not send a sign-in email. Check the address and try again.',step:'request',email};
    }
    return {success:'Email sent to '+email+'. Enter the 6-digit code below, or click the sign-in link in the email.',step:'verify',email};
  }
  if (mode==='reset-password') {
    if (!await identity()) return {error:'Sign in with a one-time code first to choose a new password.'};
    if (password.length<8||password.length>128||password!==form.get('confirmation')) return {error:'Enter matching passwords of at least 8 characters.'};
    const {error}=await db.auth.updateUser({password});
    if (error) return {error:error.message};
    redirect(next==='/reset-password'?'/dashboard':next);
  }
  if (!email.includes('@')||password.length<8||password.length>128) return {error:'Enter a valid email and a password between 8 and 128 characters.'};
  if (mode==='sign-up') {
    const display_name=text(form,'name',80);
    if (!display_name) return {error:'Enter your display name.'};
    const origin=await activeOrigin();
    const {data,error}=await db.auth.signUp({email,password,options:{data:{display_name},
      emailRedirectTo:origin+'/auth/callback?next='+encodeURIComponent(next)}});
    if (error) return {error:error.message};
    if (data.session) redirect(next);
    return {success:'Check your inbox for a link to confirm your email.'};
  }
  const {error}=await db.auth.signInWithPassword({email,password});
  if (error) return {error:'Sign-in failed. Check your email, password and email confirmation.'};
  redirect(next);
}

export async function signOut() {
  if (configured) await (await serverClient()).auth.signOut({scope:'local'});
  redirect('/');
}

export async function updateLearning(intent:string,_prev:Feedback,form:FormData):Promise<Feedback> {
  const user_id=await identity();
  if (!user_id) return {error:'Sign in to save your learning progress.'};
  const db=await serverClient();
  const id=text(form,'id',100);
  let failure:{message:string;code?:string}|null=null;

  switch(intent) {
    case 'topic':
    case 'task': {
      const table=intent==='topic'?'user_topic_progress':'user_task_progress';
      const key=intent==='topic'?'topic_id':'task_id';
      const status=text(form,'status',18);
      if (!['completed','revised','pending'].includes(status)) return {error:'Choose a valid checklist state.'};
      const result=status==='pending'?await db.from(table).delete().match({user_id,[key]:id}):
        await db.from(table).upsert({user_id,[key]:id,...(intent==='topic'?{status}:{})},{onConflict:'user_id,'+key,ignoreDuplicates:intent==='task'});
      failure=result.error;
      break;
    }
    case 'log-session': {
      const study_date=text(form,'date',10), minutes=Number(text(form,'minutes',4)), category=text(form,'category',30);
      if (!validDay(study_date)||!Number.isInteger(minutes)||minutes<1||minutes>720||!['Learning','Coding','Revision','Project'].includes(category))
        return {error:'Choose a date, activity type and duration from 1 to 720 minutes.'};
      const {data:profile}=await db.from('profiles').select('timezone').eq('id',user_id).single();
      if (study_date>dateKey(new Date(),profile?.timezone??'Asia/Kolkata')) return {error:'Study logs need today’s date or an earlier date.'};
      const result=await db.from('study_sessions').upsert({id:uuid(id)?id:randomUUID(),user_id,study_date,minutes,category,
        course_id:text(form,'course',100)||null,note:text(form,'note',500)||null},{onConflict:'id',ignoreDuplicates:true});
      failure=result.error;
      break;
    }
    case 'delete-session':
      failure=(await db.from('study_sessions').delete().match({id,user_id})).error;
      break;
    case 'revision': {
      const scheduled_for=text(form,'date',10), round=Number(text(form,'round',1)), confidence=Number(text(form,'confidence',1));
      if (!validDay(scheduled_for)||![1,2,3].includes(round)||![1,2,3,4,5].includes(confidence)) return {error:'Choose a valid date, round and confidence.'};
      const fields={user_id,topic_id:text(form,'topic',100),round,confidence,scheduled_for,difficult:checked(form,'difficult')};
      failure=(uuid(id)?await db.from('revision_records').update(fields).match({id,user_id}):
        await db.from('revision_records').upsert(fields,{onConflict:'user_id,topic_id,round'})).error;
      break;
    }
    case 'revision-complete':
      failure=(await db.from('revision_records').update({completed_at:checked(form,'complete')?new Date().toISOString():null}).match({id,user_id})).error;
      break;
    case 'revision-delete':
      failure=(await db.from('revision_records').delete().match({id,user_id})).error;
      break;
    case 'goal': {
      const week_of=text(form,'week',10), item=text(form,'item',80);
      const options=weekPlan.flatMap((day,i)=>day.tasks.map((_,j)=>i+'-'+j));
      if ((week_of!=='2000-01-03'||!careerTasks.some((_,i)=>item==='career-'+i)) &&
          (!validDay(week_of)||week_of!==weekStart(week_of)||!options.includes(item))) return {error:'This checklist item is unavailable.'};
      failure=(checked(form,'complete')?await db.from('weekly_goals').upsert({user_id,week_of,item},{ignoreDuplicates:true}):
        await db.from('weekly_goals').delete().match({user_id,week_of,item})).error;
      break;
    }
    case 'note': {
      const title=text(form,'title',160), body=text(form,'body',30000);
      if (!title||!body) return {error:'Add a note title and some text.'};
      const note={user_id,title,body,course_id:text(form,'course',100)||null};
      failure=(uuid(id)?await db.from('user_notes').update(note).match({id,user_id}):await db.from('user_notes').insert(note)).error;
      break;
    }
    case 'note-delete':
      failure=(await db.from('user_notes').delete().match({id,user_id})).error;
      break;
    case 'project': {
      const title=text(form,'title',160), status=text(form,'status',30), repository=text(form,'repository',500);
      const started_on=text(form,'start',10)||null;
      let completed_on=text(form,'completion',10)||null;
      if (!title||!['Planned','In progress','Completed'].includes(status)) return {error:'Provide a title and status.'};
      if (status==='Completed'&&!completed_on) {
        const {data:profile}=await db.from('profiles').select('timezone').eq('id',user_id).single();
        completed_on=dateKey(new Date(),profile?.timezone??'Asia/Kolkata');
      }
      if (repository&&!/^https:\/\/(?:www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(repository)) return {error:'Enter an HTTPS GitHub repository URL.'};
      if ((started_on&&!validDay(started_on))||(completed_on&&!validDay(completed_on))||(started_on&&completed_on&&completed_on<started_on))
        return {error:'The completion date must be on or after the project start date.'};
      const fields={user_id,title,status,repository,started_on,completed_on,shared:checked(form,'shared'),
        description:text(form,'description'),skills:text(form,'skills',300),languages:text(form,'languages',300),
        libraries:text(form,'libraries',300),dataset:text(form,'dataset',500),metrics:text(form,'metrics',1200),
        screenshots:text(form,'screenshots',4000),documentation:text(form,'documentation',4000)};
      failure=(uuid(id)?await db.from('projects').update(fields).match({id,user_id}):
        await db.from('projects').insert({...fields,template_id:text(form,'template',100)||null})).error;
      break;
    }
    case 'project-delete':
      failure=(await db.from('projects').delete().match({id,user_id})).error;
      break;
    case 'profile': {
      const display_name=text(form,'name',80), avatar=text(form,'avatar',500), degree=text(form,'degree',160),
        specialization=text(form,'specialization',160), timezone=text(form,'timezone',120), learning_start=text(form,'start',10);
      const weekly_minutes=Number(text(form,'weekly',5)), daily_minutes=Number(text(form,'daily',4));
      const weekly_minutes_ceiling=Number(text(form,'weeklyMax',5));
      try { new Intl.DateTimeFormat('en',{timeZone:timezone}); } catch { return {error:'Choose a valid IANA timezone, such as Asia/Kolkata.'}; }
      if (!display_name || !degree || !specialization || !validDay(learning_start) ||
        !Number.isInteger(weekly_minutes)||weekly_minutes<60||weekly_minutes>2520||
        !Number.isInteger(weekly_minutes_ceiling)||weekly_minutes_ceiling<weekly_minutes||weekly_minutes_ceiling>2520||
        !Number.isInteger(daily_minutes)||daily_minutes<15||daily_minutes>360) return {error:'Review your name, learning date and study goals.'};
      if (avatar&&!/^https:\/\/[^\s]+$/i.test(avatar)) return {error:'Enter an HTTPS image URL for your avatar.'};
      failure=(await db.from('profiles').update({display_name,avatar_url:avatar||null,degree,specialization,timezone,learning_start,
        weekly_minutes,weekly_minutes_ceiling,daily_minutes}).eq('id',user_id)).error;
      break;
    }
    case 'kudos': {
      const {error}=await db.rpc('send_partner_kudos',{recipient:id});
      if (error) return {error:error.code==='P0001'?error.message:'Kudos could not be sent. Please try again.'};
      return {success:'Blossom sent'};
    }
    case 'invite-create': {
      const token=randomBytes(32).toString('hex');
      const {data,error}=await db.rpc('create_study_invite',{token});
      if (error) return {error:error.code==='P0001'?error.message:'The invitation could not be created. Try again.'};
      revalidatePath('/study-together');
      return {invite:siteUrl+'/invite/'+token,expires:data,success:'Your invitation is ready.'};
    }
    case 'invite-accept': {
      const {error}=await db.rpc('accept_study_invite',{token:text(form,'token',64)});
      if (error) return {error:error.code==='P0001'?error.message:'The invitation could not be accepted. Try again.'};
      revalidatePath('/','layout');
      redirect('/study-together');
    }
    case 'invite-revoke':
      failure=(await db.rpc('revoke_study_invite')).error;
      break;
    case 'group-leave':
      failure=(await db.rpc('leave_study_group')).error;
      break;
    default:
      return {error:'This action is unavailable.'};
  }
  if (failure) {
    if (failure.code==='23505') return {error:'This item already exists. Refresh and edit the existing record.'};
    return {error:'Your changes could not be saved. Check the details and try again.'};
  }
  revalidatePath('/(workspace)','layout');
  return {success:'Saved'};
}
