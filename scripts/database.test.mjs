import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const charlie = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const firstToken = '1'.repeat(64);
const expiredToken = '2'.repeat(64);
const revokedToken = '3'.repeat(64);
const validToken = '4'.repeat(64);
const schema = readFileSync(new URL('../supabase/migrations/202611290001_neurobloom.sql',import.meta.url),'utf8');
const seed = readFileSync(new URL('../supabase/migrations/202611290002_catalog.sql',import.meta.url),'utf8');
const broadcast = readFileSync(new URL('../supabase/migrations/202611290003_realtime_broadcast.sql',import.meta.url),'utf8');
const journal = readFileSync(new URL('../supabase/migrations/202611290004_study_journal.sql',import.meta.url),'utf8');

test('database policies and two-person invitation workflow', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    grant usage on schema auth to authenticated, anon;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create publication supabase_realtime;
    create schema realtime;
    grant usage on schema realtime to authenticated;
    create table realtime.messages (payload jsonb, event text, topic text, private boolean, extension text);
    alter table realtime.messages enable row level security;
    grant select on realtime.messages to authenticated;
    create function realtime.topic() returns text language sql stable as
      $$ select current_setting('realtime.topic',true) $$;
    create function realtime.send(jsonb,text,text,boolean) returns void language sql security definer as
      $$ insert into realtime.messages values($1,$2,$3,$4,'broadcast') $$;
  `);
  await db.exec(schema);
  await db.exec(seed);
  await db.exec(seed);
  await db.exec(broadcast);
  await db.exec(journal);
  await db.query('insert into auth.users values ($1,$2),($3,$4),($5,$6)',[alice,{display_name:'Alice'},bob,{display_name:'Bob'},charlie,{display_name:'Charlie'}]);

  async function signIn(user) {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user ?? '']);
    await db.exec(user?'set role authenticated':'set role anon');
  }
  const rows = async (sql,params) => (await db.query(sql,params)).rows;
  const value = async (sql,params) => Object.values((await rows(sql,params))[0])[0];
  let group;

  await t.test('signed-in users share one seeded catalogue, guests have no database access',async()=>{
    await signIn();
    await assert.rejects(rows('select * from public.courses'),/permission denied/);
    await assert.rejects(rows('select public.learning_snapshot()'),/permission denied/);
    await signIn(alice);
    const catalog=await value('select public.learning_catalog()');
    assert.equal(catalog.courses.length,17);
    assert.equal(catalog.months.length,8);
    assert.equal(catalog.projects.length,15);
    assert.equal(catalog.courses[0].modules[0].topics[0].title,'Jupyter Notebook');
    assert.ok(catalog.courses.every(c=>c.modules.every(m=>m.topics.length&&m.tasks.length===3)));
    assert.deepEqual(await rows('select id,display_name from public.profiles'),[{id:alice,display_name:'Alice'}]);
  });

  await t.test('topic, study time, revision, note and project state persist under the owner',async()=>{
    await rows("insert into public.user_topic_progress(user_id,topic_id,status) values($1,'python-data-1-t1','completed')",[alice]);
    await assert.rejects(rows("insert into public.user_topic_progress(user_id,topic_id,status) values($1,'python-data-1-t1','completed')",[alice]),/duplicate key/);
    await rows("insert into public.study_sessions(user_id,minutes,study_date,category,note) values($1,90,current_date,'Learning','Private focus note')",[alice]);
    await rows("insert into public.revision_records(user_id,topic_id,round,scheduled_for,completed_at) values($1,'python-data-1-t1',1,current_date,now())",[alice]);
    await rows("insert into public.user_notes(user_id,title,body) values($1,'Private note','Private body')",[alice]);
    await rows("insert into public.projects(user_id,title,status,shared) values($1,'Shared project','Completed',true),($1,'Private project','Completed',false)",[alice]);
    await signIn();
    await signIn(alice);
    const snap=await value('select public.learning_snapshot()');
    assert.equal(snap.topics.length,1);
    assert.equal(snap.sessions[0].minutes,90);
    assert.equal(snap.sessions[0].note,'Private focus note');
    assert.equal(snap.revisions.length,1);
    assert.equal(snap.notes.length,1);
    assert.equal(snap.projects.length,2);
    assert.equal(snap.achievements.length,4);
    assert.deepEqual(snap.partners,[]);
  });

  await t.test('invitations expire, revoke, accept once and cap membership at two',async()=>{
    await value('select public.create_study_invite($1)',[firstToken]);
    await value('select public.create_study_invite($1)',[expiredToken]);
    await db.exec("reset role; update public.study_invitations set expires_at=now()-interval '1 second' where revoked_at is null");
    await signIn(bob);
    for (const token of [firstToken,expiredToken]) await assert.rejects(value('select public.accept_study_invite($1)',[token]),/invalid or has expired/);
    await signIn(alice);
    await value('select public.create_study_invite($1)',[revokedToken]);
    await value('select public.revoke_study_invite()');
    await signIn(bob);
    await assert.rejects(value('select public.accept_study_invite($1)',[revokedToken]),/invalid or has expired/);
    await signIn(alice);
    await value('select public.create_study_invite($1)',[validToken]);
    await assert.rejects(value('select public.accept_study_invite($1)',[validToken]),/your study partner/);
    await signIn(bob);
    group=await value('select public.accept_study_invite($1)',[validToken]);
    assert.equal((await rows('select * from public.study_group_members')).length,2);
    await assert.rejects(value('select public.create_study_invite($1)',['5'.repeat(64)]),/already has two members/);
    await signIn(charlie);
    await assert.rejects(value('select public.accept_study_invite($1)',[validToken]),/invalid or has expired/);
    assert.deepEqual(await rows('select * from public.study_groups'),[]);
    assert.deepEqual(await rows('select * from public.study_group_members'),[]);
    assert.deepEqual(await rows('select * from public.study_group_events'),[]);
    assert.deepEqual(await rows('select * from public.learner_events'),[]);
    await rows("select set_config('realtime.topic',$1,false)",['study-group:'+group]);
    assert.deepEqual(await rows('select * from realtime.messages'),[]);
    assert.deepEqual(await value('select public.study_partner_summaries()'),[]);
  });

  await t.test('partners see current counts while private rows and writes stay isolated',async()=>{
    await signIn(bob);
    const initial=await value('select public.learning_snapshot()');
    assert.equal(initial.topics.length,0);
    assert.equal(initial.sessions.length,0);
    assert.equal(initial.revisions.length,0);
    assert.equal(initial.notes.length,0);
    assert.equal(initial.projects.length,0);
    assert.equal(initial.achievements.length,0);
    assert.equal(initial.activities.length,0);
    assert.equal(initial.group_id,group);
    assert.deepEqual((await rows('select user_id from public.learner_events')).map(r=>r.user_id),[bob]);
    const sharing=initial.partners.find(p=>p.id===alice);
    assert.equal(sharing.topics,1);
    assert.equal(sharing.projects,2);
    assert.deepEqual(sharing.shared_projects,['Shared project']);
    assert.equal(sharing.study_days[0].minutes,90);
    assert.ok(!JSON.stringify(sharing).includes('Private focus note'));
    assert.equal(sharing.revisions,1);
    await assert.rejects(rows('select * from public.study_invitations'),/permission denied/);
    await assert.rejects(rows("insert into public.user_task_progress (user_id,task_id) values($1,'python-data-1-assignment')",[alice]),/row-level security/);
    assert.deepEqual(await rows("update public.user_topic_progress set status='revised' where user_id=$1 returning *",[alice]),[]);
    assert.deepEqual(await rows("update public.profiles set display_name='Changed' where id=$1 returning *",[alice]),[]);
    const version=Number(await value('select version from public.study_group_events'));
    await rows("insert into public.user_topic_progress(user_id,topic_id,status) values($1,'python-data-1-t2','revised')",[bob]);
    await signIn(alice);
    assert.equal((await value('select public.learning_snapshot()')).topics.length,1);
    assert.equal((await value('select public.study_partner_summaries()')).find(person=>person.id===bob).topics,1);
    assert.equal(Number(await value('select version from public.study_group_events')),version+1);
    const messages=await rows('select topic,payload,event,private from realtime.messages');
    assert.ok(messages.length>0);
    assert.ok(messages.every(r=>r.topic==='study-group:'+group&&r.event==='changed'&&r.private&&Object.keys(r.payload).length===0));
    await rows("select set_config('realtime.topic',$1,false)",['learner:'+bob]);
    assert.deepEqual(await rows('select * from realtime.messages'),[]);
    assert.deepEqual(await rows("delete from public.user_topic_progress where user_id=$1 returning *",[bob]),[]);
    await db.exec('reset role');
    assert.equal(await value("select count(*)::int from pg_publication_tables where pubname='supabase_realtime' and tablename='study_group_events'"),1);
  });

  await t.test('kudos reach only the other member and retries send one blossom',async()=>{
    await signIn(alice);
    await assert.rejects(value('select public.send_partner_kudos($1)',[alice]),/current study partner/);
    await assert.rejects(value('select public.send_partner_kudos($1)',[charlie]),/current study partner/);
    await value('select public.send_partner_kudos($1)',[bob]);
    await value('select public.send_partner_kudos($1)',[bob]);
    await signIn(bob);
    const kudos=(await value('select public.learning_snapshot()')).activities.filter(a=>a.event.startsWith('kudos:'));
    assert.equal(kudos.length,1);
    assert.equal(kudos[0].label,'Alice sent you a kudos blossom.');
    await signIn(charlie);
    await assert.rejects(value('select public.send_partner_kudos($1)',[bob]),/current study partner/);
  });

  await t.test('full modules and tasks award a course milestone; leaving removes shared access',async()=>{
    await signIn(alice);
    await rows("insert into public.user_topic_progress(user_id,topic_id,status) select $1,t.id,'completed' from public.learning_topics t join public.course_modules m on m.id=t.module_id where m.course_id='python-data' on conflict do nothing",[alice]);
    await rows("insert into public.user_task_progress(user_id,task_id) select $1,t.id from public.learning_tasks t join public.course_modules m on m.id=t.module_id where m.course_id='python-data'",[alice]);
    assert.ok((await value('select public.learning_snapshot()')).achievements.some(a=>a.code==='course-python-data'));
    await signIn(bob);
    assert.deepEqual((await value('select public.study_partner_summaries()')).find(p=>p.id===alice).completed_courses,['python-data']);
    await value('select public.leave_study_group()');
    const own=await value('select public.learning_snapshot()');
    assert.equal(own.group_id,null);
    assert.equal(own.partners.length,0);
    assert.equal(own.topics.length,1);
    await signIn(alice);
    assert.equal((await value('select public.study_partner_summaries()')).length,1);
  });
});
