import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CircleDollarSign,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  MessageCircle,
  ShieldCheck,
  Users,
  UserRoundCog,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  normalizeStaffRole,
  STAFF_ROLE_DESCRIPTIONS,
  STAFF_ROLE_LABELS,
  type WorkspacePermission,
} from "@shared/types";

type AdminModule = {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: typeof LayoutDashboard;
  permissions: string[];
  workspace?: WorkspacePermission;
};

const modules: AdminModule[] = [
  {
    id: "work",
    title: "My work queue",
    description: "Open assigned work and operational follow-ups.",
    href: "/admin/work",
    icon: ClipboardList,
    permissions: ["work.read", "admin.dashboard.read"],
    workspace: "my_work",
  },
  {
    id: "crm",
    title: "CRM & enquiries",
    description: "Review customer enquiries, follow-ups and CRM records.",
    href: "/admin/crm",
    icon: MessageCircle,
    permissions: ["enquiries.read", "customers.read"],
    workspace: "crm",
  },
  // {
  //   id: "sales",
  //   title: "Sales & proposals",
  //   description: "Prepare and manage customer booking proposals.",
  //   href: "/admin/sales",
  //   icon: FileText,
  //   permissions: ["sales.read", "bookings.manage"],
  //   workspace: "quotes",
  // },
  {
    id: "support",
    title: "Travel support",
    description: "Open customer support and service workflows.",
    href: "/admin/travel-support",
    icon: Users,
    permissions: ["support.read", "enquiries.read"],
    workspace: "enquiries",
  },
  {
    id: "bookings",
    title: "Bookings & History",
    description: "Open the operational ERP and booking reports.",
    href: "/admin/booking-offers/new",
    icon: CalendarCheck,
    permissions: ["bookings.read", "departures.read"],
    workspace: "bookings",
  },
  {
    id: "finance",
    title: "Finance & payments",
    description: "Access financial records and payment operations.",
    href: "/admin/finance",
    icon: CircleDollarSign,
    permissions: ["finance.read", "payments.read"],
    workspace: "finance",
  },
  {
    id: "catalogue",
    title: "Tour catalogue",
    description: "Open the catalogue administration workspace.",
    href: "/admin/catalogue",
    icon: BookOpen,
    permissions: ["tours.read"],
    workspace: "catalogue",
  },
  {
    id: "marketing",
    title: "Marketing campaigns",
    description: "Manage campaigns and marketing activities.",
    href: "/admin/marketing/campaigns",
    icon: Megaphone,
    permissions: ["marketing.read"],
    workspace: "marketing",
  },
  {
    id: "reports",
    title: "Reports & analytics",
    description: "View authorized operational and engagement reports.",
    href: "/admin/reports",
    icon: BarChart3,
    permissions: ["reports.read"],
    workspace: "reports",
  },
  {
    id: "team",
    title: "Team & permissions",
    description: "Manage organization membership, roles and access.",
    href: "/admin/erp/administration",
    icon: UserRoundCog,
    permissions: ["employees.read", "roles.read"],
    workspace: "team",
  },
  {
    id: "organization",
    title: "Organization settings",
    description: "Manage company structure and business configuration.",
    href: "/admin/erp/administration",
    icon: Building2,
    permissions: ["organization.read", "settings.read"],
    workspace: "settings",
  },
  {
    id: "notifications",
    title: "Notifications",
    description: "Open the notification center.",
    href: "/admin/notifications",
    icon: Bell,
    permissions: ["admin.dashboard.read"],
  },
  {
    id: "localization",
    title: "Languages & currencies",
    description: "Open the localization and currency settings.",
    href: "/admin/localization",
    icon: Activity,
    permissions: ["settings.manage", "tours.manage"],
  },
  {
    id: "maps",
    title: "Map locations",
    description: "Manage map and destination location data.",
    href: "/admin/map-locations",
    icon: MapPin,
    permissions: ["settings.manage", "tours.manage"],
  },
  {
    id: "knowledge",
    title: "Knowledge base",
    description: "Manage internal travel knowledge and guidance.",
    href: "/admin/knowledge-base",
    icon: BookOpen,
    permissions: ["knowledge.read"],
  },
  {
    id: "engagement",
    title: "Engagement analytics",
    description: "Review recommendation and engagement analytics.",
    href: "/admin/recommendation-analytics",
    icon: BarChart3,
    permissions: ["reports.read"],
  },
];

