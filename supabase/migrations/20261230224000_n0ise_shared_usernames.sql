begin;
-- One username per verified n0ise account. This is deliberately not a public
-- directory or an Auth metadata lookup. A guest remains a different identity.
create schema n0ise_private;
revoke all on schema n0ise_private from public,anon,authenticated;
create table n0ise_private.profiles(
 account uuid primary key references auth.users(id) on delete cascade,
 username text not null check(username~'^[A-Za-z0-9][A-Za-z0-9_.-]{1,15}[A-Za-z0-9]$'),
 updated timestamptz not null default clock_timestamp()
);
-- Reserve previous handles to their original account. A renamed account does
-- not silently hand its old identity label to a different account.
create table n0ise_private.username_claims(
 canonical text primary key,
 account uuid not null references auth.users(id) on delete cascade,
 claimed timestamptz not null default clock_timestamp()
);
create index n0ise_username_owner on n0ise_private.username_claims(account);
alter table n0ise_private.profiles enable row level security;
alter table n0ise_private.username_claims enable row level security;
revoke all on all tables in schema n0ise_private from public,anon,authenticated;
create function n0ise_private.require_account() returns uuid
language plpgsql stable set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
  raise exception 'Sign in with a n0ise account' using errcode='42501';
 end if;
 return u;
end $$;
-- Private server-side only. No client may call it for another account.
create function n0ise_private.username_for(u uuid) returns text
language sql stable security definer set search_path='' as $$
 select username from n0ise_private.profiles where account=u
$$;
create function n0ise_private.valid_username(n text) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(n~'^[A-Za-z0-9][A-Za-z0-9_.-]{1,15}[A-Za-z0-9]$' and lower(n) not in ('admin','administrator','moderator','system','support','n0ise','neural-net','mzanzi') and n !~ '[._-]{2}',false)
$$;
create function public.n0ise_profile_get(p_expected_account uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=n0ise_private.require_account();
begin
 if p_expected_account is not null and p_expected_account<>u then raise exception 'Account changed' using errcode='42501';end if;
 return jsonb_build_object('username',n0ise_private.username_for(u));
end $$;
create function public.n0ise_profile_set(p_username text,p_expected_account uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=n0ise_private.require_account(); n text:=btrim(coalesce(p_username,'')); canonical_ text; old_owner uuid; old_ text;
begin
 if p_expected_account is not null and p_expected_account<>u then raise exception 'Account changed' using errcode='42501'; end if;
 if not n0ise_private.valid_username(n) then return jsonb_build_object('error','invalid');end if;
 if exists(select 1 from neural_private.words w where position(w.word in lower(n))>0) then return jsonb_build_object('error','invalid');end if;
 canonical_:=lower(n);
 perform pg_advisory_xact_lock(554329,hashtext(u::text));
 select account into old_owner from n0ise_private.username_claims where canonical=canonical_;
 if old_owner is not null and old_owner<>u then return jsonb_build_object('error','taken');end if;
 if old_owner is null then
  if (select count(*) from n0ise_private.username_claims where account=u)>=10 then return jsonb_build_object('error','limit');end if;
  insert into n0ise_private.username_claims(canonical,account) values(canonical_,u) on conflict do nothing;
  select account into old_owner from n0ise_private.username_claims where canonical=canonical_;
  if old_owner<>u then return jsonb_build_object('error','taken');end if;
 end if;
 select username into old_ from n0ise_private.profiles where account=u;
 if old_ is distinct from n then
  insert into n0ise_private.profiles(account,username) values(u,n)
    on conflict(account) do update set username=excluded.username,updated=clock_timestamp();
  -- These are display labels only. Never change character data, membership
  -- keys, positions, parties, friends, progress, or guest records.
  update neural_private.people p set name='@'||n from neural_private.account_principals a
   where a.account=u and p.secret=sha256(convert_to('neural-net/1:'||a.principal,'UTF8'));
  update mzanzi_private.members set display_name='@'||n where user_id=u;
 end if;
 return jsonb_build_object('username',n);
end $$;
-- Active and future MZANZI member labels are canonical; existing host/join
-- membership and character validation are untouched, including old clients.
create function n0ise_private.member_username() returns trigger
language plpgsql security definer set search_path='' as $$
declare n text:=n0ise_private.username_for(new.user_id);
begin
 if n is not null then new.display_name:='@'||n;
 elsif left(btrim(new.display_name),1)='@' then new.display_name:=coalesce(nullif(btrim(regexp_replace(btrim(new.display_name),'^@+','')),''),'Player');
 end if;
 return new;
end $$;
create trigger n0ise_member_username before insert or update of display_name on mzanzi_private.members
for each row execute function n0ise_private.member_username();
-- At the shared Neural-Net account translation boundary, an authenticated
-- principal's canonical handle wins over client name. A guest cannot reserve
-- or impersonate the @ namespace. Other account payload fields are unchanged.
create or replace function neural_private.account_payload(p jsonb, enroll boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid; k text; candidate text; n text; q jsonb;
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>40000 then return null; end if;
 if p->'account' is distinct from 'true'::jsonb then
  if p ? 'name' then
   n:=neural_private.clean(p->>'name',20);
   if left(n,1)='@' then n:=coalesce(nullif(btrim(regexp_replace(n,'^@+','')),''),'Visitor');end if;
   return p||jsonb_build_object('name',n);
  end if;
  return p;
 end if;
 uid:=auth.uid(); if uid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then return null; end if;
 select principal into k from neural_private.account_principals where account=uid;
 if not found then
  if not enroll or not (p ? 'invite') then return null; end if;
  perform pg_advisory_xact_lock(554327,hashtext(uid::text));
  select principal into k from neural_private.account_principals where account=uid;
  if not found then
   candidate:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   if not neural_private.alpha_admit(candidate,p->>'invite') then return null; end if;
   insert into neural_private.account_principals(account,principal) values(uid,candidate);
   k:=candidate;
  end if;
 end if;
 q:=(p-'key'-'account')||jsonb_build_object('key',k);
 n:=n0ise_private.username_for(uid);
 if n is not null then q:=q||jsonb_build_object('name','@'||n);
 elsif p?'name' then n:=neural_private.clean(p->>'name',20);if left(n,1)='@' then n:=coalesce(nullif(btrim(regexp_replace(n,'^@+','')),''),'Visitor');end if;q:=q||jsonb_build_object('name',n);end if;
 return q;
end $$;
-- An existing unverified display label cannot claim the new @ namespace.
-- This only normalizes labels, never touches a player's role or identity key.
update neural_private.people set name=coalesce(nullif(btrim(regexp_replace(btrim(name),'^@+','')),''),'Visitor') where left(btrim(name),1)='@';
update mzanzi_private.members set display_name=coalesce(nullif(btrim(regexp_replace(btrim(display_name),'^@+','')),''),'Player') where left(btrim(display_name),1)='@';
revoke all on all functions in schema n0ise_private from public,anon,authenticated;
revoke all on function public.n0ise_profile_get(uuid),public.n0ise_profile_set(text,uuid) from public,anon,authenticated;
grant execute on function public.n0ise_profile_get(uuid),public.n0ise_profile_set(text,uuid) to authenticated;
-- account_payload remains private: preserve prior explicit revocations.
revoke all on function neural_private.account_payload(jsonb,boolean) from public,anon,authenticated;
commit;
