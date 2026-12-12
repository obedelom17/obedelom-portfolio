create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The portfolio owner becomes admin once their email address is verified.
create or replace function public.grant_owner_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and lower(new.email) = 'agbebaviobedelom@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_owner_admin() from public, anon, authenticated;
create trigger on_auth_user_owner_admin
  after insert or update of email_confirmed_at, email on auth.users
  for each row execute function public.grant_owner_admin();

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  title text not null,
  description_fr text not null default '',
  description_en text not null default '',
  features_fr text[] not null default '{}',
  features_en text[] not null default '{}',
  stack text[] not null default '{}',
  status text not null default 'completed',
  images text[] not null default '{}',
  demo_url text,
  code_url text,
  created_at timestamptz not null default now()
);

create table public.internships (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  company text not null,
  company_note_fr text not null default '',
  company_note_en text not null default '',
  role_fr text not null default '',
  role_en text not null default '',
  description_fr text not null default '',
  description_en text not null default '',
  period_fr text not null default '',
  period_en text not null default '',
  duration_fr text not null default '',
  duration_en text not null default '',
  location_fr text not null default '',
  location_en text not null default '',
  missions_fr text[] not null default '{}',
  missions_en text[] not null default '{}',
  stack text[] not null default '{}',
  website text,
  logo_url text,
  image_url text,
  created_at timestamptz not null default now()
);

create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  title_fr text not null,
  title_en text not null default '',
  year text not null default '',
  image_url text,
  created_at timestamptz not null default now()
);

grant select on public.projects, public.internships, public.certifications to anon;
grant select, insert, update, delete on public.projects, public.internships, public.certifications to authenticated;
grant all on public.projects, public.internships, public.certifications to service_role;

alter table public.projects enable row level security;
alter table public.internships enable row level security;
alter table public.certifications enable row level security;

create policy "Anyone can read projects" on public.projects for select to anon, authenticated using (true);
create policy "Admins insert projects" on public.projects for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update projects" on public.projects for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete projects" on public.projects for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Anyone can read internships" on public.internships for select to anon, authenticated using (true);
create policy "Admins insert internships" on public.internships for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update internships" on public.internships for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete internships" on public.internships for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Anyone can read certifications" on public.certifications for select to anon, authenticated using (true);
create policy "Admins insert certifications" on public.certifications for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update certifications" on public.certifications for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete certifications" on public.certifications for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create index projects_position_idx on public.projects (position);
create index internships_position_idx on public.internships (position);
create index certifications_position_idx on public.certifications (position);