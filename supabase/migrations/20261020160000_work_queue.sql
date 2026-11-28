begin;

-- General-purpose tasks not already represented by CRM, bookings,
-- finance, operations or support records.
create table if not exists public.work_queue_tasks (
  id uuid primary key default gen_random_uuid(),

  organization_id uuid not null
    references public.organizations(id) on delete cascade,

  title text not null
    check (length(trim(title)) between 3 and 200),

  description text
    check (description is null or length(description) <= 5000),

  status text not null default 'open'
    check (status in ('open', 'in_progress', 'blocked', 'completed', 'cancelled')),

  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high', 'urgent')),

  assigned_to uuid not null
    references public.profiles(id) on delete restrict,

  created_by uuid not null
    references public.profiles(id) on delete restrict,

  due_at timestamptz,

  completion_note text
    check (completion_note is null or length(completion_note) <= 2000),

  completed_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists work_queue_tasks_assignee_idx
  on public.work_queue_tasks
    (organization_id, assigned_to, status, due_at);

create index if not exists work_queue_tasks_creator_idx
  on public.work_queue_tasks (created_by, created_at desc);

drop policy if exists work_queue_tasks_update
  on public.work_queue_tasks;

create policy work_queue_tasks_update
on public.work_queue_tasks
for update
to authenticated
using (
  (
    assigned_to = auth.uid()
    and public.has_permission('work.read', organization_id)
  )
  or public.has_permission('work.manage', organization_id)
)
with check (
  (
    assigned_to = auth.uid()
    and public.has_permission('work.read', organization_id)
  )
  or public.has_permission('work.manage', organization_id)
);

create trigger work_queue_tasks_updated_at
before update on public.work_queue_tasks
for each row execute function public.set_updated_at();

-- Add explicit permission keys.
insert into public.permissions (key, description)
values
  ('work.read', 'View assigned employee work queue'),
  ('work.manage', 'Create and assign employee tasks and oversee team work')
on conflict (key) do update
set description = excluded.description;

-- Grant work management to owner and admin.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in ('owner', 'admin')
  and p.key in ('work.read', 'work.manage')
on conflict do nothing;

-- Department managers and managers can manage their work queues.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in ('manager', 'department_manager')
  and p.key in ('work.read', 'work.manage')
on conflict do nothing;

-- Operational staff can access their own queue.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in (
  'sales', 'finance', 'operations', 'support',
  'marketing', 'customer_care', 'counsellor', 'staff'
)
and p.key = 'work.read'
on conflict do nothing;

alter table public.work_queue_tasks enable row level security;

drop policy if exists work_queue_tasks_select
  on public.work_queue_tasks;

create policy work_queue_tasks_select
on public.work_queue_tasks
for select
to authenticated
using (
  (
    assigned_to = auth.uid()
    and public.has_permission('work.read', organization_id)
  )
  or public.has_permission('work.manage', organization_id)
);

drop policy if exists work_queue_tasks_insert
  on public.work_queue_tasks;

create policy work_queue_tasks_insert
on public.work_queue_tasks
for insert
to authenticated
with check (
  created_by = auth.uid()
  and public.has_permission('work.manage', organization_id)
  and public.is_organization_member(organization_id, auth.uid())
  and public.is_organization_member(organization_id, assigned_to)
);

-- Task status changes use a controlled RPC below. Do not grant general
-- UPDATE access that would allow an assignee to change ownership.

drop policy if exists work_queue_tasks_update
  on public.work_queue_tasks;

create policy work_queue_tasks_update
on public.work_queue_tasks
for update
to authenticated
using (
  public.has_permission('work.manage', organization_id)
)
with check (
  public.has_permission('work.manage', organization_id)
);

-- No delete policy: task history is retained.

create or replace function public.update_my_work_queue_task(
  p_task_id uuid,
  p_status text,
  p_completion_note text default null
)
returns public.work_queue_tasks
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_task public.work_queue_tasks;
begin
  if p_status not in ('open', 'in_progress', 'blocked', 'completed', 'cancelled') then
    raise exception 'Invalid task status'
      using errcode = '22023';
  end if;

  update public.work_queue_tasks t
  set
    status = p_status,
    completion_note = case
      when p_status = 'completed' then nullif(trim(p_completion_note), '')
      else t.completion_note
    end,
    completed_at = case
      when p_status = 'completed' then now()
      when p_status in ('open', 'in_progress', 'blocked') then null
      else t.completed_at
    end
  where t.id = p_task_id
    and (
      (
        t.assigned_to = auth.uid()
        and public.has_permission('work.read', t.organization_id)
      )
      or public.has_permission('work.manage', t.organization_id)
    )
  returning t.* into v_task;

  if not found then
    raise exception 'Task not found or you are not allowed to update it'
      using errcode = '42501';
  end if;

  return v_task;
end;
$$;

revoke all on function public.update_my_work_queue_task(uuid, text, text)
from public, anon;

grant execute on function public.update_my_work_queue_task(uuid, text, text)
to authenticated;

-- Authenticated users may read only rows allowed by RLS.
grant select, insert on public.work_queue_tasks to authenticated;

-- The status RPC is the controlled update path for assigned staff.
grant update (status, completion_note, completed_at, updated_at)
on public.work_queue_tasks to authenticated;

commit;