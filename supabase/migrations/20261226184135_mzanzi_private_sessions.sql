-- Mzanzi alpha: opt-in invite-only lobbies, no persistent game economy or public matchmaking.
-- Existing auth users are owned by Supabase Auth. No new table is exposed to PostgREST.
begin;
create schema mzanzi_private;
revoke all on schema mzanzi_private from public, anon, authenticated;
grant usage on schema mzanzi_private to authenticated;

create table mzanzi_private.sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  city text not null check (city in ('joburg','cape-town','durban')),
  invite_code text not null unique check (invite_code ~ '^[0-9a-f]{32}$'),
  created_at timestamptz not null default statement_timestamp(),
  expires_at timestamptz not null default (statement_timestamp() + interval '8 hours'),
  closed_at timestamptz
);
create index mzanzi_sessions_host on mzanzi_private.sessions(host_id);
create index mzanzi_sessions_expiry on mzanzi_private.sessions(expires_at);
create table mzanzi_private.members (
  session_id uuid not null references mzanzi_private.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (length(display_name) between 1 and 40 and display_name !~ '[[:cntrl:]]'),
  character jsonb not null check (jsonb_typeof(character) = 'object' and octet_length(character::text) <= 4096),
  joined_at timestamptz not null default statement_timestamp(),
  last_seen timestamptz not null default statement_timestamp(),
  primary key (session_id,user_id)
);
create index mzanzi_members_user on mzanzi_private.members(user_id);
alter table mzanzi_private.sessions enable row level security;
alter table mzanzi_private.members enable row level security;
revoke all on all tables in schema mzanzi_private from public, anon, authenticated;

-- All RPC authorization is bound to the verified Auth uid; user metadata cannot grant access.
create function mzanzi_private.require_user() returns uuid
language plpgsql stable security invoker set search_path='' as $$
declare u uuid := auth.uid();
begin
  if u is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true' then
    raise exception 'Sign in to Mzanzi Online' using errcode='42501';
  end if;
  return u;
end $$;

create function mzanzi_private.clean_name(p_name text) returns text
language plpgsql immutable security invoker set search_path='' as $$
declare n text := btrim(coalesce(p_name,''));
begin
  if char_length(n) not between 1 and 40 or n ~ '[[:cntrl:]]' then
    raise exception 'Enter a character name of 1–40 characters' using errcode='22023';
  end if;
  return n;
end $$;

create function mzanzi_private.clean_character(p_character jsonb) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
begin
  if p_character is null or jsonb_typeof(p_character) <> 'object' or octet_length(p_character::text) > 4096 then
    raise exception 'Character selection is invalid or too large' using errcode='22023';
  end if;
  return p_character;
end $$;

