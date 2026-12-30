begin;
-- Private transient text, not public room speech. Membership is evaluated by
-- the same database that owns parties. Recipients are captured at send; a new
-- guest cannot read preceding messages. No global replay or private location.
create table neural_private.party_messages (
 n bigint generated always as identity primary key,
 sender text not null references neural_private.people(id) on delete cascade,
 nonce text not null,
 party text not null,
 name text not null,
 text text not null,
 recipients text[] not null,
 at timestamptz not null default clock_timestamp(),
 unique(sender,nonce)
);
create index neural_party_messages_at on neural_private.party_messages(at);
create index neural_party_messages_party on neural_private.party_messages(party,n);
create table neural_private.party_rate(who text primary key references neural_private.people(id) on delete cascade,tokens real not null default 6,at timestamptz not null default clock_timestamp());
alter table neural_private.party_rate enable row level security;
revoke all on neural_private.party_rate from public,anon,authenticated;
alter table neural_private.party_messages enable row level security;
revoke all on neural_private.party_messages from public,anon,authenticated;
create function neural_private.party_message_call(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare me neural_private.people%rowtype; now_ timestamptz:=clock_timestamp(); sec bytea; cursor_ bigint; head bigint; body text; nt text; dest text[]; msg jsonb; note text; tokens_ real;
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>2048 or not neural_private.alpha_allowed(p->>'key') then return jsonb_build_object('available',false); end if;
 sec:=sha256(convert_to('neural-net/1:'||(p->>'key'),'UTF8'));
 select * into me from neural_private.people where secret=sec and tab=p->>'tab' and seen>now_-interval '20 seconds' for share;
 if not found then return jsonb_build_object('available',false); end if;
 insert into neural_private.party_rate(who,tokens,at) values(me.id,5,now_)
 on conflict(who) do update set tokens=least(6,neural_private.party_rate.tokens+greatest(0,extract(epoch from now_-neural_private.party_rate.at))*2)-1,at=now_
 where neural_private.party_rate.tokens+greatest(0,extract(epoch from now_-neural_private.party_rate.at))*2>=1 returning tokens into tokens_;
 if tokens_ is null then return jsonb_build_object('available',true,'wait',1500);end if;
 if me.party is null then return jsonb_build_object('available',true,'party',null,'messages','[]'::jsonb,'cursor',0); end if;
 if p ? 'message' then
  nt:=p->>'nonce'; body:=neural_private.clean(p->>'message',140);
  -- Validate payload and exact active party. Never trust client-provided recipient lists.
  if nt is null or nt !~ '^[0-9a-f]{32}$' or p->>'party' is distinct from me.party then note:='You changed parties. Message not sent.';
  elsif exists(select 1 from neural_private.party_messages where sender=me.id and nonce=nt) then note:='Message already received.';
  elsif body='' or me.muted_until>now_ or exists(select 1 from neural_private.words w where position(w.word in lower(body))>0) then note:='Message not sent.';
  -- Sender serialization for rate and replay control.
  else
   perform pg_advisory_xact_lock(554326,hashtext(me.id));
   if (select count(*) from neural_private.party_messages where sender=me.id and at>now_-interval '10 seconds')>=4 then note:='Slow down a little.';
   else
    select array_agg(o.id) into dest from neural_private.people o where o.party=me.party and o.seen>now_-interval '20 seconds' and o.id<>me.id
      and not exists(select 1 from neural_private.blocks b where (b.by=me.id and b.about=o.id) or (b.by=o.id and b.about=me.id));
    if dest is null then note:='Nobody else is in your party right now.';
    else insert into neural_private.party_messages(sender,nonce,party,name,text,recipients) values(me.id,nt,me.party,me.name,body,array_append(dest,me.id)) on conflict(sender,nonce) do nothing; end if;
   end if;
  end if;
 end if;
 -- Expire messages, and never deliver after leaving/changing party or blocking.
 delete from neural_private.party_messages where at<now_-interval '10 minutes';
 select coalesce(max(n),0) into head from neural_private.party_messages where party=me.party;
 cursor_:=case when p->>'party'=me.party and p->>'cursor'~'^[0-9]{1,15}$' then least(head,(p->>'cursor')::bigint) else head end;
 select coalesce(jsonb_agg(jsonb_build_object('n',n,'id',sender,'name',name,'text',text) order by n),'[]') into msg
 from (select n,sender,name,text from neural_private.party_messages m where m.party=me.party and me.id=any(m.recipients)
  and (m.n>cursor_ or (m.sender=me.id and m.nonce=nt)) and m.at>now_-interval '30 seconds'
  and not exists(select 1 from neural_private.blocks b where (b.by=me.id and b.about=m.sender) or (b.by=m.sender and b.about=me.id))
  order by n limit 30) m;
 return jsonb_strip_nulls(jsonb_build_object('available',true,'party',me.party,'messages',msg,'cursor',head,'note',note));
end $$;
create function public.neural_party_messages(p jsonb) returns jsonb language sql security definer set search_path='' as $$ select neural_private.party_message_call(p) $$;
revoke all on function neural_private.party_message_call(jsonb),public.neural_party_messages(jsonb) from public,anon,authenticated;
grant execute on function public.neural_party_messages(jsonb) to anon,authenticated;
commit;
