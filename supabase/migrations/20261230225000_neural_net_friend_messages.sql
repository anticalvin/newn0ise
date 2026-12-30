begin;
-- Private, consent-bound friend conversation. Sender and recipient are the
-- identities already admitted to the shared line; no new public directory.
create table neural_private.friend_messages(
 n bigint generated always as identity primary key,
 a text not null,
 b text not null,
 sender text not null check(sender~'^[0-9a-f]{12}$'),
 nonce text not null check(nonce~'^[0-9a-f]{32}$'),
 body text not null check(char_length(body) between 1 and 280),
 sent timestamptz not null default clock_timestamp(),
 foreign key(a,b) references neural_private.contacts(a,b) on delete cascade,
 check(a<b and sender in(a,b)),
 unique(a,b,sender,nonce)
);
create index neural_friend_thread on neural_private.friend_messages(a,b,n desc);
create index neural_friend_expiry on neural_private.friend_messages(sent);
create index neural_friend_sender_sent on neural_private.friend_messages(sender,sent);
create table neural_private.friend_message_limits(
 who text primary key references neural_private.people(id) on delete cascade,
 tokens real not null default 8,
 at timestamptz not null default clock_timestamp()
);
alter table neural_private.friend_messages enable row level security;
alter table neural_private.friend_message_limits enable row level security;
revoke all on neural_private.friend_messages,neural_private.friend_message_limits from public,anon,authenticated;
-- Revoking the friendship is also revoking consent to its private conversation.
-- A later friendship starts anew, not a resurrection of the old inbox.
create function neural_private.friend_mail_closed() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.state='friend' and new.state<>'friend' then
  delete from neural_private.friend_messages where a=new.a and b=new.b;
 end if;
 return new;
end$$;
create trigger neural_friend_mail_closed after update of state on neural_private.contacts
for each row execute function neural_private.friend_mail_closed();

create function neural_private.friend_message_call(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare me neural_private.people%rowtype; peer neural_private.people%rowtype; now_ timestamptz:=clock_timestamp();
 sec bytea; other text:=p->>'id'; op text:=coalesce(p->>'op','list'); a_ text; b_ text; tok real; text_ text; nonce_ text; row_ bigint; note text; result jsonb;
begin
 if p is null or jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>2048
  or other is null or other !~ '^[0-9a-f]{12}$' or op not in('list','send','delete')
  or not neural_private.alpha_allowed(p->>'key') then return jsonb_build_object('available',false);end if;
 sec:=sha256(convert_to('neural-net/1:'||(p->>'key'),'UTF8'));
 select * into me from neural_private.people where secret=sec and tab=p->>'tab' and seen>now_-interval '20 seconds';
 if not found or me.id=other then return jsonb_build_object('available',false);end if;
 -- Rate limit even invalid targets, so this endpoint cannot be used to spam
 -- invitations or probe an unlimited number of recipient IDs.
 insert into neural_private.friend_message_limits(who,tokens,at) values(me.id,7,now_)
 on conflict(who) do update set tokens=least(8,neural_private.friend_message_limits.tokens+greatest(0,extract(epoch from now_-neural_private.friend_message_limits.at))/2)-1,at=now_
 where neural_private.friend_message_limits.tokens+greatest(0,extract(epoch from now_-neural_private.friend_message_limits.at))/2>=1 returning tokens into tok;
 if tok is null then return jsonb_build_object('wait',2000);end if;
 a_:=least(me.id,other); b_:=greatest(me.id,other);
 -- Same per-contact locks as the friendship mutation/block path, and FK
 -- key-share guards against identity deletion while processing a message.
 perform 1 from neural_private.people where id in(a_,b_) order by id for key share;
 perform neural_private.contact_locks(a_,b_);
 select * into me from neural_private.people where id=me.id and secret=sec and tab=p->>'tab' and seen>now_-interval '20 seconds';
 if not found then return jsonb_build_object('available',false);end if;
 select * into peer from neural_private.people where id=other;
 if not found
  or not exists(select 1 from neural_private.alpha_devices where secret=peer.secret and revoked is null)
  or not exists(select 1 from neural_private.contacts where a=a_ and b=b_ and state='friend')
  or exists(select 1 from neural_private.blocks where (by=me.id and about=other) or (by=other and about=me.id))
 then return jsonb_build_object('available',false);end if;
 -- Recipient may be offline. History is bounded, visible for seven days,
 -- never delivered to a blocked/non-friend, and separate from room/party say.
 delete from neural_private.friend_messages where a=a_ and b=b_ and sent<=now_-interval '7 days';
 if op='send' then
  nonce_:=p->>'nonce'; text_:=neural_private.clean(p->>'text',280);
  if nonce_ is null or nonce_!~'^[0-9a-f]{32}$' or text_='' then note:='Enter a message.';
  elsif exists(select 1 from neural_private.friend_messages where a=a_ and b=b_ and sender=me.id and nonce=nonce_) then note:='Message already saved.';
  elsif me.muted_until>now_ or exists(select 1 from neural_private.words w where position(w.word in lower(text_))>0) then note:='Message not sent.';
  elsif (select count(*) from neural_private.friend_messages where sender=me.id and sent>now_-interval '10 seconds')>=4 then note:='Slow down a little.';
  else
   insert into neural_private.friend_messages(a,b,sender,nonce,body) values(a_,b_,me.id,nonce_,text_) on conflict(a,b,sender,nonce) do nothing;
   note:='Message saved.';
  end if;
 elsif op='delete' then
  if p->>'message'~'^[1-9][0-9]{0,15}$' then
   row_:=(p->>'message')::bigint;
   delete from neural_private.friend_messages where a=a_ and b=b_ and n=row_ and sender=me.id;
   note:=case when found then 'Your message was removed.' else 'That message cannot be removed.' end;
  else note:='That message cannot be removed.';end if;
 end if;
 -- Preserve only the most recent 50 messages in this pair.
 delete from neural_private.friend_messages where a=a_ and b=b_ and n in
  (select n from neural_private.friend_messages where a=a_ and b=b_ order by n desc offset 50);
 select coalesce(jsonb_agg(jsonb_build_object('id',n::text,'mine',sender=me.id,'text',body,'sent',sent) order by n),'[]'::jsonb) into result
  from neural_private.friend_messages where a=a_ and b=b_ and sent>now_-interval '7 days';
 -- Opportunistic expiry sweep for dormant pairs; reads are always filtered.
 if random()<0.01 then delete from neural_private.friend_messages where n in(select n from neural_private.friend_messages where sent<=now_-interval '7 days' limit 1000 for update skip locked);end if;
 return jsonb_strip_nulls(jsonb_build_object('available',true,'peer',other,'messages',result,'note',note));
end$$;
create function public.neural_friend_messages(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare q jsonb;
begin
 q:=neural_private.account_payload(p,false);
 if q is null then return jsonb_build_object('available',false);end if;
 return neural_private.friend_message_call(q);
end$$;
revoke all on function neural_private.friend_mail_closed(),neural_private.friend_message_call(jsonb),public.neural_friend_messages(jsonb) from public,anon,authenticated;
grant execute on function public.neural_friend_messages(jsonb) to anon,authenticated;
commit;
