begin;
-- Keep existing mutual friend records; new requests require current nearby presence.
create or replace function neural_private.contacts_call(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  now_ timestamptz := clock_timestamp(); key_ text := p ->> 'key'; tab_ text := p ->> 'tab'; op text := coalesce(p ->> 'op', 'list');
  other text := p ->> 'id'; sec bytea; me neural_private.people%rowtype; q neural_private.people%rowtype;
  a_ text; b_ text; c neural_private.contacts%rowtype; tok real;
  note text; result jsonb;
begin
  if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p) > 1024
    or key_ is null or key_ !~ '^[A-Za-z0-9_-]{16,64}$' or tab_ is null or length(tab_) > 40
    or op not in ('list','request','accept','decline','cancel','remove') then
    raise exception 'Bad call' using errcode = '22023';
  end if;
  sec := sha256(convert_to('neural-net/1:' || key_, 'UTF8'));
  select * into me from neural_private.people where secret = sec;
  if not found or me.tab <> tab_ or me.seen < now_ - interval '20 seconds' then return jsonb_build_object('available',false); end if;
  -- Independent of the movement/chat leaky bucket; no unbounded polling or requests.
  insert into neural_private.contact_limit(who,tokens,at) values (me.id,5,now_)
    on conflict (who) do update set tokens = least(6,neural_private.contact_limit.tokens + greatest(0,extract(epoch from now_ - neural_private.contact_limit.at))/3)-1, at=now_
    where neural_private.contact_limit.tokens + greatest(0,extract(epoch from now_ - neural_private.contact_limit.at))/3 >= 1
    returning tokens into tok;
  if tok is null then return jsonb_build_object('wait',3000); end if;
  if op <> 'list' then
    if other is null or other !~ '^[0-9a-f]{12}$' or other = me.id then raise exception 'Bad contact' using errcode = '22023'; end if;
    a_ := least(me.id,other); b_ := greatest(me.id,other);
    -- Lock the two existing identities before taking contact locks. Both are
    -- kept alive for this transaction, never returned to a caller.
    perform 1 from neural_private.people where id in (a_,b_) order by id for key share;
    perform neural_private.contact_locks(a_,b_);
    select * into me from neural_private.people where id = me.id and secret = sec and tab = tab_;
    if not found or me.seen < now_ - interval '20 seconds' then return jsonb_build_object('available',false); end if;
    select * into q from neural_private.people where id=other;
    if not found or exists (select 1 from neural_private.blocks where (by=me.id and about=other) or (by=other and about=me.id)) then
      note := 'That contact is not available.';
    else
      select * into c from neural_private.contacts where a=a_ and b=b_;
      if op = 'request' then
        if c.state='friend' then note := 'You are already friends.';
        elsif c.state='pending' and c.changed >= now_ - interval '7 days' then
          note := case when c.sender=me.id then 'Your request is still pending.' else 'They asked first. Accept or decline their request.' end;
        elsif c.state='closed' and c.changed > now_ - interval '1 hour' then note := 'That contact is not available for another request yet.';
        elsif q.seen < now_ - interval '20 seconds' or q.sector <> me.sector or ((q.x-me.x)^2+(q.z-me.z)^2)>144 or abs(q.y-me.y)>4 then note := 'Meet nearby (within 12 m) before asking to be friends.';
        else
          -- Both visitors have a bound of 64 active relationships, separately.
          if (select count(*) from neural_private.contacts where (a=me.id or b=me.id) and (state='friend' or state='pending' and changed >= now_ - interval '7 days')) >= 64
             or (select count(*) from neural_private.contacts where (a=other or b=other) and (state='friend' or state='pending' and changed >= now_ - interval '7 days')) >= 64 then
            note := 'There is no room for more contacts yet.';
          else
            insert into neural_private.contacts(a,b,sender,state,changed) values(a_,b_,me.id,'pending',now_)
              on conflict(a,b) do update set sender=excluded.sender,state=excluded.state,changed=excluded.changed;
            note := 'Friend request sent. They choose whether to accept.';
          end if;
        end if;
      elsif op='accept' then
        if c.state='pending' and c.sender=other and c.changed >= now_ - interval '7 days' then
          update neural_private.contacts set state='friend',changed=now_ where a=a_ and b=b_; note := 'You are friends now.';
        elsif c.state='friend' then note := 'You are already friends.'; else note := 'There is no incoming request to accept.'; end if;
      elsif op='decline' then
        if c.state='pending' and c.sender=other then update neural_private.contacts set state='closed',changed=now_ where a=a_ and b=b_; note := 'Request declined.'; else note := 'There is no incoming request to decline.'; end if;
      elsif op='cancel' then
        if c.state='pending' and c.sender=me.id then update neural_private.contacts set state='closed',changed=now_ where a=a_ and b=b_; note := 'Request cancelled.'; else note := 'There is no outgoing request to cancel.'; end if;
      elsif op='remove' then
        if c.state='friend' then update neural_private.contacts set state='closed',changed=now_ where a=a_ and b=b_; note := 'Friend removed.'; else note := 'There is no friendship to remove.'; end if;
      end if;
    end if;
  end if;
  -- A closed request has a one-hour anti-harassment cooldown. Old tombstones
  -- and expired requests need not occupy the table forever. This never touches
  -- a valid pending request or an accepted friendship.
  delete from neural_private.contacts where (a=me.id or b=me.id) and ((state='closed' and changed < now_ - interval '1 day') or (state='pending' and changed < now_ - interval '8 days'));
  -- Contact responses contain no sector, home address, party id, avatar look,
  -- key, coordinates or last-seen timestamp. Accepted friends see an online bit.
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',o.id,'name',o.name,'avatar',o.avatar,
      'tint',o.tint,'state',case when r.state='friend' then 'friend' when r.sender=me.id then 'outgoing' else 'incoming' end,
      'online',case when r.state='friend' then o.seen > now_ - interval '20 seconds' end)) order by case when r.state='pending' and r.sender<>me.id then 0 when r.state='friend' then 1 else 2 end,lower(o.name),o.id),'[]')
    into result
    from neural_private.contacts r
    join neural_private.people o on o.id = case when r.a=me.id then r.b else r.a end
    where (r.a=me.id or r.b=me.id) and (r.state='friend' or r.state='pending' and r.changed >= now_ - interval '7 days')
      and not exists (select 1 from neural_private.blocks where (by=me.id and about=o.id) or (by=o.id and about=me.id));
  return jsonb_strip_nulls(jsonb_build_object('available',true,'contacts',result,'note',note));
end $$;
revoke all on function neural_private.contacts_call(jsonb) from public,anon,authenticated;
commit;
