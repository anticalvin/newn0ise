-- Private, non-economic cooperative mission preview. Uses existing lobby membership,
-- build pin and in-game position report; the latter is NOT an anti-cheat authority.
-- No existing account, lobby, presence, Story or economy paths are modified.
begin;
create table mzanzi_private.missions (
  session_id uuid primary key references mzanzi_private.sessions(id) on delete cascade,
  run_id uuid not null unique default gen_random_uuid(),
  previous_run uuid,
  previous_revision integer,
  kind text not null check(kind='market-run'),
  status text not null check(status in ('active','complete','cancelled')),
  stage integer not null check(stage between 1 and 3),
  revision integer not null check(revision between 1 and 4),
  roster jsonb not null check(jsonb_typeof(roster)='array' and jsonb_array_length(roster) between 2 and 4),
  checkins uuid[] not null default array[]::uuid[] check(cardinality(checkins)<=4),
  started_at timestamptz not null default statement_timestamp(),
  check ((previous_run is null)=(previous_revision is null))
);
alter table mzanzi_private.missions enable row level security;
revoke all on mzanzi_private.missions from public,anon,authenticated;

create function mzanzi_private.mission_objective(city text,stage integer) returns jsonb
language sql immutable security invoker set search_path='' as $$
 select jsonb_build_object('label',v.label,'x',v.x,'z',v.z,'radius',20)
 from (values
   ('cape-town',1,'Rally the crew',-1197,4358),
   ('cape-town',2,'Collect market supplies',-1252,4360),
   ('cape-town',3,'Confirm delivery',-1190,4414),
   ('joburg',1,'Rally the crew',1564,-184),
   ('joburg',2,'Collect market supplies',1547,-322),
   ('joburg',3,'Confirm delivery',1531,-459),
   ('durban',1,'Rally the crew',-49,818),
   ('durban',2,'Collect market supplies',-20,767),
   ('durban',3,'Confirm delivery',97,767)
 ) as v(city,stage,label,x,z)
 where v.city=$1 and v.stage=$2
$$;
revoke all on function mzanzi_private.mission_objective(text,integer) from public,anon,authenticated;

