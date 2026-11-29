create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  degree text not null default 'BTech in Artificial Intelligence and Machine Learning',
  specialization text not null default 'NLP & LLM Engineering',
  weekly_minutes int not null default 630 check (weekly_minutes between 60 and 2520),
  weekly_minutes_ceiling int not null default 840 check (weekly_minutes_ceiling between weekly_minutes and 2520),
  daily_minutes int not null default 105 check (daily_minutes between 15 and 360),
  timezone text not null default 'Asia/Kolkata',
  learning_start date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roadmap_phases (
  id text primary key, position int not null unique, title text not null,
  short text not null, color text not null, description text not null,
  specialization_url text check (specialization_url like 'https://www.coursera.org/specializations/%')
);
create table public.roadmap_months (
  month int primary key check (month between 1 and 8), title text not null, focus text not null
);
create table public.courses (
  id text primary key, phase_id text not null references public.roadmap_phases,
  month int not null references public.roadmap_months, position int not null unique,
  title text not null, provider text not null, instructor text,
  url text not null check (url like 'https://www.coursera.org/%'), description text not null,
  target_weeks int check (target_weeks > 0)
);
create table public.course_modules (
  id text primary key, course_id text not null references public.courses on delete cascade,
  position int not null, title text not null, unique(course_id, position)
);
create table public.learning_topics (
  id text primary key, module_id text not null references public.course_modules on delete cascade,
  position int not null, title text not null, unique(module_id, position)
);
create table public.learning_tasks (
  id text primary key, module_id text not null references public.course_modules on delete cascade,
  position int not null, title text not null,
  kind text not null check (kind in ('assignment','quiz','revision')),
  unique(module_id, position)
);

create table public.user_topic_progress (
  user_id uuid not null references public.profiles on delete cascade,
  topic_id text not null references public.learning_topics on delete cascade,
  status text not null check (status in ('completed','revised')),
  completed_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key(user_id, topic_id)
);
create table public.user_task_progress (
  user_id uuid not null references public.profiles on delete cascade,
  task_id text not null references public.learning_tasks on delete cascade,
  completed_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key(user_id, task_id)
);
create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.study_group_members (
  group_id uuid not null references public.study_groups on delete cascade,
  user_id uuid not null unique references public.profiles on delete cascade,
  joined_at timestamptz not null default now(), primary key(group_id, user_id)
);
create table public.study_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups on delete cascade,
  created_by uuid not null references public.profiles on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null default (now() + interval '72 hours'),
  accepted_at timestamptz, revoked_at timestamptz, created_at timestamptz not null default now()
);
create index study_invitations_group on public.study_invitations(group_id);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  course_id text references public.courses on delete set null,
  study_date date not null, minutes int not null check (minutes between 1 and 720),
  category text not null check (category in ('Learning','Coding','Revision','Project')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index study_sessions_user_date on public.study_sessions(user_id, study_date);

create table public.revision_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  topic_id text not null references public.learning_topics on delete cascade,
  round int not null check (round between 1 and 3), scheduled_for date not null,
  confidence int not null default 3 check (confidence between 1 and 5),
  difficult boolean not null default false, completed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id, topic_id, round)
);
create index revision_user_date on public.revision_records(user_id, scheduled_for);

create table public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  course_id text references public.courses on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 30000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index notes_user on public.user_notes(user_id, updated_at desc);

