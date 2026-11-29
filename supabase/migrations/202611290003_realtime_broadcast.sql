-- Broadcast only invalidation signals. The app fetches private records through RLS after each signal.
create policy neurobloom_receive_broadcasts on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast' and topic = (select realtime.topic()) and (
      (select realtime.topic()) = 'learner:' || (select auth.uid())::text
      or (select realtime.topic()) = 'study-group:' || (select public.my_study_group())::text
    )
  );

create function public.broadcast_learning_signal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare channel text;
begin
  if tg_table_name='learner_events' then
    channel:='learner:' || new.user_id::text;
  else
    channel:='study-group:' || new.group_id::text;
  end if;
  perform realtime.send('{}'::jsonb,'changed',channel,true);
  return null;
end $$;
revoke all on function public.broadcast_learning_signal() from public;

create trigger broadcast_learning_signal after insert or update on public.study_group_events
  for each row execute function public.broadcast_learning_signal();
create trigger broadcast_learning_signal after insert or update on public.learner_events
  for each row execute function public.broadcast_learning_signal();
