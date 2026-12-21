import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  Eye,
  History,
  RefreshCw,
  Search,
  X,
  MessageSquareWarning,
  FilePlus2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type RecordType = "offer" | "booking";

type BookingRecord = {
  id: number;
  recordType: RecordType;
  reference: string;
  customerId: string;
  destination: string;
  travelDates: string;
  travellers: number;
  amount: number;
  currency: string;
  status: string;
  paymentStatus: string;
  notes: string;
  createdAt: string;
  staffId: string;
  version: number;
  archivedAt: string | null;
  enquiryId: number | null;
  hasChangeRequest: boolean;
  changeRequestMessage: string;
  bookingId: number | null;
};

type OfferEvent = {
  id: number;
  action: string;
  actor_type: string;
  message: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

type OfferVersion = {
  id: number;
  version_number: number;
  created_at: string;
  snapshot: Record<string, any>;
};

const db = supabase as any;

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);

const dateLabel = (value?: string | null) => {
  if (!value) return "Not provided";

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const dateTimeLabel = (value?: string | null) => {
  if (!value) return "Not provided";

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const normalize = (value: unknown) =>
  String(value ?? "")
    .toLowerCase()
    .replaceAll("_", " ")
    .trim();

function StatusPill({ value }: { value: string }) {
  const status = normalize(value) || "unknown";

  const positive = [
    "accepted",
    "confirmed",
    "paid",
    "completed",
    "succeeded",
  ].includes(status);

  const negative = [
    "cancelled",
    "rejected",
    "expired",
    "failed",
    "withdrawn",
  ].includes(status);

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${
        positive
          ? "bg-emerald-50 text-emerald-700"
          : negative
            ? "bg-red-50 text-red-700"
            : "bg-amber-50 text-amber-800"
      }`}
    >
      {status}
    </span>
  );
}

function VersionCard({ version }: { version: OfferVersion }) {
  const snapshot = version.snapshot ?? {};
  const pricing = snapshot.pricing ?? {};
  const travellers = snapshot.travellers ?? {};
  const departure = snapshot.departure ?? {};
  const terms = snapshot.terms ?? {};

  const total = Number(
    pricing.total ??
      snapshot.total ??
      0,
  );

  return (
    <article className="rounded-xl border border-[#e8e4df] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold">
            Version {version.version_number}
          </p>
          <p className="mt-1 text-[10px] text-[#92928b]">
            Issued: {dateTimeLabel(version.created_at)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase text-[#92928b]">
            Offer total
          </p>
          <p className="text-base font-extrabold">
            {money(total, snapshot.currency ?? "INR")}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
        <div>
          <p className="text-[#92928b]">Departure</p>
          <p className="mt-1 font-semibold">
            {departure.city || "Not recorded"}
          </p>
          <p className="text-[#77736c]">
            {dateLabel(departure.departureDate)}
            {departure.returnDate
              ? ` – ${dateLabel(departure.returnDate)}`
              : ""}
          </p>
        </div>

        <div>
          <p className="text-[#92928b]">Travellers</p>
          <p className="mt-1 font-semibold">
            Adults: {Number(travellers.adults ?? 0)} · Children:{" "}
            {Number(travellers.children ?? 0)} · Infants:{" "}
            {Number(travellers.infants ?? 0)}
          </p>
        </div>

        <div>
          <p className="text-[#92928b]">Base subtotal</p>
          <p className="mt-1 font-semibold">
            {money(Number(pricing.subtotal ?? 0), snapshot.currency ?? "INR")}
          </p>
        </div>

        <div>
          <p className="text-[#92928b]">Discount and taxes</p>
          <p className="mt-1 font-semibold">
            Discount: {money(Number(pricing.discount ?? 0), snapshot.currency ?? "INR")}
          </p>
          <p className="text-[#77736c]">
            Tax: {money(Number(pricing.tax ?? 0), snapshot.currency ?? "INR")}
          </p>
        </div>
      </div>

      {(terms.specialConditions ||
        terms.paymentTerms ||
        terms.cancellationTerms) && (
        <div className="mt-4 space-y-2 border-t border-[#eeeae5] pt-3 text-xs">
          {terms.specialConditions && (
            <div>
              <p className="font-bold">Special conditions</p>
              <p className="mt-1 whitespace-pre-wrap text-[#77736c]">
                {terms.specialConditions}
              </p>
            </div>
          )}

          {terms.paymentTerms && (
            <div>
              <p className="font-bold">Payment terms</p>
              <p className="mt-1 whitespace-pre-wrap text-[#77736c]">
                {terms.paymentTerms}
              </p>
            </div>
          )}

          {terms.cancellationTerms && (
            <div>
              <p className="font-bold">Cancellation terms</p>
              <p className="mt-1 whitespace-pre-wrap text-[#77736c]">
                {terms.cancellationTerms}
              </p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default function AdminBookingsWorkspace() {
  const [records, setRecords] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);

  const [selected, setSelected] = useState<BookingRecord | null>(null);
  const [history, setHistory] = useState<OfferEvent[]>([]);
  const [versions, setVersions] = useState<OfferVersion[]>([]);

  const [busy, setBusy] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [offersResult, bookingsResult] = await Promise.all([
        db
          .from("quotations")
          .select("*")
          .order("createdAt", { ascending: false }),

        db
          .from("bookings")
          .select("*")
          .order("createdAt", { ascending: false }),
      ]);

      if (offersResult.error) throw offersResult.error;
      if (bookingsResult.error) throw bookingsResult.error;

      const offers: BookingRecord[] = (
        offersResult.data ?? []
      ).map((row: any) => ({
        id: Number(row.id),
        recordType: "offer",
        reference: row.reference ?? `QT-${row.id}`,
        customerId: row.customer_auth_id ?? "",
        destination: row.destination ?? "",
        travelDates: row.travelDates ?? "",
        travellers: Number(row.travellers ?? 0),
        amount: Number(row.total ?? 0),
        currency: row.currency ?? "INR",

        status:
          row.proposal_status ??
          row.customer_response ??
          row.status ??
          "unknown",

        paymentStatus:
          row.customer_response ?? "awaiting_response",

        notes: row.notes ?? "",
        createdAt: row.createdAt ?? row.issued_at ?? "",
        staffId: row.issued_by ?? row.createdBy ?? "",
        version: Number(row.offer_version ?? 1),
        archivedAt: row.archived_at ?? null,

        enquiryId:
          row.enquiryId == null
            ? null
            : Number(row.enquiryId),

        hasChangeRequest:
          row.customer_response === "changes_requested" ||
          row.proposal_status === "EDIT_REQUESTED",

        changeRequestMessage:
          row.customer_response_note ?? "",

        bookingId:
          row.bookingId == null
            ? null
            : Number(row.bookingId),
      }));

      const bookings: BookingRecord[] = (
        bookingsResult.data ?? []
      ).map((row: any) => ({
        id: Number(row.id),
        recordType: "booking",
        reference: row.reference ?? `BK-${row.id}`,
        customerId: row.customer_auth_id ?? "",
        destination: row.destination ?? "",
        travelDates: row.travelDates ?? "",
        travellers: Number(row.travellers ?? 0),
        amount: Number(row.amount ?? 0),
        currency: row.currency ?? "INR",
        status: row.bookingStatus ?? "unknown",
        paymentStatus: row.paymentStatus ?? "pending",
        notes: row.cancellation_reason ?? "",
        createdAt: row.createdAt ?? "",
        staffId: row.assigned_auth_id ?? row.assignedTo ?? "",
        version: 1,
        archivedAt: row.archived_at ?? null,
        enquiryId: null,
        hasChangeRequest: false,
        changeRequestMessage: "",
        bookingId: Number(row.id),
      }));

      setRecords(
        [...offers, ...bookings].sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load bookings. Check Supabase permissions and schema.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const filtered = useMemo(() => {
    return records.filter((record) => {
      if (!showArchived && record.archivedAt) return false;
      if (showArchived && !record.archivedAt) return false;

      const searchable = [
        record.reference,
        record.destination,
        record.customerId,
        record.staffId,
        record.status,
        record.recordType,
        record.changeRequestMessage,
      ]
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(search.toLowerCase())) return false;

      if (filter === "offers" && record.recordType !== "offer") {
        return false;
      }

      if (filter === "bookings" && record.recordType !== "booking") {
        return false;
      }

      if (filter === "pending") {
        const state = normalize(record.status);

        if (
          ![
            "sent",
            "issued",
            "draft",
            "awaiting response",
            "pending",
            "edit requested",
            "changes requested",
            "awaiting customer response",
          ].includes(state) &&
          !record.hasChangeRequest
        ) {
          return false;
        }
      }

      if (filter === "change_requests" && !record.hasChangeRequest) {
        return false;
      }

      if (filter === "cancelled") {
        const state = normalize(record.status);

        if (!["cancelled", "withdrawn"].includes(state)) {
          return false;
        }
      }

      if (filter === "confirmed") {
        const state = normalize(record.status);

        if (!["confirmed", "accepted", "completed"].includes(state)) {
          return false;
        }
      }

      return true;
    });
  }, [records, search, filter, showArchived]);

  async function viewHistory(record: BookingRecord) {
    setSelected(record);
    setHistory([]);
    setVersions([]);
    setError("");

    if (record.recordType !== "offer") return;

    setHistoryLoading(true);

    try {
      const [eventsResult, versionsResult] = await Promise.all([
        db
          .from("booking_offer_events")
          .select(
            "id, action, actor_type, message, metadata, created_at",
          )
          .eq("quotation_id", record.id)
          .order("created_at", { ascending: false }),

        db
          .from("booking_offer_versions")
          .select(
            "id, version_number, created_at, snapshot",
          )
          .eq("quotation_id", record.id)
          .order("version_number", { ascending: false }),
      ]);

      if (eventsResult.error) throw eventsResult.error;
      if (versionsResult.error) throw versionsResult.error;

      setHistory(eventsResult.data ?? []);
      setVersions(versionsResult.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the offer history.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  async function archiveRecord(record: BookingRecord) {
    const confirmed = window.confirm(
      `Archive ${record.reference}? It will leave the active list but remain in the database.`,
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const { error: rpcError } = await db.rpc(
        "admin_archive_booking_record",
        {
          p_record_type: record.recordType,
          p_record_id: record.id,
        },
      );

      if (rpcError) throw rpcError;

      setSelected(null);
      setNotice(`${record.reference} was archived.`);
      await loadRecords();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to archive this record.",
      );
    } finally {
      setBusy(false);
    }
  }

  function openRevision(record: BookingRecord) {
    if (record.recordType !== "offer") return;

    if (record.bookingId) {
      setError(
        "This offer is already linked to a booking and cannot be revised as an open offer.",
      );
      return;
    }

    if (!record.hasChangeRequest) {
      setError(
        "A customer change request must be received before issuing a revised version.",
      );
      return;
    }

    const params = new URLSearchParams();

    if (record.enquiryId) {
      params.set("enquiryId", String(record.enquiryId));
    }

    params.set("quotationId", String(record.id));

    window.location.href =
      `/admin/booking-offers/new?${params.toString()}`;
  }

  const activeCount = records.filter(
    (record) => !record.archivedAt,
  ).length;

  const offerCount = records.filter(
    (record) =>
      record.recordType === "offer" && !record.archivedAt,
  ).length;

  const bookingCount = records.filter(
    (record) =>
      record.recordType === "booking" && !record.archivedAt,
  ).length;

  const changeRequestCount = records.filter(
    (record) =>
      record.recordType === "offer" &&
      record.hasChangeRequest &&
      !record.archivedAt,
  ).length;

  return (
    <section className="mt-7 space-y-5">
      <header className="rounded-xl border border-[#ead8cc] bg-[#fff8f3] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#c94d1c]">
              AeroFly Tours · Operations
            </p>

            <h2 className="mt-2 font-['Manrope'] text-2xl font-extrabold">
              Bookings &amp; offer history
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77736c]">
              Manage issued offers, customer change requests, offer
              revisions, confirmed bookings and previous activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                (window.location.href = "/admin/booking-offers/new")
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#f26b35] px-4 py-2 text-xs font-bold text-white hover:bg-[#d95725]"
            >
              <FilePlus2 size={14} />
              New booking offer
            </button>

            <button
              type="button"
              onClick={() => void loadRecords()}
              disabled={loading || busy}
              className="inline-flex items-center gap-2 rounded-lg border border-[#deded9] bg-white px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Active records", activeCount],
            ["Offers", offerCount],
            ["Bookings", bookingCount],
            ["Change requests", changeRequestCount],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-lg border border-[#eee1d8] bg-white p-4"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#92928b]">
                {label}
              </div>

              <div className="mt-2 text-2xl font-extrabold">
                {value}
              </div>
            </div>
          ))}
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-[#deded9] bg-white p-4 lg:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute left-3 top-3 text-[#92928b]"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference, destination, customer ID or staff ID"
            className="w-full rounded-lg border border-[#deded9] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#f26b35]"
          />
        </label>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-lg border border-[#deded9] bg-white px-3 py-2 text-sm"
        >
          <option value="all">All records</option>
          <option value="offers">Offers only</option>
          <option value="bookings">Bookings only</option>
          <option value="pending">Awaiting response / pending</option>
          <option value="change_requests">Customer change requests</option>
          <option value="confirmed">Accepted / confirmed</option>
          <option value="cancelled">Cancelled / withdrawn</option>
        </select>

        <label className="flex items-center gap-2 px-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(event) => setShowArchived(event.target.checked)}
          />
          Archived
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#deded9] bg-white">
        {loading ? (
          <div className="p-12 text-center text-sm text-[#77736c]">
            Loading booking records…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-bold">No matching records</p>
            <p className="mt-2 text-sm text-[#92928b]">
              Try a different search or status filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#ecece8]">
            {filtered.map((record) => (
              <article
                key={`${record.recordType}-${record.id}`}
                className="grid gap-4 p-4 sm:p-5 xl:grid-cols-[1.4fr_1fr_.8fr_auto] xl:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold">
                      {record.reference}
                    </span>

                    <span className="rounded-full bg-[#f4f4f1] px-2 py-1 text-[9px] font-bold uppercase tracking-wide">
                      {record.recordType}
                    </span>

                    {record.archivedAt && (
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-[9px] font-bold">
                        Archived
                      </span>
                    )}

                    {record.hasChangeRequest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[9px] font-bold text-amber-900">
                        <MessageSquareWarning size={11} />
                        Changes requested
                      </span>
                    )}
                  </div>

                  <div className="mt-2 text-sm font-semibold">
                    {record.destination || "Destination not provided"}
                  </div>

                  <div className="mt-1 text-xs text-[#77736c]">
                    Travel: {dateLabel(record.travelDates)} ·{" "}
                    {record.travellers} travellers
                  </div>

                  <div className="mt-1 break-all text-[10px] text-[#92928b]">
                    Customer ID: {record.customerId || "Not linked"}
                  </div>

                  <div className="mt-1 break-all text-[10px] text-[#92928b]">
                    Created by: {record.staffId || "Not recorded"}
                  </div>

                  {record.hasChangeRequest &&
                    record.changeRequestMessage && (
                      <p className="mt-2 line-clamp-2 text-xs text-amber-800">
                        Customer message: {record.changeRequestMessage}
                      </p>
                    )}
                </div>

                <div>
                  <StatusPill value={record.status} />

                  <div className="mt-2 text-sm font-bold">
                    {money(record.amount, record.currency)}
                  </div>

                  <div className="mt-1 text-[10px] text-[#92928b]">
                    Customer response: {normalize(record.paymentStatus)}
                  </div>
                </div>

                <div className="text-xs text-[#77736c]">
                  <div>Created: {dateLabel(record.createdAt)}</div>

                  {record.recordType === "offer" && (
                    <div className="mt-1">
                      Offer version: {record.version}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 xl:justify-end">
                  <button
                    type="button"
                    onClick={() => void viewHistory(record)}
                    title="View details and history"
                    className="rounded-lg border border-[#deded9] p-2 hover:bg-[#f8f8f5]"
                  >
                    <Eye size={15} />
                  </button>

                  {record.recordType === "offer" &&
                    record.hasChangeRequest &&
                    !record.archivedAt &&
                    !record.bookingId && (
                      <button
                        type="button"
                        onClick={() => openRevision(record)}
                        title="Manage customer request and issue a revision"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#f26b35] px-3 py-2 text-xs font-bold text-white hover:bg-[#d95725]"
                      >
                        <FilePlus2 size={14} />
                        Revise
                      </button>
                    )}

                  {!record.archivedAt && (
                    <button
                      type="button"
                      onClick={() => void archiveRecord(record)}
                      disabled={busy}
                      title="Archive"
                      className="rounded-lg border border-[#deded9] p-2 hover:bg-[#f8f8f5] disabled:opacity-50"
                    >
                      <Archive size={15} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <section className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#c94d1c]">
                  Record details
                </p>

                <h3 className="mt-1 text-xl font-extrabold">
                  {selected.reference}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="rounded-lg border p-2"
              >
                <X size={16} />
              </button>
            </div>

            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                ["Type", selected.recordType],
                ["Destination", selected.destination || "Not provided"],
                ["Travel dates", selected.travelDates || "Not provided"],
                ["Travellers", String(selected.travellers)],
                ["Amount", money(selected.amount, selected.currency)],
                ["Status", normalize(selected.status)],
                ["Customer response", normalize(selected.paymentStatus)],
                ["Customer ID", selected.customerId || "Not linked"],
                ["Staff ID", selected.staffId || "Not recorded"],
                ["Enquiry ID", selected.enquiryId ? String(selected.enquiryId) : "Independent booking"],
                ["Offer version", String(selected.version)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-lg bg-[#f8f8f5] p-3"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-[#92928b]">
                    {label}
                  </dt>

                  <dd className="mt-1 break-words text-sm font-semibold">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            {selected.notes && (
              <div className="mt-4 rounded-lg border p-3">
                <div className="text-xs font-bold">Notes</div>

                <p className="mt-2 whitespace-pre-wrap text-sm">
                  {selected.notes}
                </p>
              </div>
            )}

            {selected.recordType === "offer" && (
              <>
                {selected.hasChangeRequest && (
                  <section className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                      <MessageSquareWarning size={17} />
                      Customer requested changes
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                      {selected.changeRequestMessage ||
                        "The customer requested changes without providing a message."}
                    </p>

                    {!selected.archivedAt &&
                      !selected.bookingId && (
                        <button
                          type="button"
                          onClick={() => openRevision(selected)}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#f26b35] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d95725]"
                        >
                          <FilePlus2 size={14} />
                          Manage request and issue revised offer
                        </button>
                      )}
                  </section>
                )}

                <section className="mt-6">
                  <h4 className="flex items-center gap-2 font-bold">
                    <History size={16} />
                    Offer activity
                  </h4>

                  {historyLoading ? (
                    <p className="mt-3 text-sm text-[#92928b]">
                      Loading offer activity…
                    </p>
                  ) : history.length ? (
                    <div className="mt-3 space-y-3">
                      {history.map((event) => (
                        <div
                          key={event.id}
                          className="border-l-2 border-[#f26b35] pl-3"
                        >
                          <div className="flex flex-wrap justify-between gap-2">
                            <span className="text-sm font-bold capitalize">
                              {normalize(event.action)}
                            </span>

                            <span className="text-[10px] text-[#92928b]">
                              {dateTimeLabel(event.created_at)}
                            </span>
                          </div>

                          {event.message && (
                            <p className="mt-1 whitespace-pre-wrap text-xs text-[#77736c]">
                              {event.message}
                            </p>
                          )}

                          <p className="mt-1 text-[10px] text-[#92928b]">
                            Actor: {event.actor_type || "Not recorded"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[#92928b]">
                      No offer events were found, or the current user
                      cannot read the event history.
                    </p>
                  )}
                </section>

                <section className="mt-6">
                  <h4 className="font-bold">
                    Immutable issued offer versions
                  </h4>

                  {historyLoading ? (
                    <p className="mt-3 text-sm text-[#92928b]">
                      Loading offer versions…
                    </p>
                  ) : versions.length ? (
                    <div className="mt-3 space-y-3">
                      {versions.map((version) => (
                        <VersionCard
                          key={version.id}
                          version={version}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[#92928b]">
                      No version snapshots were found for this offer.
                    </p>
                  )}
                </section>
              </>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg bg-[#222321] px-4 py-2.5 text-sm font-bold text-white"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}