create table public.project_templates (
  id text primary key, position int not null unique, title text not null,
  description text not null, skills text not null, libraries text not null
);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  template_id text references public.project_templates on delete set null,
  title text not null check (char_length(title) between 1 and 160), description text not null default '',
  skills text not null default '', languages text not null default 'Python', libraries text not null default '',
  dataset text not null default '', repository text not null default '', status text not null default 'Planned'
    check (status in ('Planned','In progress','Completed')),
  started_on date, completed_on date, metrics text not null default '',
  screenshots text not null default '', documentation text not null default '',
  shared boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id, template_id), check (completed_on is null or started_on is null or completed_on >= started_on)
);
create table public.project_members (
  project_id uuid not null references public.projects on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(), primary key(project_id,user_id)
);
create index project_members_user on public.project_members(user_id);
create table public.weekly_goals (
  user_id uuid not null references public.profiles on delete cascade,
  week_of date not null check (extract(isodow from week_of)=1),
  item text not null check (char_length(item) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key(user_id, week_of, item)
);
create table public.user_achievements (
  user_id uuid not null references public.profiles on delete cascade,
  code text not null, title text not null, earned_at timestamptz not null default now(),
  primary key(user_id, code)
);
create table public.activity_logs (
  id bigint generated always as identity primary key, user_id uuid not null references public.profiles on delete cascade,
  event text not null, label text not null, created_at timestamptz not null default now()
);
create index activity_user_date on public.activity_logs(user_id, created_at desc);
create table public.study_group_events (
  group_id uuid primary key references public.study_groups on delete cascade,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
create table public.learner_events (
  user_id uuid primary key references public.profiles on delete cascade,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'profiles','roadmap_phases','roadmap_months','courses','course_modules','learning_topics','learning_tasks',
    'user_topic_progress','user_task_progress','study_groups','study_group_members','study_invitations',
    'study_sessions','revision_records','user_notes','project_templates','projects','project_members',
    'weekly_goals','user_achievements','activity_logs','study_group_events','learner_events'
  ] loop
    execute format('alter table public.%I enable row level security',table_name);
    execute format('revoke all on table public.%I from anon, authenticated',table_name);
  end loop;
  foreach table_name in array array[
    'roadmap_phases','roadmap_months','courses','course_modules','learning_topics','learning_tasks','project_templates'
  ] loop
    execute format('grant select on public.%I to authenticated',table_name);
    execute format('create policy catalog_read on public.%I for select to authenticated using (true)',table_name);
  end loop;
  foreach table_name in array array[
    'user_topic_progress','user_task_progress','study_sessions','revision_records','user_notes','projects','weekly_goals'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated',table_name);
    execute format('create policy owner_records on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',table_name);
  end loop;
  foreach table_name in array array['user_achievements','activity_logs','project_members','learner_events'] loop
    execute format('grant select on public.%I to authenticated',table_name);
    execute format('create policy owner_read on public.%I for select to authenticated using ((select auth.uid()) = user_id)',table_name);
  end loop;
end
$$;

grant select on public.profiles to authenticated;
grant update (display_name, avatar_url, degree, specialization, weekly_minutes, weekly_minutes_ceiling, daily_minutes, timezone, learning_start) on public.profiles to authenticated;
create policy own_profile_read on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy own_profile_update on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);

create function public.my_study_group() returns uuid
language sql stable security definer set search_path = ''
as $$ select group_id from public.study_group_members where user_id=(select auth.uid()) $$;
revoke all on function public.my_study_group() from public;
grant execute on function public.my_study_group() to authenticated;

grant select on public.study_groups, public.study_group_members, public.study_group_events to authenticated;
create policy member_groups on public.study_groups for select to authenticated using (id=(select public.my_study_group()));
create policy member_profiles on public.study_group_members for select to authenticated using (group_id=(select public.my_study_group()));
create policy member_events on public.study_group_events for select to authenticated using (group_id=(select public.my_study_group()));

create function public.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data->>'display_name'),80),''), 'Learner'));
  return new;
end $$;
revoke all on function public.create_profile() from public;
create trigger on_new_user after insert on auth.users for each row execute function public.create_profile();
insert into public.profiles(id,display_name)
select id,coalesce(nullif(left(btrim(raw_user_meta_data->>'display_name'),80),''),'Learner') from auth.users
on conflict (id) do nothing;

create function public.touch_row() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at=clock_timestamp();
  return new;
end $$;
revoke all on function public.touch_row() from public;

create function public.validate_profile_timezone() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists(select 1 from pg_timezone_names where name=new.timezone) then
    raise exception 'Invalid timezone';
  end if;
  return new;
end $$;
revoke all on function public.validate_profile_timezone() from public;
create trigger validate_profile_timezone before update of timezone on public.profiles
  for each row execute function public.validate_profile_timezone();
do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','user_topic_progress','user_task_progress','study_sessions','revision_records','projects','user_notes','study_groups'] loop
    execute format('create trigger touch_row before update on public.%I for each row execute function public.touch_row()',table_name);
  end loop;
end $$;

