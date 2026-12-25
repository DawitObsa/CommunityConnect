-- Platform administrators create organizations. Rows are added by the database owner only.
create table public.platform_admins (user_id uuid primary key references auth.users(id));

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  email text not null check (email = lower(btrim(email)) and length(email) between 3 and 254),
  role text check (role in ('super_admin','org_admin','clan_admin','sub_clan_admin','registration_officer')),
  unit_id uuid,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid not null references auth.users(id),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','revoked')),
  accepted_by uuid references auth.users(id),
  expires_at timestamptz not null default now() + interval '7 days',
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (unit_id, organization_id) references public.organizational_units(id, organization_id),
  check (case when role in ('clan_admin','sub_clan_admin') then unit_id is not null
              when role = 'registration_officer' then true else unit_id is null end)
);
create unique index one_pending_invitation on public.invitations(organization_id, email) where status = 'pending';

alter table public.platform_admins enable row level security;
alter table public.invitations enable row level security;
revoke all on public.platform_admins, public.invitations from anon, authenticated;
-- token_hash is deliberately not readable.
grant select (id, organization_id, email, role, unit_id, status, expires_at, created_at) on public.invitations to authenticated;
create policy read on public.invitations for select to authenticated using (public.is_admin(organization_id));
create trigger audit_row after insert or update on public.invitations for each row execute function public.audit();

create function public.is_platform_admin() returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.platform_admins where user_id = auth.uid()) $$;
create policy platform_read on public.organizations for select to authenticated using (public.is_platform_admin());

