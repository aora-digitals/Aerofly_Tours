import { useState } from "react";
import {
  BadgeCheck,
  FilePlus2,
  Loader2,
  Send,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

const statusStyles: Record<string, string> = {
  draft: "bg-[#f1f1ed] text-[#77736c]",
  sent: "bg-[#eef3fb] text-[#4e79a7]",
  viewed: "bg-[#f1edfb] text-[#7652a5]",
  accepted: "bg-[#e9f5ed] text-[#3f7b4b]",
  rejected: "bg-[#fff0ec] text-[#b14a34]",
  expired: "bg-[#f2eeee] text-[#8d7771]",
};
export default function AdminSalesWorkspace() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.sales.dashboard.useQuery();
  const [formOpen, setFormOpen] = useState(false);
  const [destination, setDestination] = useState("");
  const [travelDates, setTravelDates] = useState("");
  const [enquiryId, setEnquiryId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [travellers, setTravellers] = useState("2");
  const [description, setDescription] = useState("Travel package");
  const [unitPrice, setUnitPrice] = useState("");
  const [taxes, setTaxes] = useState("0");
  const [discount, setDiscount] = useState("0");
  const create = trpc.admin.sales.createQuotation.useMutation({
    onSuccess: () => {
      toast.success("Quotation created");
      utils.admin.sales.dashboard.invalidate();
      setFormOpen(false);
      setDestination("");
      setTravelDates("");
      setEnquiryId("");
      setCustomerId("");
      setUnitPrice("");
    },
    onError: (error) => toast.error(error.message),
  });
  const updateStatus = trpc.admin.sales.updateQuotationStatus.useMutation({
    onSuccess: () => utils.admin.sales.dashboard.invalidate(),
    onError: (error) => toast.error(error.message),
  });
  const convert = trpc.admin.sales.convertToBooking.useMutation({
    onSuccess: (result) => {
      toast.success(`Booking ${result.reference} created`);
      utils.admin.sales.dashboard.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const submit = () => {
    const price = Number(unitPrice);
    if (!destination || !travelDates || !price)
      return toast.error(
        "Add a destination, travel dates, and a package amount",
      );
    create.mutate({
      enquiryId: enquiryId ? Number(enquiryId) : undefined,
      customerId: customerId ? Number(customerId) : undefined,
      destination,
      travelDates,
      travellers: Number(travellers),
      taxes: Number(taxes) || 0,
      discount: Number(discount) || 0,
      items: [{ description, quantity: 1, unitPrice: price }],
    });
  };
  if (isLoading)
    return (
      <div className="mt-7 rounded-xl border border-[#deded9] bg-white p-8 text-center text-[13px] text-[#92928b]">
        Loading sales desk…
      </div>
    );
  const quotations = data?.quotations ?? [];
  const bookings = data?.bookings ?? [];
  return (
    <section className="mt-7 space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#20201e] p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#ffac88]">
            Sales operations
          </div>
          <h2 className="mt-2 font-['Manrope'] text-2xl font-extrabold">
            Quotes into confirmed journeys.
          </h2>
          <p className="mt-2 max-w-xl text-[13px] leading-6 text-white/55">
            Draft a clear offer, move it through approval, and turn an accepted
            quote into an operational booking without losing the commercial
            trail.
          </p>
        </div>
        <button
          onClick={() => setFormOpen((value) => !value)}
          className="btn btn-primary shrink-0"
        >
          <FilePlus2 size={15} /> New quotation
        </button>
      </div>
      {formOpen && (
        <div className="rounded-xl border border-[#ead8cc] bg-[#fff8f3] p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#c94d1c]">
                Quotation builder
              </div>
              <h3 className="mt-2 font-['Manrope'] text-xl font-extrabold">
                Prepare a customer-ready offer
              </h3>
            </div>
            <button
              onClick={() => setFormOpen(false)}
              className="text-[#92928b]"
            >
              <XCircle size={18} />
            </button>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Destination
              <input
                className="field mt-2"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                placeholder="Dubai, Kerala, Rajasthan…"
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Travel dates
              <input
                className="field mt-2"
                value={travelDates}
                onChange={(event) => setTravelDates(event.target.value)}
                placeholder="12–17 Nov 2026"
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Enquiry ID{" "}
              <input
                className="field mt-2"
                type="number"
                min="1"
                value={enquiryId}
                onChange={(event) => setEnquiryId(event.target.value)}
                placeholder="Links the customer request"
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Customer ID{" "}
              <input
                className="field mt-2"
                type="number"
                min="1"
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                placeholder="For an existing account"
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Travellers
              <input
                className="field mt-2"
                type="number"
                min="1"
                value={travellers}
                onChange={(event) => setTravellers(event.target.value)}
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66] lg:col-span-2">
              Package line item
              <input
                className="field mt-2"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Package amount
              <input
                className="field mt-2"
                type="number"
                min="1"
                value={unitPrice}
                onChange={(event) => setUnitPrice(event.target.value)}
                placeholder="64900"
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Taxes
              <input
                className="field mt-2"
                type="number"
                min="0"
                value={taxes}
                onChange={(event) => setTaxes(event.target.value)}
              />
            </label>
            <label className="text-[11px] font-bold text-[#6d6d66]">
              Discount
              <input
                className="field mt-2"
                type="number"
                min="0"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
              />
            </label>
          </div>
          <div className="mt-6 flex justify-end">
            <button
              onClick={submit}
              disabled={create.isPending}
              className="btn btn-dark"
            >
              {create.isPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}{" "}
              Save draft quotation
            </button>
          </div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <SalesMetric
          label="Open quotations"
          value={String(
            quotations.filter((quote) =>
              ["draft", "sent", "viewed"].includes(quote.status),
            ).length,
          )}
        />
        <SalesMetric
          label="Accepted value"
          value={`₹${quotations
            .filter((quote) => quote.status === "accepted")
            .reduce((sum, quote) => sum + Number(quote.total), 0)
            .toLocaleString("en-IN")}`}
        />
        <SalesMetric label="Bookings created" value={String(bookings.length)} />
      </div>
      <div className="overflow-hidden rounded-xl border border-[#deded9] bg-white">
        <div className="flex items-center justify-between border-b border-[#ecece8] px-5 py-4">
          <div>
            <h3 className="font-['Manrope'] text-[16px] font-extrabold">
              Quotation pipeline
            </h3>
            <p className="mt-1 text-[11px] text-[#92928b]">
              Commercial work in motion
            </p>
          </div>
          <span className="rounded-full bg-[#f7f5f1] px-3 py-1.5 text-[10px] font-bold text-[#77736c]">
            {quotations.length} total
          </span>
        </div>
        {quotations.length ? (
          <div className="divide-y divide-[#ecece8]">
            {quotations.map((quote) => (
              <div
                key={quote.id}
                className="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-bold">
                      {quote.reference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] ${statusStyles[quote.status]}`}
                    >
                      {quote.status}
                    </span>
                  </div>
                  <div className="mt-2 text-[12px] font-semibold text-[#5d5d57]">
                    {quote.destination} · {quote.travelDates} ·{" "}
                    {quote.travellers} traveller
                    {quote.travellers === 1 ? "" : "s"}
                  </div>
                  <div className="mt-1 text-[11px] text-[#92928b]">
                    Created {new Date(quote.createdAt).toLocaleDateString()} ·
                    Total ₹{Number(quote.total).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {quote.status === "draft" && (
                    <button
                      onClick={() =>
                        updateStatus.mutate({ id: quote.id, status: "sent" })
                      }
                      className="btn btn-ghost px-3 py-2 text-[11px]"
                    >
                      <Send size={13} /> Mark sent
                    </button>
                  )}
                  {["sent", "viewed"].includes(quote.status) && (
                    <button
                      onClick={() =>
                        updateStatus.mutate({
                          id: quote.id,
                          status: "accepted",
                        })
                      }
                      className="btn btn-ghost px-3 py-2 text-[11px]"
                    >
                      <BadgeCheck size={13} /> Accept
                    </button>
                  )}
                  {quote.status === "accepted" && !quote.bookingId && (
                    <button
                      onClick={() => convert.mutate({ quotationId: quote.id })}
                      disabled={convert.isPending}
                      className="btn btn-dark px-3 py-2 text-[11px]"
                    >
                      <ShoppingBag size={13} /> Create booking
                    </button>
                  )}
                  {quote.status !== "rejected" &&
                    quote.status !== "accepted" && (
                      <button
                        onClick={() =>
                          updateStatus.mutate({
                            id: quote.id,
                            status: "rejected",
                          })
                        }
                        className="px-2 py-2 text-[11px] font-bold text-[#b14a34]"
                      >
                        Reject
                      </button>
                    )}
                  {quote.bookingId && (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-[#3f7b4b]">
                      <BadgeCheck size={14} /> Booking linked
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center text-[13px] text-[#92928b]">
            No quotations yet. Create the first customer offer to start the
            sales pipeline.
          </div>
        )}
      </div>
    </section>
  );
}
function SalesMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#deded9] bg-white p-5">
      <div className="text-[10px] font-bold uppercase tracking-[.14em] text-[#92928b]">
        {label}
      </div>
      <div className="mt-4 font-['Manrope'] text-2xl font-extrabold tracking-[-.04em]">
        {value}
      </div>
    </div>
  );
}