create function public.pulse_group(target uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.study_group_events(group_id) values(target)
  on conflict (group_id) do update set version=public.study_group_events.version+1, updated_at=clock_timestamp();
$$;
revoke all on function public.pulse_group(uuid) from public;

create function public.create_study_invite(token text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); group_key uuid; expiry timestamptz;
begin
  if actor is null or token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'Invalid invitation request'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 714));
  select group_id into group_key from public.study_group_members where user_id=actor;
  if group_key is null then
    insert into public.study_groups(created_by) values(actor) returning id into group_key;
    insert into public.study_group_members values(group_key,actor,now());
  end if;
  perform 1 from public.study_groups where id=group_key for update;
  if (select count(*) from public.study_group_members where group_id=group_key) >= 2 then
    raise exception 'Your study group already has two members';
  end if;
  update public.study_invitations set revoked_at=now()
    where group_id=group_key and accepted_at is null and revoked_at is null;
  insert into public.study_invitations(group_id,created_by,token_hash)
    values(group_key,actor,encode(sha256(convert_to(token,'UTF8')),'hex')) returning expires_at into expiry;
  perform public.pulse_group(group_key);
  return expiry;
end $$;

create function public.accept_study_invite(token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); invite public.study_invitations;
begin
  if actor is null or token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'Invalid invitation'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 714));
  select * into invite from public.study_invitations where token_hash=encode(sha256(convert_to(token,'UTF8')),'hex');
  if not found then raise exception 'This invitation is invalid or has expired'; end if;
  perform 1 from public.study_groups where id=invite.group_id for update;
  select * into invite from public.study_invitations where id=invite.id for update;
  if not found or invite.expires_at<=clock_timestamp() or invite.revoked_at is not null or invite.accepted_at is not null
    or not exists(select 1 from public.study_group_members where group_id=invite.group_id and user_id=invite.created_by)
    then raise exception 'This invitation is invalid or has expired'; end if;
  if actor=invite.created_by then raise exception 'Share this invitation with your study partner'; end if;
  if exists(select 1 from public.study_group_members where user_id=actor) then raise exception 'Leave your existing study group before joining'; end if;
  if (select count(*) from public.study_group_members where group_id=invite.group_id) >= 2 then
    raise exception 'This study group already has two members';
  end if;
  insert into public.study_group_members values(invite.group_id,actor,now());
  update public.study_invitations set accepted_at=now() where id=invite.id;
  perform public.pulse_group(invite.group_id);
  return invite.group_id;
end $$;

create function public.revoke_study_invite() returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.study_invitations set revoked_at=now()
    where created_by=auth.uid() and accepted_at is null and revoked_at is null;
end $$;

create function public.leave_study_group() returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); group_key uuid;
begin
  if actor is null then raise exception 'Sign in to continue'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 714));
  group_key:=public.my_study_group();
  if group_key is null then return; end if;
  perform 1 from public.study_groups where id=group_key for update;
  perform public.revoke_study_invite();
  delete from public.study_group_members where user_id=actor and group_id=group_key;
  if exists(select 1 from public.study_group_members where group_id=group_key) then
    perform public.pulse_group(group_key);
  else
    delete from public.study_groups where id=group_key;
  end if;
end $$;
revoke all on function public.create_study_invite(text), public.accept_study_invite(text),
  public.revoke_study_invite(), public.leave_study_group() from public;
grant execute on function public.create_study_invite(text), public.accept_study_invite(text),
  public.revoke_study_invite(), public.leave_study_group() to authenticated;
