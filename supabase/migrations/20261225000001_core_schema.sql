create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  status text not null default 'active' check (status in ('active','suspended')),
  collect_gender boolean not null default false,
  collect_date_of_birth boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Configurable hierarchy: depth 1 = Clan, 2 = Sub-Clan by default.
create table public.hierarchy_levels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  depth int not null check (depth between 1 and 6),
  name text not null check (length(btrim(name)) between 1 and 60),
  unique (organization_id, depth),
  unique (id, organization_id)
);
create table public.organizational_units (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  level_id uuid not null,
  parent_id uuid,
  name text not null check (length(btrim(name)) between 1 and 120),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  unique nulls not distinct (organization_id, parent_id, name),
  foreign key (level_id, organization_id) references public.hierarchy_levels(id, organization_id),
  foreign key (parent_id, organization_id) references public.organizational_units(id, organization_id)
);
create table public.user_profiles (
  id uuid primary key references auth.users(id),
  display_name text not null check (length(btrim(display_name)) between 1 and 120),
  updated_at timestamptz not null default now()
);
create table public.organization_memberships (
  organization_id uuid not null references public.organizations(id),
  user_id uuid not null references auth.users(id),
  status text not null default 'active' check (status in ('active','suspended')),
  updated_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create table public.members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  unit_id uuid,
  user_id uuid references auth.users(id),
  member_number text not null check (member_number ~ '^[A-Za-z0-9/-]{1,40}$'),
  full_name text not null check (length(btrim(full_name)) between 2 and 160),
  status text not null default 'pending' check (status in ('pending','active','inactive','archived')),
  verification text not null default 'unverified' check (verification in ('unverified','verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, member_number),
  unique (organization_id, user_id),
  foreign key (unit_id, organization_id) references public.organizational_units(id, organization_id)
);
create table public.member_private_details (
  member_id uuid primary key,
  organization_id uuid not null,
  phone text check (length(phone) <= 40),
  email text check (length(email) <= 254),
  date_of_birth date,
  gender text check (length(gender) <= 30),
  updated_at timestamptz not null default now(),
  foreign key (member_id, organization_id) references public.members(id, organization_id)
);
create table public.families (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  unit_id uuid not null,
  name text not null check (length(btrim(name)) between 1 and 120),
  family_number text not null check (family_number ~ '^[A-Za-z0-9/-]{1,40}$'),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, family_number),
  foreign key (unit_id, organization_id) references public.organizational_units(id, organization_id)
);
create table public.family_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  family_id uuid not null,
  member_id uuid not null,
  is_head boolean not null default false,
  started_on date not null default current_date,
  ended_on date check (ended_on >= started_on),
  foreign key (family_id, organization_id) references public.families(id, organization_id),
  foreign key (member_id, organization_id) references public.members(id, organization_id)
);
create unique index one_active_family on public.family_memberships(member_id) where ended_on is null;
create unique index one_active_head on public.family_memberships(family_id) where ended_on is null and is_head;

-- "parent"/"guardian": member_a is the parent/guardian of member_b. Symmetric types store member_a < member_b.
create table public.family_relationships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  member_a uuid not null,
  member_b uuid not null,
  kind text not null check (kind in ('parent','guardian','spouse','sibling')),
  ended_on date,
  check (member_a <> member_b),
  check (kind in ('parent','guardian') or member_a < member_b),
  foreign key (member_a, organization_id) references public.members(id, organization_id),
  foreign key (member_b, organization_id) references public.members(id, organization_id)
);
create unique index one_active_relationship on public.family_relationships(member_a, member_b, kind) where ended_on is null;

create function public.check_unit_level() returns trigger language plpgsql security definer set search_path = '' as $$
declare d int; pd int;
begin
  select depth into d from public.hierarchy_levels where id = new.level_id and organization_id = new.organization_id;
  if new.parent_id is not null then
    select l.depth into pd from public.organizational_units u join public.hierarchy_levels l on l.id = u.level_id
      where u.id = new.parent_id and u.organization_id = new.organization_id;
  end if;
  if d is distinct from coalesce(pd, 0) + 1 then
    raise exception 'unit level does not match its parent' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger unit_level before insert or update of level_id, parent_id on public.organizational_units
  for each row execute function public.check_unit_level();

create function public.check_family_unit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select l.depth from public.organizational_units u join public.hierarchy_levels l on l.id = u.level_id where u.id = new.unit_id)
     is distinct from (select max(depth) from public.hierarchy_levels where organization_id = new.organization_id) then
    raise exception 'families belong to the lowest hierarchy level' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger family_unit before insert or update of unit_id on public.families
  for each row execute function public.check_family_unit();

create function public.check_relationship() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'parent' and new.ended_on is null then
    -- Serialise parent edits per organization so concurrent inserts cannot form a cycle.
    perform pg_advisory_xact_lock(hashtextextended(new.organization_id::text, 0));
    if exists (
      with recursive descendants(id) as (
        select member_b from public.family_relationships where member_a = new.member_b and kind = 'parent' and ended_on is null
        union
        select r.member_b from public.family_relationships r join descendants x on r.member_a = x.id
          where r.kind = 'parent' and r.ended_on is null)
      select 1 from descendants where id = new.member_a) then
      raise exception 'relationship would make a person their own ancestor' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger relationship_cycle before insert or update on public.family_relationships
  for each row execute function public.check_relationship();

create function public.check_private_details() returns trigger language plpgsql security definer set search_path = '' as $$
declare o public.organizations;
begin
  select * into o from public.organizations where id = new.organization_id;
  if (new.gender is not null and not o.collect_gender and (tg_op = 'INSERT' or new.gender is distinct from old.gender))
     or (new.date_of_birth is not null and not o.collect_date_of_birth and (tg_op = 'INSERT' or new.date_of_birth is distinct from old.date_of_birth)) then
    raise exception 'this organization does not collect that field' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger private_details_policy before insert or update on public.member_private_details
  for each row execute function public.check_private_details();