create function mzanzi_private.mission_game(p_session uuid,p_build text,p_action text,
  p_run uuid,p_revision integer,p_kind text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=mzanzi_private.require_user();
  s mzanzi_private.sessions%rowtype;
  m mzanzi_private.missions%rowtype;
  objective jsonb; new_roster jsonb; ready_count integer;
  roster_expired boolean:=false;
begin
  -- The same room row lock used by presence/join/leave serializes every transition.
  select * into s from mzanzi_private.sessions where id=p_session for update;
  if not found or not mzanzi_private.room_live(p_session) or not exists(
    select 1 from mzanzi_private.members where session_id=p_session and user_id=u
      and (u=s.host_id or last_seen>statement_timestamp()-interval '2 minutes')) then
    raise exception 'Session unavailable or membership expired' using errcode='42501';
  end if;
  if p_build is null or p_build !~ '^[0-9a-f]{10}$' or s.preview_build is distinct from p_build then
    raise exception 'Game versions differ. Refresh and rejoin.' using errcode='22023';
  end if;
  if p_action is null or p_action not in ('state','start','checkin','cancel')
      or (p_kind is not null and p_kind<>'market-run') then
    raise exception 'Invalid mission action or kind' using errcode='22023';
  end if;
  if p_action in ('start','cancel') and u<>s.host_id then
    raise exception 'mission host only' using errcode='P0001';
  end if;
  select * into m from mzanzi_private.missions where session_id=p_session;
  if m.run_id is not null and m.status='active' then
    -- A roster cannot silently gain, lose or replace members. A returning user
    -- with a new joined_at is a different roster seat; cancel instead of progress.
    roster_expired:=exists(
      select 1 from jsonb_array_elements(m.roster) r
      where not exists(select 1 from mzanzi_private.members lm
        where lm.session_id=p_session and lm.user_id=(r->>'user_id')::uuid
          and lm.joined_at=(r->>'joined_at')::timestamptz
          and lm.last_seen>statement_timestamp()-interval '2 minutes'));
    if roster_expired then
      update mzanzi_private.missions set status='cancelled',revision=revision+1
        where session_id=p_session returning * into m;
    end if;
  end if;
  -- Return a committed cancellation when expiry is first observed. Throwing here
  -- would roll it back, making it appear active on the next request.
  if not roster_expired then
    if p_action='start' then
      if m.status='active' then
        -- Idempotent duplicate first-start or repeat-start while its run is active.
        if not ((p_run is null and p_revision is null) or
            (p_run is not distinct from m.previous_run and p_revision is not distinct from m.previous_revision)
            or (p_run is not distinct from m.run_id and p_revision is not distinct from m.revision)) then
          raise exception 'mission stale run or revision' using errcode='P0001';
        end if;
      else
        -- A repeat start is conditional on the exact terminal state. A delayed
        -- first-start retry cannot accidentally launch another completed mission.
        if (m.run_id is null and (p_run is not null or p_revision is not null)) or
          (m.run_id is not null and (p_run is distinct from m.run_id or p_revision is distinct from m.revision)) then
          raise exception 'mission stale run or revision' using errcode='P0001';
        end if;
        select jsonb_agg(jsonb_build_object('user_id',lm.user_id,'display_name',lm.display_name,
          'joined_at',lm.joined_at) order by lm.joined_at,lm.user_id),
          count(*) filter(where pr.visible and pr.updated_at>statement_timestamp()-interval '5 seconds')
        into new_roster,ready_count
        from mzanzi_private.members lm
        left join mzanzi_private.presence pr using(session_id,user_id)
        where lm.session_id=p_session and (lm.user_id=s.host_id or lm.last_seen>statement_timestamp()-interval '2 minutes');
        if coalesce(jsonb_array_length(new_roster),0) not between 2 and 4
            or ready_count<>jsonb_array_length(new_roster) then
          raise exception 'mission requires 2-4 ready players' using errcode='P0001';
        end if;
        insert into mzanzi_private.missions(session_id,previous_run,previous_revision,kind,status,stage,revision,roster)
        values(p_session,p_run,p_revision,'market-run','active',1,1,new_roster)
        on conflict(session_id) do update set run_id=gen_random_uuid(),previous_run=excluded.previous_run,
          previous_revision=excluded.previous_revision,kind=excluded.kind,status='active',stage=1,revision=1,
          roster=excluded.roster,checkins=array[]::uuid[],started_at=statement_timestamp()
        returning * into m;
      end if;
    elsif p_action in ('checkin','cancel') then
      if m.run_id is null or p_run is distinct from m.run_id or p_revision is distinct from m.revision then
        raise exception 'mission stale run or revision' using errcode='P0001';
      end if;
      if m.status<>'active' then
        -- Duplicate cancel of current cancelled state is a no-op.
        if not(p_action='cancel' and m.status='cancelled') then
          raise exception 'mission not active' using errcode='P0001';
        end if;
      elsif p_action='cancel' then
        update mzanzi_private.missions set status='cancelled',revision=revision+1
          where session_id=p_session returning * into m;
      else
        if not exists(select 1 from jsonb_array_elements(m.roster) r where (r->>'user_id')::uuid=u) then
          raise exception 'mission roster only' using errcode='42501';
        end if;
        -- Same stage duplicate is a no-op, even if the player has since moved.
        if not(u=any(m.checkins)) then
          objective:=mzanzi_private.mission_objective(s.city,m.stage);
          if objective is null or not exists(
            select 1 from mzanzi_private.presence pr where pr.session_id=p_session and pr.user_id=u
              and pr.visible and pr.updated_at>statement_timestamp()-interval '5 seconds'
              and ((pr.x-(objective->>'x')::double precision)^2+(pr.z-(objective->>'z')::double precision)^2)
                   <= (objective->>'radius')::double precision ^ 2
          ) then
            raise exception 'mission waypoint not reached' using errcode='P0001';
          end if;
          if cardinality(m.checkins)+1=jsonb_array_length(m.roster) then
            if m.stage=3 then
              update mzanzi_private.missions set checkins=array_append(checkins,u),status='complete',revision=revision+1
                where session_id=p_session returning * into m;
            else
              update mzanzi_private.missions set checkins=array[]::uuid[],stage=stage+1,revision=revision+1
                where session_id=p_session returning * into m;
            end if;
          else
            update mzanzi_private.missions set checkins=array_append(checkins,u)
              where session_id=p_session returning * into m;
          end if;
        end if;
      end if;
    end if;
  end if;
  if m.run_id is null then return jsonb_build_object('run',null,'host_id',s.host_id);end if;
  return jsonb_build_object('run',m.run_id,'kind',m.kind,'status',m.status,'revision',m.revision,
    'stage',m.stage,'stages',3,'host_id',s.host_id,
    'objective',case when m.status='active' then mzanzi_private.mission_objective(s.city,m.stage) else null end,
    'roster',(select jsonb_agg(jsonb_build_object('user_id',r->>'user_id','display_name',r->>'display_name',
      'checked',(r->>'user_id')::uuid=any(m.checkins)) order by ord)
      from jsonb_array_elements(m.roster) with ordinality as rr(r,ord)));
end $$;
revoke all on function mzanzi_private.mission_game(uuid,text,text,uuid,integer,text) from public,anon,authenticated;
grant execute on function mzanzi_private.mission_game(uuid,text,text,uuid,integer,text) to authenticated;

create function public.mzanzi_mission(p_session uuid,p_build text,p_action text,p_run uuid,
  p_revision integer,p_kind text) returns jsonb
language sql security invoker set search_path='' as $$
  select mzanzi_private.mission_game(p_session,p_build,p_action,p_run,p_revision,p_kind)
$$;
revoke all on function public.mzanzi_mission(uuid,text,text,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.mzanzi_mission(uuid,text,text,uuid,integer,text) to authenticated;
commit;
