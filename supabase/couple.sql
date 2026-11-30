-- Kingdom Reborn ⇄ Couple Quest link (same Supabase project as both apps).
-- A Kingdom sync row is linked to one Couple Quest couple. Kingdom reads a summary of that
-- couple's XP ledger with its private sync code; nothing is written back.

create table if not exists public.kr_cq_link (
  kr_id text primary key references public.kr_sync (id) on delete cascade,
  couple_id uuid not null references public.cq_couples (id) on delete cascade,
  linked_at timestamptz not null default now()
);
alter table public.kr_cq_link enable row level security; -- no policies: only the functions below use it
comment on table public.kr_cq_link is 'Kingdom Reborn: which Couple Quest couple feeds the Relationship progress';

-- What Kingdom reads: one row per Couple Quest entry (net XP, when it reached its current state, its title)
create or replace function public.kr_couple_feed(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with l as (
    select k.couple_id, k.linked_at from public.kr_cq_link k
    where length(p_code) >= 20 and k.kr_id = encode(extensions.digest(p_code, 'sha256'), 'hex')
  ), e as (
    select x.source_table t, x.source_id id, sum(x.amount)::int net, max(x.created_at) at,
           (array_agg(x.reason order by x.id desc))[1] title
    from public.cq_xp_events x join l on x.couple_id = l.couple_id
    group by x.source_table, x.source_id
  )
  select case when not exists (select 1 from l) then jsonb_build_object('linked', false)
    else jsonb_build_object('linked', true, 'linked_at', (select linked_at from l),
      'items', coalesce((select jsonb_agg(jsonb_build_object('t', t, 'id', id, 'net', net, 'at', at, 'title', title) order by at) from e where net > 0), '[]'::jsonb))
  end
$$;
revoke all on function public.kr_couple_feed(text) from public;
grant execute on function public.kr_couple_feed(text) to anon, authenticated;

-- Linking from Couple Quest (signed in): pass the Kingdom sync code to link it to your couple
create or replace function public.cq_link_kingdom(p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare cid uuid := public.cq_my_couple(); kid text;
begin
  if cid is null or length(p_code) < 20 then return false; end if;
  kid := encode(extensions.digest(p_code, 'sha256'), 'hex');
  if not exists (select 1 from public.kr_sync where id = kid) then return false; end if;
  insert into public.kr_cq_link (kr_id, couple_id) values (kid, cid)
  on conflict (kr_id) do update set couple_id = excluded.couple_id;
  return true;
end $$;
revoke all on function public.cq_link_kingdom(text) from public;
grant execute on function public.cq_link_kingdom(text) to authenticated;
