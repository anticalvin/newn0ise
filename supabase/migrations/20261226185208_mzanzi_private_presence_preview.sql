begin;
-- Separate opt-in contact-preview state. Never authoritative gameplay or real geolocation.
alter table mzanzi_private.sessions add column preview_build text
  check (preview_build is null or preview_build ~ '^[0-9a-f]{10}$');
create table mzanzi_private.presence (
  session_id uuid not null,
  user_id uuid not null,
  seq bigint not null check (seq>=0),
  x double precision, z double precision, yaw double precision,
  visible boolean not null,
  updated_at timestamptz not null default statement_timestamp(),
  primary key(session_id,user_id),
  foreign key(session_id,user_id) references mzanzi_private.members(session_id,user_id) on delete cascade,
  check ((visible and x is not null and z is not null and yaw is not null) or
      (not visible and x is null and z is null and yaw is null))
);
alter table mzanzi_private.presence enable row level security;
revoke all on mzanzi_private.presence from public,anon,authenticated;

create function mzanzi_private.presence_game(p_session uuid,p_seq bigint,p_x double precision,p_z double precision,
  p_yaw double precision,p_build text,p_visible boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=mzanzi_private.require_user(); s mzanzi_private.sessions%rowtype;
  old mzanzi_private.presence%rowtype; cx double precision; cz double precision; peers jsonb;
begin
  -- Serialize against host leaving, room capacity and concurrent updates of the same account.
  select * into s from mzanzi_private.sessions where id=p_session for update;
  if not found or not mzanzi_private.room_live(p_session) or not exists(
    select 1 from mzanzi_private.members where session_id=p_session and user_id=u
      and (u=s.host_id or last_seen>statement_timestamp()-interval '2 minutes')) then
    raise exception 'Session unavailable or membership expired' using errcode='42501';
  end if;
  if p_seq is null or p_seq<0 or p_seq>9007199254740991 or p_build is null or p_build !~ '^[0-9a-f]{10}$' or p_visible is null then
    raise exception 'Invalid presence update' using errcode='22023';
  end if;
  if s.preview_build is null then
    if u<>s.host_id then raise exception 'The host has not started the preview' using errcode='42501';end if;
    update mzanzi_private.sessions set preview_build=p_build where id=p_session;
  elsif s.preview_build<>p_build then raise exception 'Game versions differ. Refresh and rejoin.' using errcode='22023';end if;
  -- These metre coordinates derive only from the fictional world manifest and launcher city centers.
  case s.city when 'cape-town' then cx:=-1204.351651; cz:=4342.550338;
    when 'joburg' then cx:=1633.143344; cz:=-290.758856;
    when 'durban' then cx:=-81.807521; cz:=771.026322;
    else raise exception 'Unknown preview city' using errcode='22023';end case;
  if p_visible and (p_x is null or p_z is null or p_yaw is null
      or not (p_x between cx-1500 and cx+1500) or not (p_z between cz-1500 and cz+1500)
      or not (p_yaw between -6.283185308 and 6.283185308)) then
    raise exception 'Position outside the shared walking preview' using errcode='22023';
  end if;
  select * into old from mzanzi_private.presence where session_id=p_session and user_id=u;
  if found and p_seq<=old.seq then raise exception 'Stale presence update' using errcode='22023';end if;
  if found and p_visible and old.updated_at > statement_timestamp()-interval '500 milliseconds' then
    raise exception 'Presence update too fast' using errcode='54000';
  end if;
  insert into mzanzi_private.presence(session_id,user_id,seq,x,z,yaw,visible,updated_at)
  values(p_session,u,p_seq,case when p_visible then round(p_x*2)/2 else null end,
    case when p_visible then round(p_z*2)/2 else null end,
    case when p_visible then round(p_yaw*100)/100 else null end,p_visible,statement_timestamp())
  on conflict(session_id,user_id) do update set seq=excluded.seq,x=excluded.x,z=excluded.z,yaw=excluded.yaw,
    visible=excluded.visible,updated_at=excluded.updated_at;
  update mzanzi_private.members set last_seen=statement_timestamp() where session_id=p_session and user_id=u;
  select coalesce(jsonb_agg(jsonb_build_object('user_id',p.user_id,'display_name',m.display_name,
    'x',p.x,'z',p.z,'yaw',p.yaw,'updated_at',p.updated_at,'seq',p.seq) order by p.user_id),'[]'::jsonb)
  into peers from mzanzi_private.presence p join mzanzi_private.members m using(session_id,user_id)
  where p.session_id=p_session and p.user_id<>u and p.visible and p.updated_at>statement_timestamp()-interval '5 seconds';
  return jsonb_build_object('server_time',statement_timestamp(),'peers',peers);
end $$;
revoke all on function mzanzi_private.presence_game(uuid,bigint,double precision,double precision,double precision,text,boolean) from public,anon,authenticated;
grant execute on function mzanzi_private.presence_game(uuid,bigint,double precision,double precision,double precision,text,boolean) to authenticated;

create function public.mzanzi_presence(p_session uuid,p_seq bigint,p_x double precision,p_z double precision,
  p_yaw double precision,p_build text,p_visible boolean) returns jsonb
language sql security invoker set search_path='' as $$
 select mzanzi_private.presence_game(p_session,p_seq,p_x,p_z,p_yaw,p_build,p_visible)
$$;
revoke all on function public.mzanzi_presence(uuid,bigint,double precision,double precision,double precision,text,boolean) from public,anon,authenticated;
grant execute on function public.mzanzi_presence(uuid,bigint,double precision,double precision,double precision,text,boolean) to authenticated;
commit;
