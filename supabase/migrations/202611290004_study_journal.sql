alter table public.study_sessions add column note text check (char_length(note)<=500);

-- One blossom per sender/recipient per UTC day, including concurrent retries.
create unique index activity_daily_kudos on public.activity_logs(user_id,event) where event like 'kudos:%';

create function public.send_partner_kudos(recipient uuid) returns void
language plpgsql security definer set search_path='' as $$
declare
  sender uuid := auth.uid();
  sender_name text;
begin
  if sender is null or recipient=sender or not exists (
    select 1 from public.study_group_members
    where user_id=recipient and group_id=public.my_study_group()
  ) then raise exception 'Choose your current study partner.'; end if;
  select display_name into sender_name from public.profiles where id=sender;
  insert into public.activity_logs(user_id,event,label)
    values(recipient,'kudos:'||sender::text||':'||(now() at time zone 'UTC')::date::text,
      sender_name||' sent you a kudos blossom.')
    on conflict do nothing;
  if found then
    insert into public.learner_events(user_id) values(recipient)
      on conflict(user_id) do update set version=public.learner_events.version+1,updated_at=clock_timestamp();
  end if;
end $$;
revoke all on function public.send_partner_kudos(uuid) from public;
grant execute on function public.send_partner_kudos(uuid) to authenticated;
