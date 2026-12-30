begin;
-- Official authored-world credit names cannot be claimed by the public.
-- No owner email/UUID in source; the database operator may bind a verified
-- account later, without renaming it or granting any gameplay/admin privilege.
create table n0ise_private.reserved_usernames(
 canonical text primary key,
 account uuid references auth.users(id) on delete set null
);
alter table n0ise_private.reserved_usernames enable row level security;
revoke all on n0ise_private.reserved_usernames from public,anon,authenticated;
insert into n0ise_private.reserved_usernames(canonical) values('anticalvin'),('calvin');
-- If this ever runs after a prior deployment where someone claimed one of
-- these names, stop for operator review instead of seizing or renaming it.
do $$begin
 if exists(select 1 from n0ise_private.username_claims c join n0ise_private.reserved_usernames r using(canonical)) then
  raise exception 'Official username already claimed; operator review required';
 end if;
end$$;
create function n0ise_private.bind_reserved_username(p_alias text,p_account uuid) returns void
language plpgsql security invoker set search_path='' as $$
declare alias_ text:=lower(btrim(coalesce(p_alias,''))); bound uuid;
begin
 if p_account is null or not exists(select 1 from auth.users where id=p_account) then
  raise exception 'Select a verified owner account' using errcode='22023';
 end if;
 select account into bound from n0ise_private.reserved_usernames where canonical=alias_ for update;
 if not found then raise exception 'Not an official reserved username' using errcode='22023';end if;
 -- Existing operator assignment/claim may not silently transfer to another
 -- account. Account deletion resets only the binding, not the reservation.
 if (bound is not null and bound<>p_account)
  or exists(select 1 from n0ise_private.username_claims where canonical=alias_ and account<>p_account) then
  raise exception 'Official username already bound; operator review required' using errcode='42501';
 end if;
 update n0ise_private.reserved_usernames set account=p_account where canonical=alias_;
end$$;
create function n0ise_private.reservation_allows(p_canonical text,p_account uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare bound uuid;
begin
 select account into bound from n0ise_private.reserved_usernames where canonical=p_canonical for share;
 return not found or coalesce(bound=p_account,false);
end$$;
-- Preserve all previous profile semantics; one early reservation check.
create or replace function public.n0ise_profile_set(p_username text,p_expected_account uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=n0ise_private.require_account(); n text:=btrim(coalesce(p_username,'')); canonical_ text; old_owner uuid; old_ text;
begin
 if p_expected_account is not null and p_expected_account<>u then raise exception 'Account changed' using errcode='42501'; end if;
 if not n0ise_private.valid_username(n) then return jsonb_build_object('error','invalid');end if;
 if exists(select 1 from neural_private.words w where position(w.word in lower(n))>0) then return jsonb_build_object('error','invalid');end if;
 canonical_:=lower(n);
 if not n0ise_private.reservation_allows(canonical_,u) then return jsonb_build_object('error','reserved');end if;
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
  update neural_private.people p set name='@'||n from neural_private.account_principals a
   where a.account=u and p.secret=sha256(convert_to('neural-net/1:'||a.principal,'UTF8'));
  update mzanzi_private.members set display_name='@'||n where user_id=u;
 end if;
 return jsonb_build_object('username',n);
end $$;
revoke all on function n0ise_private.bind_reserved_username(text,uuid),n0ise_private.reservation_allows(text,uuid) from public,anon,authenticated;
revoke all on function public.n0ise_profile_set(text,uuid) from public,anon,authenticated;
grant execute on function public.n0ise_profile_set(text,uuid) to authenticated;
commit;
