import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const adminKey = process.env.NEUROBLOOM_TEST_ADMIN_KEY;
if (!origin||!publishable||!adminKey) {
  console.error('Hosted verification needs the project URL, publishable key and a temporary NEUROBLOOM_TEST_ADMIN_KEY.');
  process.exit(1);
}
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=createClient(origin,adminKey,options);
const created=[];
const clients=[];
const token=randomBytes(32).toString('hex');
const stamp=randomUUID();
let stage='preflight';
function result(response) {
  if (response.error) throw new Error(response.error.code||response.error.name||'Supabase request failed');
  return response.data;
}
async function testLearner(name) {
  const email='neurobloom-'+name.toLowerCase().replaceAll(' ','-')+'-'+stamp+'@example.com';
  const password=randomBytes(24).toString('base64url');
  const {user}=result(await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:name}}));
  created.push(user.id);
  const db=createClient(origin,publishable,options);
  clients.push(db);
  const data=result(await db.auth.signInWithPassword({email,password}));
  assert.ok(data.session?.access_token);
  assert.equal(result(await db.auth.getUser()).user.id,user.id);
  await db.realtime.setAuth(data.session.access_token);
  return {db,id:user.id,email,password};
}
async function save(learner,table,fields) {
  result(await learner.db.from(table).insert({user_id:learner.id,...fields}));
}
function deadline(promise,milliseconds,label) {
  let timer;
  return Promise.race([promise,new Promise((_,reject)=> {
    timer=setTimeout(()=>reject(new Error('Timed out waiting for '+label)),milliseconds);
  })]).finally(()=>clearTimeout(timer));
}

try {
  stage='account creation and independent sign-in';
  const alice=await testLearner('NeuroBloom A');
  const bob=await testLearner('NeuroBloom B');
  const outsider=await testLearner('NeuroBloom C');
  stage='catalogue and private persistence';
  const catalog=result(await alice.db.rpc('learning_catalog'));
  assert.equal(catalog.courses.length,17);
  const topics=catalog.courses[0].modules[0].topics;
  const date=result(await alice.db.rpc('learning_snapshot')).profile.learning_start;
  await save(alice,'user_topic_progress',{topic_id:topics[0].id,status:'completed'});
  await save(alice,'user_notes',{title:'Hosted smoke test',body:'Private test data'});
  await save(alice,'study_sessions',{study_date:date,minutes:90,category:'Learning'});
  await save(alice,'revision_records',{topic_id:topics[0].id,round:1,scheduled_for:date,completed_at:new Date().toISOString()});
  await save(alice,'projects',{title:'Smoke test project',status:'Completed',shared:true});
  result(await alice.db.auth.signOut({scope:'local'}));
  const session=result(await alice.db.auth.signInWithPassword({email:alice.email,password:alice.password})).session;
  await alice.db.realtime.setAuth(session.access_token);
  let snapshot=result(await alice.db.rpc('learning_snapshot'));
  assert.deepEqual([snapshot.topics.length,snapshot.notes.length,snapshot.sessions[0].minutes,snapshot.revisions.length,snapshot.projects.length],[1,1,90,1,1]);

  stage='invitation and scope isolation';
  result(await alice.db.rpc('create_study_invite',{token}));
  const group=result(await bob.db.rpc('accept_study_invite',{token}));
  assert.ok(group);
  assert.ok((await outsider.db.rpc('accept_study_invite',{token})).error);
  assert.deepEqual(result(await outsider.db.rpc('study_partner_summaries')),[]);
  assert.deepEqual(result(await outsider.db.from('study_group_events').select()),[]);
  assert.deepEqual(result(await bob.db.from('user_notes').select().eq('user_id',alice.id)),[]);
  assert.deepEqual(result(await bob.db.from('projects').select().eq('user_id',alice.id)),[]);
  assert.deepEqual(result(await bob.db.from('user_topic_progress').update({status:'revised'}).eq('user_id',alice.id).select()),[]);
  assert.ok((await alice.db.from('user_topic_progress').insert({user_id:bob.id,topic_id:topics[0].id,status:'completed'})).error);

  stage='live partner notifications';
  let deliver;
  const received=new Promise(resolve=>{deliver=resolve;});
  const channel=bob.db.channel('study-group:'+group,{config:{private:true}})
    .on('broadcast',{event:'changed'},deliver);
  await deadline(new Promise((resolve,reject)=>{
    channel.subscribe(status=>{
      if(status==='SUBSCRIBED')resolve();
      if(status==='CLOSED'||status==='CHANNEL_ERROR')reject(new Error('Realtime subscription '+status));
    });
  }),15000,'the Realtime subscription');
  await save(alice,'user_topic_progress',{topic_id:topics[1].id,status:'revised'});
  const message=await deadline(received,15000,'a live database change');
  assert.deepEqual(message.payload,{});
  const matching=result(await bob.db.rpc('study_partner_summaries')).find(member=>member.id===alice.id);
  assert.equal(matching.topics,2);
  assert.equal(matching.study_days[0].minutes,90);
  assert.deepEqual(matching.shared_projects,['Smoke test project']);
  assert.equal(result(await bob.db.rpc('learning_snapshot')).topics.length,0);
  await save(bob,'user_topic_progress',{topic_id:topics[2].id,status:'completed'});
  assert.equal(result(await alice.db.rpc('learning_snapshot')).topics.length,2);
  assert.equal(result(await alice.db.rpc('study_partner_summaries')).find(member=>member.id===bob.id).topics,1);
  await bob.db.removeChannel(channel);

  stage='leaving the group';
  result(await bob.db.rpc('leave_study_group'));
  result(await alice.db.rpc('leave_study_group'));
  snapshot=result(await bob.db.rpc('learning_snapshot'));
  assert.equal(snapshot.group_id,null);
  assert.equal(snapshot.topics.length,1);
  console.log('Hosted Auth, persistence, invitation, RLS, independent progress and Supabase Realtime passed.');
} catch (error) {
  console.error('Hosted verification failed during '+stage+': '+(error instanceof assert.AssertionError?'an assertion failed':error?.message??'unknown error'));
  process.exitCode=1;
} finally {
  for (const db of clients) {
    await db.removeAllChannels();
    await db.rpc('leave_study_group');
    await db.auth.signOut({scope:'local'});
  }
  for (const id of created) {
    const deletion=await admin.auth.admin.deleteUser(id);
    if (deletion.error) {
      console.error('A disposable test account could not be removed. Search Auth users for this run: '+stamp);
      process.exitCode=1;
    }
  }
}
