begin;
-- Closed-alpha cooperative activities, using the same admitted visitor/tab
-- identity as the shared beat. No rewards, anonymous writes or public tables.
create table neural_private.activity_runs (
 id bigint generated always as identity primary key,
 kind text not null check(kind='sulphur-survey-v1'),
 host text not null references neural_private.people(id) on delete cascade,
 guest text not null references neural_private.people(id) on delete cascade,
 phase text not null default 'invited' check(phase in ('invited','lobby','running','complete','cancelled')),
 ready_host boolean not null default false, ready_guest boolean not null default false,
 host_steps smallint not null default 0 check(host_steps between 0 and 3),
 guest_steps smallint not null default 0 check(guest_steps between 0 and 3),
 created timestamptz not null default clock_timestamp(),
 changed timestamptz not null default clock_timestamp(),
 expires timestamptz not null default clock_timestamp()+interval '2 minutes',
 check(host<>guest)
);
create index neural_activity_host on neural_private.activity_runs(host,changed desc);
create index neural_activity_guest on neural_private.activity_runs(guest,changed desc);
create index neural_activity_expiry on neural_private.activity_runs(expires) where phase in ('invited','lobby','running');
create table neural_private.activity_limits (
 who text primary key references neural_private.people(id) on delete cascade,
 tokens real not null default 8, at timestamptz not null default clock_timestamp()
);
create table neural_private.activity_points (
 kind text not null, step smallint not null check(step between 1 and 3),
 sector text not null, x real not null, z real not null, primary key(kind,step)
);
-- Open pavements near recognisable street landmarks, not decorative meshes.
insert into neural_private.activity_points values
 ('sulphur-survey-v1',1,'street',-1.2,27),
 ('sulphur-survey-v1',2,'street',-5.4,15),
 ('sulphur-survey-v1',3,'street',6.4,3);
alter table neural_private.activity_runs enable row level security;
alter table neural_private.activity_points enable row level security;
alter table neural_private.activity_limits enable row level security;
revoke all on neural_private.activity_runs,neural_private.activity_points,neural_private.activity_limits from public,anon,authenticated;