create function public.create_organization(org_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare org uuid;
begin
  if not public.is_platform_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.organizations(name) values (btrim(org_name)) returning id into org;
  insert into public.hierarchy_levels(organization_id, depth, name) values (org, 1, 'Clan'), (org, 2, 'Sub-Clan');
  insert into public.organization_memberships(organization_id, user_id) values (org, auth.uid());
  insert into public.role_assignments(organization_id, user_id, role) values (org, auth.uid(), 'super_admin');
  return org;
end $$;

create function public.set_organization_status(org uuid, new_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.organizations set status = new_status where id = org;
end $$;

create function public.check_active_parent() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.parent_id is not null and not (select is_active from public.organizational_units where id = new.parent_id) then
    raise exception 'the parent unit is inactive' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger active_parent before insert on public.organizational_units for each row execute function public.check_active_parent();

-- Same rules as guard_access, plus one exception: the role written while an invitation is accepted.
-- Clients cannot write invitations, so this condition cannot be forged.
create function public.from_invitation(org uuid, usr uuid, r text, unit uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.invitations where organization_id = org and accepted_by = usr and status = 'accepted'
    and role = r and unit_id is not distinct from unit and responded_at = now()) $$;
-- A brand-new organization has no roles yet. Row policies stop clients inserting into one directly.
create function public.has_no_roles(org uuid) returns boolean language sql stable security definer set search_path = '' as
  $$ select not exists (select 1 from public.role_assignments where organization_id = org) $$;
drop trigger role_guard on public.role_assignments;
create trigger role_guard_insert before insert on public.role_assignments for each row
  when (not public.has_no_roles(new.organization_id) and not public.from_invitation(new.organization_id, new.user_id, new.role, new.unit_id))
  execute function public.guard_access();
create trigger role_guard_update before update on public.role_assignments for each row execute function public.guard_access();

create function public.create_invitation(org uuid, invite_email text, invite_role text, invite_unit uuid, hash text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare addr text := lower(btrim(invite_email)); new_id uuid; depth int;
begin
  if not public.is_admin(org) or (invite_role in ('super_admin','org_admin') and not public.has_role(org, array['super_admin'])) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if invite_unit is not null then
    select l.depth into depth from public.organizational_units u join public.hierarchy_levels l on l.id = u.level_id
      where u.id = invite_unit and u.organization_id = org and u.is_active;
    if depth is null or (invite_role = 'clan_admin' and depth <> 1) or (invite_role = 'sub_clan_admin' and depth <> 2) then
      raise exception 'unit does not match the role' using errcode = '23514';
    end if;
  end if;
  update public.invitations set status = 'revoked' where organization_id = org and email = addr and status = 'pending' and expires_at <= now();
  insert into public.invitations(organization_id, email, role, unit_id, token_hash, invited_by)
    values (org, addr, invite_role, invite_unit, hash, auth.uid()) returning id into new_id;
  return new_id;
end $$;

create function public.revoke_invitation(invitation uuid) returns void language plpgsql security definer set search_path = '' as $$
declare i public.invitations;
begin
  select * into i from public.invitations where id = invitation for update;
  if i.id is null or not public.is_admin(i.organization_id)
     or (i.role in ('super_admin','org_admin') and not public.has_role(i.organization_id, array['super_admin'])) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if i.status <> 'pending' then raise exception 'invitation is not pending' using errcode = '23514'; end if;
  update public.invitations set status = 'revoked', responded_at = now() where id = i.id;
end $$;

-- Returns a row only to the signed-in owner of the invited email address.
create function public.view_invitation(hash text)
returns table (organization_name text, role text, unit_name text, state text)
language sql stable security definer set search_path = '' as $$
  select o.name, i.role, u.name,
    case when i.status = 'pending' and i.expires_at <= now() then 'expired' else i.status end
  from public.invitations i join public.organizations o on o.id = i.organization_id
  left join public.organizational_units u on u.id = i.unit_id
  where i.token_hash = hash and i.email = lower(auth.jwt() ->> 'email') $$;

create function public.respond_to_invitation(hash text, accept boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare i public.invitations; inviter_ok boolean;
begin
  select * into i from public.invitations where token_hash = hash and email = lower(auth.jwt() ->> 'email') for update;
  if auth.uid() is null or i.id is null or i.status <> 'pending' or i.expires_at <= now() then
    raise exception 'invitation is not available' using errcode = '42501';
  end if;
  if not accept then
    update public.invitations set status = 'rejected', responded_at = now() where id = i.id;
    return i.organization_id;
  end if;
  -- The inviter must still hold the authority that issuing this invitation required.
  select exists (select 1 from public.role_assignments r
      join public.organization_memberships m using (organization_id, user_id)
      join public.organizations o on o.id = r.organization_id
    where r.organization_id = i.organization_id and r.user_id = i.invited_by and r.revoked_at is null
      and m.status = 'active' and o.status = 'active'
      and (r.role = 'super_admin' or (r.role = 'org_admin' and coalesce(i.role, '') not in ('super_admin','org_admin')))) into inviter_ok;
  if not inviter_ok
     or exists (select 1 from public.organization_memberships where organization_id = i.organization_id and user_id = auth.uid() and status <> 'active')
     or (i.unit_id is not null and not (select is_active from public.organizational_units where id = i.unit_id)) then
    raise exception 'invitation is not available' using errcode = '42501';
  end if;
  insert into public.organization_memberships(organization_id, user_id) values (i.organization_id, auth.uid()) on conflict do nothing;
  update public.invitations set status = 'accepted', accepted_by = auth.uid(), responded_at = now() where id = i.id;
  if i.role is not null and not exists (select 1 from public.role_assignments where organization_id = i.organization_id
       and user_id = auth.uid() and role = i.role and unit_id is not distinct from i.unit_id and revoked_at is null) then
    insert into public.role_assignments(organization_id, user_id, role, unit_id) values (i.organization_id, auth.uid(), i.role, i.unit_id);
  end if;
  return i.organization_id;
end $$;

-- Email addresses live in auth.users, which clients cannot read.
create function public.organization_people(org uuid)
returns table (user_id uuid, email text, display_name text, status text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, u.email::text, p.display_name, m.status
  from public.organization_memberships m join auth.users u on u.id = m.user_id
  left join public.user_profiles p on p.id = m.user_id
  where m.organization_id = org and public.is_admin(org) order by u.email $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
