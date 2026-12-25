create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  user_id uuid not null,
  role text not null check (role in ('super_admin','org_admin','clan_admin','sub_clan_admin','family_representative','registration_officer')),
  unit_id uuid,
  family_id uuid,
  revoked_at timestamptz,
  foreign key (organization_id, user_id) references public.organization_memberships(organization_id, user_id),
  foreign key (unit_id, organization_id) references public.organizational_units(id, organization_id),
  foreign key (family_id, organization_id) references public.families(id, organization_id),
  check (case
    when role in ('super_admin','org_admin') then unit_id is null and family_id is null
    when role in ('clan_admin','sub_clan_admin') then unit_id is not null and family_id is null
    when role = 'family_representative' then family_id is not null and unit_id is null
    else family_id is null end)
);
create unique index one_active_role on public.role_assignments(organization_id, user_id, role, unit_id, family_id)
  nulls not distinct where revoked_at is null;

create function public.check_role_unit() returns trigger language plpgsql security definer set search_path = '' as $$
declare d int;
begin
  if new.role in ('clan_admin','sub_clan_admin') then
    select l.depth into d from public.organizational_units u join public.hierarchy_levels l on l.id = u.level_id where u.id = new.unit_id;
    if d is distinct from (case new.role when 'clan_admin' then 1 else 2 end) then
      raise exception 'role does not match the unit level' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger role_unit before insert on public.role_assignments for each row execute function public.check_role_unit();

-- Permission helpers. All require an active membership in a non-suspended organization.
create function public.is_org_user(org uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_memberships m join public.organizations o on o.id = m.organization_id
    where m.organization_id = org and m.user_id = auth.uid() and m.status = 'active' and o.status = 'active') $$;
