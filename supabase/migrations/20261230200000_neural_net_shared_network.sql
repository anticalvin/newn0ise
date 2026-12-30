begin;
-- Neural-Net: one shared network everybody joins. The database is the authority on who is where, who may enter a home, what is said, parties and duels.
-- A visitor is a random secret kept in their own browser. Only its hash is stored, and only an id made from that hash is ever shown. No e-mail, address, IP or account is read or kept.
-- There is one door, public.neural_beat(jsonb). Nothing here can be read or written directly from a browser, and nothing here touches accounts or Mzanzi.
create schema neural_private;
revoke all on schema neural_private from public, anon, authenticated;

create table neural_private.people (
  id text primary key check (id ~ '^[0-9a-f]{12}$'), secret bytea not null unique, tab text not null default '',
  name text not null, avatar text not null, tint text not null, look jsonb,
  sector text not null default 'street', x real not null default 0, y real not null default 0, z real not null default 0, yaw real not null default 0, v real not null default 0,
  bits smallint not null default 0, party text, home_open boolean not null default false, home jsonb,
  seen timestamptz not null default clock_timestamp(), calls real not null default 12, talk real not null default 4, muted_until timestamptz, made timestamptz not null default clock_timestamp(),
  coins int not null default 0 check (coins >= 0), rep int not null default 0, job jsonb, held timestamptz not null default '-infinity', left_ timestamptz not null default '-infinity');
create index neural_people_seen on neural_private.people (seen);
create table neural_private.events (
  n bigint generated always as identity primary key, at timestamptz not null default clock_timestamp(), sector text, too text, by text not null, body jsonb not null);
create index neural_events_at on neural_private.events (at);
create table neural_private.blocks (by text not null references neural_private.people on delete cascade, about text not null references neural_private.people on delete cascade, primary key (by, about));
create index neural_blocks_about on neural_private.blocks (about);
create table neural_private.reports (
  n bigint generated always as identity primary key, at timestamptz not null default clock_timestamp(), by text not null, about text not null, name text not null, why text not null, said jsonb not null default '[]', settled boolean not null default false);
create index neural_reports_about on neural_private.reports (about, at);
-- one row for each fight, named by both people. Nobody outside it can be hurt
create table neural_private.duels (
  a text primary key references neural_private.people on delete cascade, b text not null unique references neural_private.people on delete cascade, on_ boolean not null default false,
  hp_a smallint not null default 100, hp_b smallint not null default 100, hit_a timestamptz not null default '-infinity', hit_b timestamptz not null default '-infinity',
  guard_a timestamptz not null default '-infinity', guard_b timestamptz not null default '-infinity', at timestamptz not null default clock_timestamp(), check (a <> b));
-- words the owner does not want said, lower case. Empty until the owner fills it in the SQL editor
create table neural_private.words (word text primary key check (word = lower(word) and length(word) between 2 and 40));
-- the timetable and the places of projects/templates/neural-net/sim.js. tools/neural-net-network-test.mjs fails when the two differ
create table neural_private.relays (ord smallint not null, sector text not null, i smallint not null, x real not null, z real not null, primary key (ord, i));
insert into neural_private.relays values
  (0, 'market', 0, 2, -15),
  (0, 'market', 1, -4, 5),
  (0, 'market', 2, -2, -35),
  (0, 'market', 3, 1, 16),
  (0, 'market', 4, 4, -3),
  (1, 'hotel', 0, -9, -32.4),
  (1, 'hotel', 1, 12, -18.4),
  (1, 'hotel', 2, 12, -43.4),
  (1, 'hotel', 3, -10, -12.4),
  (1, 'hotel', 4, 12, -2.4),
  (2, 'roofs', 0, -6, 30),
  (2, 'roofs', 1, 6, 29),
  (2, 'roofs', 2, -6, 21),
  (2, 'roofs', 3, 6, 21),
  (2, 'roofs', 4, 3, 29),
  (3, 'arcade', 0, -9, -11),
  (3, 'arcade', 1, 9, -6),
  (3, 'arcade', 2, -2, -3),
  (3, 'arcade', 3, -9, 11),
  (3, 'arcade', 4, 9, 11),
  (4, 'over', 0, 44, 48),
  (4, 'over', 1, -9, -5),
  (4, 'over', 2, -37, 55),
  (4, 'over', 3, -36, 20),
  (4, 'over', 4, 21, 5),
  (5, 'club', 0, 11, -14),
  (5, 'club', 1, -11, -12),
  (5, 'club', 2, 2, -4),
  (5, 'club', 3, 10, 3),
  (5, 'club', 4, 11, 14),
  (6, 'railway', 0, 3, -8),
  (6, 'railway', 1, -7, -39),
  (6, 'railway', 2, -7, 10),
  (6, 'railway', 3, 7, -27),
  (6, 'railway', 4, -7, -21),
  (7, 'tvs', 0, 42, 43),
  (7, 'tvs', 1, -9, 3),
  (7, 'tvs', 2, -45, 41),
  (7, 'tvs', 3, 23, 14),
  (7, 'tvs', 4, -29, 20),
  (8, 'laundry', 0, -4, -7.4),
  (8, 'laundry', 1, 4, -3.4),
  (8, 'laundry', 2, -4, -1.4),
  (8, 'laundry', 3, 5, 7.6),
  (8, 'laundry', 4, -5, 7.6),
  (9, 'main', 0, -20, -10),
  (9, 'main', 1, 35, 3),
  (9, 'main', 2, 12, -21),
  (9, 'main', 3, 37, 36),
  (9, 'main', 4, -37, 35),
  (10, 'archive', 0, 3, -16),
  (10, 'archive', 1, -9, 2),
  (10, 'archive', 2, -8, -31),
  (10, 'archive', 3, 9, 3),
  (10, 'archive', 4, 8, -31),
  (11, 'exchange', 0, -20, -19),
  (11, 'exchange', 1, 26, -24),
  (11, 'exchange', 2, 4, -11),
  (11, 'exchange', 3, 26, 3),
  (11, 'exchange', 4, -26, 5);