create function public.study_event() returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid; group_key uuid; event_name text; event_label text; course_key text; course_title text;
begin
  if tg_table_name='profiles' then actor:=new.id;
  elsif tg_op='DELETE' then actor:=old.user_id;
  else actor:=new.user_id; end if;

  if tg_op <> 'DELETE' then
    if tg_table_name='user_topic_progress' and tg_op='INSERT' then
      select t.title,m.course_id into event_label,course_key from public.learning_topics t
      join public.course_modules m on m.id=t.module_id where t.id=new.topic_id;
      event_name:='topic';
      insert into public.user_achievements(user_id,code,title) values(actor,'first-topic','First Blossom') on conflict do nothing;
    elsif tg_table_name='user_task_progress' and tg_op='INSERT' then
      select t.title,m.course_id into event_label,course_key from public.learning_tasks t
      join public.course_modules m on m.id=t.module_id where t.id=new.task_id;
      event_name:='task';
    elsif tg_table_name='study_sessions' and tg_op='INSERT' then
      event_name:='session'; event_label:=new.minutes || ' minutes of ' || lower(new.category);
      insert into public.user_achievements(user_id,code,title) values(actor,'first-session','Steady Beginnings') on conflict do nothing;
    elsif tg_table_name='revision_records' then
      if new.completed_at is not null and (tg_op='INSERT' or old.completed_at is null) then
        event_name:='revision'; select title into event_label from public.learning_topics where id=new.topic_id;
        insert into public.user_achievements(user_id,code,title) values(actor,'first-revision','Deepened Roots') on conflict do nothing;
      end if;
    elsif tg_table_name='projects' then
      if new.status='Completed' and (tg_op='INSERT' or old.status<>'Completed') then
        event_name:='project'; event_label:=new.title;
        insert into public.user_achievements(user_id,code,title) values(actor,'first-project','Portfolio in Bloom') on conflict do nothing;
      end if;
    end if;
    if event_name is not null then
      insert into public.activity_logs(user_id,event,label) values(actor,event_name,event_label);
    end if;
    if course_key is not null then
      perform pg_advisory_xact_lock(hashtextextended(actor::text,715));
    end if;
    if course_key is not null
      and not exists (select 1 from public.learning_topics t join public.course_modules m on m.id=t.module_id
        where m.course_id=course_key and not exists(select 1 from public.user_topic_progress p where p.user_id=actor and p.topic_id=t.id))
      and not exists (select 1 from public.learning_tasks t join public.course_modules m on m.id=t.module_id
        where m.course_id=course_key and not exists(select 1 from public.user_task_progress p where p.user_id=actor and p.task_id=t.id))
      then
        select title into course_title from public.courses where id=course_key;
        insert into public.user_achievements(user_id,code,title) values(actor,'course-'||course_key,course_title) on conflict do nothing;
        if found then insert into public.activity_logs(user_id,event,label) values(actor,'course',course_title); end if;
      end if;
  end if;
  select group_id into group_key from public.study_group_members where user_id=actor;
  if group_key is not null then perform public.pulse_group(group_key); end if;
  return null;
end $$;
revoke all on function public.study_event() from public;
do $$
declare table_name text;
begin
  foreach table_name in array array['user_topic_progress','user_task_progress','study_sessions','revision_records','projects'] loop
    execute format('create trigger study_event after insert or update or delete on public.%I for each row execute function public.study_event()',table_name);
  end loop;
end $$;
create trigger study_event after update on public.profiles for each row execute function public.study_event();

create function public.learner_event() returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid;
begin
  if tg_table_name='profiles' then actor:=new.id;
  elsif tg_op='DELETE' then actor:=old.user_id;
  else actor:=new.user_id; end if;
  insert into public.learner_events(user_id) select actor where exists(select 1 from public.profiles where id=actor)
    on conflict (user_id) do update set version=public.learner_events.version+1,updated_at=clock_timestamp();
  return null;
end $$;
revoke all on function public.learner_event() from public;
do $$
declare table_name text;
begin
  foreach table_name in array array['user_topic_progress','user_task_progress','study_sessions','revision_records','projects','user_notes','weekly_goals','study_group_members'] loop
    execute format('create trigger learner_event after insert or update or delete on public.%I for each row execute function public.learner_event()',table_name);
  end loop;
end $$;
create trigger learner_event after update on public.profiles for each row execute function public.learner_event();