-- A lobby is live only while its host's membership is alive. This does not expose a lookup to clients.
create function mzanzi_private.room_live(p_session uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select exists(select 1 from mzanzi_private.sessions s
    join mzanzi_private.members m on m.session_id=s.id and m.user_id=s.host_id
    where s.id=p_session and s.closed_at is null and s.expires_at>statement_timestamp()
      and m.last_seen > statement_timestamp()-interval '10 minutes')
$$;

create function mzanzi_private.host_game(p_name text,p_city text,p_character jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := mzanzi_private.require_user(); s mzanzi_private.sessions%rowtype;
        n text := mzanzi_private.clean_name(p_name); c jsonb := mzanzi_private.clean_character(p_character);
begin
  if p_city is null or p_city not in ('joburg','cape-town','durban') then
    raise exception 'Choose a starting city' using errcode='22023';
  end if;
  -- Serialize overlapping host calls by the same account. Limit creation churn.
  perform pg_advisory_xact_lock(hashtextextended(u::text, 1761));
  select * into s from mzanzi_private.sessions where host_id=u and closed_at is null
    and expires_at>statement_timestamp() order by created_at desc limit 1;
  if found and mzanzi_private.room_live(s.id) then
    if s.city <> p_city then raise exception 'Leave your current session before hosting another city' using errcode='22023'; end if;
    update mzanzi_private.members set last_seen=statement_timestamp(),display_name=n,character=c where session_id=s.id and user_id=u;
    return jsonb_build_object('id',s.id,'city',s.city,'host_id',s.host_id,'invite_code',s.invite_code);
  end if;
  if (select count(*) from mzanzi_private.sessions where host_id=u and created_at>statement_timestamp()-interval '1 hour')>=12 then
    raise exception 'Too many new sessions. Try again later.' using errcode='54000';
  end if;
  -- Expired old session data only: new namespace, no pre-existing user assets.
  delete from mzanzi_private.sessions where host_id=u and expires_at < statement_timestamp()-interval '1 day';
  update mzanzi_private.sessions set closed_at=statement_timestamp() where host_id=u and closed_at is null;
  insert into mzanzi_private.sessions(host_id,city,invite_code)
    values(u,p_city,replace(gen_random_uuid()::text,'-','')) returning * into s;
  insert into mzanzi_private.members(session_id,user_id,display_name,character) values(s.id,u,n,c);
  return jsonb_build_object('id',s.id,'city',s.city,'host_id',s.host_id,'invite_code',s.invite_code);
end $$;

create function mzanzi_private.join_game(p_code text,p_name text,p_character jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := mzanzi_private.require_user(); s mzanzi_private.sessions%rowtype;
        n text := mzanzi_private.clean_name(p_name); c jsonb := mzanzi_private.clean_character(p_character);
        code text := lower(btrim(coalesce(p_code,'')));
begin
  if code !~ '^[0-9a-f]{32}$' then raise exception 'Invalid or expired invite' using errcode='22023'; end if;
  select * into s from mzanzi_private.sessions where invite_code=code for update;
  if not found or not mzanzi_private.room_live(s.id) then raise exception 'Invalid or expired invite' using errcode='22023'; end if;
  -- A stale nonhost frees a slot. Active peers never exceed four, including host.
  delete from mzanzi_private.members where session_id=s.id and user_id<>s.host_id and last_seen < statement_timestamp()-interval '2 minutes';
  if not exists(select 1 from mzanzi_private.members where session_id=s.id and user_id=u)
     and (select count(*) from mzanzi_private.members where session_id=s.id)>=4 then
    raise exception 'This session is full' using errcode='54000';
  end if;
  insert into mzanzi_private.members(session_id,user_id,display_name,character) values(s.id,u,n,c)
    on conflict(session_id,user_id) do update set last_seen=statement_timestamp(),display_name=excluded.display_name,character=excluded.character;
  return jsonb_build_object('id',s.id,'city',s.city,'host_id',s.host_id,'invite_code',case when u=s.host_id then s.invite_code else null end);
end $$;

create function mzanzi_private.lobby_game(p_session uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := mzanzi_private.require_user(); s mzanzi_private.sessions%rowtype; roster jsonb;
begin
  select * into s from mzanzi_private.sessions where id=p_session;
  if not found or not mzanzi_private.room_live(p_session) or not exists(
    select 1 from mzanzi_private.members where session_id=p_session and user_id=u
      and (user_id=s.host_id or last_seen>statement_timestamp()-interval '2 minutes')) then
    raise exception 'Session is unavailable or you are not a member' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('user_id',m.user_id,'display_name',m.display_name,'character',m.character,
      'joined_at',m.joined_at,'last_seen',m.last_seen) order by m.joined_at,m.user_id),'[]'::jsonb)
    into roster from mzanzi_private.members m where m.session_id=p_session and (m.user_id=s.host_id or m.last_seen>statement_timestamp()-interval '2 minutes');
  return jsonb_build_object('id',s.id,'city',s.city,'host_id',s.host_id,
    'invite_code',case when u=s.host_id then s.invite_code else null end,'members',roster);
end $$;

create function mzanzi_private.heartbeat_game(p_session uuid) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid := mzanzi_private.require_user(); s mzanzi_private.sessions%rowtype;
begin
  select * into s from mzanzi_private.sessions where id=p_session for update;
  if not found or not mzanzi_private.room_live(p_session) then raise exception 'Session unavailable' using errcode='42501'; end if;
  update mzanzi_private.members set last_seen=statement_timestamp()
    where session_id=p_session and user_id=u and (u=s.host_id or last_seen>statement_timestamp()-interval '2 minutes');
  if not found then raise exception 'Session unavailable or membership expired' using errcode='42501'; end if;
end $$;

create function mzanzi_private.leave_game(p_session uuid) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid := mzanzi_private.require_user(); s mzanzi_private.sessions%rowtype;
begin
  select * into s from mzanzi_private.sessions where id=p_session for update;
  if not found then return; end if;
  if s.host_id=u then
    update mzanzi_private.sessions set closed_at=coalesce(closed_at,statement_timestamp()) where id=p_session;
    delete from mzanzi_private.members where session_id=p_session;
  else
    delete from mzanzi_private.members where session_id=p_session and user_id=u;
  end if;
end $$;

-- Only SECURITY INVOKER wrappers in the API schema; private definers check auth.uid themselves.
revoke all on all functions in schema mzanzi_private from public,anon,authenticated;
grant execute on function mzanzi_private.host_game(text,text,jsonb),mzanzi_private.join_game(text,text,jsonb),
  mzanzi_private.lobby_game(uuid),mzanzi_private.heartbeat_game(uuid),mzanzi_private.leave_game(uuid) to authenticated;

create function public.mzanzi_host(p_name text,p_city text,p_character jsonb) returns jsonb
language sql security invoker set search_path='' as $$select mzanzi_private.host_game(p_name,p_city,p_character)$$;
create function public.mzanzi_join(p_code text,p_name text,p_character jsonb) returns jsonb
language sql security invoker set search_path='' as $$select mzanzi_private.join_game(p_code,p_name,p_character)$$;
create function public.mzanzi_lobby(p_session uuid) returns jsonb
language sql security invoker set search_path='' as $$select mzanzi_private.lobby_game(p_session)$$;
create function public.mzanzi_heartbeat(p_session uuid) returns void
language sql security invoker set search_path='' as $$select mzanzi_private.heartbeat_game(p_session)$$;
create function public.mzanzi_leave(p_session uuid) returns void
language sql security invoker set search_path='' as $$select mzanzi_private.leave_game(p_session)$$;
revoke execute on function public.mzanzi_host(text,text,jsonb),public.mzanzi_join(text,text,jsonb),public.mzanzi_lobby(uuid),
  public.mzanzi_heartbeat(uuid),public.mzanzi_leave(uuid) from public,anon,authenticated;
grant execute on function public.mzanzi_host(text,text,jsonb),public.mzanzi_join(text,text,jsonb),public.mzanzi_lobby(uuid),
  public.mzanzi_heartbeat(uuid),public.mzanzi_leave(uuid) to authenticated;
commit;
