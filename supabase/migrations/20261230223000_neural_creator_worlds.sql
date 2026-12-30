begin;
-- Independent public-safe identity. Account UUID and existing shared-line credentials never form a public author ID.
create table neural_private.creator_profiles(
  owner uuid primary key references auth.users(id) on delete cascade,
  author uuid not null unique default gen_random_uuid(),
  alias text not null check(char_length(alias) between 2 and 32)
);
create table neural_private.creator_versions(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references neural_private.creator_profiles(owner) on delete cascade,
  project uuid not null, revision uuid not null,
  manifest jsonb not null,
  status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn')),
  created timestamptz not null default clock_timestamp(),
  reviewed timestamptz,
  unique(owner, project, revision)
);
alter table neural_private.creator_profiles enable row level security;
alter table neural_private.creator_versions enable row level security;
revoke all on neural_private.creator_profiles,neural_private.creator_versions from public,anon,authenticated;
create index creator_versions_owner on neural_private.creator_versions(owner,created desc);
create index creator_versions_review on neural_private.creator_versions(status,created desc);
create function neural_private.creator_keys(v jsonb,allowed text[]) returns boolean language sql immutable set search_path='' as $$
 select jsonb_typeof(v)='object' and not exists(select from jsonb_object_keys(case when jsonb_typeof(v)='object' then v else '{}'::jsonb end) k where not k=any(allowed))
$$;
create function neural_private.creator_num(v jsonb,lo numeric,hi numeric) returns boolean language sql immutable set search_path='' as $$
 select case when jsonb_typeof(v)='number' then (v::text)::numeric between lo and hi else false end
$$;
create function neural_private.creator_vec(v jsonb,lo numeric,hi numeric,d int default 3) returns boolean language sql immutable set search_path='' as $$
 select case when jsonb_typeof(v)='array' then jsonb_array_length(v)=d and not exists(select from jsonb_array_elements(v) q where not neural_private.creator_num(q,lo,hi)) else false end