-- Group members get aggregates and deliberately shared project titles. No private rows are exposed.
create function public.study_partner_summaries() returns jsonb
language sql stable security definer set search_path = '' as $$
  with members as (
    select p.id,p.display_name,p.avatar_url,
      (now() at time zone case when exists(select 1 from pg_timezone_names z where z.name=p.timezone)
        then p.timezone else 'UTC' end)::date as today
    from public.study_group_members m join public.profiles p on p.id=m.user_id
    where m.group_id=(select public.my_study_group())
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id, 'name',u.display_name, 'avatar',u.avatar_url,
    'topics', (select count(*) from public.user_topic_progress where user_id=u.id),
    'tasks', (select count(*) from public.user_task_progress where user_id=u.id),
    'completed_courses', coalesce((select jsonb_agg(c.id order by c.position) from public.courses c where
      not exists(select 1 from public.course_modules m join public.learning_topics t on t.module_id=m.id
        where m.course_id=c.id and not exists(select 1 from public.user_topic_progress p where p.user_id=u.id and p.topic_id=t.id))
      and not exists(select 1 from public.course_modules m join public.learning_tasks t on t.module_id=m.id
        where m.course_id=c.id and not exists(select 1 from public.user_task_progress p where p.user_id=u.id and p.task_id=t.id))
    ),'[]'::jsonb),
    'study_days',coalesce((select jsonb_agg(to_jsonb(d) order by d.study_date) from
      (select study_date, sum(minutes) as minutes from public.study_sessions where user_id=u.id
        and study_date<=u.today group by study_date) d),'[]'::jsonb),
    'revisions', (select count(*) from public.revision_records where user_id=u.id and completed_at is not null),
    'projects', (select count(*) from public.projects where user_id=u.id and status='Completed'),
    'shared_projects', coalesce((select jsonb_agg(title order by completed_on desc nulls last)
      from public.projects where user_id=u.id and status='Completed' and shared),'[]'::jsonb),
    'achievements', coalesce((select jsonb_agg(jsonb_build_object('title', a.title,'earned_at',a.earned_at) order by a.earned_at desc)
      from public.user_achievements a where a.user_id=u.id),'[]'::jsonb),
    'today',u.today
  ) order by u.id),'[]'::jsonb) from members u
$$;
revoke all on function public.study_partner_summaries() from public;
grant execute on function public.study_partner_summaries() to authenticated;

-- Bounded record history and full checklist state share one transactional snapshot.
create function public.learning_snapshot() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'profile',(select to_jsonb(p) from public.profiles p where p.id=(select auth.uid())),
    'topics',coalesce((select jsonb_agg(to_jsonb(t)) from public.user_topic_progress t),'[]'::jsonb),
    'tasks',coalesce((select jsonb_agg(to_jsonb(t)) from public.user_task_progress t),'[]'::jsonb),
    'sessions',coalesce((select jsonb_agg(to_jsonb(t) order by t.study_date desc) from public.study_sessions t),'[]'::jsonb),
    'revisions',coalesce((select jsonb_agg(to_jsonb(t) order by t.scheduled_for) from public.revision_records t),'[]'::jsonb),
    'notes',coalesce((select jsonb_agg(to_jsonb(t) order by t.updated_at desc) from public.user_notes t),'[]'::jsonb),
    'projects',coalesce((select jsonb_agg(to_jsonb(t) order by t.updated_at desc) from public.projects t),'[]'::jsonb),
    'goals',coalesce((select jsonb_agg(to_jsonb(t)) from public.weekly_goals t),'[]'::jsonb),
    'achievements',coalesce((select jsonb_agg(to_jsonb(t) order by t.earned_at desc) from public.user_achievements t),'[]'::jsonb),
    'activities',coalesce((select jsonb_agg(to_jsonb(t)) from (select event,label,created_at from public.activity_logs order by created_at desc,id desc limit 25) t),'[]'::jsonb),
    'group_id',public.my_study_group(),
    'partners',public.study_partner_summaries()
  )
$$;
revoke all on function public.learning_snapshot() from public;
grant execute on function public.learning_snapshot() to authenticated;

create function public.learning_catalog() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'phases',coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.roadmap_phases t),'[]'::jsonb),
    'months',coalesce((select jsonb_agg(to_jsonb(t) order by t.month) from public.roadmap_months t),'[]'::jsonb),
    'courses',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('modules',coalesce((
      select jsonb_agg(to_jsonb(m)||jsonb_build_object(
        'topics',coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.learning_topics t where t.module_id=m.id),'[]'::jsonb),
        'tasks',coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.learning_tasks t where t.module_id=m.id),'[]'::jsonb)
      ) order by m.position) from public.course_modules m where m.course_id=c.id
    ),'[]'::jsonb)) order by c.position) from public.courses c),'[]'::jsonb),
    'projects',coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.project_templates t),'[]'::jsonb)
  )
$$;
revoke all on function public.learning_catalog() from public;
grant execute on function public.learning_catalog() to authenticated;

alter publication supabase_realtime add table public.study_group_events, public.learner_events;
