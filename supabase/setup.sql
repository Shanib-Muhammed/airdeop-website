-- AirDrop Web: secure six-digit pairing + private Realtime signaling
-- Run this entire script in Supabase Dashboard -> SQL Editor.
-- Enable Anonymous Sign-Ins in Authentication -> Sign In / Providers before using the site.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists private.pairing_rooms (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  joined_by uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '5 minutes')
);
alter table private.pairing_rooms enable row level security;
drop policy if exists "room members can read their room" on private.pairing_rooms;
create policy "room members can read their room"
on private.pairing_rooms for select to authenticated
using (created_by = (select auth.uid()) or joined_by = (select auth.uid()));
grant select on private.pairing_rooms to authenticated;

create table if not exists private.pairing_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now()
);
alter table private.pairing_attempts enable row level security;
revoke all on private.pairing_attempts from public, anon, authenticated;

create or replace function public.create_pairing_room()
returns table(room_id uuid, pairing_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  delete from private.pairing_rooms where expires_at < now() - interval '1 hour';
  loop
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    begin
      insert into private.pairing_rooms(code_hash, created_by, expires_at)
      values (md5(v_code), v_uid, now() + interval '5 minutes')
      returning id into v_id;
      exit;
    exception when unique_violation then
      -- Generate another code if this one is already active.
    end;
  end loop;
  return query select v_id, v_code;
end;
$$;

create or replace function public.join_pairing_room(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_attempts integer;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then return null; end if;

  select count(*) into v_attempts
  from private.pairing_attempts
  where user_id = v_uid and attempted_at > now() - interval '10 minutes';
  if v_attempts >= 10 then return null; end if;

  insert into private.pairing_attempts(user_id) values (v_uid);

  select id into v_id
  from private.pairing_rooms
  where code_hash = md5(p_code)
    and expires_at > now()
    and joined_by is null
    and created_by <> v_uid
  for update;

  if v_id is null then return null; end if;
  update private.pairing_rooms set joined_by = v_uid where id = v_id and joined_by is null;
  if not found then return null; end if;
  return v_id;
end;
$$;

revoke all on function public.create_pairing_room() from public, anon;
revoke all on function public.join_pairing_room(text) from public, anon;
grant execute on function public.create_pairing_room() to authenticated;
grant execute on function public.join_pairing_room(text) to authenticated;

-- Only the two users assigned to a room may join its private Realtime topic.
drop policy if exists "pairing members can receive signaling" on realtime.messages;
create policy "pairing members can receive signaling"
on realtime.messages for select to authenticated
using (
  extension = 'broadcast'
  and exists (
    select 1 from private.pairing_rooms r
    where r.id::text = split_part(realtime.topic(), ':', 2)
      and realtime.topic() like 'airdrop:%'
      and r.expires_at > now()
      and (r.created_by = (select auth.uid()) or r.joined_by = (select auth.uid()))
  )
);

drop policy if exists "pairing members can send signaling" on realtime.messages;
create policy "pairing members can send signaling"
on realtime.messages for insert to authenticated
with check (
  extension = 'broadcast'
  and exists (
    select 1 from private.pairing_rooms r
    where r.id::text = split_part(realtime.topic(), ':', 2)
      and realtime.topic() like 'airdrop:%'
      and r.expires_at > now()
      and (r.created_by = (select auth.uid()) or r.joined_by = (select auth.uid()))
  )
);
