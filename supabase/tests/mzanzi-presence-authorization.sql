-- Synthetic disposable Supabase project only. All test rows roll back.
begin;
insert into auth.users(id) select ('00000000-0000-0000-0000-00000000000'||n)::uuid from generate_series(1,3) n;
set local role authenticated;
do $$
declare l jsonb; sid uuid; code text; p jsonb; ok boolean;
begin
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
 l:=public.mzanzi_host('Host','cape-town','{"kind":"sienna"}');sid:=(l->>'id')::uuid;code:=l->>'invite_code';
 p:=public.mzanzi_presence(sid,1,-1204.3,4342.55,0.121,'deadbeef00',true);
 if jsonb_array_length(p->'peers')<>0 then raise exception 'unexpected peer';end if;
 ok:=false; begin perform public.mzanzi_presence(sid,1,-1204,4342,0,'deadbeef00',true);exception when invalid_parameter_value then ok:=true;end;if not ok then raise exception 'stale seq accepted';end if;
 ok:=false; begin perform public.mzanzi_presence(sid,2,-1204,4342,0,'deadbeef00',true);exception when program_limit_exceeded then ok:=true;end;if not ok then raise exception 'rate not capped';end if;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}',true);
 ok:=false;begin perform public.mzanzi_presence(sid,1,-1204,4342,0,'deadbeef00',true);exception when insufficient_privilege then ok:=true;end;if not ok then raise exception 'unrelated peer access';end if;
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
 perform public.mzanzi_join(code,'Guest','{"kind":"male"}');
 ok:=false;begin perform public.mzanzi_presence(sid,1,100000,4342,0,'deadbeef00',true);exception when invalid_parameter_value then ok:=true;end;if not ok then raise exception 'out of bounds accepted';end if;
 ok:=false;begin perform public.mzanzi_presence(sid,1,'NaN'::double precision,4342,0,'deadbeef00',true);exception when invalid_parameter_value then ok:=true;end;if not ok then raise exception 'nonfinite accepted';end if;
 ok:=false;begin perform public.mzanzi_presence(sid,1,-1204,4342,0,'deadbeef01',true);exception when invalid_parameter_value then ok:=true;end;if not ok then raise exception 'build mismatch accepted';end if;
 p:=public.mzanzi_presence(sid,1,-1203.7,4343.4,1.21,'deadbeef00',true);
 if jsonb_array_length(p->'peers')<>1 or p#>>'{peers,0,display_name}'<>'Host' or (p#>>'{peers,0,x}')::double precision<>-1204.5 then raise exception 'peer coordinate not visible/quantized';end if;
 ok:=false;begin perform count(*) from mzanzi_private.presence;exception when insufficient_privilege then ok:=true;end;if not ok then raise exception 'direct presence access';end if;
 perform public.mzanzi_presence(sid,2,null,null,null,'deadbeef00',false);
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
 p:=public.mzanzi_presence(sid,2,null,null,null,'deadbeef00',false);
 if jsonb_array_length(p->'peers')<>0 then raise exception 'hidden peer leaked';end if;
 perform public.mzanzi_leave(sid);
 perform set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
 ok:=false;begin perform public.mzanzi_presence(sid,3,-1204,4342,0,'deadbeef00',true);exception when insufficient_privilege then ok:=true;end;if not ok then raise exception 'closed session accessible';end if;
end $$;
reset role;
select 'PASS: peer isolation, version, bounds, NaN, replay, rate, quantization, hide, leave' as result, (select count(*) from mzanzi_private.presence) as after_host_leave;
rollback;