create function public.has_role(org uuid, roles text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_org_user(org) and exists (select 1 from public.role_assignments
    where organization_id = org and user_id = auth.uid() and revoked_at is null and role = any(roles)) $$;
create function public.is_admin(org uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role(org, array['super_admin','org_admin']) $$;
create function public.unit_within(unit uuid, root uuid) returns boolean language sql stable security definer set search_path = '' as $$
  with recursive up(id, parent_id) as (
    select id, parent_id from public.organizational_units where id = unit
    union all
    select u.id, u.parent_id from public.organizational_units u join up on u.id = up.parent_id)
  select exists (select 1 from up where id = root) $$;
create function public.has_unit_role(org uuid, unit uuid, roles text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_org_user(org) and exists (select 1 from public.role_assignments r
    where r.organization_id = org and r.user_id = auth.uid() and r.revoked_at is null and r.role = any(roles)
      and (r.unit_id is null or public.unit_within(unit, r.unit_id))) $$;
create function public.represents_member(org uuid, member uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_org_user(org) and exists (select 1 from public.role_assignments r
    join public.family_memberships f on f.family_id = r.family_id and f.ended_on is null
    where r.organization_id = org and r.user_id = auth.uid() and r.revoked_at is null
      and r.role = 'family_representative' and f.member_id = member) $$;
-- Registration officers without a unit cover the whole organization.
create function public.can_register(org uuid, unit uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin(org) or public.has_unit_role(org, unit, array['registration_officer']) $$;
create function public.can_view_member(org uuid, member uuid, unit uuid, owner uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_org_user(org) and (owner = auth.uid() or public.is_admin(org)
    or public.has_unit_role(org, unit, array['clan_admin','sub_clan_admin','registration_officer'])
    or public.represents_member(org, member)) $$;
create function public.sees_member(member uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select public.can_view_member(organization_id, id, unit_id, user_id) from public.members where id = member), false) $$;
-- Contact data and birth data are narrower than the profile: admins, officers in scope, and the person.
create function public.sees_private(member uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select public.is_org_user(organization_id) and (user_id = auth.uid() or public.can_register(organization_id, unit_id))
    from public.members where id = member), false) $$;
create function public.edits_private(member uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select public.can_register(organization_id, unit_id) from public.members where id = member), false) $$;

-- Rules that row policies cannot express. auth.uid() is null for owner/service maintenance.
create function public.guard_member() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin(new.organization_id) then return new; end if;
  if tg_op = 'INSERT' then
    if new.status <> 'pending' or new.verification <> 'unverified' or new.user_id is not null then
      raise exception 'only administrators can approve, verify or link accounts' using errcode = '42501';
    end if;
  elsif (new.status, new.verification, new.user_id) is distinct from (old.status, old.verification, old.user_id) then
    raise exception 'only administrators can approve, verify or link accounts' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger member_guard before insert or update on public.members for each row execute function public.guard_member();

create function public.guard_access() returns trigger language plpgsql security definer set search_path = '' as $$
declare org uuid := new.organization_id; target uuid := new.user_id; is_super boolean; losing boolean;
begin
  if auth.uid() is null then return new; end if;
  -- Serialise so two super admins cannot remove each other at the same time.
  perform pg_advisory_xact_lock(hashtextextended('access:' || org::text, 0));
  is_super := public.has_role(org, array['super_admin']);
  if tg_table_name = 'role_assignments' then
    if new.role in ('super_admin','org_admin') and not is_super then
      raise exception 'only a super administrator manages administrators' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and old.revoked_at is not null then
      raise exception 'revocation is permanent' using errcode = '42501';
    end if;
    losing := tg_op = 'UPDATE' and new.role = 'super_admin' and new.revoked_at is not null;
  else
    if not is_super and exists (select 1 from public.role_assignments where organization_id = org and user_id = target
         and role in ('super_admin','org_admin') and revoked_at is null) then
      raise exception 'only a super administrator manages administrators' using errcode = '42501';
    end if;
    losing := new.status = 'suspended' and exists (select 1 from public.role_assignments
      where organization_id = org and user_id = target and role = 'super_admin' and revoked_at is null);
  end if;
  if losing and not exists (select 1 from public.role_assignments r
       join public.organization_memberships m using (organization_id, user_id)
       where r.organization_id = org and r.role = 'super_admin' and r.revoked_at is null
         and m.status = 'active' and r.user_id <> target) then
    raise exception 'an organization needs at least one active super administrator' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger role_guard before insert or update on public.role_assignments for each row execute function public.guard_access();
create trigger membership_guard before update on public.organization_memberships for each row execute function public.guard_access();

-- Append-only audit log: names of changed fields, never their values.
create table public.audit_log (
  id bigint generated always as identity primary key,
  organization_id uuid not null,
  actor uuid,
  action text not null,
  table_name text not null,
  row_id uuid,
  changed_fields text[] not null default '{}',
  at timestamptz not null default now()
);
create function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create function public.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare n jsonb := to_jsonb(new); o jsonb; fields text[];
begin
  if tg_op = 'UPDATE' then o := to_jsonb(old); end if;
  select coalesce(array_agg(key order by key), '{}') into fields from jsonb_each(n)
    where key <> 'updated_at' and value is distinct from coalesce(o -> key, 'null'::jsonb);
  if tg_op = 'UPDATE' and fields = '{}' then return new; end if;
  insert into public.audit_log(organization_id, actor, action, table_name, row_id, changed_fields)
  values (coalesce(n->>'organization_id', n->>'id')::uuid, auth.uid(), lower(tg_op), tg_table_name,
          coalesce(n->>'id', n->>'member_id', n->>'user_id')::uuid, fields);
  return new;
end $$;
create function public.block_change() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'the audit log is append-only' using errcode = '42501'; end $$;
create trigger audit_immutable before update or delete or truncate on public.audit_log
  for each statement execute function public.block_change();

do $$ declare t text; begin
  foreach t in array array['organizations','hierarchy_levels','organizational_units','organization_memberships','members',
    'member_private_details','families','family_memberships','family_relationships','role_assignments'] loop
    execute format('create trigger audit_row after insert or update on public.%I for each row execute function public.audit()', t);
  end loop;
  foreach t in array array['organizations','organizational_units','user_profiles','organization_memberships','members','member_private_details','families'] loop
    execute format('create trigger touch_row before update on public.%I for each row execute function public.touch()', t);
  end loop;
end $$;

-- Deny everything, then grant narrowly. No application role can delete.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

grant update (name, collect_gender, collect_date_of_birth) on public.organizations to authenticated;
grant insert (organization_id, depth, name), update (name) on public.hierarchy_levels to authenticated;
grant insert (organization_id, level_id, parent_id, name), update (name, is_active) on public.organizational_units to authenticated;
grant insert (id, display_name), update (display_name) on public.user_profiles to authenticated;
-- Memberships are created only by the invitation flow (Milestone 4), never inserted directly.
grant update (status) on public.organization_memberships to authenticated;
grant insert (organization_id, unit_id, user_id, member_number, full_name, status, verification),
      update (unit_id, user_id, full_name, status, verification) on public.members to authenticated;
grant insert (member_id, organization_id, phone, email, date_of_birth, gender),
      update (phone, email, date_of_birth, gender) on public.member_private_details to authenticated;
grant insert (organization_id, unit_id, name, family_number), update (name, is_active) on public.families to authenticated;
grant insert (organization_id, family_id, member_id, is_head, started_on), update (is_head, ended_on) on public.family_memberships to authenticated;
grant insert (organization_id, member_a, member_b, kind), update (ended_on) on public.family_relationships to authenticated;
grant insert (organization_id, user_id, role, unit_id, family_id), update (revoked_at) on public.role_assignments to authenticated;

create policy read on public.organizations for select to authenticated using (public.is_org_user(id));
create policy edit on public.organizations for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
create policy read on public.hierarchy_levels for select to authenticated using (public.is_org_user(organization_id));
create policy add on public.hierarchy_levels for insert to authenticated with check (public.is_admin(organization_id));
create policy edit on public.hierarchy_levels for update to authenticated using (public.is_admin(organization_id));
create policy read on public.organizational_units for select to authenticated using (public.is_org_user(organization_id));
create policy add on public.organizational_units for insert to authenticated with check (public.is_admin(organization_id));
create policy edit on public.organizational_units for update to authenticated using (public.is_admin(organization_id));
create policy read on public.user_profiles for select to authenticated using (id = auth.uid() or exists (
  select 1 from public.organization_memberships m where m.user_id = user_profiles.id and public.is_admin(m.organization_id)));
create policy add on public.user_profiles for insert to authenticated with check (id = auth.uid());
create policy edit on public.user_profiles for update to authenticated using (id = auth.uid());
create policy read on public.organization_memberships for select to authenticated using (user_id = auth.uid() or public.is_admin(organization_id));
create policy edit on public.organization_memberships for update to authenticated using (public.is_admin(organization_id));
create policy read on public.role_assignments for select to authenticated using (user_id = auth.uid() or public.is_admin(organization_id));
create policy add on public.role_assignments for insert to authenticated with check (public.is_admin(organization_id));
create policy edit on public.role_assignments for update to authenticated using (public.is_admin(organization_id));

create policy read on public.members for select to authenticated using (public.can_view_member(organization_id, id, unit_id, user_id));
create policy add on public.members for insert to authenticated with check (public.can_register(organization_id, unit_id));
create policy edit on public.members for update to authenticated
  using (public.can_register(organization_id, unit_id)) with check (public.can_register(organization_id, unit_id));
create policy read on public.member_private_details for select to authenticated using (public.sees_private(member_id));
create policy add on public.member_private_details for insert to authenticated with check (public.edits_private(member_id));
create policy edit on public.member_private_details for update to authenticated using (public.edits_private(member_id));

create policy read on public.families for select to authenticated using (
  public.has_unit_role(organization_id, unit_id, array['super_admin','org_admin','clan_admin','sub_clan_admin','registration_officer'])
  or (public.is_org_user(organization_id) and exists (select 1 from public.family_memberships f join public.members m on m.id = f.member_id
        where f.family_id = families.id and f.ended_on is null and m.user_id = auth.uid()))
  or public.has_role(organization_id, array['family_representative']) and exists (select 1 from public.role_assignments r
        where r.family_id = families.id and r.user_id = auth.uid() and r.revoked_at is null));
create policy add on public.families for insert to authenticated with check (public.can_register(organization_id, unit_id));
create policy edit on public.families for update to authenticated using (public.can_register(organization_id, unit_id));
create policy read on public.family_memberships for select to authenticated using (public.sees_member(member_id));
-- Writers need authority over both the family's unit and the member.
create policy add on public.family_memberships for insert to authenticated with check (public.edits_private(member_id)
  and exists (select 1 from public.families f where f.id = family_id and public.can_register(f.organization_id, f.unit_id)));
create policy edit on public.family_memberships for update to authenticated using (public.edits_private(member_id));
create policy read on public.family_relationships for select to authenticated using (public.sees_member(member_a) and public.sees_member(member_b));
create policy add on public.family_relationships for insert to authenticated with check (public.edits_private(member_a) and public.edits_private(member_b));
create policy edit on public.family_relationships for update to authenticated using (public.edits_private(member_a) and public.edits_private(member_b));
create policy read on public.audit_log for select to authenticated using (public.is_admin(organization_id));
