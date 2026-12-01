-- 잇다(EAT-DA) 공통 DB 스키마 (개발계획서 8장 기준)
-- Supabase > SQL Editor 에 통째로 붙여넣고 Run 하세요.

create type user_role as enum ('user', 'admin');
create type order_type as enum ('minimum', 'sharing', 'individual');
create type meal_pref as enum ('separate', 'together', 'flexible');
create type order_status as enum ('RECRUITING','CLOSED','ORDERING','PREPARING','READY','PICKED_UP','COMPLETED','CANCELLED','ISSUE');
create type payment_status as enum ('pending', 'demo_paid', 'refunded');
create type pickup_status as enum ('waiting', 'picked_up', 'issue');
create type issue_type as enum ('late', 'no_show', 'wrong_order', 'missing_item', 'other');
create type issue_status as enum ('received', 'reviewing', 'resolved');

-- 8.1 users ---------------------------------------------------------
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null,
  email text not null,
  student_verified boolean not null default false,
  role user_role not null default 'user',
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from public.users where id = auth.uid() and role = 'admin') $$;

-- 가입 시 users 행 자동 생성. 학교 이메일이면 재학생 인증 상태로 시작(시연용 규칙)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, nickname, email, student_verified)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'nickname', ''), split_part(new.email, '@', 1)),
    new.email,
    lower(new.email) like '%@hallym.ac.kr'
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- 시연용 인증 버튼이 호출하는 함수
create function public.demo_verify_me() returns void
language sql security definer set search_path = public as
$$ update public.users set student_verified = true where id = auth.uid() $$;
revoke all on function public.demo_verify_me() from public;
grant execute on function public.demo_verify_me() to authenticated;

alter table public.users enable row level security;
create policy "본인 또는 운영자만 조회" on public.users for select using (id = auth.uid() or public.is_admin());
create policy "본인만 수정" on public.users for update using (id = auth.uid()) with check (id = auth.uid());
-- 사용자는 닉네임만 직접 수정 가능 (role, 인증 여부는 변조 불가)
revoke update on public.users from authenticated, anon;
grant update (nickname) on public.users to authenticated;

-- 다른 사람에게 보여줘도 되는 정보만 (참여자 목록 등에서 사용)
create view public.public_profiles as select id, nickname, student_verified from public.users;
grant select on public.public_profiles to authenticated;

-- 8.2 group_orders --------------------------------------------------
create table public.group_orders (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.users(id),
  restaurant_name text not null,
  order_type order_type not null,
  pickup_zone text not null,
  pickup_at timestamptz not null,
  recruit_deadline timestamptz not null,
  current_members integer not null default 1,
  max_members integer not null,
  meal_preference meal_pref not null default 'flexible',
  status order_status not null default 'RECRUITING',
  created_at timestamptz not null default now()
);

-- 8.3 order_participants -------------------------------------------
create table public.order_participants (
  id uuid primary key default gen_random_uuid(),
  group_order_id uuid not null references public.group_orders(id) on delete cascade,
  user_id uuid not null references public.users(id),
  menu_name text not null,
  quantity integer not null default 1,
  food_price integer not null,
  delivery_share integer not null default 0,
  total_amount integer not null,
  payment_status payment_status not null default 'pending',
  pickup_status pickup_status not null default 'waiting',
  meal_preference meal_pref not null default 'flexible'
);

-- 8.4 issue_reports -------------------------------------------------
create table public.issue_reports (
  id uuid primary key default gen_random_uuid(),
  group_order_id uuid references public.group_orders(id) on delete cascade,
  reporter_id uuid not null references public.users(id),
  issue_type issue_type not null,
  description text,
  status issue_status not null default 'received',
  resolution_note text,
  created_at timestamptz not null default now()
);

alter table public.group_orders enable row level security;
alter table public.order_participants enable row level security;
alter table public.issue_reports enable row level security;

-- 아래 정책은 기본값입니다. 팟/주문/신고 담당 팀원이 필요에 맞게 조정하세요.
create policy "로그인 사용자 조회" on public.group_orders for select to authenticated using (true);
create policy "본인 이름으로 생성" on public.group_orders for insert to authenticated with check (creator_id = auth.uid());
create policy "모집자·운영자 수정" on public.group_orders for update to authenticated using (creator_id = auth.uid() or public.is_admin());

create policy "로그인 사용자 조회" on public.order_participants for select to authenticated using (true);
create policy "본인 참여 등록" on public.order_participants for insert to authenticated with check (user_id = auth.uid());
create policy "본인·운영자 수정" on public.order_participants for update to authenticated using (user_id = auth.uid() or public.is_admin());

create policy "본인·운영자 조회" on public.issue_reports for select to authenticated using (reporter_id = auth.uid() or public.is_admin());
create policy "본인 신고 접수" on public.issue_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "운영자 처리" on public.issue_reports for update to authenticated using (public.is_admin());
