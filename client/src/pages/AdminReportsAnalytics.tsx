
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Compass,
  Download,
  Eye,
  MousePointerClick,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { supabase } from "@/lib/supabase";

type Organization = {
  id: string;
  name: string;
  slug: string;
};

type Analytics = {
  period?: { from: string; to: string };
  activity?: Record<string, number>;
  recommendations?: {
    impressions: number;
    clicks: number;
    dismissals: number;
    click_through_rate: number;
  };
  popular_tours?: Array<{
    tour_id: number;
    title: string;
    interactions: number;
  }>;
  popular_destinations?: Array<{
    destination: string;
    interactions: number;
  }>;
  popular_categories?: Array<{
    category: string;
    interactions: number;
  }>;
  customer_interests?: Array<{
    interest: string;
    customers: number;
  }>;
  enquiry_funnel?: {
    enquiries: number;
    proposals: number;
    accepted_proposals: number;
  };
};

const today = new Date();

function formatDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function initialDateRange() {
  const from = new Date();
  from.setDate(from.getDate() - 29);

  return {
    from: formatDate(from),
    to: formatDate(today),
  };
}

function number(value: number | undefined | null) {
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

function compactNumber(value: number) {
  return new Intl.NumberFormat("en-IN", {
    notation: value >= 10000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function percent(value: number) {
  return `${number(value).toFixed(1)}%`;
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export default function AdminReportsAnalytics() {
  const { user, loading: authLoading } = useAuth();

  const [range, setRange] = useState(initialDateRange);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingOrganizations, setLoadingOrganizations] = useState(true);
  const [error, setError] = useState("");
  const [organizationError, setOrganizationError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const canReadReports = Boolean(
    user?.permissions?.includes("reports.read"),
  );

  const organizationIds = user?.organizationIds ?? [];

  useEffect(() => {
    let cancelled = false;

    async function loadOrganizations() {
      setLoadingOrganizations(true);
      setOrganizationError("");

      if (!organizationIds.length) {
        setOrganizations([]);
        setOrganizationId("");
        setLoadingOrganizations(false);
        return;
      }

      const { data: rows, error: queryError } = await supabase
        .from("organizations")
        .select("id,name,slug")
        .in("id", organizationIds)
        .order("name");

      if (cancelled) return;

      if (queryError) {
        setOrganizationError(
          "Organizations could not be loaded. Verify your organization access.",
        );
        setOrganizations([]);
        setLoadingOrganizations(false);
        return;
      }

      const visibleOrganizations = (rows ?? []) as Organization[];
      setOrganizations(visibleOrganizations);

      setOrganizationId((current) => {
        if (
          current &&
          visibleOrganizations.some((org) => org.id === current)
        ) {
          return current;
        }

        return visibleOrganizations[0]?.id ?? "";
      });

      setLoadingOrganizations(false);
    }

    if (!authLoading && user && canReadReports) {
      void loadOrganizations();
    } else if (!authLoading) {
      setLoadingOrganizations(false);
    }

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, canReadReports, organizationIds.join(",")]);

  const loadReport = useCallback(async () => {
    if (!canReadReports) {
      setError("Your account does not have the reports.read permission.");
      return;
    }

    if (!range.from || !range.to || range.from > range.to) {
      setError("Select a valid start and end date.");
      return;
    }

    const fromDate = new Date(`${range.from}T00:00:00.000Z`);
    const toDate = new Date(`${range.to}T23:59:59.999Z`);

    if (!Number.isFinite(fromDate.getTime()) ||
        !Number.isFinite(toDate.getTime())) {
      setError("The selected dates are invalid.");
      return;
    }

    if (toDate.getTime() - fromDate.getTime() > 366 * 86400000) {
      setError("The maximum reporting period is 366 days.");
      return;
    }

    if (
      organizationId &&
      !organizations.some((org) => org.id === organizationId)
    ) {
      setError("Select an organization you are authorized to access.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: result, error: rpcError } = await supabase.rpc(
        "phase13_recommendation_analytics",
        {
          p_from: fromDate.toISOString(),
          p_to: toDate.toISOString(),
          p_organization_id: organizationId || null,
        },
      );

      if (rpcError) {
        throw new Error(
          "Reports could not be loaded. Verify reports.read, organization scope, and the Phase 13 analytics migration.",
        );
      }

      if (!result || typeof result !== "object") {
        throw new Error("The reporting service returned no usable data.");
      }

      setData(result as Analytics);
      setLastUpdated(new Date());
    } catch (caught) {
      setData(null);
      setError(
        caught instanceof Error
          ? caught.message
          : "An unexpected error occurred while loading reports.",
      );
    } finally {
      setLoading(false);
    }
  }, [canReadReports, range.from, range.to, organizationId, organizations]);

  useEffect(() => {
    if (authLoading || !user || !canReadReports || loadingOrganizations) {
      return;
    }

    if (organizationError) return;

    // Do not make an unscoped request when the account has organizations
    // but none of those organizations could be resolved.
    if (organizationIds.length > 0 && !organizationId) return;

    void loadReport();
  }, [
    authLoading,
    user,
    canReadReports,
    loadingOrganizations,
    organizationError,
    organizationIds.length,
    organizationId,
    loadReport,
  ]);

  const activity = data?.activity ?? {};
  const recommendation = data?.recommendations;
  const funnel = data?.enquiry_funnel;

  const activityItems = useMemo(
    () => [
      { key: "tour_viewed", label: "Tour views", value: number(activity.tour_viewed) },
      { key: "tour_search", label: "Catalogue searches", value: number(activity.tour_search) },
      { key: "wishlist_added", label: "Wishlist additions", value: number(activity.wishlist_added) },
      { key: "enquiry_submitted", label: "Enquiries submitted", value: number(activity.enquiry_submitted) },
      { key: "proposal_accepted", label: "Proposals accepted", value: number(activity.proposal_accepted) },
    ],
    [activity],
  );

  const funnelItems = [
    { label: "Enquiries", value: number(funnel?.enquiries) },
    { label: "Proposals", value: number(funnel?.proposals) },
    { label: "Accepted proposals", value: number(funnel?.accepted_proposals) },
  ];

  const maxActivity = Math.max(1, ...activityItems.map((item) => item.value));
  const maxTourInteractions = Math.max(
    1,
    ...(data?.popular_tours ?? []).map((tour) => number(tour.interactions)),
  );
  const maxDestinationInteractions = Math.max(
    1,
    ...(data?.popular_destinations ?? []).map((item) => number(item.interactions)),
  );
  const maxCategoryInteractions = Math.max(
    1,
    ...(data?.popular_categories ?? []).map((item) => number(item.interactions)),
  );

  function exportCsv() {
    if (!data) return;

    const rows: unknown[][] = [
      ["AeroFly Tours — Reports & Analytics"],
      ["Start date", range.from],
      ["End date", range.to],
      [
        "Organization",
        organizations.find((org) => org.id === organizationId)?.name ??
          "All accessible organizations",
      ],
      [],
      ["Metric", "Value"],
      ...activityItems.map((item) => [item.label, item.value]),
      ["Recommendation impressions", number(recommendation?.impressions)],
      ["Recommendation clicks", number(recommendation?.clicks)],
      ["Recommendation dismissals", number(recommendation?.dismissals)],
      ["Recommendation CTR (%)", number(recommendation?.click_through_rate)],
      ["Enquiries", number(funnel?.enquiries)],
      ["Proposals", number(funnel?.proposals)],
      ["Accepted proposals", number(funnel?.accepted_proposals)],
      [],
      ["Popular tour", "Interactions"],
      ...(data.popular_tours ?? []).map((item) => [
        item.title,
        number(item.interactions),
      ]),
      [],
      ["Popular destination", "Interactions"],
      ...(data.popular_destinations ?? []).map((item) => [
        item.destination,
        number(item.interactions),
      ]),
      [],
      ["Popular category", "Interactions"],
      ...(data.popular_categories ?? []).map((item) => [
        item.category,
        number(item.interactions),
      ]),
    ];

    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `aerofly-reports-${range.from}-to-${range.to}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f4f4f1] p-6">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#77736c]">
          <RefreshCw size={18} className="animate-spin text-[#f26b35]" />
          Loading reporting workspace…
        </div>
      </main>
    );
  }

  if (!user || !canReadReports) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f4f4f1] p-6 text-[#222321]">
        <section className="w-full max-w-lg rounded-2xl border border-[#e8e4dd] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#fff0e8] text-[#f26b35]">
            <CircleAlert size={25} />
          </div>
          <h1 className="mt-5 font-['Manrope'] text-2xl font-extrabold">
            Reports access restricted
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#77736c]">
            This workspace requires the reports.read permission. Ask your
            organization owner or administrator to review your access.
          </p>
          <Link
            href="/admin"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#f26b35] px-5 py-3 text-sm font-bold text-white hover:bg-[#df5b28]"
          >
            <ArrowLeft size={16} />
            Return to admin workspace
          </Link>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f4f1] text-[#222321]">
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-9 lg:py-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#77736c] transition hover:text-[#c94d1c]"
          >
            <ArrowLeft size={16} />
            Admin workspace
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/erp"
              className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] bg-white px-3.5 py-2.5 text-sm font-semibold hover:border-[#f26b35]"
            >
              ERP overview <ArrowRight size={15} />
            </Link>
            <Link
              href="/admin/recommendation-analytics"
              className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] bg-white px-3.5 py-2.5 text-sm font-semibold hover:border-[#f26b35]"
            >
              Engagement analytics <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <header className="relative mt-6 overflow-hidden rounded-2xl border border-[#e8e4dd] bg-white p-6 sm:p-8">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#fff0e8]" />
          <div className="absolute right-24 top-24 h-24 w-24 rounded-full border-[18px] border-[#fff7f2]" />

          <div className="relative flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#fff0e8] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#c94d1c]">
                <BarChart3 size={14} />
                Business intelligence
              </div>

              <h1 className="mt-4 font-['Manrope'] text-3xl font-extrabold tracking-tight sm:text-4xl">
                Reports <span className="text-[#f26b35]">&</span> analytics
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#77736c] sm:text-base">
                Understand customer engagement, discover popular travel
                interests and track the journey from enquiry to accepted
                proposal.
              </p>

              {lastUpdated && (
                <p className="mt-3 text-xs text-[#92928b]">
                  Last refreshed {lastUpdated.toLocaleString("en-IN")}
                </p>
              )}
            </div>

            <div className="relative flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadReport()}
                disabled={loading || loadingOrganizations}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#deded9] bg-white px-4 py-3 text-sm font-bold transition hover:border-[#f26b35] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>

              <button
                type="button"
                onClick={exportCsv}
                disabled={!data || loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f26b35] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#df5b28] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={16} />
                Export CSV
              </button>
            </div>
          </div>
        </header>

        <section className="mt-5 rounded-2xl border border-[#e8e4dd] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#fff0e8] text-[#f26b35]">
              <CalendarDays size={17} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Report filters</h2>
              <p className="mt-0.5 text-xs text-[#92928b]">
                Choose a reporting period and authorized organization.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.4fr_auto] xl:items-end">
            <label className="grid gap-1.5 text-xs font-bold text-[#77736c]">
              From date
              <input
                type="date"
                value={range.from}
                max={range.to}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    from: event.target.value,
                  }))
                }
                className="min-h-11 rounded-lg border border-[#deded9] bg-white px-3 text-sm font-medium text-[#222321] outline-none focus:border-[#f26b35] focus:ring-2 focus:ring-[#f26b35]/10"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-bold text-[#77736c]">
              To date
              <input
                type="date"
                value={range.to}
                min={range.from}
                max={formatDate(today)}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    to: event.target.value,
                  }))
                }
                className="min-h-11 rounded-lg border border-[#deded9] bg-white px-3 text-sm font-medium text-[#222321] outline-none focus:border-[#f26b35] focus:ring-2 focus:ring-[#f26b35]/10"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-bold text-[#77736c]">
              Organization
              <div className="relative">
                <select
                  value={organizationId}
                  onChange={(event) => setOrganizationId(event.target.value)}
                  disabled={loadingOrganizations || organizations.length === 0}
                  className="min-h-11 w-full appearance-none rounded-lg border border-[#deded9] bg-white px-3 pr-9 text-sm font-medium text-[#222321] outline-none focus:border-[#f26b35] disabled:bg-[#f7f6f3]"
                >
                  {organizations.length === 0 && (
                    <option value="">No organization available</option>
                  )}
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#77736c]"
                />
              </div>
            </label>

            <button
              type="button"
              onClick={() => void loadReport()}
              disabled={loading || loadingOrganizations}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#222321] px-5 text-sm font-bold text-white transition hover:bg-[#3b3b36] disabled:opacity-50"
            >
              <Search size={15} />
              Apply filters
            </button>
          </div>

          {organizationError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {organizationError}
            </p>
          )}
        </section>

        {error && (
          <section
            role="alert"
            className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex gap-3">
              <CircleAlert size={20} className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <h2 className="text-sm font-extrabold text-red-900">
                  Unable to load reports
                </h2>
                <p className="mt-1 text-sm leading-5 text-red-800">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadReport()}
              className="shrink-0 rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-800 hover:bg-red-100"
            >
              Try again
            </button>
          </section>
        )}

        {loading && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#e8e4dd] bg-white p-6 text-sm font-semibold text-[#77736c]">
            <RefreshCw size={18} className="animate-spin text-[#f26b35]" />
            Calculating reports for the selected period…
          </div>
        )}

        {!loading && !error && data && (
          <>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-['Manrope'] text-lg font-extrabold">
                Performance overview
              </h2>
              <span className="rounded-full border border-[#e8e4dd] bg-white px-3 py-1.5 text-xs font-semibold text-[#77736c]">
                {range.from} — {range.to}
              </span>
            </div>

            <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                title="Tour views"
                value={compactNumber(number(activity.tour_viewed))}
                subtitle="Recorded tour-view events"
                icon={Eye}
              />
              <MetricCard
                title="Catalogue searches"
                value={compactNumber(number(activity.tour_search))}
                subtitle="Recorded search events"
                icon={Search}
              />
              <MetricCard
                title="Enquiries submitted"
                value={compactNumber(number(activity.enquiry_submitted))}
                subtitle="Customer enquiry activity"
                icon={Users}
              />
              <MetricCard
                title="Proposal acceptances"
                value={compactNumber(number(activity.proposal_accepted))}
                subtitle="Recorded acceptance events"
                icon={CheckCircle2}
              />
            </section>

            <section className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
              <Panel
                title="Customer activity"
                subtitle="Engagement events recorded during this period"
                icon={Activity}
              >
                <div className="space-y-5">
                  {activityItems.map((item) => (
                    <div key={item.key}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#55554f]">
                          {item.label}
                        </span>
                        <span className="text-sm font-extrabold tabular-nums">
                          {compactNumber(item.value)}
                        </span>
                      </div>
                      <div
                        className="h-2.5 overflow-hidden rounded-full bg-[#f0eee9]"
                        role="img"
                        aria-label={`${item.label}: ${item.value}`}
                      >
                        <div
                          className="h-full rounded-full bg-[#f26b35] transition-all duration-500"
                          style={{
                            width: `${Math.min(100, (item.value / maxActivity) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-5 border-t border-[#eeece6] pt-4 text-xs leading-5 text-[#92928b]">
                  These bars compare event counts with the highest activity
                  category in the selected period. They are not conversion
                  percentages.
                </p>
              </Panel>

              <Panel
                title="Recommendation performance"
                subtitle="How customers interact with recommended tours"
                icon={Sparkles}
              >
                <div className="rounded-xl bg-[#fff7f2] p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#a64b25]">
                    <Target size={15} />
                    Click-through rate
                  </div>
                  <div className="mt-3 flex items-end gap-2">
                    <span className="font-['Manrope'] text-4xl font-extrabold tracking-tight">
                      {percent(number(recommendation?.click_through_rate))}
                    </span>
                    <span className="mb-1 text-xs text-[#77736c]">
                      of recorded impressions
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <MiniMetric
                    label="Impressions"
                    value={compactNumber(number(recommendation?.impressions))}
                    icon={Eye}
                  />
                  <MiniMetric
                    label="Clicks"
                    value={compactNumber(number(recommendation?.clicks))}
                    icon={MousePointerClick}
                  />
                  <MiniMetric
                    label="Dismissals"
                    value={compactNumber(number(recommendation?.dismissals))}
                    icon={ArrowDownRight}
                  />
                  <MiniMetric
                    label="Wishlist additions"
                    value={compactNumber(number(activity.wishlist_added))}
                    icon={TrendingUp}
                  />
                </div>
              </Panel>
            </section>

            <section className="mt-5 grid gap-5 xl:grid-cols-2">
              <Panel
                title="Enquiry conversion funnel"
                subtitle="Counts returned by the reporting service"
                icon={TrendingUp}
              >
                <div className="space-y-5">
                  {funnelItems.map((item, index) => {
                    const max = Math.max(1, ...funnelItems.map((row) => row.value));
                    const previous = index > 0 ? funnelItems[index - 1].value : 0;
                    const conversion =
                      index > 0 && previous > 0
                        ? (item.value / previous) * 100
                        : null;

                    return (
                      <div key={item.label}>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">{item.label}</p>
                            {conversion !== null && (
                              <p className="mt-1 text-xs text-[#92928b]">
                                {percent(conversion)} of previous stage
                              </p>
                            )}
                          </div>
                          <span className="font-['Manrope'] text-xl font-extrabold tabular-nums">
                            {compactNumber(item.value)}
                          </span>
                        </div>
                        <div className="mt-2 h-3 overflow-hidden rounded-full bg-[#f0eee9]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              index === 2 ? "bg-[#527b55]" : "bg-[#f26b35]"
                            }`}
                            style={{
                              width: `${Math.min(100, (item.value / max) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-5 text-xs leading-5 text-[#92928b]">
                  Stage-to-stage ratios are calculated from the returned
                  aggregate counts. They should not be interpreted as
                  cohort-based conversion rates.
                </p>
              </Panel>

              <Panel
                title="Customer interests"
                subtitle="Popular interests from aggregated customer activity"
                icon={Compass}
              >
                {(data.customer_interests ?? []).length ? (
                  <div className="space-y-3">
                    {(data.customer_interests ?? []).slice(0, 8).map((item) => (
                      <div
                        key={item.interest}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#eeece6] px-4 py-3"
                      >
                        <span className="min-w-0 truncate text-sm font-semibold">
                          {item.interest}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#fff0e8] px-3 py-1 text-xs font-extrabold text-[#b64b20]">
                          {compactNumber(number(item.customers))} customers
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState message="No customer-interest data was returned for this period." />
                )}
              </Panel>
            </section>

            <section className="mt-5 grid gap-5 xl:grid-cols-3">
              <RankedList
                title="Popular tours"
                subtitle="Tours with the most recorded interactions"
                icon={TrendingUp}
                rows={(data.popular_tours ?? []).map((item) => ({
                  label: item.title,
                  value: number(item.interactions),
                  detail: `Tour #${item.tour_id}`,
                }))}
                maxValue={maxTourInteractions}
              />
              <RankedList
                title="Popular destinations"
                subtitle="Destinations with the most interactions"
                icon={Compass}
                rows={(data.popular_destinations ?? []).map((item) => ({
                  label: item.destination,
                  value: number(item.interactions),
                }))}
                maxValue={maxDestinationInteractions}
              />
              <RankedList
                title="Popular categories"
                subtitle="Categories customers interact with"
                icon={BarChart3}
                rows={(data.popular_categories ?? []).map((item) => ({
                  label: item.category,
                  value: number(item.interactions),
                }))}
                maxValue={maxCategoryInteractions}
              />
            </section>

            <footer className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-[#e8e4dd] bg-white p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-extrabold">
                  Need more detail?
                </p>
                <p className="mt-1 text-xs leading-5 text-[#77736c]">
                  Open the dedicated engagement analytics or organization
                  administration workspace.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/recommendation-analytics"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] px-4 py-2.5 text-sm font-bold hover:border-[#f26b35]"
                >
                  Engagement details <ArrowRight size={15} />
                </Link>
                <Link
                  href="/admin/erp/administration"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#222321] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3b3b36]"
                >
                  Administration <ArrowRight size={15} />
                </Link>
              </div>
            </footer>
          </>
        )}

        {!loading && !error && !data && !loadingOrganizations && (
          <section className="mt-5">
            <EmptyState message="No report has been loaded yet. Choose your filters and apply them to continue." />
          </section>
        )}
      </main>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: typeof Activity;
}) {
  return (
    <article className="rounded-xl border border-[#e8e4dd] bg-white p-5 transition hover:border-[#f4b194]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#92928b]">
            {title}
          </p>
          <p className="mt-3 font-['Manrope'] text-3xl font-extrabold tracking-tight">
            {value}
          </p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fff0e8] text-[#f26b35]">
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-3 text-xs leading-5 text-[#77736c]">{subtitle}</p>
    </article>
  );
}

function Panel({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: typeof Activity;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-[#e8e4dd] bg-white">
      <header className="flex items-start gap-3 border-b border-[#eeece6] px-5 py-4 sm:px-6">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#fff0e8] text-[#f26b35]">
          <Icon size={17} />
        </div>
        <div className="min-w-0">
          <h2 className="font-['Manrope'] text-base font-extrabold">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-[#92928b]">{subtitle}</p>
        </div>
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function MiniMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Activity;
}) {
  return (
    <div className="rounded-lg border border-[#eeece6] p-3">
      <div className="flex items-center gap-2 text-[#92928b]">
        <Icon size={14} />
        <span className="text-[11px] font-semibold">{label}</span>
      </div>
      <p className="mt-2 font-['Manrope'] text-xl font-extrabold">{value}</p>
    </div>
  );
}

function RankedList({
  title,
  subtitle,
  icon: Icon,
  rows,
  maxValue,
}: {
  title: string;
  subtitle: string;
  icon: typeof Activity;
  rows: Array<{ label: string; value: number; detail?: string }>;
  maxValue: number;
}) {
  return (
    <Panel title={title} subtitle={subtitle} icon={Icon}>
      {rows.length ? (
        <div className="space-y-4">
          {rows.slice(0, 8).map((row, index) => (
            <div key={`${row.label}:${index}`}>
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#f7f5f1] text-xs font-extrabold text-[#77736c]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold">{row.label}</p>
                      {row.detail && (
                        <p className="mt-1 text-[11px] text-[#92928b]">
                          {row.detail}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-sm font-extrabold tabular-nums">
                      {compactNumber(row.value)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f0eee9]">
                    <div
                      className="h-full rounded-full bg-[#f26b35]"
                      style={{
                        width: `${Math.min(100, (row.value / maxValue) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="No ranking data is available for this period." />
      )}
    </Panel>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[#deded9] bg-[#faf9f6] px-5 py-9 text-center">
      <div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white text-[#92928b]">
        <BarChart3 size={19} />
      </div>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#77736c]">
        {message}
      </p>
    </div>
  );
}
