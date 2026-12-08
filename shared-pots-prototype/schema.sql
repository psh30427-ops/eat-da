begin;

create table public.pots (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id),
  title text not null check (char_length(title) between 1 and 100),
  pickup_zone text not null constraint pots_registered_pickup_zone check (pickup_zone in (
    '사회 경영관 앞', 'CLC 앞', '학생회관', '일송기념도서관', '기숙사 1관', '기숙사 2관'
  )),
  closes_at timestamptz not null,
  capacity integer not null check (capacity between 2 and 8),
  member_count integer not null default 1 check (member_count between 1 and capacity)
);

create table public.pot_members (
  pot_id uuid not null references public.pots(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  primary key (pot_id, user_id)
);

alter table public.pots enable row level security;
alter table public.pot_members enable row level security;
revoke all on public.pots, public.pot_members from public, anon, authenticated;

create function public.create_pot(
  p_title text, p_pickup_zone text, p_closes_at timestamptz, p_capacity integer
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  new_id uuid;
begin
  if viewer is null then raise exception '로그인이 필요합니다.'; end if;
  if p_closes_at is null or not isfinite(p_closes_at) or p_closes_at <= clock_timestamp() then
    raise exception '모집 마감은 현재보다 이후여야 합니다.';
  end if;
  if p_pickup_zone is null then raise exception '픽업존을 선택해 주세요.'; end if;
  insert into public.pots (host_id, title, pickup_zone, closes_at, capacity)
  values (viewer, btrim(p_title), btrim(p_pickup_zone), p_closes_at, p_capacity)
  returning id into new_id;
  insert into public.pot_members (pot_id, user_id) values (new_id, viewer);
  return new_id;
end;
$$;

create function public.list_pots()
returns table (
  id uuid, title text, pickup_zone text, closes_at timestamptz,
  capacity integer, member_count integer, joined boolean, is_host boolean
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.title, p.pickup_zone, p.closes_at, p.capacity, p.member_count,
    exists (select 1 from public.pot_members m where m.pot_id = p.id and m.user_id = auth.uid()),
    p.host_id = auth.uid()
  from public.pots p
  where auth.uid() is not null
  order by p.closes_at, p.id;
$$;

create function public.join_pot(p_pot_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  pot public.pots;
begin
  if viewer is null then raise exception '로그인이 필요합니다.'; end if;
  select * into pot from public.pots where id = p_pot_id for update;
  if not found then raise exception '팟을 찾을 수 없습니다.'; end if;
  if pot.closes_at <= clock_timestamp() then raise exception '모집이 마감됐습니다.'; end if;
  if exists (select 1 from public.pot_members where pot_id = pot.id and user_id = viewer) then
    raise exception '이미 참여한 팟입니다.';
  end if;
  if pot.member_count >= pot.capacity then raise exception '정원이 찼습니다.'; end if;
  insert into public.pot_members (pot_id, user_id) values (pot.id, viewer);
  update public.pots set member_count = member_count + 1 where id = pot.id;
end;
$$;

create function public.leave_pot(p_pot_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  pot public.pots;
begin
  if viewer is null then raise exception '로그인이 필요합니다.'; end if;
  select * into pot from public.pots where id = p_pot_id for update;
  if not found then raise exception '팟을 찾을 수 없습니다.'; end if;
  if pot.host_id = viewer then raise exception '팟장은 참여를 취소할 수 없습니다.'; end if;
  if pot.closes_at <= clock_timestamp() then raise exception '모집이 마감됐습니다.'; end if;
  delete from public.pot_members where pot_id = pot.id and user_id = viewer;
  if not found then raise exception '참여 중인 팟이 아닙니다.'; end if;
  update public.pots set member_count = member_count - 1 where id = pot.id;
end;
$$;

revoke execute on function public.create_pot(text,text,timestamptz,integer),
  public.list_pots(), public.join_pot(uuid), public.leave_pot(uuid) from public, anon, authenticated;
grant execute on function public.create_pot(text,text,timestamptz,integer),
  public.list_pots(), public.join_pot(uuid), public.leave_pot(uuid) to authenticated;

commit;
