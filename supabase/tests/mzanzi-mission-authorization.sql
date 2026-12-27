-- Disposable local Postgres/Supabase only. Synthetic accounts and positions roll back.
begin;
insert into auth.users(id) select ('00000000-0000-0000-0000-00000000000'||n)::uuid from generate_series(1,5) n;
create function pg_temp.expect_fail(q text, expected text, fragment text) returns void language plpgsql as $$
declare actual text; msg text;
begin
 begin execute q; exception when others then
   get stacked diagnostics actual=returned_sqlstate,msg=message_text;
   if actual=expected and position(fragment in msg)>0 then return;end if;
   raise exception 'unexpected failure: % % (wanted % %)',actual,msg,expected,fragment;
 end;
 raise exception 'expected failure but succeeded: %',q;
end $$;
create function pg_temp.assert_true(ok boolean,msg text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception '%',msg;end if;end $$;
create function pg_temp.actor(n integer) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims',jsonb_build_object('sub','00000000-0000-0000-0000-00000000000'||n,'role','authenticated')::text,true);end $$;
set local role authenticated;
do $$
declare l jsonb; sid uuid; code text; s jsonb; run uuid; oldrun uuid; rev integer; i integer; st integer; q text;
begin
 perform pg_temp.actor(1);
 l:=public.mzanzi_host('Host','cape-town','{"kind":"sienna"}');sid:=(l->>'id')::uuid;code:=l->>'invite_code';
 perform public.mzanzi_presence(sid,1,-1197,4358,0,'deadbeef00',true);
 q:=format('select public.mzanzi_mission(%L, %L, %L,null,null,null)',sid,'deadbeef00','start');
 perform pg_temp.expect_fail(q,'P0001','mission requires 2-4 ready players');
 s:=public.mzanzi_mission(sid,'deadbeef00','state',null,null,null);
 perform pg_temp.assert_true(s->'run'='null'::jsonb,'initial run not null');
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000005","role":"authenticated","is_anonymous":true}',true);
 perform pg_temp.expect_fail(replace(q,'start','state'),'42501','Sign in');
 perform pg_temp.actor(5);
 perform pg_temp.expect_fail(replace(q,'start','state'),'42501','membership');
 for i in 2..4 loop
   perform pg_temp.actor(i);
   perform public.mzanzi_join(code,'Guest '||i,'{"kind":"custom"}');
   perform public.mzanzi_presence(sid,1,-1197,4358,0,'deadbeef00',true);
 end loop;
 perform pg_temp.expect_fail(q,'P0001','mission host only');
 perform pg_temp.actor(1);
 perform pg_temp.expect_fail(replace(q,'deadbeef00','deadbeef01'),'22023','Game versions differ');
 perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,null,null,%L)',sid,'deadbeef00','start','unknown'),'22023','Invalid mission');
 perform pg_temp.expect_fail('select count(*) from mzanzi_private.missions','42501','permission denied');
 perform pg_temp.expect_fail('select mzanzi_private.mission_objective(''cape-town'',1)','42501','permission denied');
 s:=public.mzanzi_mission(sid,'deadbeef00','start',null,null,'market-run');
 run:=(s->>'run')::uuid;
 perform pg_temp.assert_true((s->>'stage')::int=1 and jsonb_array_length(s->'roster')=4,'start roster');
 perform pg_temp.assert_true((s->>'revision')::int=1,'start revision');
 perform pg_temp.assert_true(s=public.mzanzi_mission(sid,'deadbeef00','start',null,null,'market-run'),'duplicate start');
 perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,null,1,null)',sid,'deadbeef00','start'),'P0001','mission stale run');
 for st in 1..3 loop
   s:=public.mzanzi_mission(sid,'deadbeef00','state',null,null,null);
   rev:=(s->>'revision')::int;
   -- Fixture only: position writes below emulate a later viable report, without waiting 500ms per update.
   -- Production users have no access to private tables. Existing presence authorization tests exercise the real report.
   reset role;
   update mzanzi_private.presence pr set x=pr.x+100,updated_at=statement_timestamp()
      where session_id=sid and user_id='00000000-0000-0000-0000-000000000001';
   set local role authenticated;
   perform pg_temp.actor(1);
   perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,%L,%s,null)',sid,'deadbeef00','checkin',run,rev),'P0001','waypoint not reached');
   reset role;
   update mzanzi_private.presence pr set x=(s#>>'{objective,x}')::int,z=(s#>>'{objective,z}')::int,updated_at=statement_timestamp()
      where pr.session_id=sid;
   update mzanzi_private.presence pr set updated_at=statement_timestamp()-interval '6 seconds' where pr.session_id=sid
      and user_id='00000000-0000-0000-0000-000000000001';
   set local role authenticated;
   perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,%L,%s,null)',sid,'deadbeef00','checkin',run,rev),'P0001','waypoint not reached');
   reset role;
   update mzanzi_private.presence pr set updated_at=statement_timestamp() where pr.session_id=sid;
   set local role authenticated;
   for i in 1..4 loop
     perform pg_temp.actor(i);
     s:=public.mzanzi_mission(sid,'deadbeef00','checkin',run,rev,null);
     if i<4 then
       perform pg_temp.assert_true((s->>'stage')::int=st and (s->>'revision')::int=rev,'progress advanced prematurely');
       perform pg_temp.assert_true(s=public.mzanzi_mission(sid,'deadbeef00','checkin',run,rev,null),'duplicate check-in');
     end if;
   end loop;
   perform pg_temp.assert_true((s->>'revision')::int=rev+1,'revision not advanced');
   perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,%L,%s,null)',sid,'deadbeef00','checkin',run,rev),'P0001','mission stale run');
 end loop;
 perform pg_temp.assert_true(s->>'status'='complete' and s->'objective'='null'::jsonb,'not complete');
 perform pg_temp.actor(1);
 oldrun:=run;rev:=(s->>'revision')::int;
 perform pg_temp.expect_fail(q,'P0001','mission stale run');
 s:=public.mzanzi_mission(sid,'deadbeef00','start',run,rev,'market-run');
 run:=(s->>'run')::uuid;
 perform pg_temp.assert_true(run<>oldrun and s->>'status'='active','repeat failed');
 perform pg_temp.assert_true(s=public.mzanzi_mission(sid,'deadbeef00','start',oldrun,rev,'market-run'),'duplicate repeat');
 perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,%L,%s,null)',sid,'deadbeef00','checkin',oldrun,rev),'P0001','mission stale run');
 perform pg_temp.actor(4);
 perform public.mzanzi_leave(sid);
 perform pg_temp.actor(1);
 s:=public.mzanzi_mission(sid,'deadbeef00','state',null,null,null);
 perform pg_temp.assert_true(s->>'status'='cancelled' and s->'objective'='null'::jsonb,'leave did not cancel');
 rev:=(s->>'revision')::int;
 s:=public.mzanzi_mission(sid,'deadbeef00','start',run,rev,'market-run');
 perform pg_temp.assert_true(jsonb_array_length(s->'roster')=3,'three member repeat');
 run:=(s->>'run')::uuid;rev:=(s->>'revision')::int;
 perform pg_temp.actor(2);
 perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,%L,%s,null)',sid,'deadbeef00','cancel',run,rev),'P0001','mission host only');
 -- A fifth original outsider can join the now free seat, but cannot alter the frozen 3-seat run.
 perform pg_temp.actor(5);
 perform public.mzanzi_join(code,'Late Guest','{"kind":"male"}');
 perform public.mzanzi_presence(sid,1,-1197,4358,0,'deadbeef00',true);
 perform pg_temp.expect_fail(format('select public.mzanzi_mission(%L,%L,%L,%L,%s,null)',sid,'deadbeef00','checkin',run,rev),'42501','mission roster only');
 perform public.mzanzi_leave(sid);
 -- An absent roster member invalidates the run on the next authorized state call.
 perform pg_temp.actor(2);
 perform public.mzanzi_leave(sid);
 perform pg_temp.actor(1);
 s:=public.mzanzi_mission(sid,'deadbeef00','state',null,null,null);
 s:=public.mzanzi_mission(sid,'deadbeef00','start',(s->>'run')::uuid,(s->>'revision')::int,'market-run');
 perform pg_temp.assert_true(jsonb_array_length(s->'roster')=2,'two member repeat');
 run:=(s->>'run')::uuid;rev:=(s->>'revision')::int;
 s:=public.mzanzi_mission(sid,'deadbeef00','cancel',run,rev,null);
 perform pg_temp.assert_true(s->>'status'='cancelled','host cancel');
 s:=public.mzanzi_mission(sid,'deadbeef00','start',(s->>'run')::uuid,(s->>'revision')::int,'market-run');
 run:=(s->>'run')::uuid;
 for st in 1..3 loop
   rev:=(s->>'revision')::int;
   reset role;
   update mzanzi_private.presence pr set x=(s#>>'{objective,x}')::int,z=(s#>>'{objective,z}')::int,
      visible=true,updated_at=statement_timestamp() where pr.session_id=sid;
   set local role authenticated;
   perform pg_temp.actor(1);
   s:=public.mzanzi_mission(sid,'deadbeef00','checkin',run,rev,null);
   perform pg_temp.assert_true((s->>'stage')::int=st,'two-seat stage advanced prematurely');
   perform pg_temp.actor(3);
   s:=public.mzanzi_mission(sid,'deadbeef00','checkin',run,rev,null);
 end loop;
 perform pg_temp.assert_true(s->>'status'='complete','two-player run did not complete');
 perform pg_temp.actor(1);
 s:=public.mzanzi_mission(sid,'deadbeef00','start',(s->>'run')::uuid,(s->>'revision')::int,'market-run');
 reset role;
 update mzanzi_private.members set last_seen=statement_timestamp()-interval '3 minutes'
   where session_id=sid and user_id='00000000-0000-0000-0000-000000000003';
 set local role authenticated;
 s:=public.mzanzi_mission(sid,'deadbeef00','state',null,null,null);
 perform pg_temp.assert_true(s->>'status'='cancelled','expired seat did not cancel');
 perform public.mzanzi_leave(sid);
 perform pg_temp.actor(3);
 perform pg_temp.expect_fail(replace(q,'start','state'),'42501','membership');
end $$;
reset role;
set local role anon;
select pg_temp.expect_fail('select public.mzanzi_mission(null,null,null,null,null,null)','42501','permission denied');
reset role;
select 'PASS: membership/build/roles; readiness; four-player stage barrier; duplicate/repeat/replay; stale/far position; roster departure; three-seat restart, late join excluded; two-seat completion; seat expiry; anonymous refusal; host cancellation/close' as result;
rollback;
