import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Plus,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { supabase } from "@/lib/supabase";

type WorkStatus =
  | "open"
  | "in_progress"
  | "blocked"
  | "completed"
  | "cancelled";

type WorkPriority = "low" | "normal" | "high" | "urgent";

type WorkKind =
  | "task"
  | "enquiry"
  | "callback"
  | "appointment"
  | "support";

type WorkItem = {
  id: string;
  kind: WorkKind;
  title: string;
  detail: string;
  status: string;
  priority: WorkPriority;
  dueAt: string | null;
  href: string;
  canUpdate: boolean;
};

type TeamMember = {
  id: string;
  name: string;
};

type QueueFilter = "open" | "overdue" | "completed" | "all";

const OPEN_STATUSES = new Set([
  "open",
  "new",
  "requested",
  "pending",
  "assigned",
  "contacted",
  "follow_up",
  "qualified",
  "quotation",
  "in_progress",
  "blocked",
  "waiting_customer",
  "escalated",
  "confirmed",
  "rescheduled",
]);

const COMPLETE_STATUSES = new Set([
  "completed",
  "resolved",
  "closed",
  "cancelled",
  "converted",
  "lost",
]);

const inputClass =
  "mt-1 w-full rounded-lg border border-[#deded9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#f26b35]";

function isOpen(status: string) {
  return OPEN_STATUSES.has(status.toLowerCase());
}

function isCompleted(status: string) {
  return COMPLETE_STATUSES.has(status.toLowerCase());
}

function isOverdue(item: WorkItem) {
  return Boolean(
    item.dueAt &&
      new Date(item.dueAt).getTime() < Date.now() &&
      isOpen(item.status),
  );
}

function prettyStatus(status: string) {
  return status.replaceAll("_", " ");
}

function priorityColor(priority: WorkPriority) {
  switch (priority) {
    case "urgent":
      return "bg-red-100 text-red-800";
    case "high":
      return "bg-orange-100 text-orange-800";
    case "low":
      return "bg-gray-100 text-gray-600";
    default:
      return "bg-blue-50 text-blue-800";
  }
}

