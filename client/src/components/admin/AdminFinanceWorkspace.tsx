
import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CircleDollarSign,
  FileCheck2,
  Globe,
  Loader2,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import AdminRevenueReport from "./AdminRevenueReport";

type Provider = "all" | "razorpay" | "stripe" | "offline" | "mock";
type PaymentStatus =
  | "successful"
  | "pending"
  | "initiated"
  | "failed"
  | "refunded";

type PaymentRow = {
  id: number;
  reference?: string | null;
  provider?: string | null;
  provider_order_id?: string | null;
  provider_payment_id?: string | null;
  stripePaymentIntentId?: string | null;
  transactionReference?: string | null;
  amount: number | string;
  amount_minor?: number | string | null;
  currency_snapshot?: string | null;
  status: string;
  method?: string | null;
  bookingId?: number | null;
  quotationId?: number | null;
  paidAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  refunded_amount?: number | string | null;
};

const currencyFormatter = (currency: string, amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

function currencyOf(payment: PaymentRow) {
  return (payment.currency_snapshot || "INR").toUpperCase();
}

function providerOf(payment: PaymentRow): Provider {
  const provider = payment.provider?.toLowerCase();

  if (provider === "razorpay" || provider === "stripe" || provider === "mock") {
    return provider;
  }

  return "offline";
}

// `amount_minor` represents the provider checkout amount.
// Use the currency's actual minor-unit exponent instead of assuming
// every currency has two decimal places.

function amountOf(payment: PaymentRow): number {
  const currency = currencyOf(payment);

  if (payment.amount_minor != null) {
    const minor = Number(payment.amount_minor);

    if (Number.isFinite(minor)) {
      const exponent =
        new Intl.NumberFormat("en", {
          style: "currency",
          currency,
        }).resolvedOptions().maximumFractionDigits ?? 2;

      return minor / 10 ** exponent;
    }
  }

  // Legacy payments store amounts in major currency units.
  return Number(payment.amount ?? 0);
}


function deduplicatePayments(payments: PaymentRow[]): PaymentRow[] {
  const byPayment = new Map<string, PaymentRow>();

  function timestamp(payment: PaymentRow): number {
    const value =
      payment.updatedAt ||
      payment.paidAt ||
      payment.createdAt;

    if (!value) return 0;

    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }

  for (const payment of payments) {
    const provider = providerOf(payment);

    const externalId =
      payment.provider_payment_id ||
      payment.stripePaymentIntentId ||
      null;

    // Do not deduplicate using only the order ID:
    // an order can have multiple legitimate payment attempts.
    const key = externalId
      ? `${provider}:${externalId}`
      : `internal:${payment.id}`;

    const existing = byPayment.get(key);

    if (!existing || timestamp(payment) > timestamp(existing)) {
      byPayment.set(key, payment);
    }
  }

  return [...byPayment.values()];
}



function dateOf(payment: PaymentRow) {
  const value = payment.paidAt || payment.createdAt;

  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

function providerLabel(provider: Provider) {
  switch (provider) {
    case "razorpay":
      return "Razorpay";
    case "stripe":
      return "Stripe";
    case "mock":
      return "Mock";
    case "offline":
      return "Offline / legacy";
    default:
      return "All providers";
  }
}

function StatusBadge({ status }: { status: string }) {
  const classes: Record<string, string> = {
    successful: "bg-emerald-50 text-emerald-800",
    pending: "bg-amber-50 text-amber-800",
    initiated: "bg-blue-50 text-blue-800",
    failed: "bg-red-50 text-red-800",
    refunded: "bg-violet-50 text-violet-800",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
        classes[status] ?? "bg-stone-100 text-stone-700"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function Metric({
  title,
  value,
  description,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  description: string;
  icon: typeof Wallet;
  tone: "green" | "orange" | "blue" | "red";
}) {
  const colors = {
    green: "bg-emerald-50 text-emerald-800",
    orange: "bg-orange-50 text-orange-800",
    blue: "bg-blue-50 text-blue-800",
    red: "bg-red-50 text-red-800",
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#deded9] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#77736c]">
          {title}
        </p>
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${colors[tone]}`}
        >
          <Icon size={19} />
        </span>
      </div>

      <p className="mt-5 break-words text-2xl font-extrabold tracking-tight">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-[#92928b]">
        {description}
      </p>
    </article>
  );
}

export default function AdminFinanceWorkspace() {
  const { data, isLoading, isFetching, error, refetch } =
    trpc.admin.finance.dashboard.useQuery(undefined, {
      retry: 1,
    });

  const [provider, setProvider] = useState<Provider>("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");

const rawPayments = (data?.payments ?? []) as PaymentRow[];

const payments = useMemo(
  () => deduplicatePayments(rawPayments),
  [rawPayments],
);

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      if (provider !== "all" && providerOf(payment) !== provider) {
        return false;
      }

      if (status !== "all" && payment.status !== status) {
        return false;
      }

      if (!query) return true;

      return [
        payment.reference,
        payment.provider_order_id,
        payment.provider_payment_id,
        payment.stripePaymentIntentId,
        payment.transactionReference,
        payment.bookingId == null ? "" : String(payment.bookingId),
        payment.quotationId == null ? "" : String(payment.quotationId),
      ]
        .some((value) => String(value ?? "").toLowerCase().includes(query));
    });
  }, [payments, provider, status, search]);

  // Summarize provider amounts by currency. Never add USD, INR and other
  // settlement currencies into a single unconverted monetary figure.
  const currencyTotals = useMemo(() => {
    const totals = new Map<
      string,
      { collected: number; pending: number; refunded: number }
    >();

    for (const payment of filteredPayments) {
      const currency = currencyOf(payment);
      const total = totals.get(currency) ?? {
        collected: 0,
        pending: 0,
        refunded: 0,
      };

      const amount = amountOf(payment);

      if (payment.status === "successful") {
        total.collected += amount;
      } else if (payment.status === "pending" || payment.status === "initiated") {
        total.pending += amount;
      }

      // Do not infer the actual amount refunded from the payment's
      // "refunded" status. That requires completed refund records.
      totals.set(currency, total);
    }

    return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filteredPayments]);

  const successfulCount = filteredPayments.filter(
    (payment) => payment.status === "successful",
  ).length;

  const pendingCount = filteredPayments.filter(
    (payment) => payment.status === "pending" ||
                 payment.status === "initiated",
  ).length;

  const failedCount = filteredPayments.filter(
    (payment) => payment.status === "failed",
  ).length;

  async function refresh() {
    try {
      await refetch();
    } catch {
      toast.error("Could not refresh finance records.");
    }
  }

  if (isLoading) {
    return (
      <div className="mt-7 flex min-h-64 items-center justify-center rounded-2xl border border-[#deded9] bg-white">
        <div className="text-center">
          <Loader2
            size={26}
            className="mx-auto animate-spin text-[#f26b35]"
          />
          <p className="mt-3 text-sm text-[#77736c]">
            Loading finance records…
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <section className="mt-7 rounded-2xl border border-red-200 bg-white p-6">
        <AlertCircle size={26} className="text-red-700" />
        <h2 className="mt-3 text-xl font-extrabold">
          Finance data unavailable
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#77736c]">
          {error?.message ?? "The finance service returned no data."}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-5 rounded-lg bg-[#222321] px-4 py-2.5 text-sm font-bold text-white"
        >
          Retry
        </button>
      </section>
    );
  }

  return (
<section className="mx-auto mt-6 w-full max-w-7xl min-w-0 space-y-6">     
     {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#c94d1c]">
            Finance and reconciliation
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Finance workspace
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77736c]">
            Monitor Razorpay and Stripe receipts, payment statuses and
            currency-specific totals in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={isFetching}
          className="af-btn af-btn-outline"
        >
          <RefreshCw
            size={15}
            className={isFetching ? "animate-spin" : ""}
          />
          Refresh records
        </button>
      </header>

      {/* Provider cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-[#deded9] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
              <Building2 size={21} />
            </span>
            <div>
              <h2 className="font-extrabold">Razorpay</h2>
              <p className="mt-1 text-xs text-[#77736c]">
                India payment provider
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              {payments.filter((p) => providerOf(p) === "razorpay").length} records
            </span>
            <span className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700">
              {payments.filter(
                (p) => providerOf(p) === "razorpay" &&
                  p.status === "successful",
              ).length} successful
            </span>
          </div>
          <button
            type="button"
            onClick={() => setProvider("razorpay")}
            className="mt-5 text-sm font-bold text-[#287541] hover:underline"
          >
            View Razorpay records →
          </button>
        </article>

        <article className="rounded-2xl border border-[#deded9] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-800">
              <Globe size={21} />
            </span>
            <div>
              <h2 className="font-extrabold">Stripe</h2>
              <p className="mt-1 text-xs text-[#77736c]">
                International payment provider
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800">
              {payments.filter((p) => providerOf(p) === "stripe").length} records
            </span>
            <span className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700">
              {payments.filter(
                (p) => providerOf(p) === "stripe" &&
                  p.status === "successful",
              ).length} successful
            </span>
          </div>
          <button
            type="button"
            onClick={() => setProvider("stripe")}
            className="mt-5 text-sm font-bold text-blue-800 hover:underline"
          >
            View Stripe records →
          </button>
        </article>
      </div>

      {/* Status metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          title="Payment records"
          value={filteredPayments.length.toLocaleString("en-IN")}
          description="Individual receipt/payment rows"
          icon={CircleDollarSign}
          tone="blue"
        />
        <Metric
          title="Successful receipts"
          value={successfulCount.toLocaleString("en-IN")}
          description="Successful payment records, not bookings"
          icon={ArrowUpRight}
          tone="green"
        />
        <Metric
          title="Pending attempts"
          value={pendingCount.toLocaleString("en-IN")}
          description="Pending or initiated payment records"
          icon={Wallet}
          tone="orange"
        />
        <Metric
          title="Failed attempts"
          value={failedCount.toLocaleString("en-IN")}
          description="Failed payment attempts"
          icon={ArrowDownRight}
          tone="red"
        />
      </div>

      {/* Currency-separated summary */}
      <section className="overflow-hidden rounded-2xl border border-[#deded9] bg-white">
        <div className="border-b border-[#ecece8] px-5 py-5 sm:px-7">
          <h2 className="text-lg font-extrabold">Provider amounts by currency</h2>
          <p className="mt-1 text-sm text-[#77736c]">
            Calculated from the filtered payment records. Different currencies
            are intentionally kept separate.
          </p>
        </div>

        {currencyTotals.length === 0 ? (
          <p className="p-8 text-sm text-[#77736c]">
            No payment records match the selected filters.
          </p>
        ) : (
          <div className="grid gap-px bg-[#ecece8] sm:grid-cols-2 xl:grid-cols-3">
            {currencyTotals.map(([currency, total]) => (
              <article key={currency} className="bg-white p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#77736c]">
                  {currency}
                </p>
                <p className="mt-3 text-xl font-extrabold">
                  {currencyFormatter(currency, total.collected)}
                </p>
                <p className="mt-1 text-xs text-[#77736c]">
                  Successful payments
                </p>
                <div className="mt-4 border-t border-[#ecece8] pt-3">
                  <div className="flex justify-between gap-3 text-xs">
                    <span className="text-[#77736c]">Pending attempts</span>
                    <strong>
                      {currencyFormatter(currency, total.pending)}
                    </strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Payment register */}
      <section className="overflow-hidden rounded-2xl border border-[#deded9] bg-white">
        <div className="border-b border-[#ecece8] px-5 py-5 sm:px-7">
          <h2 className="text-lg font-extrabold">Payment register</h2>
          <p className="mt-1 text-sm text-[#77736c]">
            Search receipts and identify the actual provider transaction.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <input
              aria-label="Search payments"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reference, booking or payment ID"
              className="w-full rounded-lg border border-[#deded9] px-3 py-2.5 text-sm outline-none focus:border-[#f26b35] md:col-span-1"
            />

            <select
              aria-label="Filter by provider"
              value={provider}
              onChange={(event) => setProvider(event.target.value as Provider)}
              className="w-full rounded-lg border border-[#deded9] bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All providers</option>
              <option value="razorpay">Razorpay</option>
              <option value="stripe">Stripe</option>
              <option value="offline">Offline / legacy</option>
              <option value="mock">Mock</option>
            </select>

            <select
              aria-label="Filter by payment status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="w-full rounded-lg border border-[#deded9] bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All statuses</option>
              <option value="successful">Successful</option>
              <option value="pending">Pending</option>
              <option value="initiated">Initiated</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="p-10 text-center">
            <FileCheck2 className="mx-auto text-[#92928b]" size={28} />
            <h3 className="mt-3 font-bold">No matching payments</h3>
            <p className="mt-1 text-sm text-[#77736c]">
              Try a different provider, status or search term.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-[#f8f7f4] text-[10px] font-bold uppercase tracking-wider text-[#77736c]">
                <tr>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Provider</th>
                  <th className="px-5 py-4">Order / payment ID</th>
                  <th className="px-5 py-4">Booking / quotation</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ecece8]">
                {filteredPayments.map((payment) => {
                  const providerName = providerOf(payment);
                  const externalPaymentId =
                    payment.provider_payment_id ||
                    payment.stripePaymentIntentId ||
                    "Not available";

                  return (
                    <tr key={payment.id} className="text-sm hover:bg-[#fcfbf9]">
                      <td className="px-5 py-4">
                        <p className="font-bold">
                          {payment.reference || `Payment #${payment.id}`}
                        </p>
                        <p className="mt-1 text-xs text-[#92928b]">
                          {payment.method?.replaceAll("_", " ") || "Method unavailable"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            providerName === "razorpay"
                              ? "bg-emerald-50 text-emerald-800"
                              : providerName === "stripe"
                                ? "bg-blue-50 text-blue-800"
                                : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {providerLabel(providerName)}
                        </span>
                      </td>

                      <td className="max-w-64 px-5 py-4">
                        <p className="break-all text-xs font-semibold">
                          {externalPaymentId}
                        </p>
                        <p className="mt-1 break-all text-[10px] text-[#92928b]">
                          Order: {payment.provider_order_id || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-[#77736c]">
                        {payment.bookingId
                          ? `Booking #${payment.bookingId}`
                          : payment.quotationId
                            ? `Quotation #${payment.quotationId}`
                            : "Not linked"}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#77736c]">
                        {dateOf(payment)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={payment.status} />
                      </td>

                      <td className="px-5 py-4 text-right font-extrabold tabular-nums">
                        {currencyFormatter(currencyOf(payment), amountOf(payment))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <footer className="border-t border-[#ecece8] bg-[#faf9f7] px-5 py-3 text-xs text-[#77736c] sm:px-7">
          Showing {filteredPayments.length} of {payments.length} payment
          records. A payment attempt is not a booking, and a booking's
          status changes do not create additional receipts.
        </footer>
      </section>

      {/* Existing report retained; provider coverage is addressed below. */}
      <AdminRevenueReport />
    </section>
  );
}