$$;
create function neural_private.creator_token(v jsonb) returns boolean language sql immutable set search_path='' as $$select jsonb_typeof(v)='string' and (v#>>'{}')~'^[a-zA-Z0-9 -]{1,30}$'$$;
create function neural_private.creator_rgb(v jsonb) returns boolean language sql immutable set search_path='' as $$select jsonb_typeof(v)='string' and (v#>>'{}')~'^#[0-9a-fA-F]{6}$'$$;
create function neural_private.creator_mat(v jsonb) returns boolean language plpgsql immutable set search_path='' as $$
begin
 if neural_private.creator_token(v) then return true; end if;
 return coalesce(neural_private.creator_keys(v,array['color','rough','metal','glow','power','from'])
 and (not v?'color' or neural_private.creator_rgb(v->'color')) and (not v?'glow' or neural_private.creator_rgb(v->'glow'))
 and (not v?'rough' or neural_private.creator_num(v->'rough',0,1)) and (not v?'metal' or neural_private.creator_num(v->'metal',0,1))
 and (not v?'power' or neural_private.creator_num(v->'power',0,28)) and (not v?'from' or neural_private.creator_token(v->'from')),false);
end $$;
create function neural_private.creator_manifest(m jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare s jsonb; l jsonb; t jsonb; g jsonb;
begin
 if octet_length(m::text)>240000 or not coalesce(neural_private.creator_keys(m,array['format','name','size','start','style','laws','scene']),false) or m->>'format' is distinct from 'n0.neural-place/1' or jsonb_typeof(m->'name') is distinct from 'string' or char_length(m->>'name') not between 1 and 40 or m->>'name'~'[[:cntrl:]]' or not neural_private.creator_num(m->'size',10,200) or not neural_private.creator_vec(m->'start',-200,200) or not coalesce(neural_private.creator_token(m->'style'),false) then return false; end if;
 l:=m->'laws';
 if not coalesce(neural_private.creator_keys(l,array['g','jump','swim','time']),false) or not neural_private.creator_num(l->'g',.05,3) or l->'jump' is distinct from '1'::jsonb or l->'swim' is distinct from 'false'::jsonb or l->'time' is distinct from '1'::jsonb then return false; end if;
 s:=m->'scene';
 if not coalesce(neural_private.creator_keys(s,array['things','lamps','ground','time','weather']),false) or jsonb_typeof(s->'things') is distinct from 'array' or jsonb_typeof(s->'lamps') is distinct from 'array' then return false; end if;
 if jsonb_array_length(s->'things')>900 or jsonb_array_length(s->'lamps')>16 or (s?'time' and not coalesce(neural_private.creator_num(s->'time',0,24) or neural_private.creator_token(s->'time'),false)) or (s?'weather' and not coalesce(neural_private.creator_token(s->'weather'),false)) then return false; end if;
 if s?'ground' then g:=s->'ground';if not coalesce(neural_private.creator_keys(g,array['shape','material','size']),false) or g->>'shape' is distinct from 'flat' or not neural_private.creator_mat(g->'material') or not neural_private.creator_num(g->'size',1,1000) then return false;end if;end if;
 for t in select value from jsonb_array_elements(s->'things') loop
  if not coalesce(neural_private.creator_keys(t,array['shape','kit','at','size','turn','scale','material','bevel']),false) or not coalesce(((t->>'shape'=any(array['box','sphere','cylinder','cone','plane','wall','torus']) and not t?'kit') or (t->>'kit'=any(array['crate','bench','streetlamp','chair','table','bin','vending','phonebooth']) and not t?'shape')),false) then return false;end if;
  if (t?'at' and not (neural_private.creator_vec(t->'at',-180,180) or neural_private.creator_vec(t->'at',-180,180,2))) or (t?'size' and not (neural_private.creator_num(t->'size',.01,100) or neural_private.creator_vec(t->'size',.01,100))) or (t?'turn' and not (neural_private.creator_num(t->'turn',-360,360) or neural_private.creator_vec(t->'turn',-360,360))) or (t?'scale' and not (neural_private.creator_num(t->'scale',.01,20) or neural_private.creator_vec(t->'scale',.01,20))) or (t?'bevel' and not neural_private.creator_num(t->'bevel',0,1)) or (t?'material' and not neural_private.creator_mat(t->'material')) then return false;end if;
 end loop;
 for l in select value from jsonb_array_elements(s->'lamps') loop
  if not coalesce(neural_private.creator_keys(l,array['at','color','power','aim','cone']),false) or not neural_private.creator_vec(l->'at',-180,180) or not coalesce(neural_private.creator_rgb(l->'color'),false) or not neural_private.creator_num(l->'power',0,8000) or (l?'aim' and not neural_private.creator_vec(l->'aim',-180,180)) or (l?'cone' and not neural_private.creator_num(l->'cone',5,160)) then return false;end if;
 end loop;
 return true;
end $$;
-- Shared account profile can be installed before or after this migration. Its server-only
-- username helper is optional until then; the publisher never accepts an auth UID or lookup from a client.
create function neural_private.creator_username(uid uuid) returns text language plpgsql stable set search_path='' as $$
declare n text;
begin
 if to_regprocedure('n0ise_private.username_for(uuid)') is not null then
  execute 'select n0ise_private.username_for($1)' into n using uid;
 end if;
 return n;
end $$;
create function neural_private.creator_row(v neural_private.creator_versions,a neural_private.creator_profiles,include_manifest boolean default false) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',v.id,'authorId',a.author,'author',coalesce('@'||neural_private.creator_username(v.owner),a.alias),'name',v.manifest->>'name','status',v.status,'created',v.created,'reviewed',v.reviewed) || case when include_manifest then jsonb_build_object('manifest',v.manifest) else '{}'::jsonb end
$$;
create function public.neural_creator_worlds(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); a neural_private.creator_profiles; v neural_private.creator_versions; rows jsonb; alias text; op text; pid uuid; rid uuid; canonical text; has_username boolean;
begin
 if uid is null or jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>250000 or p->>'format' is distinct from 'n0.neural-creator/1' then return jsonb_build_object('ok',false,'message','Sign in to use the creator portal.');end if;
 -- Auth only, independent of shared-line admission. Never derive identity from email, user metadata or input owner/author IDs.
 if not exists(select from auth.users u where id=uid and coalesce(to_jsonb(u)->>'is_anonymous','false')='false') then return jsonb_build_object('ok',false,'message','Account unavailable.');end if;
 op:=p->>'op'; if op in ('submit','withdraw') and p->>'expectedAccount' is distinct from uid::text then return jsonb_build_object('ok',false,'message','Account switched. Refresh the creator portal.');end if; has_username:=to_regprocedure('n0ise_private.username_for(uuid)') is not null;canonical:=neural_private.creator_username(uid);
 select * into a from neural_private.creator_profiles where owner=uid;
 if op='list' then
  select coalesce(jsonb_agg(neural_private.creator_row(q.v,q.a)), '[]'::jsonb) into rows from (select w v,pr a from neural_private.creator_versions w join neural_private.creator_profiles pr on pr.owner=w.owner where w.status='approved' and (not p?'authorId' or pr.author::text=p->>'authorId') order by w.created desc limit 60) q;
  return jsonb_build_object('ok',true,'worlds',rows,'requiresUsername',has_username,'username',canonical,'profile',case when a.owner is not null then jsonb_build_object('authorId',a.author,'author',coalesce('@'||canonical,a.alias)) else null end,'mine',(select coalesce(jsonb_agg(neural_private.creator_row(w,a) order by w.created desc),'[]'::jsonb) from neural_private.creator_versions w where w.owner=uid));
 elsif op='get' then
  select * into v from neural_private.creator_versions where id::text=p->>'id' and (status='approved' or owner=uid);if not found then return jsonb_build_object('ok',false,'message','Version unavailable.');end if;
  select * into a from neural_private.creator_profiles where owner=v.owner;return jsonb_build_object('ok',true,'world',neural_private.creator_row(v,a,true));
 elsif op='withdraw' then
  update neural_private.creator_versions set status='withdrawn',reviewed=clock_timestamp() where owner=uid and id::text=p->>'id' and status in ('pending','approved') returning * into v;
  if not found then return jsonb_build_object('ok',false,'message','Version unavailable.');end if;
  return jsonb_build_object('ok',true,'world',neural_private.creator_row(v,a));
 elsif op='submit' then
  if p->'confirm' is distinct from 'true'::jsonb or not neural_private.creator_manifest(p->'manifest') or coalesce(p->>'project','')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or coalesce(p->>'revision','')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return jsonb_build_object('ok',false,'message','Invalid, unsupported or unconfirmed version.');end if;
  if has_username and canonical is null then return jsonb_build_object('ok',false,'message','Set your username in your existing n0ise account before publishing.');end if;
  perform pg_advisory_xact_lock(554328,hashtext(uid::text));
  select * into a from neural_private.creator_profiles where owner=uid;
  if not found then
   alias:=coalesce(canonical,trim(coalesce(p->>'alias','')));
   if canonical is null and (alias!~'^[a-zA-Z0-9_. -]{2,32}$' or lower(alias) in ('calvin','anticalvin','n0ise','neural-net','admin','moderator','system')) then return jsonb_build_object('ok',false,'message','Choose a distinct public creator alias (2–32 characters).');end if;
   insert into neural_private.creator_profiles(owner,alias) values(uid,alias) returning * into a;
  end if;
  pid:=(p->>'project')::uuid;rid:=(p->>'revision')::uuid;
  select * into v from neural_private.creator_versions where owner=uid and project=pid and revision=rid;
  if found then
   if v.manifest is distinct from p->'manifest' then return jsonb_build_object('ok',false,'message','That immutable revision already exists.');end if;
   return jsonb_build_object('ok',true,'world',neural_private.creator_row(v,a));
  end if;
  if (select count(*) from neural_private.creator_versions where owner=uid)>=30 then return jsonb_build_object('ok',false,'message','Creator pilot limit reached (30 revisions).');end if;
  insert into neural_private.creator_versions(owner,project,revision,manifest) values(uid,pid,rid,p->'manifest') returning * into v;return jsonb_build_object('ok',true,'world',neural_private.creator_row(v,a));
 end if;
 return jsonb_build_object('ok',false,'message','Unknown creator action.');
end $$;
-- Actual approval/rejection is restricted to DB owner/moderator workflow, not callable by app users.
create function neural_private.creator_review(version uuid,decision text) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if decision not in ('approved','rejected','withdrawn') then return false;end if;
 update neural_private.creator_versions set status=decision,reviewed=clock_timestamp() where id=version and (status='pending' or (status='approved' and decision='withdrawn'));return found;
end $$;
revoke all on function public.neural_creator_worlds(jsonb) from public,anon,authenticated;
grant execute on function public.neural_creator_worlds(jsonb) to authenticated;
revoke all on function neural_private.creator_review(uuid,text) from public,anon,authenticated;
revoke all on function neural_private.creator_manifest(jsonb),neural_private.creator_keys(jsonb,text[]),neural_private.creator_num(jsonb,numeric,numeric),neural_private.creator_vec(jsonb,numeric,numeric,int),neural_private.creator_token(jsonb),neural_private.creator_rgb(jsonb),neural_private.creator_mat(jsonb),neural_private.creator_username(uuid),neural_private.creator_row(neural_private.creator_versions,neural_private.creator_profiles,boolean) from public,anon,authenticated;
commit;