create table neural_private.stops (i smallint primary key, sector text not null, x real not null, z real not null);
insert into neural_private.stops values
  (0, 'street', -6.4, 24),
  (1, 'market', 1, 16),
  (2, 'records', 2, 0.6),
  (3, 'laundry', 4, 2.6),
  (4, 'hotel', 6, -2.4),
  (5, 'cinema', 0, -3.4),
  (6, 'roofs', -6, 27),
  (7, 'tvs', -9, 3),
  (8, 'railway', 6, 17),
  (9, 'elm', 3, 12),
  (10, 'archive', 9, 3),
  (11, 'arcade', -7, 3),
  (12, 'exchange', 4, -11),
  (13, 'flood', 12, -3);
create table neural_private.prices (kind text primary key, coins smallint not null);
insert into neural_private.prices values ('candle', 4), ('boat', 4), ('flower', 5), ('lantern', 9), ('star', 14);
-- one row for each blackout somebody has worked on, and one for each person who did
create table neural_private.blackouts (e bigint primary key, done real[] not null default '{0,0,0,0,0}', over boolean not null default false);
create table neural_private.shifts (e bigint not null references neural_private.blackouts on delete cascade, who text not null references neural_private.people on delete cascade, work real not null default 0, paid boolean not null default false, primary key (e, who));
create index neural_shifts_who on neural_private.shifts (who);
-- what people leave behind. A kind and a place, never words
create table neural_private.traces (
  id bigint generated always as identity primary key, sector text not null, kind text not null references neural_private.prices, x real not null, y real not null, z real not null, who text not null references neural_private.people on delete cascade, at timestamptz not null default clock_timestamp());
create index neural_traces_sector on neural_private.traces (sector, at);
create index neural_traces_who on neural_private.traces (who);
create index neural_traces_kind on neural_private.traces (kind);
do $$ declare t text; begin foreach t in array array['people','events','blocks','reports','duels','words','relays','stops','prices','blackouts','shifts','traces'] loop
  execute format('alter table neural_private.%I enable row level security', t); execute format('revoke all on neural_private.%I from public, anon, authenticated', t); end loop; end $$;

