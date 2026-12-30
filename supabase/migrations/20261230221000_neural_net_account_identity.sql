begin;
-- Explicit account mode. Guest device identities remain intact. No auto-link or
-- merge: an account is a fresh server-bound identity with its own invite.
create table neural_private.account_principals(
 account uuid primary key references auth.users(id) on delete cascade,
 principal text not null unique check(principal~'^[0-9a-f]{64}$'),
 created timestamptz not null default clock_timestamp()
);
alter table neural_private.account_principals enable row level security;
revoke all on neural_private.account_principals from anon,authenticated,public;
create function neural_private.account_payload(p jsonb, enroll boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid; k text; candidate text;
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>40000 then return null; end if;
 if p->'account' is distinct from 'true'::jsonb then return p; end if;
 uid:=auth.uid(); if uid is null then return null; end if;
 select principal into k from neural_private.account_principals where account=uid;
 if not found then
  if not enroll or not (p ? 'invite') then return null; end if;
  -- Serialize first enrollment; a single valid invitation may bind one account.
  perform pg_advisory_xact_lock(554327,hashtext(uid::text));
  select principal into k from neural_private.account_principals where account=uid;
  if not found then
   candidate:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   if not neural_private.alpha_admit(candidate,p->>'invite') then return null; end if;
   insert into neural_private.account_principals(account,principal) values(uid,candidate);
   k:=candidate;
  end if;
 end if;
 -- Never trust a client-supplied principal, email, or account ID.
 return (p-'key'-'account')||jsonb_build_object('key',k);
end $$;
-- Preserve original gated wrappers, but remove their public execute rights;
-- account traffic is translated inside the security-definer boundary.
alter function public.neural_beat(jsonb) rename to neural_device_beat;
alter function public.neural_contacts(jsonb) rename to neural_device_contacts;
alter function public.neural_party_messages(jsonb) rename to neural_device_party_messages;
alter function public.neural_activity(jsonb) rename to neural_device_activity;
revoke all on function public.neural_device_beat(jsonb),public.neural_device_contacts(jsonb),public.neural_device_party_messages(jsonb),public.neural_device_activity(jsonb) from public,anon,authenticated;
create function public.neural_beat(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb; result jsonb; own_home jsonb;
begin
 q:=neural_private.account_payload(p,true);
 if q is null then return jsonb_build_object('admission','invite'); end if;
 -- Never overwrite server-owned furnishing state during initial account join.
 if p->'account'='true'::jsonb and p->'ownHome'='true'::jsonb then q:=q-'home'-'open'; end if;
 result:=public.neural_device_beat(q);
 if p->'account'='true'::jsonb and p->'ownHome'='true'::jsonb and result?'id' then
  select jsonb_build_object('things',coalesce(h.home->'things','[]'::jsonb),'open',h.home_open,'name',h.name) into own_home
   from neural_private.people h where h.id=result->>'id';
  result:=result||jsonb_build_object('ownHome',own_home);
 end if;
 return result;
end $$;
create function public.neural_contacts(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb;
begin
 q:=neural_private.account_payload(p,false);
 if q is null then return jsonb_build_object('available',false); end if;
 return public.neural_device_contacts(q);
end $$;
create function public.neural_party_messages(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb;
begin
 q:=neural_private.account_payload(p,false);
 if q is null then return jsonb_build_object('available',false); end if;
 return public.neural_device_party_messages(q);
end $$;
-- Activities use the identical account principal; no parallel identity.
create function public.neural_activity(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb;
begin
 q:=neural_private.account_payload(p,false);
 if q is null then return jsonb_build_object('available',false); end if;
 return public.neural_device_activity(q);
end $$;
revoke all on function neural_private.account_payload(jsonb,boolean),public.neural_beat(jsonb),public.neural_contacts(jsonb),public.neural_party_messages(jsonb),public.neural_activity(jsonb) from public,anon,authenticated;
grant execute on function public.neural_beat(jsonb),public.neural_contacts(jsonb),public.neural_party_messages(jsonb),public.neural_activity(jsonb) to anon,authenticated;
commit;
