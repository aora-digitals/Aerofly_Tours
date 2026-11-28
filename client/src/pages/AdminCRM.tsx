import { useState, type ReactNode } from "react";
import {
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ClipboardList,
  Clock3,
  Eye,
  Filter,
  Loader2,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CustomerTripPlan from "@/components/admin/CustomerTripPlan";

const ENQUIRY_STATUSES = [
  "new",
  "assigned",
  "contacted",
  "follow_up",
  "qualified",
  "quotation",
  "converted",
  "confirmed",
  "completed",
  "lost",
  "closed",
  "cancelled",
] as const;
const PRIORITIES = ["low", "normal", "high"] as const;

export default function AdminCRM() {
  const { user } = useAuth();
  const [tab, setTab] = useState<
    "dashboard" | "enquiries" | "customers" | "appointments" | "callbacks"
  >("dashboard");
  const allowed = Boolean(user?.permissions.includes("enquiries.read"));

  if (!allowed) {
    return (
      <div className="min-h-[70vh] grid place-items-center">
        <div className="max-w-md rounded-2xl border border-[#deded9] bg-white p-8 text-center">
          <ShieldIcon />
          <h1 className="mt-4 text-xl font-extrabold">
            CRM access is restricted.
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#77736c]">
            Your current AeroFlyy role does not have customer-operations access.
          </p>
          <Link href="/admin" className="btn btn-primary mt-5 inline-flex">
            Back to workspace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 mx-auto min-h-[calc(100vh-2rem)] w-full max-w-[1600px] overflow-hidden rounded-2xl border border-[#deded9] bg-[#f4f4f1] text-[#222321] shadow-sm">
      <header className="border-b border-[#deded9] bg-white px-5 py-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#f26b35]">
              AeroFlyy Tours / CRM
            </div>
            <h1 className="mt-1 font-['Manrope'] text-2xl font-extrabold">
              Customer operations
            </h1>
            <p className="mt-1 max-w-2xl text-[12px] leading-5 text-[#77736c]">
              Manage customer relationships, enquiry follow-ups, appointments
              and callback work without exposing internal CRM data to customers.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="btn btn-ghost inline-flex items-center gap-2"
            >
              <ChevronLeft size={14} /> Workspace
            </Link>
            <Button
              variant="outline"
              onClick={() => window.location.reload()}
              className="gap-2"
            >
              <RefreshCw size={14} /> Refresh
            </Button>
          </div>
        </div>
        <nav className="mt-6 flex gap-1 overflow-x-auto">
          {(
            [
              ["dashboard", "Overview", ClipboardList],
              ["enquiries", "Enquiries", MessageSquareText],
              ["customers", "Customers", UsersRound],
              ["appointments", "Appointments", CalendarDays],
              ["callbacks", "Callbacks", Phone],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold transition ${tab === value ? "bg-[#191a18] text-white" : "text-[#6d6d66] hover:bg-[#f4f1ec]"}`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main className="p-5 sm:p-8">
        {tab === "dashboard" && <CrmDashboard onNavigate={setTab} />}
        {tab === "enquiries" && <Enquiries />}
        {tab === "customers" && <Customers />}
        {tab === "appointments" && <Appointments />}
        {tab === "callbacks" && <Callbacks />}
      </main>
    </div>
  );
}

function CrmDashboard({
  onNavigate,
}: {
  onNavigate: (
    tab: "dashboard" | "enquiries" | "customers" | "appointments" | "callbacks",
  ) => void;
}) {
  const { data, isLoading, error } = trpc.crm.dashboard.useQuery();
  if (isLoading) return <Loading label="Loading CRM operating picture…" />;
  if (error) return <ErrorState message={error.message} />;
  const cards = [
    ["New enquiries", data?.newEnquiries ?? 0, MessageSquareText, "enquiries"],
    [
      "Pending pipeline",
      data?.pendingEnquiries ?? 0,
      ClipboardList,
      "enquiries",
    ],
    ["Assigned work", data?.assignedEnquiries ?? 0, UsersRound, "enquiries"],
    ["Follow-ups due", data?.followUpsDue ?? 0, Clock3, "enquiries"],
    [
      "Today's appointments",
      data?.todayAppointments ?? 0,
      CalendarDays,
      "appointments",
    ],
    ["Pending callbacks", data?.pendingCallbacks ?? 0, Phone, "callbacks"],
    ["Converted", data?.convertedEnquiries ?? 0, Eye, "enquiries"],
    ["Lost", data?.lostEnquiries ?? 0, Filter, "enquiries"],
  ] as const;
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, Icon, target]) => (
          <button
            key={label}
            onClick={() => onNavigate(target as any)}
            className="rounded-xl border border-[#deded9] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#f2b59a] hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
                {label}
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#fff0e8] text-[#f26b35]">
                <Icon size={15} />
              </span>
            </div>
            <div className="mt-5 font-['Manrope'] text-3xl font-extrabold">
              {value}
            </div>
          </button>
        ))}
      </div>
      <div className="mt-7 grid gap-6 lg:grid-cols-3">
        <OpsCard
          title="Today"
          copy="Appointments and follow-ups that need attention today."
          icon={CalendarDays}
          onClick={() => onNavigate("appointments")}
        />
        <OpsCard
          title="Lead pipeline"
          copy="Move enquiries from new to qualified, quotation, conversion or closure."
          icon={MessageSquareText}
          onClick={() => onNavigate("enquiries")}
        />
        <OpsCard
          title="Customer context"
          copy="Open a customer record and review preferences, requests and travel activity."
          icon={UsersRound}
          onClick={() => onNavigate("customers")}
        />
      </div>
    </div>
  );
}

function Enquiries() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const query = trpc.crm.enquiries.useQuery({
    page,
    pageSize: 20,
    search: search || undefined,
    status: status === "all" ? undefined : (status as any),
    priority: priority === "all" ? undefined : (priority as any),
  });
  const detail = trpc.crm.enquiry.useQuery(
    { id: selected! },
    { enabled: selected !== null },
  );
  
const offerSummary = trpc.crm.enquiryOffers.useQuery(
  { enquiryId: selected! },
  { enabled: selected !== null },
);

  const utils = trpc.useUtils();
  const update = trpc.crm.updateEnquiry.useMutation({
    onSuccess: () => {
      toast.success("Enquiry updated");
      utils.crm.enquiries.invalidate();
      utils.crm.enquiry.invalidate();
      utils.crm.dashboard.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const assign = trpc.crm.assignEnquiry.useMutation({
    onSuccess: () => {
      toast.success("Enquiry assigned");
      utils.crm.enquiries.invalidate();
      utils.crm.enquiry.invalidate();
      utils.crm.dashboard.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const note = trpc.crm.addEnquiryNote.useMutation({
    onSuccess: () => {
      toast.success("Internal note added");
      utils.crm.enquiry.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const staff = trpc.crm.staff.useQuery();
  const departments = trpc.crm.departments.useQuery();

  return (
    <section>
      <Toolbar
        title="Enquiry pipeline"
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Search reference, customer, phone or destination…"
      >
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ENQUIRY_STATUSES.map((item) => (
              <SelectItem key={item} value={item}>
                {labelize(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={priority}
          onValueChange={(value) => {
            setPriority(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {PRIORITIES.map((item) => (
              <SelectItem key={item} value={item}>
                {labelize(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Toolbar>
      {query.isLoading ? (
        <Loading label="Loading enquiries…" />
      ) : query.error ? (
        <ErrorState message={query.error.message} />
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-[#deded9] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-[#ecece8] bg-[#faf9f6]">
                  <tr>
                    {[
                      "Customer",
                      "Interest",
                      "Status",
                      "Priority",
                      "Assigned",
                      "Follow-up",
                      "Created",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-[#92928b]"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ecece8]">
                  {query.data?.items.length ? (
                    query.data.items.map((item: any) => (
                      <tr
                        key={item.id}
                        onClick={() => setSelected(item.id)}
                        className="cursor-pointer hover:bg-[#fffaf6]"
                      >
                        <td className="px-4 py-4">
                          <div className="text-[12px] font-bold">
                            {item.name}
                          </div>
                          <div className="mt-1 text-[10px] text-[#92928b]">
                            {item.reference} · {item.phone}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-[11px] text-[#5f5f59]">
                          {item.destination || "Custom trip"}
                          <div className="mt-1 text-[10px] text-[#92928b]">
                            {item.travelDates || "Dates pending"}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge value={item.status} />
                        </td>
                        <td className="px-4 py-4">
                          <PriorityBadge value={item.priority} />
                        </td>
                        <td className="px-4 py-4 text-[11px]">
                          {item.assignee?.full_name || (
                            <span className="text-[#aaa49c]">Unassigned</span>
                          )}
                          <div className="mt-1 text-[10px] text-[#92928b]">
                            {item.department?.name || "No department"}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-[10px] text-[#6f6c66]">
                          {item.followUpAt
                            ? new Date(item.followUpAt).toLocaleString()
                            : "—"}
                        </td>
                        <td className="px-4 py-4 text-[10px] text-[#92928b]">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={7}
                        className="p-12 text-center text-sm text-[#92928b]"
                      >
                        No enquiries match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination
            page={page}
            totalPages={query.data?.totalPages ?? 1}
            onChange={setPage}
            total={query.data?.total ?? 0}
          />
        </>
      )}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="!fixed !left-1/2 !top-1/2 !z-[100] !w-[calc(100vw-2rem)] !max-w-4xl !-translate-x-1/2 !-translate-y-1/2 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-[#e5e1da] bg-white text-[#222321] opacity-100 shadow-2xl backdrop-blur-none p-5 sm:p-7">
          <DialogHeader>
            <DialogTitle>Enquiry details</DialogTitle>
            <DialogDescription>
              Operational customer context, assignment, status and internal
              history.
            </DialogDescription>
          </DialogHeader>
          {detail.isLoading ? (
            <Loading label="Loading enquiry…" />
          ) : detail.error ? (
            <ErrorState message={detail.error.message} />
          ) : (
            detail.data?.enquiry && (
              <EnquiryDetail
                key={detail.data.enquiry.id}
                detail={detail.data}
                staff={staff.data ?? []}
                 offerSummary={offerSummary.data}
                departments={departments.data ?? []}
                onUpdate={(input) => update.mutate(input)}
                onAssign={(input) => assign.mutate(input)}
                onNote={(body) =>
                  note.mutate({ enquiryId: detail.data!.enquiry.id, body })
                }
                busy={update.isPending || assign.isPending || note.isPending}
                staffLoading={staff.isLoading}
                staffError={staff.error?.message}
                departmentsLoading={departments.isLoading}
                departmentsError={departments.error?.message}
              />
            )
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function EnquiryDetail({
  detail,
  staff,
  departments,
  offerSummary,
  onUpdate,
  onAssign,
  onNote,
  busy,
  staffLoading,
  staffError,
  departmentsLoading,
  departmentsError,
}: {
  detail: any;
  staff: any[];
  departments: any[];
  offerSummary?: {
    current: {
      id: number;
      reference: string;
      status: string;
      customer_response: string;
      customer_response_note: string | null;
      offer_version: number;
      total: number;
      currency: string;
      response_at: string | null;
    } | null;
    hasChangeRequest: boolean;
    changeRequestMessage: string | null;
  };
  onUpdate: (input: any) => void;
  onAssign: (input: any) => void;
  onNote: (body: string) => void;
  busy: boolean;
  staffLoading: boolean;
  staffError?: string;
  departmentsLoading: boolean;
  departmentsError?: string;
}) {
  const item = detail.enquiry;
  const [note, setNote] = useState("");
  const [employee, setEmployee] = useState(item.assigned_employee_id ?? "none");
  const [department, setDepartment] = useState(
    item.assigned_department_id ?? "none",
  );
  return (
    <div className="space-y-6">
     {!offerSummary?.current ? (
      <div className="flex flex-col gap-3 rounded-xl border border-[#f1d3c4] bg-[#fffaf6] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-extrabold">
            Ready to prepare a proposal?
          </div>
          <p className="mt-1 text-xs leading-5 text-[#77736c]">
            Create a staff-issued booking offer linked to this enquiry. The
            customer can review it before payment becomes available.
          </p>
        </div>
        <Link
          href={`/admin/booking-offers/new?enquiryId=${encodeURIComponent(String(item.id))}`}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#f26b35] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#d95727] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b35] focus-visible:ring-offset-2"
        >
          <CalendarCheck size={16} /> Issue booking offer
        </Link>
      </div>
    ):(
      <section className="rounded-xl border border-[#f1c0aa] bg-[#fff8f3] p-4">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
        Booking offer
      </div>
      <div className="mt-1 text-sm font-bold">
        {offerSummary?.current
          ? `${offerSummary.current.reference} · Version ${offerSummary.current.offer_version}`
          : "No booking offer issued"}
      </div>
    </div>

    {offerSummary?.hasChangeRequest && (
      <span className="rounded-full bg-[#ffeadc] px-3 py-1 text-xs font-bold text-[#9a3e17]">
        Changes Requested
      </span>
    )}
  </div>

  {offerSummary?.hasChangeRequest && (
    <div className="mt-4 rounded-lg border border-[#f1c0aa] bg-white p-3">
      <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#9a3e17]">
        Customer's requested changes
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#4e4e49]">
        {offerSummary.changeRequestMessage ||
          "The customer requested changes but did not provide a message."}
      </p>
      {offerSummary.current?.response_at && (
        <p className="mt-2 text-[10px] text-[#92928b]">
          Received{" "}
          {new Date(
            offerSummary.current.response_at,
          ).toLocaleString()}
        </p>
      )}
    </div>
  )}

  {offerSummary?.current && (
    <div className="mt-3 text-xs text-[#77736c]">
      Current offer total:{" "}
      {new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: offerSummary.current.currency || "INR",
      }).format(Number(offerSummary.current.total ?? 0))}
    </div>
  )}

  {offerSummary?.current && (
    <a
      href={`/admin/booking-offers/new?enquiryId=${item.id}`}
      className="mt-4 inline-flex rounded-full bg-[#f26b35] px-4 py-2 text-xs font-bold text-white hover:bg-[#d95727]"
    >
      {offerSummary.hasChangeRequest
        ? "Revise and resend offer"
        : "Open booking offer"}
    </a>
  )}
</section>
    )}
      <div className="grid gap-4 md:grid-cols-3">
        <Info label="Customer" value={item.name} />
        <Info label="Reference" value={item.reference} />
        <div className="flex flex-col gap-2">
  <Info
    label="Email"
    value={item.email || "No email"}
  />

  <Info
    label="Phone"
    value={item.phone || "No phone"}
  />
</div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <FieldBlock label="Status">
          <Select
            value={item.status}
            onValueChange={(value) => onUpdate({ id: item.id, status: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ENQUIRY_STATUSES.map((x) => (
                <SelectItem key={x} value={x}>
                  {labelize(x)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldBlock>
        <FieldBlock label="Priority">
          <Select
            value={item.priority}
            onValueChange={(value) =>
              onUpdate({ id: item.id, priority: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((x) => (
                <SelectItem key={x} value={x}>
                  {labelize(x)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldBlock>
      </div>
      <div className="rounded-xl border border-[#ecece8] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
              Assignment
            </div>
            <p className="mt-1 text-xs text-[#77736c]">
              Choose an active organization member and the department
              responsible for this enquiry.
            </p>
          </div>
          <div className="text-[10px] text-[#92928b]">
            {staffLoading
              ? "Loading members…"
              : `${staff.length} eligible member${staff.length === 1 ? "" : "s"}`}
          </div>
        </div>
        {staffError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800"
          >
            Could not load members: {staffError}. Check the CRM staff query and
            organization membership permissions.
          </div>
        )}
        {departmentsError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800"
          >
            Could not load departments: {departmentsError}.
          </div>
        )}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <FieldBlock label="Assign to member">
            <Select
              value={employee}
              onValueChange={setEmployee}
              disabled={
                staffLoading || Boolean(staffError) || staff.length === 0
              }
            >
              <SelectTrigger className="h-11 w-full bg-white">
                <SelectValue
                  placeholder={
                    staffLoading ? "Loading members…" : "Select a team member"
                  }
                />
              </SelectTrigger>
              <SelectContent
                position="popper"
                className="z-[120] max-h-64 border border-[#deded9] bg-white text-[#222321] opacity-100 shadow-xl backdrop-blur-none"
              >
                {staff.map((person: any) => (
                  <SelectItem key={person.id} value={String(person.id)}>
                    {person.full_name || person.email || "Unnamed staff"}
                    {person.phone ? ` · ${person.phone}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!staffLoading && !staffError && staff.length === 0 && (
              <p className="text-xs leading-5 text-amber-700">
                No eligible members were returned. Confirm staff roles and
                active organization memberships.
              </p>
            )}
          </FieldBlock>
          <FieldBlock label="Department">
            <Select
              value={department}
              onValueChange={setDepartment}
              disabled={
                departmentsLoading ||
                Boolean(departmentsError) ||
                departments.length === 0
              }
            >
              <SelectTrigger className="h-11 w-full bg-white">
                <SelectValue
                  placeholder={
                    departmentsLoading
                      ? "Loading departments…"
                      : "Select department"
                  }
                />
              </SelectTrigger>
              <SelectContent
                position="popper"
                className="z-[120] max-h-64 border border-[#deded9] bg-white text-[#222321] opacity-100 shadow-xl backdrop-blur-none"
              >
                {departments.map((dept: any) => (
                  <SelectItem key={dept.id} value={String(dept.id)}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!departmentsLoading &&
              !departmentsError &&
              departments.length === 0 && (
                <p className="text-xs leading-5 text-amber-700">
                  No departments are configured for assignment.
                </p>
              )}
          </FieldBlock>
        </div>
        <Button
          className="mt-4 min-h-11 w-full bg-[#f26b35] hover:bg-[#d95727] sm:w-auto"
          disabled={
            busy ||
            staffLoading ||
            departmentsLoading ||
            Boolean(staffError) ||
            Boolean(departmentsError) ||
            employee === "none" ||
            department === "none"
          }
          onClick={() =>
            onAssign({
              enquiryId: item.id,
              employeeId: employee,
              departmentId: department,
            })
          }
        >
          {busy ? (
            <>
              <Loader2 size={15} className="mr-2 animate-spin" /> Saving
              assignment…
            </>
          ) : (
            "Assign / reassign enquiry"
          )}
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Info label="Destination" value={item.destination || "Custom trip"} />
        <Info
          label="Travel dates"
          value={item.travelDates || "Not specified"}
        />
        <Info label="Travellers" value={String(item.travellers ?? "—")} />
        <Info label="Budget" value={item.budget || "Not specified"} />
      </div>
 

{item.message && (
  <div className="rounded-xl border border-[#e8e2d8] bg-[#faf7f1] p-4 text-[12px] leading-6 text-[#5f5f59]">
    <div className="mb-3 text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
      Customer message
    </div>

    <div className="whitespace-pre-wrap break-words">
      <CustomerTripPlan message={item.message} />
    </div>
  </div>
)}



      <div>
        <div className="text-[11px] font-bold uppercase tracking-[.13em] text-[#92928b]">
          Internal notes
        </div>
        <div className="mt-3 space-y-2">
          {detail.notes.length ? (
            detail.notes.map((n: any) => (
              <div
                key={n.id}
                className="rounded-xl border border-[#ecece8] p-3"
              >
                <div className="text-[11px] leading-5 text-[#4e4e49]">
                  {n.body}
                </div>
                <div className="mt-2 text-[10px] text-[#92928b]">
                  {n.author?.full_name || "Staff"} ·{" "}
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
            ))
          ) : (
            <div className="text-[12px] text-[#aaa49c]">
              No internal notes yet.
            </div>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add an internal follow-up note…"
          />
          <Button
            variant="outline"
            disabled={busy || !note.trim()}
            onClick={() => {
              onNote(note.trim());
              setNote("");
            }}
          >
            Add note
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Timeline title="Communication history" items={detail.communications} />
        <Timeline
          title="Assignment history"
          items={detail.assignments.map((x: any) => ({
            ...x,
            summary: `${x.employee?.full_name || "Unassigned"} · ${x.department?.name || "No department"}`,
            created_at: x.assigned_at,
          }))}
        />
      </div>
    </div>
  );
}

function Customers() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const query = trpc.crm.customers.useQuery({
    page,
    pageSize: 20,
    search: search || undefined,
  });
  const detail = trpc.crm.customer.useQuery(
    { id: selected! },
    { enabled: Boolean(selected) },
  );
  return (
    <section>
      <Toolbar
        title="Customers"
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Search customer name or phone…"
      />
      {query.isLoading ? (
        <Loading label="Loading customers…" />
      ) : query.error ? (
        <ErrorState message={query.error.message} />
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-[#deded9] bg-white">
            <table className="w-full text-left">
              <thead className="border-b border-[#ecece8] bg-[#faf9f6]">
                <tr>
                  {[
                    "Customer",
                    "Contact",
                    "Language",
                    "Currency",
                    "Joined",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-[#92928b]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ecece8]">
                {query.data?.items.length ? (
                  query.data.items.map((item: any) => (
                    <tr
                      key={item.id}
                      onClick={() => setSelected(item.id)}
                      className="cursor-pointer hover:bg-[#fffaf6]"
                    >
                      <td className="px-5 py-4">
                        <div className="text-[12px] font-bold">
                          {item.full_name || "Unnamed customer"}
                        </div>
                        <div className="mt-1 text-[10px] text-[#92928b]">
                          {item.id}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[11px]">
                        {item.email || item.phone || "—"}
                        <div className="mt-1 text-[10px] text-[#92928b]">
                          {item.email ? item.phone || "No phone" : ""}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[11px]">
                        {item.preferred_language}
                      </td>
                      <td className="px-5 py-4 text-[11px]">
                        {item.preferred_currency}
                      </td>
                      <td className="px-5 py-4 text-[10px] text-[#92928b]">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-12 text-center text-sm text-[#92928b]"
                    >
                      No customers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={query.data?.totalPages ?? 1}
            onChange={setPage}
            total={query.data?.total ?? 0}
          />
        </>
      )}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="!fixed !left-1/2 !top-1/2 !z-[100] !w-[calc(100vw-2rem)] !max-w-4xl !-translate-x-1/2 !-translate-y-1/2 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-[#e5e1da] bg-white text-[#222321] opacity-100 shadow-2xl backdrop-blur-none p-5 sm:p-7">
          <DialogHeader>
            <DialogTitle>Customer profile</DialogTitle>
            <DialogDescription>
              Customer context available to your CRM role.
            </DialogDescription>
          </DialogHeader>
          {detail.isLoading ? (
            <Loading label="Loading customer…" />
          ) : detail.error ? (
            <ErrorState message={detail.error.message} />
          ) : (
            detail.data && <CustomerDetail data={detail.data} />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function CustomerDetail({ data }: { data: any }) {
  const p = data.profile;

  const displayDate = (value?: string | null) => {
    if (!value) return "Date not set";

    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleDateString();
  };

  const displayDateTime = (value?: string | null) => {
    if (!value) return "Date not set";

    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleString();
  };

  const readableValue = (
    value: unknown,
    fallback = "Not available",
  ): string => {
    if (value === null || value === undefined || value === "") {
      return fallback;
    }

    return String(value);
  };

  const isUuid = (value: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );

  const readableReference = (
    reference: unknown,
    fallbackLabel: string,
  ) => {
    const value = String(reference ?? "").trim();

    if (!value || isUuid(value)) return fallbackLabel;
    return value;
  };

  return (
    <div className="space-y-6">
      {/* Customer profile */}
      <div className="grid gap-4 md:grid-cols-5">
        <Info label="Name" value={p?.full_name || "Unnamed customer"} />
        <Info label="Email" value={p?.email || "Not provided"} />
        <Info label="Phone" value={p?.phone || "Not provided"} />
        <Info
          label="Language"
          value={p?.preferred_language || "Not set"}
        />
        <Info
          label="Currency"
          value={p?.preferred_currency || "Not set"}
        />
      </div>

      {/* Preferences and wishlist */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-[#ecece8] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
            Preferences
          </div>

          <div className="mt-3 space-y-2 text-[11px] text-[#5f5f59]">
            <div>
              Scope: {readableValue(data.preferences?.travel_scope, "Not set")}
            </div>

            <div>
              Destinations:{" "}
              {(data.preferences?.preferred_destinations ?? []).join(", ") ||
                "Not set"}
            </div>

            <div>
              Styles:{" "}
              {(data.preferences?.travel_styles ?? []).join(", ") ||
                "Not set"}
            </div>

            <div>
              Budget: {data.preferences?.budget_min ?? "—"} –{" "}
              {data.preferences?.budget_max ?? "—"}
            </div>

            <div>
              Duration: {data.preferences?.duration_min_days ?? "—"} –{" "}
              {data.preferences?.duration_max_days ?? "—"} days
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#ecece8] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
            Wishlist
          </div>

          <div className="mt-3 space-y-3">
            {data.wishlist?.length ? (
              data.wishlist.map((item: any) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#fafaf8] p-3"
                >
                  <div className="text-sm font-medium text-[#30302c]">
                    {item.tours?.title || "Tour details unavailable"}
                  </div>

                  {item.tours?.slug && (
                    <div className="mt-1 text-[11px] text-[#92928b]">
                      Tour: {item.tours.slug}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-[11px] text-[#92928b]">
                No saved tours.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Enquiries, appointments and callbacks */}
      <div className="grid gap-6 md:grid-cols-3">
        <section className="rounded-xl border border-[#ecece8] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
            Enquiries
          </div>

          <div className="mt-3 space-y-3">
            {data.enquiries?.length ? (
              data.enquiries.map((item: any) => (
                <div key={item.id} className="border-b border-[#ecece8] pb-3">
                  <div className="text-sm font-medium text-[#30302c]">
                    {readableReference(item.reference, "Enquiry")}
                  </div>
                  <div className="mt-1 text-[11px] text-[#5f5f59]">
                    Destination: {item.destination || "Custom trip"}
                  </div>
                  <div className="text-[11px] text-[#5f5f59]">
                    Status: {readableValue(item.status)}
                  </div>
                  <div className="text-[11px] text-[#92928b]">
                    Created: {displayDate(item.createdAt)}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-[11px] text-[#92928b]">
                No enquiries found.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[#ecece8] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
            Appointments
          </div>

          <div className="mt-3 space-y-3">
            {data.appointments?.length ? (
              data.appointments.map((item: any) => (
                <div key={item.id} className="border-b border-[#ecece8] pb-3">
                  <div className="text-sm font-medium text-[#30302c]">
                    {item.purpose || "Customer appointment"}
                  </div>
                  <div className="mt-1 text-[11px] text-[#5f5f59]">
                    Reference:{" "}
                    {readableReference(item.reference, "Appointment")}
                  </div>
                  <div className="text-[11px] text-[#5f5f59]">
                    Scheduled: {displayDateTime(item.appointmentAt)}
                  </div>
                  <div className="text-[11px] text-[#5f5f59]">
                    Status: {readableValue(item.status)}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-[11px] text-[#92928b]">
                No appointments found.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[#ecece8] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
            Callbacks
          </div>

          <div className="mt-3 space-y-3">
            {data.callbacks?.length ? (
              data.callbacks.map((item: any) => (
                <div key={item.id} className="border-b border-[#ecece8] pb-3">
                  <div className="text-sm font-medium text-[#30302c]">
                    {item.reason || "Callback request"}
                  </div>
                  <div className="mt-1 text-[11px] text-[#5f5f59]">
                    Reference:{" "}
                    {readableReference(item.reference, "Callback")}
                  </div>
                  <div className="text-[11px] text-[#5f5f59]">
                    Preferred time: {displayDateTime(item.preferredAt)}
                  </div>
                  <div className="text-[11px] text-[#5f5f59]">
                    Status: {readableValue(item.status)}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-[11px] text-[#92928b]">
                No callback requests found.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Customer activity */}
      <section className="rounded-xl border border-[#ecece8] p-4">
        <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
          Customer activity
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {data.activity?.length ? (
            data.activity.slice(0, 12).map((item: any) => (
              <div
                key={item.id}
                className="rounded-lg bg-[#fafaf8] p-3 text-[11px] text-[#5f5f59]"
              >
                <div className="font-medium text-[#30302c]">
                  {labelize(item.activity_type)}
                </div>
                <div className="mt-1">
                  Type: {labelize(item.entity_type || "General activity")}
                </div>
                <div className="mt-1 text-[#92928b]">
                  {displayDateTime(item.created_at)}
                </div>
              </div>
            ))
          ) : (
            <div className="text-[11px] text-[#92928b]">
              No customer activity recorded.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Appointments() {
  const query = trpc.crm.appointments.useQuery({ page: 1, pageSize: 50 });
  const staff = trpc.crm.staff.useQuery();
  const departments = trpc.crm.departments.useQuery();
  const utils = trpc.useUtils();
  const update = trpc.crm.updateAppointment.useMutation({
    onSuccess: () => {
      toast.success("Appointment updated");
      utils.crm.appointments.invalidate();
      utils.crm.dashboard.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const note = trpc.crm.addAppointmentNote.useMutation({
    onSuccess: () => toast.success("Internal appointment note added"),
    onError: (e) => toast.error(e.message),
  });
  if (query.isLoading) return <Loading label="Loading appointments…" />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <section>
      <SectionTitle
        title="Appointments"
        copy="Manage requested, confirmed and completed customer conversations."
      />
      <div className="space-y-3">
        {query.data?.items.length ? (
          query.data.items.map((item: any) => (
            <AppointmentRow
              key={item.id}
              item={item}
              staff={staff.data ?? []}
              departments={departments.data ?? []}
              busy={update.isPending}
              onSave={(input) => update.mutate(input)}
              onNote={(body) => note.mutate({ appointmentId: item.id, body })}
            />
          ))
        ) : (
          <EmptyState
            title="No appointments"
            copy="The operational queue is clear."
          />
        )}
      </div>
    </section>
  );
}

function AppointmentRow({
  item,
  staff,
  departments,
  busy,
  onSave,
  onNote,
}: {
  item: any;
  staff: any[];
  departments: any[];
  busy: boolean;
  onSave: (input: any) => void;
  onNote: (body: string) => void;
}) {
  const [status, setStatus] = useState(item.status);
  const [employee, setEmployee] = useState(item.assigned_employee_id ?? "none");
  const [department, setDepartment] = useState(
    item.assigned_department_id ?? "none",
  );
  const [link, setLink] = useState(item.meetingLink ?? "");
  const [note, setNote] = useState("");
  return (
    <article className="rounded-xl border border-[#deded9] bg-white p-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
              {item.reference}
            </span>
            <StatusBadge value={item.status} />
          </div>
          <div className="mt-2 text-[13px] font-extrabold">
            {item.name} · {item.purpose}
          </div>
          <div className="mt-1 text-[11px] text-[#77736c]">
            {item.email} · {item.phone}
          </div>
          <div className="mt-2 text-[11px] text-[#3f9b86]">
            {new Date(item.appointmentAt).toLocaleString()} · {item.mode} ·{" "}
            {item.durationMinutes} min
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                "requested",
                "confirmed",
                "rescheduled",
                "completed",
                "cancelled",
                "no_show",
              ].map((x) => (
                <SelectItem key={x} value={x}>
                  {labelize(x)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            disabled={busy}
            onClick={() =>
              onSave({
                id: item.id,
                status,
                assignedEmployeeId: employee === "none" ? null : employee,
                assignedDepartmentId: department === "none" ? null : department,
                meetingLink: link || null,
              })
            }
            className="bg-[#f26b35] hover:bg-[#d95727]"
          >
            Save
          </Button>
        </div>
      </div>
      <div className="mt-4 grid gap-2 md:grid-cols-3">
        <Select value={employee} onValueChange={setEmployee}>
          <SelectTrigger>
            <SelectValue placeholder="Employee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Unassigned</SelectItem>
            {staff.map((x: any) => (
              <SelectItem key={x.id} value={x.id}>
                {x.full_name || "Unnamed staff"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger>
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No department</SelectItem>
            {departments.map((x: any) => (
              <SelectItem key={x.id} value={x.id}>
                {x.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Meeting link (optional)"
        />
      </div>
      <div className="mt-3 flex gap-2">
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Internal appointment note…"
        />
        <Button
          variant="outline"
          disabled={!note.trim()}
          onClick={() => {
            onNote(note.trim());
            setNote("");
          }}
        >
          Add note
        </Button>
      </div>
    </article>
  );
}

function Callbacks() {
  const query = trpc.crm.callbacks.useQuery({ page: 1, pageSize: 50 });
  const staff = trpc.crm.staff.useQuery();
  const departments = trpc.crm.departments.useQuery();
  const utils = trpc.useUtils();
  const update = trpc.crm.updateCallback.useMutation({
    onSuccess: () => {
      toast.success("Callback updated");
      utils.crm.callbacks.invalidate();
      utils.crm.dashboard.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const note = trpc.crm.addCallbackNote.useMutation({
    onSuccess: () => toast.success("Internal callback note added"),
    onError: (e) => toast.error(e.message),
  });
  if (query.isLoading) return <Loading label="Loading callbacks…" />;
  if (query.error) return <ErrorState message={query.error.message} />;
  return (
    <section>
      <SectionTitle
        title="Callback requests"
        copy="Prioritize and work customer callback requests from one queue."
      />
      <div className="space-y-3">
        {query.data?.items.length ? (
          query.data.items.map((item: any) => (
            <CallbackRow
              key={item.id}
              item={item}
              staff={staff.data ?? []}
              departments={departments.data ?? []}
              busy={update.isPending}
              onSave={(input) => update.mutate(input)}
              onNote={(body) => note.mutate({ callbackId: item.id, body })}
            />
          ))
        ) : (
          <EmptyState
            title="No callback requests"
            copy="The callback queue is clear."
          />
        )}
      </div>
    </section>
  );
}

function CallbackRow({
  item,
  staff,
  departments,
  busy,
  onSave,
  onNote,
}: {
  item: any;
  staff: any[];
  departments: any[];
  busy: boolean;
  onSave: (input: any) => void;
  onNote: (body: string) => void;
}) {
  const [status, setStatus] = useState(item.status);
  const [priority, setPriority] = useState(item.priority);
  const [employee, setEmployee] = useState(item.assigned_employee_id ?? "none");
  const [department, setDepartment] = useState(
    item.assigned_department_id ?? "none",
  );
  const [note, setNote] = useState("");
  return (
    <article className="rounded-xl border border-[#deded9] bg-white p-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
              {item.reference}
            </span>
            <StatusBadge value={item.status} />
            <PriorityBadge value={item.priority} />
          </div>
          <div className="mt-2 text-[13px] font-extrabold">
            {item.name} · {item.reason}
          </div>
          <div className="mt-1 text-[11px] text-[#77736c]">
            {item.email} · {item.phone}
          </div>
          <div className="mt-2 text-[11px] text-[#3f9b86]">
            {item.preferredAt
              ? new Date(item.preferredAt).toLocaleString()
              : "Time to be confirmed"}
          </div>
        </div>
        <Button
          disabled={busy}
          onClick={() =>
            onSave({
              id: item.id,
              status,
              priority,
              assignedEmployeeId: employee === "none" ? null : employee,
              assignedDepartmentId: department === "none" ? null : department,
            })
          }
          className="bg-[#f26b35] hover:bg-[#d95727]"
        >
          Save
        </Button>
      </div>
      <div className="mt-4 grid gap-2 md:grid-cols-4">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[
              "requested",
              "pending",
              "assigned",
              "in_progress",
              "scheduled",
              "completed",
              "cancelled",
            ].map((x) => (
              <SelectItem key={x} value={x}>
                {labelize(x)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRIORITIES.map((x) => (
              <SelectItem key={x} value={x}>
                {labelize(x)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={employee} onValueChange={setEmployee}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Unassigned</SelectItem>
            {staff.map((x: any) => (
              <SelectItem key={x.id} value={x.id}>
                {x.full_name || "Unnamed staff"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No department</SelectItem>
            {departments.map((x: any) => (
              <SelectItem key={x.id} value={x.id}>
                {x.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="mt-3 flex gap-2">
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Internal callback note…"
        />
        <Button
          variant="outline"
          disabled={!note.trim()}
          onClick={() => {
            onNote(note.trim());
            setNote("");
          }}
        >
          Add note
        </Button>
      </div>
    </article>
  );
}

function Toolbar({
  title,
  search,
  onSearch,
  placeholder,
  children,
}: {
  title: string;
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div>
        <h2 className="font-['Manrope'] text-xl font-extrabold">{title}</h2>
        <p className="mt-1 text-[11px] text-[#92928b]">
          Server-side filtering and paginated results.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#aaa49c]"
            size={14}
          />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={placeholder}
            className="w-[280px] pl-9"
          />
        </div>
        {children}
      </div>
    </div>
  );
}
function SectionTitle({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="mb-5">
      <h2 className="font-['Manrope'] text-xl font-extrabold">{title}</h2>
      <p className="mt-1 text-[11px] text-[#92928b]">{copy}</p>
    </div>
  );
}
function OpsCard({
  title,
  copy,
  icon: Icon,
  onClick,
}: {
  title: string;
  copy: string;
  icon: typeof CalendarDays;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl border border-[#deded9] bg-white p-6 text-left transition hover:-translate-y-0.5 hover:border-[#f2b59a]"
    >
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#fff0e8] text-[#f26b35]">
        <Icon size={16} />
      </span>
      <h3 className="mt-4 font-extrabold">{title}</h3>
      <p className="mt-1 text-[12px] leading-5 text-[#77736c]">{copy}</p>
    </button>
  );
}
function Timeline({ title, items }: { title: string; items: any[] }) {
  return (
    <section className="rounded-xl border border-[#ecece8] p-4">
      <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
        {title}
      </div>
      <div className="mt-3 space-y-3">
        {items.length ? (
          items.slice(0, 8).map((x: any, i: number) => (
            <div key={x.id ?? i} className="border-l-2 border-[#f2b59a] pl-3">
              <div className="text-[11px] font-bold">
                {x.summary || labelize(x.event_type || x.action || "Activity")}
              </div>
              <div className="mt-1 text-[10px] text-[#92928b]">
                {new Date(x.created_at || x.assigned_at).toLocaleString()}
              </div>
            </div>
          ))
        ) : (
          <div className="text-[11px] text-[#aaa49c]">No history yet.</div>
        )}
      </div>
    </section>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#faf7f1] p-3">
      <div className="text-[9px] font-bold uppercase tracking-[.12em] text-[#92928b]">
        {label}
      </div>
      <div className="mt-1 text-[12px] font-semibold text-[#4e4e49] break-words">
        {value}
      </div>
    </div>
  );
}
function FieldBlock({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#92928b]">
        {label}
      </div>
      {children}
    </div>
  );
}
function MiniList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-xl border border-[#ecece8] p-4">
      <div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#92928b]">
        {title}
      </div>
      <div className="mt-3 space-y-2">
        {items.length ? (
          items.slice(0, 8).map((x, i) => (
            <div key={i} className="text-[11px] text-[#5f5f59]">
              {x}
            </div>
          ))
        ) : (
          <div className="text-[11px] text-[#92928b]">None.</div>
        )}
      </div>
    </section>
  );
}
function Pagination({
  page,
  totalPages,
  onChange,
  total,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
  total: number;
}) {
  return (
    <div className="mt-4 flex items-center justify-between text-[11px] text-[#77736c]">
      <span>
        {total} record{total === 1 ? "" : "s"}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <span>
          Page {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
function StatusBadge({ value }: { value: string }) {
  return (
    <Badge
      variant="outline"
      className="border-[#e8e4dd] bg-[#faf7f1] text-[9px] uppercase tracking-[.08em]"
    >
      {labelize(value)}
    </Badge>
  );
}
function PriorityBadge({ value }: { value: string }) {
  return (
    <Badge
      variant="outline"
      className={`text-[9px] uppercase tracking-[.08em] ${value === "high" ? "border-[#f1c0aa] bg-[#fff0e8] text-[#c94d1c]" : "border-[#e8e4dd] bg-white text-[#77736c]"}`}
    >
      {value}
    </Badge>
  );
}
function Loading({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-[#deded9] bg-white p-12 text-center">
      <Loader2 className="mx-auto animate-spin text-[#f26b35]" size={20} />
      <p className="mt-3 text-[12px] text-[#77736c]">{label}</p>
    </div>
  );
}
function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-[#f0c9b8] bg-[#fff8f3] p-6 text-sm text-[#8a3d21]">
      {message}
    </div>
  );
}
function EmptyState({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#dcd4c9] bg-white p-12 text-center">
      <div className="font-extrabold">{title}</div>
      <p className="mt-2 text-[12px] text-[#77736c]">{copy}</p>
    </div>
  );
}
function labelize(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
function ShieldIcon() {
  return (
    <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#fff0e8] text-[#f26b35]">
      <UserRound size={20} />
    </div>
  );
}
