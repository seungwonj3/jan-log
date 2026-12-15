-- 잔로그: 링크를 가진 사람끼리 함께 채우는 술 도감 (2026-12-15)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 합니다.
--
-- 원칙
--  * 로그인 없음. 공유 링크에 들어 있는 "입장 코드"가 있어야 읽고 쓸 수 있습니다.
--    코드는 이 파일과 저장소에 절대 넣지 않습니다(저장소가 공개라서). 서버에는 코드의 지문(sha256)만 둡니다.
--  * 사이트는 표를 직접 못 건드리고, 아래 두 함수로만 읽기(jl_entries)·추가(jl_add)를 합니다.
--    두 함수가 먼저 코드를 확인합니다. 고치기·지우기 함수는 없습니다 = 사이트에서는 아무도 못 고치고 못 지움.
--    지울 글은 주인이 대시보드 Table Editor 에서 지웁니다.
--  * 닉네임·날짜·마신 곳은 저장하지 않습니다.
--
-- 입장 코드 바꾸기(예전 링크를 모두 막고 싶을 때): 아래 한 줄의 '새코드'만 바꿔서 실행하고, 새 링크를 다시 나눠 줍니다.
--   update private.access set code_hash = encode(extensions.digest('새코드', 'sha256'), 'hex') where id = 1;

-- 로그인용으로 만들었던 표 정리 (2026-12-14 계획, 쓰지 않게 됨)
drop table if exists public.notes cascade;
drop table if exists public.profiles cascade;
drop function if exists public.is_admin() cascade;
drop table if exists public.admins cascade;

-- 입장 코드 지문 (브라우저에서는 보이지도 않는 칸)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.access (
  id int primary key default 1 check (id = 1),
  code_hash text not null
);
-- 처음 한 번: '여기에_입장코드' 를 실제 코드로 바꿔 실행 (코드는 저장소에 남기지 말 것)
insert into private.access (code_hash) values (encode(extensions.digest('여기에_입장코드', 'sha256'), 'hex'))
  on conflict (id) do update set code_hash = excluded.code_hash;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),          -- 술 이름 (같은 술끼리 묶는 기준)
  drink_id text check (drink_id ~ '^[a-z0-9-]{1,60}$'),                  -- 도감 술 id (있으면)
  origin text not null check (origin ~ '^[0-9]{3}$'),                    -- 술을 만든 나라 (ISO 숫자 코드), 지도 색칠 기준
  rating numeric(2,1) check (rating between 0.5 and 5 and rating * 2 = floor(rating * 2)),
  tags text[] not null default '{}' check (cardinality(tags) <= 12 and char_length(array_to_string(tags, ',')) <= 200),
  memo text check (char_length(memo) <= 300),                            -- 한 줄 평
  created_at timestamptz not null default now()
);
create index if not exists entries_created_idx on public.entries (created_at desc);
-- 규칙(policy)을 하나도 만들지 않음 = 브라우저 키로는 표를 직접 읽고 쓸 수 없음
alter table public.entries enable row level security;
revoke all on public.entries from anon, authenticated;

create or replace function private.key_ok(k text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.access
                 where code_hash = encode(extensions.digest(coalesce(k, ''), 'sha256'), 'hex'))
$$;
revoke all on function private.key_ok(text) from public, anon, authenticated;

-- 읽기: 코드가 맞으면 모든 글 (최신순, 최대 5000개)
create or replace function public.jl_entries(k text) returns setof public.entries
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.key_ok(k) then raise exception 'bad_key' using errcode = 'JL403'; end if;
  return query select * from public.entries order by created_at desc limit 5000;
end $$;

-- 추가: 코드 확인 + 장난 방지
--  * 전체 1분에 20개까지
--  * 하루 안에 똑같은 글(같은 술, 같은 별점, 같은 한 줄 평)은 한 번만
--  * 올린 시각은 서버 시계로
create or replace function public.jl_add(k text, p_name text, p_drink_id text, p_origin text,
                                         p_rating numeric, p_tags text[], p_memo text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare nid uuid;
begin
  if not private.key_ok(k) then raise exception 'bad_key' using errcode = 'JL403'; end if;
  if (select count(*) from public.entries where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_many' using errcode = 'JL429';
  end if;
  if exists (select 1 from public.entries e where lower(e.name) = lower(trim(p_name))
             and coalesce(e.memo, '') = coalesce(nullif(trim(p_memo), ''), '') and e.rating is not distinct from p_rating
             and e.created_at > now() - interval '1 day') then
    raise exception 'duplicate' using errcode = 'JL409';
  end if;
  insert into public.entries (name, drink_id, origin, rating, tags, memo)
  values (trim(p_name), nullif(p_drink_id, ''), p_origin, p_rating, coalesce(p_tags, '{}'), nullif(trim(p_memo), ''))
  returning id into nid;
  return nid;
end $$;

revoke all on function public.jl_entries(text) from public;
revoke all on function public.jl_add(text, text, text, text, numeric, text[], text) from public;
grant execute on function public.jl_entries(text) to anon, authenticated;
grant execute on function public.jl_add(text, text, text, text, numeric, text[], text) to anon, authenticated;