create function neural_private.clean(s text, n int) returns text language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(normalize(coalesce(s, ''), nfc), '[[:cntrl:]\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]', ' ', 'g'), '(https?://|www\.)\S+', '[link]', 'gi'), '\+?\d[\d ().-]{7,}\d', '[number]', 'g'), '\s+', ' ', 'g')), n) $$;
create function neural_private.num(v jsonb, lo double precision, hi double precision) returns real language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'number' then greatest(lo, least(hi, (v #>> '{}')::numeric::double precision))::real else 0::real end $$;
create function neural_private.may_enter(who text, party_ text, place text) returns boolean language sql stable set search_path = '' as $$
  select place !~ '^home:' or substr(place, 6) = who or exists (select 1 from neural_private.people h where h.id = substr(place, 6)
    and (h.home_open or (h.party is not null and h.party = party_)) and not exists (select 1 from neural_private.blocks k where k.by = h.id and k.about = who)) $$;
create function neural_private.finish(duel text, winner text, how text) returns void language plpgsql set search_path = '' as $$
declare d neural_private.duels%rowtype; begin
  delete from neural_private.duels where a = duel returning * into d; if not found then return; end if;
  insert into neural_private.events (sector, by, body) select p.sector, d.a, jsonb_build_object('k', 'duel', 'op', 'over', 'a', d.a, 'b', d.b, 'win', winner, 'how', how) from neural_private.people p where p.id = d.a;
  insert into neural_private.events (sector, by, body) select p.sector, d.a, jsonb_build_object('k', 'duel', 'op', 'over', 'a', d.a, 'b', d.b, 'win', winner, 'how', how) from neural_private.people p where p.id = d.b and p.sector is distinct from (select sector from neural_private.people where id = d.a);
end $$;

create function neural_private.beat(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  now_ timestamptz := clock_timestamp(); me neural_private.people%rowtype; q neural_private.people%rowtype; d neural_private.duels%rowtype;
  sec bytea; me_id text; key_ text := p ->> 'key'; tab_ text := left(coalesce(p ->> 'tab', ''), 40); place text; dt real; e jsonb; op text; t text; other text; n int := 0; dmg int; since bigint; top bigint;
  notes jsonb := '[]'; pays jsonb := '[]'; peers jsonb; roster jsonb; evs jsonb; looks jsonb; home_ jsonb; mark text; locked boolean := false; fresh boolean := false; step real; hidden text[]; sec_ double precision := extract(epoch from now_); e_ bigint; ord_ int; b_ bigint; nst int; bo neural_private.blackouts%rowtype; gain real; sim jsonb; tmark text; tr_ jsonb; i_ int; x_ real; y_ real; z_ real;
begin
  if p ->> 'peek' is not null and p ->> 'key' is null then return jsonb_build_object('inside', (select count(*) from neural_private.people where seen > now_ - interval '20 seconds')); end if;
  if p is null or jsonb_typeof(p) <> 'object' or pg_column_size(p) > 40000 or key_ is null or key_ !~ '^[A-Za-z0-9_-]{16,64}$' then raise exception 'Bad call' using errcode = '22023'; end if;
  sec := sha256(convert_to('neural-net/1:' || key_, 'UTF8')); me_id := substr(encode(sec, 'hex'), 1, 12);
  select * into me from neural_private.people where secret = sec for update;
  if not found then
    if p ->> 'bye' is not null then return jsonb_build_object('gone', true); end if;
    if (select count(*) from neural_private.people where seen > now_ - interval '20 seconds') >= 200 or (select count(*) from neural_private.people) >= 50000 then return jsonb_build_object('full', true); end if;
    insert into neural_private.people (id, secret, tab, name, avatar, tint) values (me_id, sec, tab_, 'Visitor', 'casual', '#c8342c') returning * into me; fresh := true;
  elsif me.seen < now_ - interval '20 seconds' then fresh := true;
  elsif me.tab <> tab_ then return jsonb_build_object('twin', true); end if;   -- already inside from another tab
  -- a leaky bucket, so a page that calls too often is told to wait instead of being served
  dt := greatest(0, extract(epoch from now_ - me.seen)); me.calls := least(12, me.calls + dt * 8) - 1; if me.calls < 0 then return jsonb_build_object('wait', 1000); end if; me.talk := least(4, me.talk + dt * 0.5);
  if p ->> 'forget' is not null then delete from neural_private.people where id = me.id; delete from neural_private.events where by = me.id or too = me.id; return jsonb_build_object('gone', true); end if;
  if p ->> 'bye' is not null then for d in select * from neural_private.duels where a = me.id or b = me.id loop perform neural_private.finish(d.a, case when d.on_ then case when d.a = me.id then d.b else d.a end end, 'left'); end loop; update neural_private.people set seen = now_ - interval '1 hour', party = null where id = me.id; return jsonb_build_object('gone', true); end if;
  -- who
  t := neural_private.clean(p ->> 'name', 20); if t <> '' then me.name := t; elsif me.name = 'Visitor' then me.name := 'Visitor ' || upper(substr(me.id, 1, 3)); end if;
  if exists (select 1 from neural_private.words w where position(w.word in lower(me.name)) > 0) then me.name := 'Visitor ' || upper(substr(me.id, 1, 3)); end if;
  if p ->> 'avatar' ~ '^[a-z0-9_-]{1,40}$' then me.avatar := p ->> 'avatar'; end if; if p ->> 'tint' ~ '^#[0-9a-f]{6}$' then me.tint := p ->> 'tint'; end if;
  if jsonb_typeof(p -> 'look') = 'object' and pg_column_size(p -> 'look') <= 12000 then me.look := p -> 'look'; elsif jsonb_typeof(p -> 'look') = 'null' then me.look := null; end if;
  if jsonb_typeof(p -> 'open') = 'boolean' then me.home_open := (p ->> 'open')::boolean; end if;
  if jsonb_typeof(p -> 'home') = 'object' and jsonb_typeof(p -> 'home' -> 'things') = 'array' and jsonb_array_length(p -> 'home' -> 'things') <= 120 and pg_column_size(p -> 'home') <= 24000 then me.home := jsonb_build_object('things', p -> 'home' -> 'things'); end if;
  -- where: a new place is taken as given if it may be entered; inside one, nobody outruns the budget
  place := p ->> 's'; if place is null or place like 'private:%' or place !~ '^[a-z0-9~: ''_-]{1,60}$' then place := me.sector; end if;
  x_ := neural_private.num(p -> 'x', -400, 400); y_ := neural_private.num(p -> 'y', -20, 140); z_ := neural_private.num(p -> 'z', -400, 400);
  if not neural_private.may_enter(me.id, me.party, place) then locked := true; place := 'street'; x_ := 0; y_ := 0; z_ := 27; end if;
  if place = me.sector and not fresh then step := sqrt((x_ - me.x) ^ 2 + (z_ - me.z) ^ 2); if step > 6 + 14 * least(dt, 6) and exists (select 1 from neural_private.duels where on_ and (a = me.id or b = me.id)) then x_ := me.x; z_ := me.z; end if; end if;
  me.sector := place; me.x := x_; me.y := y_; me.z := z_; me.yaw := neural_private.num(p -> 'yaw', -7, 7); me.v := neural_private.num(p -> 'v', 0, 14); me.bits := neural_private.num(p -> 'bits', 0, 31)::smallint; me.tab := tab_; me.seen := now_;
  update neural_private.people set tab = me.tab, name = me.name, avatar = me.avatar, tint = me.tint, look = me.look, sector = me.sector, x = me.x, y = me.y, z = me.z, yaw = me.yaw, v = me.v, bits = me.bits, home_open = me.home_open, home = me.home, seen = me.seen, calls = me.calls, talk = me.talk where id = me.id;
  -- what they did
  if jsonb_typeof(p -> 'out') = 'array' then for e in select value from jsonb_array_elements(p -> 'out') limit 6 loop
    n := n + 1; op := e ->> 'k'; other := e ->> 'id'; q := null;
    if other ~ '^[0-9a-f]{12}$' and other <> me.id then select * into q from neural_private.people where id = other; end if;
    if op = 'say' then t := neural_private.clean(e ->> 'text', 140);
      if t = '' then continue; elsif me.muted_until > now_ then notes := notes || to_jsonb('Several people reported what you said, so nobody hears you until ' || to_char(me.muted_until at time zone 'utc', 'DD Mon HH24:MI') || ' UTC.'); continue;
      elsif exists (select 1 from neural_private.words w where position(w.word in lower(t)) > 0) then notes := notes || to_jsonb('That was not sent. It has a word in it that is not allowed here.'::text); continue; elsif me.talk < 1 then notes := notes || to_jsonb('Slow down a little.'::text); continue; end if;
      me.talk := me.talk - 1; insert into neural_private.events (sector, by, body) values (me.sector, me.id, jsonb_build_object('k', 'say', 'id', me.id, 'text', t));
    elsif op = 'emote' and e ->> 'e' ~ '^[a-z]{2,12}$' then insert into neural_private.events (sector, by, body) values (me.sector, me.id, jsonb_build_object('k', 'emote', 'id', me.id, 'e', e ->> 'e'));
    elsif op = 'block' and q.id is not null then insert into neural_private.blocks values (me.id, q.id) on conflict do nothing; delete from neural_private.duels where (a = me.id and b = q.id) or (a = q.id and b = me.id); if me.party is not null and me.party = q.party then me.party := null; end if;
    elsif op = 'unblock' and other is not null then delete from neural_private.blocks where by = me.id and about = other;
    elsif op = 'report' and q.id is not null then
      if not exists (select 1 from neural_private.reports where by = me.id and about = q.id and at > now_ - interval '1 day') then
        insert into neural_private.reports (by, about, name, why, said) values (me.id, q.id, q.name, neural_private.clean(e ->> 'why', 80), (select coalesce(jsonb_agg(s.t), '[]') from (select body ->> 'text' t from neural_private.events where by = q.id and body ->> 'k' = 'say' order by n desc limit 5) s));
        if (select count(distinct r.by) from neural_private.reports r join neural_private.people w on w.id = r.by where r.about = q.id and not r.settled and r.at > now_ - interval '1 day' and w.made < now_ - interval '10 minutes') >= 3 then update neural_private.people set muted_until = now_ + interval '1 day' where id = q.id; end if; end if;
      insert into neural_private.blocks values (me.id, q.id) on conflict do nothing; notes := notes || to_jsonb('Reported, with the last things ' || q.name || ' said. Neither of you sees the other any more.');
    elsif op in ('ask', 'yes', 'fight', 'accept', 'invite') then
      if q.id is null or q.seen < now_ - interval '20 seconds' or exists (select 1 from neural_private.blocks where (by = me.id and about = q.id) or (by = q.id and about = me.id)) then notes := notes || to_jsonb('They are not here any more.'::text); continue; end if;
      if op in ('ask', 'invite') then
        if me.talk < 1 then notes := notes || to_jsonb('Slow down a little.'::text); continue; end if; me.talk := me.talk - 1;
        if op = 'invite' and not me.home_open and (me.party is null or q.party is distinct from me.party) then notes := notes || to_jsonb('Ask them to travel together, or explicitly open your own home.'::text); continue; end if;
        insert into neural_private.events (too, by, body) values (q.id, me.id, jsonb_build_object('k', op, 'id', me.id, 'name', me.name)); notes := notes || to_jsonb('Asked ' || q.name || case op when 'ask' then ' to travel together.' else ' to your rooms.' end);
      elsif op = 'yes' then
        if not exists (select 1 from neural_private.events where too = me.id and by = q.id and body ->> 'k' = 'ask' and at > now_ - interval '60 seconds') then notes := notes || to_jsonb('That invitation has expired.'::text); continue; end if;
        if q.party is null then q.party := 'p' || substr(md5(q.id || now_::text), 1, 10); update neural_private.people set party = q.party where id = q.id; end if;
        if (select count(*) from neural_private.people where party = q.party and seen > now_ - interval '20 seconds') >= 8 then notes := notes || to_jsonb('That party is full.'::text); continue; end if;
        me.party := q.party; notes := notes || to_jsonb('You travel together now. Any link takes you both.'::text); insert into neural_private.events (too, by, body) values (q.id, me.id, jsonb_build_object('k', 'note', 'text', me.name || ' is travelling with you.'));
      elsif op = 'fight' then
        if q.sector <> me.sector then notes := notes || to_jsonb('Stand in the same place first.'::text); continue; end if; if me.talk < 1 then notes := notes || to_jsonb('Slow down a little.'::text); continue; end if; me.talk := me.talk - 1;
        delete from neural_private.duels where not on_ and at < now_ - interval '30 seconds';
        if exists (select 1 from neural_private.duels where a in (me.id, q.id) or b in (me.id, q.id)) then notes := notes || to_jsonb('One of you is already in a fight.'::text); continue; end if;
        insert into neural_private.duels (a, b) values (me.id, q.id); insert into neural_private.events (too, by, body) values (q.id, me.id, jsonb_build_object('k', 'duel', 'op', 'ask', 'id', me.id, 'name', me.name)); notes := notes || to_jsonb('Asked ' || q.name || ' for a fight. Nothing happens unless they agree.');
      else
        update neural_private.duels set on_ = true, at = now_, hit_a = now_ + interval '2 seconds', hit_b = now_ + interval '2 seconds' where a = q.id and b = me.id and not on_ and at > now_ - interval '30 seconds' returning * into d;
        if not found then notes := notes || to_jsonb('That invitation has expired.'::text); continue; end if; insert into neural_private.events (sector, by, body) values (me.sector, me.id, jsonb_build_object('k', 'duel', 'op', 'start', 'a', d.a, 'b', d.b, 'an', q.name, 'bn', me.name));
      end if;
    elsif op = 'hold' and e ->> 'i' ~ '^[0-4]$' then
      i_ := (e ->> 'i')::int; e_ := floor(sec_ / 600); ord_ := (e_ * 5 + 2) % (select count(distinct ord) from neural_private.relays);
      if sec_ - e_ * 600 < 60 or not exists (select 1 from neural_private.relays r where r.ord = ord_ and r.i = i_ and r.sector = me.sector and (r.x - me.x) ^ 2 + (r.z - me.z) ^ 2 <= 7.84) then continue; end if;
      insert into neural_private.blackouts (e) values (e_) on conflict do nothing; select * into bo from neural_private.blackouts where e = e_ for update; if bo.over or bo.done[i_ + 1] >= 8 then continue; end if;
      gain := least(1, greatest(0, extract(epoch from now_ - greatest(me.held, now_ - interval '10 seconds')))); if me.held = '-infinity' then gain := 0.5; end if; me.held := now_; bo.done[i_ + 1] := least(8, bo.done[i_ + 1] + gain);
      insert into neural_private.shifts values (e_, me.id, gain) on conflict (e, who) do update set work = neural_private.shifts.work + excluded.work;
      bo.over := bo.done[1] >= 8 and bo.done[2] >= 8 and bo.done[3] >= 8 and bo.done[4] >= 8 and bo.done[5] >= 8; update neural_private.blackouts set done = bo.done, over = bo.over where e = e_;
      if bo.over then
        insert into neural_private.events (sector, by, body) values ('*', me.id, jsonb_build_object('k', 'lit', 'place', me.sector, 'by', (select jsonb_agg(w.name) from (select w.name from neural_private.shifts h join neural_private.people w on w.id = h.who where h.e = e_ order by h.work desc limit 6) w)));
      end if;
    elsif op = 'job' then
      b_ := floor(sec_ / 300); nst := (select count(*) from neural_private.stops); t := e ->> 'op';
      if t = 'drop' then me.job := null;
      elsif t = 'take' and e ->> 'n' ~ '^[0-2]$' then
        if me.job is not null then notes := notes || to_jsonb('Finish the parcel you have, or give it up first.'::text); continue; end if; i_ := (e ->> 'n')::int; ord_ := (b_ * 3 + i_ * 5) % nst;
        me.job := jsonb_build_object('from', ord_, 'to', (ord_ + 1 + (b_ * 7 + i_ * 4) % (nst - 1)) % nst, 'pay', 10 + ((b_ + i_) % 4) * 4, 'got', 0);
      elsif t = 'touch' and me.job is not null then
        if not exists (select 1 from neural_private.stops w where w.i = (me.job ->> case when (me.job ->> 'got')::numeric > 0 then 'to' else 'from' end)::int and w.sector = me.sector and (w.x - me.x) ^ 2 + (w.z - me.z) ^ 2 <= 11.56) then continue; end if;
        if (me.job ->> 'got')::numeric = 0 then me.job := me.job || jsonb_build_object('got', round(sec_::numeric, 2)); elsif sec_ - (me.job ->> 'got')::numeric >= 10 then me.coins := me.coins + (me.job ->> 'pay')::int; me.rep := me.rep + 1; pays := pays || jsonb_build_object('k', 'pay', 'n', (me.job ->> 'pay')::int, 'why', 'Parcel delivered'); me.job := null; end if;
      end if;
    elsif op = 'trace' and exists (select 1 from neural_private.prices where kind = e ->> 'kind') then
      i_ := (select w.coins from neural_private.prices w where w.kind = e ->> 'kind');
      if me.sector ~ '^home:' then notes := notes || to_jsonb('Your rooms have their own things. Leave this somewhere other people walk.'::text); continue; elsif me.left_ > now_ - interval '5 seconds' then notes := notes || to_jsonb('Give the last one a moment.'::text); continue; elsif me.coins < i_ then notes := notes || to_jsonb('That is ' || i_ || ' coins. Carry a parcel or mend a relay first.'); continue;
      elsif (select count(*) from neural_private.traces where sector = me.sector and at > now_ - interval '3 days') >= 60 then notes := notes || to_jsonb('There is no room left here. Try another place.'::text); continue; end if;
      me.left_ := now_; me.coins := me.coins - i_; insert into neural_private.traces (sector, kind, x, y, z, who) values (me.sector, e ->> 'kind', me.x, me.y, me.z, me.id);
    elsif op = 'leave' then me.party := null;
    elsif op in ('no', 'quit') then for d in select * from neural_private.duels where a = me.id or b = me.id loop perform neural_private.finish(d.a, case when d.on_ then case when d.a = me.id then d.b else d.a end end, case when d.on_ then 'left' else 'no' end); end loop;
    elsif op = 'guard' then update neural_private.duels set guard_a = case when a = me.id then now_ else guard_a end, guard_b = case when b = me.id then now_ else guard_b end where on_ and (a = me.id or b = me.id);
    elsif op = 'hit' then
      select * into d from neural_private.duels where on_ and (a = me.id or b = me.id) for update; if not found then continue; end if;
      if (case when d.a = me.id then d.hit_a else d.hit_b end) > now_ - interval '450 milliseconds' then continue; end if;
      select * into q from neural_private.people where id = case when d.a = me.id then d.b else d.a end; dmg := 0;
      if q.sector = me.sector and (q.x - me.x) ^ 2 + (q.z - me.z) ^ 2 < 6.8 and abs(q.y - me.y) < 2 then dmg := case when (case when d.a = me.id then d.guard_b else d.guard_a end) > now_ - interval '700 milliseconds' then 3 else 11 end; end if;
      update neural_private.duels set hit_a = case when a = me.id then now_ else hit_a end, hit_b = case when b = me.id then now_ else hit_b end, hp_a = case when b = me.id then greatest(0, hp_a - dmg) else hp_a end, hp_b = case when a = me.id then greatest(0, hp_b - dmg) else hp_b end where a = d.a returning * into d;
      insert into neural_private.events (sector, by, body) values (me.sector, me.id, jsonb_build_object('k', 'duel', 'op', 'hit', 'by', me.id, 'on', q.id, 'dmg', dmg, 'a', d.a, 'b', d.b, 'ha', d.hp_a, 'hb', d.hp_b)); if d.hp_a = 0 or d.hp_b = 0 then perform neural_private.finish(d.a, me.id, 'down'); end if;
    end if; end loop;
    update neural_private.people set party = me.party, talk = me.talk, home_open = me.home_open, coins = me.coins, rep = me.rep, job = me.job, held = me.held, left_ = me.left_ where id = me.id;
  end if;
  -- everybody collects their own pay for a blackout, so nobody's call ever waits for somebody else's row
  for i_ in update neural_private.shifts h set paid = true from neural_private.blackouts w where h.who = me.id and not h.paid and w.e = h.e and w.over returning 15 + least(25, floor(h.work)::int) loop
    me.coins := me.coins + i_; me.rep := me.rep + 1; pays := pays || jsonb_build_object('k', 'pay', 'n', i_, 'why', 'The lights are back'); update neural_private.people set coins = me.coins, rep = me.rep where id = me.id; end loop;
  -- a fight ends by itself when somebody walks out of the place, goes quiet, or it has gone on for three minutes
  for d in select w.* from neural_private.duels w join neural_private.people a_ on a_.id = w.a join neural_private.people b_ on b_.id = w.b where (w.a = me.id or w.b = me.id) and w.on_ and (a_.sector <> b_.sector or least(a_.seen, b_.seen) < now_ - interval '10 seconds' or w.at < now_ - interval '3 minutes') loop
    perform neural_private.finish(d.a, case when d.at < now_ - interval '3 minutes' then case when d.hp_a > d.hp_b then d.a when d.hp_b > d.hp_a then d.b end else (select a.id from neural_private.people a where a.id in (d.a, d.b) and a.seen > now_ - interval '10 seconds' order by a.id = me.id desc limit 1) end, case when d.at < now_ - interval '3 minutes' then 'time' else 'left' end); end loop;
  if random() < 0.01 then delete from neural_private.events where at < now_ - interval '10 minutes'; delete from neural_private.people where seen < now_ - interval '90 days'; delete from neural_private.traces where at < now_ - interval '3 days'; delete from neural_private.blackouts where e < floor(sec_ / 600) - 200; end if;
  -- what they see: only people in the same place, never somebody who blocked them or whom they blocked
  select coalesce(max(n), 0) into top from neural_private.events; since := case when fresh or jsonb_typeof(p -> 'since') is distinct from 'number' then top else (p ->> 'since')::numeric::bigint end;
  select coalesce(array_agg(i), '{}') into hidden from (select about i from neural_private.blocks where by = me.id union select by from neural_private.blocks where about = me.id) k;
  select coalesce(jsonb_agg(jsonb_build_array(o.id, round(o.x::numeric, 2), round(o.y::numeric, 2), round(o.z::numeric, 2), round(o.yaw::numeric, 2), round(o.v::numeric, 1), o.bits, round(extract(epoch from now_ - o.seen)::numeric, 2))), '[]') into peers
    from (select * from neural_private.people where sector = me.sector and id <> me.id and seen > now_ - interval '12 seconds' and id <> all (hidden) order by (x - me.x) ^ 2 + (z - me.z) ^ 2 limit 24) o;
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'avatar', o.avatar, 'tint', o.tint, 'party', o.party, 'open', o.home_open, 'rep', o.rep, 'look', case when o.look is not null then substr(md5(o.look::text), 1, 8) end,
      'sector', case when o.sector = me.sector or o.party = me.party or o.sector !~ '^(home:|~)' then o.sector end) order by o.id), '[]') into roster
    from (select * from neural_private.people where id <> me.id and seen > now_ - interval '20 seconds' and id <> all (hidden) order by (sector = me.sector) desc, seen desc limit 80) o;
  mark := substr(md5(roster::text || coalesce(me.party, '')), 1, 10); if mark = p ->> 'mark' then roster := null; end if;
  select coalesce(jsonb_agg(v.body order by v.n), '[]') into evs from (select * from neural_private.events where n > since and at > now_ - interval '30 seconds' and by <> me.id and by <> all (hidden) and (too = me.id or (too is null and sector in (me.sector, '*'))) order by n limit 40) v;
  select evs || coalesce(jsonb_agg(v.body order by v.n), '[]') into evs from (select * from neural_private.events where n > since and at > now_ - interval '30 seconds' and by = me.id and too is null and body ->> 'k' in ('duel', 'lit') order by n limit 20) v;
  if jsonb_typeof(p -> 'want') = 'array' then select jsonb_object_agg(o.id, o.look) into looks from (select id, look from neural_private.people where id in (select value from jsonb_array_elements_text(p -> 'want') limit 6) and look is not null and avatar = 'mine' and sector = me.sector and id <> all (hidden) limit 6) o; end if;
  if me.sector ~ '^home:' and substr(me.sector, 6) <> me.id then select jsonb_build_object('id', h.id, 'owner', h.name, 'things', coalesce(h.home -> 'things', '[]'), 'mark', md5(coalesce(h.home, '{}')::text)) into home_ from neural_private.people h where h.id = substr(me.sector, 6); if home_ ->> 'mark' = p ->> 'homeMark' then home_ := null; end if; end if;
  -- the simulation: your own purse and parcel, this blackout, and what has been left here
  e_ := floor(sec_ / 600); select * into bo from neural_private.blackouts where e = e_;
  sim := jsonb_build_object('now', round(sec_::numeric, 2), 'coins', me.coins, 'rep', me.rep, 'e', e_, 'done', coalesce(to_jsonb(bo.done), '[0,0,0,0,0]'), 'over', coalesce(bo.over, false), 'kept', (select count(*) from neural_private.blackouts where over and e > e_ - 12)); if me.job is not null then sim := sim || jsonb_build_object('job', me.job); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'kind', v.kind, 'x', round(v.x::numeric, 2), 'y', round(v.y::numeric, 2), 'z', round(v.z::numeric, 2), 'by', v.name) order by v.id), '[]') into tr_ from (select w.*, o.name from neural_private.traces w join neural_private.people o on o.id = w.who where w.sector = me.sector and w.at > now_ - interval '3 days' and w.who <> all (hidden) order by w.id desc limit 60) v;
  tmark := substr(md5(tr_::text || me.sector), 1, 10); if tmark is distinct from p ->> 'traceMark' then sim := sim || jsonb_build_object('traces', tr_, 'traceMark', tmark); end if; evs := evs || pays;
  return jsonb_strip_nulls(jsonb_build_object('sim', sim, 'id', me.id, 'n', top, 'name', me.name, 'party', me.party, 'open', me.home_open, 'locked', case when locked then true end, 'peers', peers, 'roster', roster, 'mark', mark, 'ev', evs, 'notes', notes, 'looks', looks, 'home', home_));
end $$;

create function public.neural_beat(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select neural_private.beat(p) $$;
revoke all on all functions in schema neural_private from public, anon, authenticated;
revoke all on function public.neural_beat(jsonb) from public, anon, authenticated;
-- No browser grant until the closed-alpha gate is installed. On first
-- deployment this migration must not expose the old unrestricted RPC.
commit;