function dateLabel(value: string | null) {
  if (!value) return "No due date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminWorkQueue() {
  const { user, loading, isAuthenticated } = useAuth();

  const permissions = user?.permissions ?? [];
  const organizationIds = user?.organizationIds ?? [];

  const canRead = permissions.includes("work.read");
  const canManage = permissions.includes("work.manage");

  const [items, setItems] = useState<WorkItem[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [filter, setFilter] = useState<QueueFilter>("open");
  const [search, setSearch] = useState("");
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<WorkPriority>("normal");
  const [dueAt, setDueAt] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [creating, setCreating] = useState(false);

  const organizationId = organizationIds[0] ?? "";

  const loadQueue = useCallback(async () => {
    if (!user || !canRead) {
      setItems([]);
      setLoadingQueue(false);
      return;
    }

    setLoadingQueue(true);
    setLoadErrors([]);

    const errors: string[] = [];
    const result: WorkItem[] = [];

    const taskQuery = supabase
      .from("work_queue_tasks")
      .select(
        "id,title,description,status,priority,due_at,assigned_to,organization_id",
      )
      .eq("assigned_to", user.id)
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(200);

    const enquiryQuery = supabase
      .from("enquiries")
      .select(
        'id,reference,name,destination,status,priority,"followUpAt",assigned_employee_id',
      )
      .eq("assigned_employee_id", user.id)
      .limit(100);

    const callbackQuery = supabase
      .from("callback_requests")
      .select(
        'id,reference,name,reason,status,priority,"preferredAt",assigned_employee_id',
      )
      .eq("assigned_employee_id", user.id)
      .limit(100);

    const appointmentQuery = supabase
      .from("appointments")
      .select(
        'id,reference,name,purpose,status,"appointmentAt",assigned_employee_id',
      )
      .eq("assigned_employee_id", user.id)
      .limit(100);

    const ticketQuery = supabase
      .from("support_tickets")
      .select(
        "id,reference,subject,category,status,priority,created_at,assigned_to",
      )
      .eq("assigned_to", user.id)
      .limit(100);

    const results = await Promise.all([
      taskQuery,
      enquiryQuery,
      callbackQuery,
      appointmentQuery,
      ticketQuery,
    ]);

    const [
      tasksResult,
      enquiriesResult,
      callbacksResult,
      appointmentsResult,
      ticketsResult,
    ] = results;

    if (tasksResult.error) {
      errors.push(`Tasks: ${tasksResult.error.message}`);
    } else {
      for (const row of tasksResult.data ?? []) {
        result.push({
          id: String(row.id),
          kind: "task",
          title: row.title,
          detail: row.description ?? "Assigned task",
          status: row.status,
          priority: row.priority,
          dueAt: row.due_at,
          href: "/admin/work",
          canUpdate: true,
        });
      }
    }

    if (enquiriesResult.error) {
      errors.push(`Enquiries: ${enquiriesResult.error.message}`);
    } else {
      for (const row of enquiriesResult.data ?? []) {
        result.push({
          id: String(row.id),
          kind: "enquiry",
          title: row.name || row.reference,
          detail: `${row.reference} · ${row.destination || "Custom trip"}`,
          status: row.status,
          priority: row.priority ?? "normal",
          dueAt: row.followUpAt,
          href: "/admin/crm",
          canUpdate: false,
        });
      }
    }

    if (callbacksResult.error) {
      errors.push(`Callbacks: ${callbacksResult.error.message}`);
    } else {
      for (const row of callbacksResult.data ?? []) {
        result.push({
          id: String(row.id),
          kind: "callback",
          title: `Callback: ${row.name}`,
          detail: `${row.reference} · ${row.reason || "Customer callback"}`,
          status: row.status,
          priority: row.priority ?? "normal",
          dueAt: row.preferredAt,
          href: "/admin/crm",
          canUpdate: false,
        });
      }
    }

    if (appointmentsResult.error) {
      errors.push(`Appointments: ${appointmentsResult.error.message}`);
    } else {
      for (const row of appointmentsResult.data ?? []) {
        result.push({
          id: String(row.id),
          kind: "appointment",
          title: `Appointment: ${row.name}`,
          detail: `${row.reference} · ${row.purpose || "Customer meeting"}`,
          status: row.status,
          priority: "normal",
          dueAt: row.appointmentAt,
          href: "/admin/crm",
          canUpdate: false,
        });
      }
    }

    if (ticketsResult.error) {
      errors.push(`Support: ${ticketsResult.error.message}`);
    } else {
      for (const row of ticketsResult.data ?? []) {
        result.push({
          id: String(row.id),
          kind: "support",
          title: row.subject,
          detail: `${row.reference} · ${row.category}`,
          status: row.status,
          priority: row.priority ?? "normal",
          dueAt: null,
          href: "/admin/travel-support",
          canUpdate: false,
        });
      }
    }

    result.sort((a, b) => {
      const aDue = a.dueAt
        ? new Date(a.dueAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueAt
        ? new Date(b.dueAt).getTime()
        : Number.MAX_SAFE_INTEGER;

      return aDue - bDue;
    });

    setItems(result);
    setLoadErrors(errors);
    setLoadingQueue(false);
  }, [user, canRead]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    let cancelled = false;

    async function loadMembers() {
      if (!canManage || !organizationId) return;

      const memberships = await supabase
        .from("organization_memberships")
        .select("user_id")
        .eq("organization_id", organizationId)
        .eq("status", "active");

      if (memberships.error || !memberships.data?.length) return;

      const ids = memberships.data.map((row) => row.user_id);

      const profiles = await supabase
        .from("profiles")
        .select("id,full_name")
        .in("id", ids);

      if (cancelled || profiles.error) return;

      const loadedMembers = (profiles.data ?? []).map((profile) => ({
        id: profile.id,
        name: profile.full_name || profile.id,
      }));

      setMembers(loadedMembers);

      if (!assignedTo && user) {
        setAssignedTo(user.id);
      }
    }

    void loadMembers();

    return () => {
      cancelled = true;
    };
  }, [canManage, organizationId, user, assignedTo]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return items.filter((item) => {
      const open = isOpen(item.status);
      const completed = isCompleted(item.status);

      if (filter === "open" && !open) return false;
      if (filter === "completed" && !completed) return false;
      if (filter === "overdue" && !isOverdue(item)) return false;

      if (
        normalizedSearch &&
        !`${item.title} ${item.detail} ${item.kind} ${item.status}`
          .toLowerCase()
          .includes(normalizedSearch)
      ) {
        return false;
      }

      return true;
    });
  }, [items, filter, search]);

  const counts = useMemo(
    () => ({
      open: items.filter((item) => isOpen(item.status)).length,
      overdue: items.filter(isOverdue).length,
      completed: items.filter((item) => isCompleted(item.status)).length,
      total: items.length,
    }),
    [items],
  );

  async function changeStatus(item: WorkItem, status: WorkStatus) {
    if (item.kind !== "task" || !item.canUpdate) return;

    setSavingId(item.id);

    const { error } = await supabase.rpc("update_my_work_queue_task", {
      p_task_id: item.id,
      p_status: status,
      p_completion_note: null,
    });

    setSavingId(null);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Task status updated.");
    await loadQueue();
  }

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage) {
      toast.error("You do not have permission to create tasks.");
      return;
    }

    if (!organizationId) {
      toast.error("An active organization membership is required.");
      return;
    }

    if (!assignedTo) {
      toast.error("Select an active team member.");
      return;
    }

    setCreating(true);

    const { error } = await supabase.from("work_queue_tasks").insert({
      organization_id: organizationId,
      title: title.trim(),
      description: description.trim() || null,
      priority,
      assigned_to: assignedTo,
      created_by: user!.id,
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
    });

    setCreating(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Task assigned successfully.");
    setTitle("");
    setDescription("");
    setPriority("normal");
    setDueAt("");
    setShowCreate(false);
    await loadQueue();
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f4f1]">
        Loading your work queue…
      </div>
    );
  }

  if (!isAuthenticated || !user || !canRead) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f4f4f1] p-6">
        <section className="max-w-md rounded-xl border bg-white p-6">
          <h1 className="text-xl font-extrabold">Work queue unavailable</h1>
          <p className="mt-2 text-sm text-[#77736c]">
            Your account needs the database permission work.read to access
            the employee work queue.
          </p>
          <Link href="/admin" className="mt-4 inline-block font-bold text-[#c94d1c]">
            Return to workspace
          </Link>
        </section>
      </main>
    );
  }

  const filters: Array<{
    key: QueueFilter;
    label: string;
    count: number;
  }> = [ 
    { key: "open", label: "Open", count: counts.open },
    { key: "overdue", label: "Overdue", count: counts.overdue },
    { key: "completed", label: "Completed", count: counts.completed },
    { key: "all", label: "All work", count: counts.total },
  ];

  return (
    <main className="min-h-screen bg-[#f4f4f1] p-4 text-[#222321] sm:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#c94d1c]">
              AeroFly Tours / Operations
            </div>
            <h1 className="mt-2 text-3xl font-extrabold">My Work Queue</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77736c]">
              Your assigned tasks, customer follow-ups, appointments and
              support work in one place.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void loadQueue()}
              disabled={loadingQueue}
              className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            {canManage && (
              <button
                type="button"
                onClick={() => setShowCreate((current) => !current)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f26b35] px-4 py-2.5 text-sm font-bold text-white"
              >
                <Plus size={16} />
                Assign task
              </button>
            )}
          </div>
        </header>

        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Open work",
              value: counts.open,
              icon: ClipboardList,
            },
            {
              label: "Overdue",
              value: counts.overdue,
              icon: AlertCircle,
            },
            {
              label: "Completed",
              value: counts.completed,
              icon: CheckCircle2,
            },
            {
              label: "Total records",
              value: counts.total,
              icon: UserRound,
            },
          ].map((metric) => {
            const Icon = metric.icon;

            return (
              <article
                key={metric.label}
                className="rounded-xl border border-[#deded9] bg-white p-5"
              >
                <div className="flex items-center justify-between text-sm text-[#77736c]">
                  {metric.label}
                  <Icon size={18} className="text-[#c94d1c]" />
                </div>
                <p className="mt-3 text-3xl font-extrabold">{metric.value}</p>
              </article>
            );
          })}
        </section>

        {showCreate && canManage && (
          <form
            onSubmit={createTask}
            className="mt-7 rounded-xl border border-[#deded9] bg-white p-5 sm:p-7"
          >
            <h2 className="text-lg font-extrabold">Assign a task</h2>
            <p className="mt-1 text-sm text-[#77736c]">
              Tasks are restricted to active members of your organization.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Task title *
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-semibold">
                Assigned employee *
                <select
                  required
                  value={assignedTo}
                  onChange={(event) => setAssignedTo(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select employee</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-semibold">
                Priority
                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as WorkPriority)
                  }
                  className={inputClass}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>

              <label className="text-sm font-semibold">
                Due date and time
                <input
                  type="datetime-local"
                  value={dueAt}
                  onChange={(event) => setDueAt(event.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-semibold sm:col-span-2">
                Description
                <textarea
                  rows={3}
                  maxLength={5000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={creating || members.length === 0}
                className="rounded-lg bg-[#f26b35] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {creating ? "Assigning…" : "Create and assign"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border px-5 py-3 text-sm font-semibold"
              >
                Cancel
              </button>
            </div>

            {members.length === 0 && (
              <p className="mt-3 text-sm text-[#a16207]">
                No active team members could be loaded. Check organization
                membership read permissions before assigning tasks.
              </p>
            )}
          </form>
        )}

        {loadErrors.length > 0 && (
          <section
            role="alert"
            className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5"
          >
            <h2 className="font-bold text-amber-900">
              Some work sources could not be loaded
            </h2>
            <p className="mt-1 text-sm text-amber-900">
              The queue may be incomplete. Review the access policies and
              schema for these sources.
            </p>
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-amber-900">
              {loadErrors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8 rounded-xl border border-[#deded9] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#ecece8] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-extrabold">Assigned work</h2>
              <p className="mt-1 text-sm text-[#77736c]">
                Select a record to continue in its original module.
              </p>
            </div>

            <input
              aria-label="Search assigned work"
              placeholder="Search tasks, customers or references…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-lg border border-[#deded9] px-3 py-2.5 text-sm lg:max-w-sm"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto border-b border-[#ecece8] p-4">
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
                  filter === item.key
                    ? "bg-[#fff0e8] text-[#c94d1c]"
                    : "text-[#77736c] hover:bg-[#f4f4f1]"
                }`}
              >
                {item.label}
                <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs">
                  {item.count}
                </span>
              </button>
            ))}
          </div>

          {loadingQueue ? (
            <div className="p-12 text-center text-sm text-[#77736c]">
              Loading assigned work…
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle2 className="mx-auto text-[#6b886c]" size={30} />
              <h3 className="mt-3 font-bold">No matching work</h3>
              <p className="mt-2 text-sm text-[#77736c]">
                Try another filter or refresh the queue.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#ecece8]">
              {filteredItems.map((item) => (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="flex flex-col gap-4 p-5 transition hover:bg-[#fffaf6] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{item.title}</h3>

                      <span className="rounded-full bg-[#f4f4f1] px-2 py-1 text-[10px] font-bold uppercase tracking-wide">
                        {item.kind}
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-bold ${priorityColor(item.priority)}`}
                      >
                        {item.priority}
                      </span>

                      {isOverdue(item) && (
                        <span className="rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-800">
                          Overdue
                        </span>
                      )}
                    </div>

                    <p className="mt-2 break-words text-sm text-[#77736c]">
                      {item.detail}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#77736c]">
                      <span className="inline-flex items-center gap-1">
                        <ClipboardList size={13} />
                        {prettyStatus(item.status)}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <CalendarClock size={13} />
                        {dateLabel(item.dueAt)}
                      </span>

                      {item.dueAt && (
                        <span className="inline-flex items-center gap-1">
                          <Clock3 size={13} />
                          {new Date(item.dueAt).toLocaleDateString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {item.kind === "task" && item.canUpdate && (
                      <select
                        aria-label={`Update status for ${item.title}`}
                        value={item.status}
                        disabled={savingId === item.id}
                        onChange={(event) =>
                          void changeStatus(
                            item,
                            event.target.value as WorkStatus,
                          )
                        }
                        className="rounded-lg border border-[#deded9] bg-white px-3 py-2 text-sm disabled:opacity-50"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In progress</option>
                        <option value="blocked">Blocked</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    )}

                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] px-3 py-2 text-sm font-bold hover:border-[#f26b35]"
                    >
                      Open record
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="mt-4 text-xs leading-5 text-[#77736c]">
          The queue only displays records returned by the current account's
          database permissions. CRM and support records are updated in their
          original modules so their established workflow rules remain intact.
        </p>
      </div>
    </main>
  );
}