create function neural_private.activity_call(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 now_ timestamptz:=clock_timestamp(); op text:=coalesce(p->>'op','list');
 me neural_private.people%rowtype; q neural_private.people%rowtype;
 run neural_private.activity_runs%rowtype; cp neural_private.activity_points%rowtype;
 other text:=p->>'peer'; rid bigint; step_ int; mine boolean; tok real; note text;
 result jsonb; aok boolean;
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>1024
 or op not in ('list','invite','accept','decline','ready','start','check','leave')
 or p->>'tab' is null or length(p->>'tab')>40 then return jsonb_build_object('available',false); end if;
 select * into me from neural_private.people where secret=sha256(convert_to('neural-net/1:'||(p->>'key'),'UTF8'));
 if not found or me.tab<>p->>'tab' or me.seen<now_-interval '20 seconds' then return jsonb_build_object('available',false); end if;
 insert into neural_private.activity_limits(who,tokens,at) values(me.id,7,now_)
 on conflict(who) do update set tokens=least(8,neural_private.activity_limits.tokens+greatest(0,extract(epoch from now_-neural_private.activity_limits.at))/2)-1,at=now_
 where neural_private.activity_limits.tokens+greatest(0,extract(epoch from now_-neural_private.activity_limits.at))/2>=1 returning tokens into tok;
 if tok is null then return jsonb_build_object('wait',2000); end if;
 -- A small, bounded closed-alpha service. Serialize all session admission and
 -- state transitions so a player cannot occupy simultaneous activities.
 perform pg_advisory_xact_lock(554326,1);
 now_:=clock_timestamp();
 update neural_private.activity_runs set phase='cancelled',changed=now_
 where phase in ('invited','lobby','running') and expires<=now_;
 select * into run from neural_private.activity_runs
 where me.id in(host,guest) and phase in ('invited','lobby','running') order by id desc limit 1;
 if found then
  select * into q from neural_private.people where id=(case when run.host=me.id then run.guest else run.host end);
  select exists(select 1 from neural_private.alpha_devices where secret=q.secret and revoked is null) into aok;
  if not aok or exists(select 1 from neural_private.blocks where (by=me.id and about=q.id) or (by=q.id and about=me.id)) then
   update neural_private.activity_runs set phase='cancelled',changed=now_ where id=run.id;
   run:=null; q:=null;
  end if;
 end if;
 if op='invite' then
  if run.id is not null then note:='Finish or leave your current activity first.';
  elsif other is null or other !~ '^[0-9a-f]{12}$' or other=me.id or me.sector<>'street' then note:='Meet someone on Sulphur Street.';
  else
   select * into q from neural_private.people where id=other;
   if not found or q.sector<>'street' or q.seen<now_-interval '20 seconds'
    or not exists(select 1 from neural_private.alpha_devices where secret=q.secret and revoked is null)
    or exists(select 1 from neural_private.blocks where (by=me.id and about=other) or (by=other and about=me.id))
    or exists(select 1 from neural_private.activity_runs where other in(host,guest) and phase in ('invited','lobby','running'))
   then note:='That visitor is unavailable.';
   else insert into neural_private.activity_runs(kind,host,guest) values('sulphur-survey-v1',me.id,other) returning * into run;
    note:='Invitation sent. Both people must agree.';
   end if;
  end if;
 elsif op<>'list' then
  if coalesce(p->>'run','') !~ '^[1-9][0-9]{0,15}$' then note:='No matching activity.';
  else
   rid:=(p->>'run')::bigint;
   if run.id is null or run.id<>rid then note:='No matching activity.';
   else
    mine:=run.host=me.id;
    if op in ('decline','leave') then
     if op='leave' or (run.phase='invited' and not mine) then note:='Survey ended.'; update neural_private.activity_runs set phase='cancelled',changed=now_ where id=rid returning * into run; end if;
    elsif op='accept' and not mine and run.phase='invited' and me.sector='street' and q.sector='street' and q.seen>=now_-interval '20 seconds' then
     update neural_private.activity_runs set phase='lobby',expires=now_+interval '10 minutes',changed=now_ where id=rid returning * into run;
    elsif op='ready' and run.phase='lobby' and me.sector='street' then
     update neural_private.activity_runs set ready_host=case when mine then true else ready_host end,ready_guest=case when mine then ready_guest else true end,changed=now_ where id=rid returning * into run;
    elsif op='start' and mine and run.phase='lobby' and run.ready_host and run.ready_guest and me.sector='street' and q.sector='street' and q.seen>=now_-interval '20 seconds' then
     update neural_private.activity_runs set phase='running',expires=now_+interval '60 minutes',changed=now_ where id=rid returning * into run;
    elsif op='check' and run.phase='running' and coalesce(p->>'step','') ~ '^[1-3]$' then
     step_:=(p->>'step')::int;
     if step_=(case when mine then run.host_steps else run.guest_steps end)+1 then
      select * into cp from neural_private.activity_points where kind=run.kind and step=step_;
      if found and me.sector=cp.sector and sqrt(power(me.x-cp.x,2)+power(me.z-cp.z,2))<=3 then
       update neural_private.activity_runs set host_steps=case when mine then step_ else host_steps end,guest_steps=case when mine then guest_steps else step_ end,changed=now_ where id=rid returning * into run;
       if run.host_steps=3 and run.guest_steps=3 then update neural_private.activity_runs set phase='complete',changed=now_ where id=rid returning * into run; end if;
      else note:='Walk to the next survey point before recording it.'; end if;
     else note:='That point is not your next checkpoint.'; end if;
    else note:='That action is not available now.'; end if;
   end if;
  end if;
 end if;
 if run.id is null then
  select * into run from neural_private.activity_runs where me.id in(host,guest) and phase='complete' order by id desc limit 1;
 end if;
 if run.id is not null then
  select * into q from neural_private.people where id=(case when run.host=me.id then run.guest else run.host end);
  -- Never expose someone who has blocked a participant or been revoked.
  if exists(select 1 from neural_private.alpha_devices where secret=q.secret and revoked is null)
   and not exists(select 1 from neural_private.blocks where (by=me.id and about=q.id) or (by=q.id and about=me.id)) then
   mine:=run.host=me.id;
   result:=jsonb_build_object('id',run.id::text,'kind',run.kind,'phase',run.phase,'mine',mine,'peer',q.id,'peerName',q.name,'ready',case when mine then run.ready_host else run.ready_guest end,'peerReady',case when mine then run.ready_guest else run.ready_host end,'steps',case when mine then run.host_steps else run.guest_steps end,'peerSteps',case when mine then run.guest_steps else run.host_steps end);
  end if;
 end if;
 return jsonb_build_object('available',true,'activity',result,'note',note);
end $$;
create function public.neural_activity(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>1024 or not neural_private.alpha_allowed(p->>'key') then return jsonb_build_object('available',false); end if;
 return neural_private.activity_call(p);
end $$;
revoke all on function neural_private.activity_call(jsonb),public.neural_activity(jsonb) from public,anon,authenticated;
grant execute on function public.neural_activity(jsonb) to anon,authenticated;
commit;
