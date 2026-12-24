-- Mầm Xu — Cloud Sync Schema (Supabase Postgres + Realtime)
-- Hướng dẫn: Mở Supabase Dashboard → SQL Editor → New query → Dán toàn bộ file này → Run.

create table if not exists public.mam_xu_families (
  code text primary key,
  state jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- Bật Row Level Security (RLS)
alter table public.mam_xu_families enable row level security;

-- Cho phép ứng dụng đọc / tạo / cập nhật bản ghi gia đình theo Mã gia đình (code)
-- (Lưu ý: Mã gia đình đóng vai trò như mã phòng dùng chung giữa các máy trong nhà)
drop policy if exists "mam_xu_families_select" on public.mam_xu_families;
create policy "mam_xu_families_select"
  on public.mam_xu_families
  for select
  to anon, authenticated
  using (true);

drop policy if exists "mam_xu_families_insert" on public.mam_xu_families;
create policy "mam_xu_families_insert"
  on public.mam_xu_families
  for insert
  to anon, authenticated
  with check (char_length(code) >= 4 and char_length(code) <= 32);

drop policy if exists "mam_xu_families_update" on public.mam_xu_families;
create policy "mam_xu_families_update"
  on public.mam_xu_families
  for update
  to anon, authenticated
  using (true)
  with check (char_length(code) >= 4 and char_length(code) <= 32);

-- Bật Realtime để điện thoại và laptop tự cập nhật ngay lập tức khi bên kia bấm Duyệt hoặc Sửa việc
alter table public.mam_xu_families replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'mam_xu_families'
  ) then
    alter publication supabase_realtime add table public.mam_xu_families;
  end if;
end $$;
