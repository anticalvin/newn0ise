begin;
-- Closed alpha, not public admission. Apply with base and contacts in ONE
-- transaction on the first deployment (see CONTACTS.md). Revoke the old
-- implementation grants so the gate cannot be bypassed via private RPCs.
create table neural_private.alpha_codes (
 hash bytea primary key check (octet_length(hash)=32),
 expires timestamptz not null,
 used timestamptz,
 created timestamptz not null default clock_timestamp()
);
create table neural_private.alpha_devices (
 secret bytea primary key check (octet_length(secret)=32),
 joined timestamptz not null default clock_timestamp(),
 revoked timestamptz
);
alter table neural_private.alpha_codes enable row level security;
alter table neural_private.alpha_devices enable row level security;
revoke all on neural_private.alpha_codes, neural_private.alpha_devices from public, anon, authenticated;
-- Owner-only issuance: create 24+ random bytes of URL-safe code locally and
-- compute SHA256 of its UTF-8 string. Pass ONLY the 64-hex digest here. Never
-- put plaintext in SQL, source, URL or telemetry. One code per device, <=7 days.
create function neural_private.alpha_issue(digest_hex text, hours int default 24) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if digest_hex is null or digest_hex !~ '^[0-9a-f]{64}$' or hours not between 1 and 168 then
  raise exception 'Invalid code digest or expiry' using errcode='22023';
 end if;
 insert into neural_private.alpha_codes(hash,expires) values(decode(digest_hex,'hex'),clock_timestamp()+make_interval(hours=>hours));
end $$;
-- Owner-only revoke using public visitor ID (never asks for device secret).
create function neural_private.alpha_revoke(visitor text) returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 if visitor is null or visitor !~ '^[0-9a-f]{12}$' then raise exception 'Invalid visitor' using errcode='22023'; end if;
 update neural_private.alpha_devices set revoked=clock_timestamp() where substr(encode(secret,'hex'),1,12)=visitor and revoked is null;
 if not found then return false; end if;
 update neural_private.people set seen=clock_timestamp()-interval '1 hour',party=null,home_open=false where id=visitor;
 return true;
end $$;
create function neural_private.alpha_admit(k text, code text) returns boolean
language plpgsql security definer set search_path='' as $$
declare dev bytea; digest bytea;
begin
 if k is null or k !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
 dev:=sha256(convert_to('neural-net/1:'||k,'UTF8'));
 -- Row lock is shared with live RPCs to serialize activation/revoke.
 if exists(select 1 from neural_private.alpha_devices where secret=dev and revoked is null) then return true; end if;
 if exists(select 1 from neural_private.alpha_devices where secret=dev) then return false; end if;
 if code is null or code !~ '^[A-Za-z0-9_-]{32,96}$' then return false; end if;
 digest:=sha256(convert_to(code,'UTF8'));
 -- consume exactly once in this transaction. Invalid/expired/already-used
 -- codes return the same neutral denial. No visitor profile is written here.
 update neural_private.alpha_codes set used=clock_timestamp() where hash=digest and used is null and expires>clock_timestamp();
 if not found then return false; end if;
 insert into neural_private.alpha_devices(secret) values(dev) on conflict do nothing;
 return exists(select 1 from neural_private.alpha_devices where secret=dev and revoked is null);
end $$;
create function neural_private.alpha_allowed(k text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if k is null or k !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
 perform 1 from neural_private.alpha_devices where secret=sha256(convert_to('neural-net/1:'||k,'UTF8')) and revoked is null for share;
 return found;
end $$;
-- Security definer public wrapper is narrowly scoped, empty search path and
-- fully qualified calls. Never pass unauthorized input to the old function;
-- even peek has no population count.
create or replace function public.neural_beat(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; k text;
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>40000 then return jsonb_build_object('admission','invite'); end if;
 k:=p->>'key';
 if p ? 'invite' then
  return jsonb_build_object('admission',case when neural_private.alpha_admit(k,p->>'invite') then 'accepted' else 'invite' end);
 end if;
 if not neural_private.alpha_allowed(k) then return jsonb_build_object('admission','invite'); end if;
 result:=neural_private.beat(p);
 if p ? 'forget' and result->>'gone'='true' then
  update neural_private.alpha_devices set revoked=clock_timestamp() where secret=sha256(convert_to('neural-net/1:'||k,'UTF8'));
 end if;
 return result;
end $$;
create or replace function public.neural_contacts(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>1024 or not neural_private.alpha_allowed(p->>'key') then
  return jsonb_build_object('available',false);
 end if;
 return neural_private.contacts_call(p);
end $$;
revoke all on all functions in schema neural_private from public, anon, authenticated;
revoke all on schema neural_private from public, anon, authenticated;
revoke all on function public.neural_beat(jsonb), public.neural_contacts(jsonb) from public, anon, authenticated;
grant execute on function public.neural_beat(jsonb), public.neural_contacts(jsonb) to anon, authenticated;
commit;
