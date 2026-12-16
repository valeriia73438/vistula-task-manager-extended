-- Separate demonstration tables. The basic assignment's public.tasks is unchanged.
begin;
create table if not exists public.extended_categories (
  id bigint generated always as identity primary key,
  name text not null unique check (name = btrim(name) and char_length(name) between 1 and 80)
);
create table if not exists public.extended_tasks (
  id bigint generated always as identity primary key,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  description text,
  completed boolean not null default false,
  category_id bigint not null references public.extended_categories(id) on delete restrict
);
-- Also upgrades an existing Extended database; existing tasks receive 'none'.
alter table public.extended_tasks add column if not exists color text not null default 'none'
  check (color in ('none', 'red', 'orange', 'yellow', 'green', 'blue', 'purple'));
create index if not exists extended_tasks_category_idx on public.extended_tasks(category_id);
insert into public.extended_categories(name) values ('University'), ('Work'), ('Personal')
on conflict (name) do nothing;
alter table public.extended_categories enable row level security;
alter table public.extended_tasks enable row level security;
grant usage on schema public to anon;
grant select, insert on public.extended_categories to anon;
grant select, insert, update, delete on public.extended_tasks to anon;
grant usage, select on sequence public.extended_categories_id_seq, public.extended_tasks_id_seq to anon;
drop policy if exists extended_categories_read on public.extended_categories;
create policy extended_categories_read on public.extended_categories for select to anon using (true);
drop policy if exists extended_categories_add on public.extended_categories;
create policy extended_categories_add on public.extended_categories for insert to anon with check (true);
drop policy if exists extended_tasks_read on public.extended_tasks;
create policy extended_tasks_read on public.extended_tasks for select to anon using (true);
drop policy if exists extended_tasks_add on public.extended_tasks;
create policy extended_tasks_add on public.extended_tasks for insert to anon with check (true);
drop policy if exists extended_tasks_edit on public.extended_tasks;
create policy extended_tasks_edit on public.extended_tasks for update to anon using (true) with check (true);
drop policy if exists extended_tasks_delete on public.extended_tasks;
create policy extended_tasks_delete on public.extended_tasks for delete to anon using (true);
commit;
