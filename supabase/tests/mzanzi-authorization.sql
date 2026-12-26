-- Synthetic disposable Supabase project test only. Transaction rolls back all rows.
-- Requires an admin SQL session that can use SET ROLE, never the browser client.
begin;
insert into auth.users(id) select ('00000000-0000-0000-0000-00000000000'||n)::uuid from generate_series(1,5) n;
set local role authenticated;
do $$
declare s jsonb; j jsonb; l jsonb; sid uuid; code text; u text; n int; ok boolean;
begin
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
 ok:=false; begin perform public.mzanzi_host('Test host','cape-town','{"kind":"sienna","email":"not-stored@example.invalid"}'); exception when invalid_parameter_value then ok:=true; end; if not ok then raise exception 'oversharing character data allowed'; end if;
 s:=public.mzanzi_host('Test host','cape-town','{"kind":"sienna"}'); sid:=(s->>'id')::uuid; code:=s->>'invite_code';
 if length(code)<>32 then raise exception 'invite not generated'; end if;
 l:=public.mzanzi_lobby(sid); if jsonb_array_length(l->'members')<>1 then raise exception 'host member missing'; end if;
 -- Direct table access forbidden, even with signed-in role.
 ok:=false; begin perform count(*) from mzanzi_private.members; exception when insufficient_privilege then ok:=true; end; if not ok then raise exception 'direct table exposure';end if;
 -- Separate user cannot read host's room before joining.
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
 ok:=false; begin perform public.mzanzi_lobby(sid); exception when insufficient_privilege then ok:=true;end; if not ok then raise exception 'unauthorized lobby access';end if;
 j:=public.mzanzi_join(code,'Test friend','{"kind":"custom"}'); if j->>'invite_code' is not null then raise exception 'invite exposed';end if;
 l:=public.mzanzi_lobby(sid); if jsonb_array_length(l->'members')<>2 or l->>'invite_code' is not null then raise exception 'wrong member/secret';end if;
 perform public.mzanzi_heartbeat(sid);
 perform public.mzanzi_join(code,'Test friend','{"kind":"custom"}');
 if jsonb_array_length(public.mzanzi_lobby(sid)->'members')<>2 then raise exception 'duplicate member';end if;
 for n in 3..4 loop
 u:='00000000-0000-0000-0000-00000000000'||n;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 perform public.mzanzi_join(code,'Test friend '||n,'{"kind":"male"}');
 end loop;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000005","role":"authenticated"}',true);
 ok:=false; begin perform public.mzanzi_join(code,'Extra','{"kind":"male"}'); exception when program_limit_exceeded then ok:=true;end; if not ok then raise exception 'capacity not enforced';end if;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000004","role":"authenticated"}',true); perform public.mzanzi_leave(sid);
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000005","role":"authenticated"}',true); perform public.mzanzi_join(code,'Extra','{"kind":"male"}');
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true); if jsonb_array_length(public.mzanzi_lobby(sid)->'members')<>4 then raise exception 'capacity after leave';end if;
 perform public.mzanzi_leave(sid);
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
 ok:=false; begin perform public.mzanzi_lobby(sid); exception when insufficient_privilege then ok:=true;end; if not ok then raise exception 'host close ineffective';end if;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","is_anonymous":true}',true);
 ok:=false; begin perform public.mzanzi_host('Anonymous','cape-town','{}'); exception when insufficient_privilege then ok:=true;end; if not ok then raise exception 'anonymous login allowed';end if;
end $$;
reset role; select 'PASS: host, invite, join, membership, RLS, duplicate, heartbeat, cap, leave, host close and anonymous rejection' as result;
rollback;