const sectionPermissions: Record<WorkspacePermission, string[]> = {
  overview: ["admin.dashboard.read"],
  team: ["employees.read", "roles.read"],
  finance: ["finance.read", "payments.read"],
  catalogue: ["tours.read"],
  enquiries: ["enquiries.read", "support.read"],
  customers: ["customers.read"],
  bookings: ["bookings.read"],
  marketing: ["marketing.read"],
  reports: ["reports.read"],
  settings: ["settings.read", "organization.read"],
  my_work: ["work.read", "admin.dashboard.read"],
  leads: ["enquiries.read"],
  quotes: ["sales.read", "bookings.manage"],
  crm: ["enquiries.read", "customers.read"],
};

export default function AdminDashboard() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();

  const role = normalizeStaffRole(user?.role);
  const permissions = user?.permissions ?? [];

  const canAny = (required: readonly string[]) =>
    required.some((permission) => permissions.includes(permission));

  const canWorkspace = (workspace: WorkspacePermission) =>
    canAny(sectionPermissions[workspace]);

 const visibleModules = modules.filter((module) => {
  const hasModulePermission = module.permissions.some(
    (permission) => permissions.includes(permission),
  );

  const hasWorkspaceAccess =
    !module.workspace || canWorkspace(module.workspace);

  return hasModulePermission && hasWorkspaceAccess;
});

  const overviewQuery = trpc.admin.overview.useQuery(undefined, {
    enabled:
      Boolean(isAuthenticated && role) &&
      permissions.includes("admin.dashboard.read"),
    retry: 1,
  });

 if (loading) {
  return (
    <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#f8f6f2] px-4">
      {/* Decorative background circles */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#f26b35]/[0.06] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#f26b35]/[0.08] blur-3xl" />

      <div className="relative w-full max-w-md rounded-[28px] border border-[#eee4d9] bg-[#fffdf9] px-7 py-10 text-center shadow-[0_20px_60px_rgba(80,60,40,0.07)] sm:px-10">
        {/* Animated travel icon */}
        <div className="relative mx-auto mb-7 flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full border border-[#f26b35]/20 [animation-duration:2.5s]" />
          <div className="absolute inset-2 rounded-full border border-dashed border-[#f26b35]/40 animate-[spin_12s_linear_infinite]" />

          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0e7] text-[#f26b35] shadow-sm">
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8 animate-[bounce_2s_ease-in-out_infinite]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2.5 16.5 21 12 2.5 7.5l3 4.5-3 4.5Z" />
              <path d="M5.5 12H21" />
            </svg>
          </div>
        </div>

        <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#c94d1c]">
          AeroFly Tours
        </p>

        <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-[#77736c]">
          Loading AeroFlyy workspace…
          <br />
          Just a moment while we get everything ready.
        </p>

        {/* Animated progress indicator */}
        <div
          className="mx-auto mt-7 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-[#f0e8df]"
          role="progressbar"
          aria-label="Loading AeroFly workspace"
          aria-valuetext="Loading"
        >
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#f7a16f] to-[#f26b35] animate-[loading-slide_1.5s_ease-in-out_infinite]" />
        </div>
      </div>

      {/* Local animation for the progress bar */}
      <style>{`
        @keyframes loading-slide {
          0% { transform: translateX(-110%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(280%); }
        }
      `}</style>
    </div>
  );
}

  if (!isAuthenticated || !user || !role) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#191a18] p-6 text-center text-white">
        <div className="max-w-md">
          <ShieldCheck className="mx-auto text-[#f26b35]" size={36} />
          <h1 className="mt-5 text-2xl font-extrabold">
            Workspace access restricted
          </h1>
          <p className="mt-3 text-sm text-white/60">
            Sign in with an authorized AeroFlyy staff account.
          </p>
          <Link href="/" className="mt-6 inline-block text-[#f26b35]">
            Return to website
          </Link>
        </div>
      </div>
    );
  }

  const stats = overviewQuery.data?.stats;

  const metricCards = [
    {
      label: "Total enquiries",
      value: stats?.enquiries,
      permission: "enquiries.read",
    },
    {
      label: "Active bookings",
      value: stats?.activeBookings,
      permission: "bookings.read",
    },
    {
      label: "Published tours",
      value: stats?.publishedTours,
      permission: "tours.read",
    },
    {
      label: "Tracked revenue",
      value: stats?.revenue,
      permission: "finance.read",
      money: true,
    },
  ].filter((metric) => permissions.includes(metric.permission));

  return (
    <div className="min-h-screen bg-[#FCFBF8] text-[#222321]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-[#191a18] text-white lg:flex">
        <div className="border-b border-white/20 p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#f26b35] font-black">
              A
            </span>
            <div>
              <h1 className="font-extrabold">AeroFlyy Tours</h1>
              <p className="mt-1 text-xs text-white/50">
                Company workspace
              </p>
            </div>
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto scrollbar-hide p-4">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-white/40">
            Workspace
          </p>

          <button
            type="button"
            onClick={() => setLocation("/admin")}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold hover:bg-white/10"
          >
            <LayoutDashboard size={17} />
            Overview
          </button>

          {visibleModules.map((module) => {
            const Icon = module.icon;

            return (
              <Link
                key={module.id}
                href={module.href}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <Icon size={17} />
                <span>{module.title}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/20 p-4">
          <p className="truncate text-md font-bold">
            {user.name ?? user.email ?? "AeroFly staff"}
          </p>
          <p className="mt-1 text-xs text-white/50">
            {STAFF_ROLE_LABELS[role]}
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-4 flex items-center gap-2 text-sm text-red-500 hover:text-red-200"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 lg:pl-64">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#deded9] bg-white px-5 py-5 sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#92928b]">
              AeroFlyy Tours / Administration
            </p>
            <h2 className="mt-1 text-xl font-extrabold">
              {STAFF_ROLE_LABELS[role]} dashboard
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/erp"
              className="rounded-lg border border-[#deded9] px-3 py-2 text-sm font-semibold hover:border-[#f26b35]"
            >
              ERP
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-[#f26b35] px-3 py-2 text-sm font-bold text-white hover:bg-[#d95724]"
            >
              Public website
            </Link>
          </div>
        </header>

        <div className="p-4 sm:p-8">
          <section className="mb-7 rounded-2xl border border-[#ead8cc] bg-[#fff8f3] p-6">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#c94d1c]">
                  Company operations
                </p>
                <h3 className="mt-2 text-2xl font-extrabold">
                  {role === "owner"
                    ? "Your company, in one place."
                    : "Your workspace, connected."}
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77736c]">
                  {STAFF_ROLE_DESCRIPTIONS[role]}. Available modules are
                  determined by your database-assigned permissions.
                </p>
              </div>
              <span className="grid size-12 place-items-center rounded-xl bg-white text-xl font-black text-[#f26b35]">
                A
              </span>
            </div>
          </section>

          {permissions.includes("admin.dashboard.read") && (
            <section aria-labelledby="overview-heading">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 id="overview-heading" className="text-lg font-extrabold">
                    Overview
                  </h3>
                  <p className="mt-1 text-sm text-[#77736c]">
                    Current business metrics available to your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void overviewQuery.refetch()}
                  className="rounded-lg border border-[#deded9] bg-white px-4 py-2 text-sm font-semibold hover:border-[#f26b35]"
                >
                  Refresh data
                </button>
              </div>

              {overviewQuery.isLoading && (
                <p className="rounded-xl border bg-white p-5 text-sm text-[#77736c]">
                  Loading overview metrics…
                </p>
              )}

              {overviewQuery.error && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 p-5"
                >
                  <p className="font-bold text-red-900">
                    Overview data could not be loaded.
                  </p>
                  <p className="mt-2 text-sm text-red-800">
                    {overviewQuery.error.message}
                  </p>
                  <button
                    type="button"
                    onClick={() => void overviewQuery.refetch()}
                    className="mt-3 text-sm font-bold text-red-900 underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!overviewQuery.isLoading &&
                !overviewQuery.error &&
                overviewQuery.data && (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {metricCards.map((metric) => (
                      <article
                        key={metric.label}
                        className="rounded-xl border border-[#deded9] bg-white p-5"
                      >
                        <p className="text-sm text-[#77736c]">
                          {metric.label}
                        </p>
                        <p className="mt-3 text-2xl font-extrabold">
                          {metric.value == null
                            ? "—"
                            : metric.money
                              ? `₹${Number(metric.value).toLocaleString("en-IN")}`
                              : Number(metric.value).toLocaleString("en-IN")}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
            </section>
          )}

          <section className="mt-9">
            <div className="mb-5">
              <h3 className="text-lg font-extrabold">
                Your available modules
              </h3>
              <p className="mt-1 text-sm text-[#77736c]">
                Select a module to open its actual workspace.
              </p>
            </div>

            {visibleModules.length === 0 ? (
              <div className="rounded-xl border border-[#deded9] bg-white p-8">
                <p className="font-bold">No modules are available.</p>
                <p className="mt-2 text-sm text-[#77736c]">
                  Your account currently has no matching module permissions.
                  Ask your organization owner to review your access.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleModules.map((module) => {
                  const Icon = module.icon;

                  return (
                    <Link
                      key={module.id}
                      href={module.href}
                      className="group rounded-xl border border-[#deded9] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#f26b35] hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid size-10 place-items-center rounded-xl bg-[#fff0e8] text-[#c94d1c]">
                          <Icon size={19} />
                        </span>
                        <ArrowRight
                          size={17}
                          className="text-[#92928b] transition group-hover:translate-x-1 group-hover:text-[#c94d1c]"
                        />
                      </div>
                      <h4 className="mt-4 font-bold">{module.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-[#77736c]">
                        {module.description}
                      </p>
                      <span className="mt-4 inline-flex text-sm font-bold text-[#c94d1c]">
                        Open workspace
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="mt-8 flex flex-wrap gap-3">
            {permissions.includes("organization.read") && (
              <Link
                href="/admin/erp/administration"
                className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] bg-white px-4 py-3 text-sm font-semibold hover:border-[#f26b35]"
              >
                <Building2 size={16} />
                Organization administration
              </Link>
            )}
            {permissions.includes("audit.read") && (
              <Link
                href="/admin/erp/administration"
                className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] bg-white px-4 py-3 text-sm font-semibold hover:border-[#f26b35]"
              >
                <ShieldCheck size={16} />
                Access and audit administration
              </Link>
            )}
          </section>
        </div>
      </main>

      <nav
        aria-label="Mobile admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex gap-2 overflow-x-auto border-t border-[#deded9] bg-white p-3 lg:hidden"
      >
        <button
          type="button"
          onClick={() => setLocation("/admin")}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-[#fff0e8] px-3 py-2 text-xs font-bold text-[#c94d1c]"
        >
          <LayoutDashboard size={15} />
          Overview
        </button>
        {visibleModules.map((module) => {
          const Icon = module.icon;

          return (
            <Link
              key={module.id}
              href={module.href}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#55554f] hover:bg-[#f4f4f1]"
            >
              <Icon size={15} />
              {module.title}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}