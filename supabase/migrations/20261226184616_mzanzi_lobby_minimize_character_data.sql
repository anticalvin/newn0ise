begin;
-- The current lobby has no reason to receive local appearance data or images.
create or replace function mzanzi_private.clean_character(p_character jsonb) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare k text;
begin
  if p_character is null or jsonb_typeof(p_character) <> 'object' or octet_length(p_character::text)>4096 then
    raise exception 'Character selection is invalid or too large' using errcode='22023';
  end if;
  k := p_character->>'kind';
  if k is null or k not in ('sienna','male','custom') or p_character<>jsonb_build_object('kind',k) then
    raise exception 'Choose a valid character selection' using errcode='22023';
  end if;
  return jsonb_build_object('kind',k);
end $$;
revoke all on function mzanzi_private.clean_character(jsonb) from public,anon,authenticated;
commit;
