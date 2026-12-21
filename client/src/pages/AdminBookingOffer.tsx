import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { supabase } from "@/lib/supabase";

type BookingOfferForm = {
  enquiryId: string;
  tourId: string;
  departureId: string;
  adults: string;
  children: string;
  infants: string;
  validUntil: string;
  discount: string;
  additionalFees: string;
  inclusions: string;
  exclusions: string;
  specialConditions: string;
  cancellationTerms: string;
  paymentTerms: string;
  customerNotes: string;
  departureDate: string;
  returnDate: string;
  departureCity: string;
   availableSeats: string,
};

type FieldOptions = {
  type?: string;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string | number;
};

type CustomerOption = {
  id: string;
  name?: string | null;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
};

const datePlusDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const inputClass =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-neutral-100";

const parseLines = (value: string) =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const formatMoney = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

export default function AdminBookingOffer() {
  const [, navigate] = useLocation();

  const searchParams = new URLSearchParams(window.location.search);
  const initialEnquiryId = searchParams.get("enquiryId");
  const revisionQuotationId = Number(
    searchParams.get("quotationId") || 0,
  );

  const isRevision =
    Number.isInteger(revisionQuotationId) &&
    revisionQuotationId > 0;

  const isIndependentBooking = !initialEnquiryId;

  const [customerSearch, setCustomerSearch] = useState("");
  const [customerAuthId, setCustomerAuthId] = useState("");
  const [useManualDeparture, setUseManualDeparture] =
    useState(false);
  const [revisionLoading, setRevisionLoading] = useState(isRevision);

  const [form, setForm] = useState<BookingOfferForm>({
    enquiryId: initialEnquiryId ?? "",
    tourId: "",
    departureId: "",
    adults: "2",
    children: "0",
    infants: "0",
    validUntil: datePlusDays(7),
    discount: "0",
    additionalFees: "0",
    inclusions: "",
    exclusions: "",
    specialConditions: "",
    cancellationTerms: "",
    paymentTerms: "",
    customerNotes: "",
    departureDate: "",
    returnDate: "",
    departureCity: "",
     availableSeats: "",
  });

  const set = <K extends keyof BookingOfferForm>(
    key: K,
    value: BookingOfferForm[K],
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const enquiryIdNumber = Number(form.enquiryId);

  const enquiryQuery = trpc.crm.enquiry.useQuery(
    { id: enquiryIdNumber },
    {
      enabled:
        !isIndependentBooking &&
        Number.isInteger(enquiryIdNumber) &&
        enquiryIdNumber > 0,
    },
  );

  const enquiry = enquiryQuery.data?.enquiry;

  const customersQuery = trpc.crm.customers.useQuery(
    {
      page: 1,
      pageSize: 20,
      search: customerSearch.trim() || undefined,
    },
    {
      enabled: isIndependentBooking,
    },
  );

  const customers = (
    customersQuery.data?.items ?? []
  ) as CustomerOption[];

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === customerAuthId,
  );

  const toursQuery = trpc.content.tours.useQuery({
    page: 1,
    pageSize: 48,
    sort: "newest",
  });

  const selectedTourId = form.tourId
    ? Number(form.tourId)
    : undefined;

  const selectedTour = useMemo(
    () =>
      toursQuery.data?.items?.find(
        (tour) => Number(tour.id) === selectedTourId,
      ),
    [toursQuery.data?.items, selectedTourId],
  );

  const departures = trpc.crm.departures.useQuery(
    { tourId: selectedTourId ?? 0 },
    {
      enabled:
        Number.isInteger(selectedTourId) &&
        Number(selectedTourId) > 0,
    },
  );

  const createManualDeparture =
    trpc.crm.createManualDeparture.useMutation();

  const issue = trpc.crm.issueOffer.useMutation({
    onSuccess: (result) => {
      if (
        "success" in result &&
        result.success === false
      ) {
        toast.error(
          "message" in result &&
            typeof result.message === "string"
            ? result.message
            : "The booking offer could not be issued.",
        );
        return;
      }

      toast.success(
        `Offer ${result.reference} issued. Total: ${formatMoney(
          Number(result.total),
        )}`,
      );

      navigate("/admin/booking-history");
    },

    onError: (error) => {
      toast.error(
        error.message || "Unable to issue the booking offer.",
      );
    },
  });

  // Load an existing offer when staff opens a revision from Booking History.
  useEffect(() => {
    if (!isRevision) return;

    let cancelled = false;

    const loadRevision = async () => {
      setRevisionLoading(true);

      try {
        const { data, error } = await supabase
          .from("quotations")
          .select("*")
          .eq("id", revisionQuotationId)
          .maybeSingle();

        if (cancelled) return;

        if (error) throw error;

        if (!data) {
          throw new Error(
            "The offer could not be found or you do not have permission to access it.",
          );
        }

        const details = (
          data.booking_details ?? {}
        ) as Record<string, any>;

        const asString = (
          value: unknown,
          fallback = "",
        ) =>
          value == null ? fallback : String(value);

        const linkedCustomerId = asString(
          data.customer_auth_id,
        );

        setCustomerAuthId(linkedCustomerId);
        setCustomerSearch(linkedCustomerId);

        setForm((current) => ({
          ...current,
          enquiryId: asString(data.enquiryId),
          tourId: asString(details.tourId),
          departureId: asString(
            details.departureId ?? data.tour_departure_id,
          ),
          adults: asString(details.adults, "1"),
          children: asString(details.children, "0"),
          infants: asString(details.infants, "0"),
          discount: asString(data.discount, "0"),
          additionalFees: asString(
            details.additionalFees,
            "0",
          ),
          validUntil:
            asString(data.validUntil).slice(0, 10) ||
            datePlusDays(7),
          inclusions: Array.isArray(details.inclusions)
            ? details.inclusions.map(String).join("\n")
            : "",
          exclusions: Array.isArray(details.exclusions)
            ? details.exclusions.map(String).join("\n")
            : "",
          specialConditions: asString(
            details.specialConditions,
          ),
          cancellationTerms: asString(
            details.cancellationTerms,
          ),
          paymentTerms: asString(details.paymentTerms),
          customerNotes: asString(data.notes),
        }));
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load the offer for revision.",
          );
        }
      } finally {
        if (!cancelled) setRevisionLoading(false);
      }
    };

    void loadRevision();

    return () => {
      cancelled = true;
    };
  }, [isRevision, revisionQuotationId]);

  // Prefill the enquiry's tour and traveller information.
  useEffect(() => {
    if (
      isIndependentBooking ||
      isRevision ||
      !enquiry
    ) {
      return;
    }

    setForm((current) => ({
      ...current,
      tourId:
        enquiry.tourId != null
          ? String(enquiry.tourId)
          : current.tourId,
      adults: String(
        Math.max(
          1,
          Number(enquiry.travellers ?? current.adults),
        ),
      ),
    }));
  }, [enquiry, isIndependentBooking, isRevision]);

  // Automatically use manual departure creation when a new offer
  // has no existing departures for its selected tour.
  useEffect(() => {
    if (
      isRevision ||
      !selectedTourId ||
      departures.isLoading ||
      departures.isError
    ) {
      return;
    }

    if ((departures.data?.length ?? 0) === 0) {
      setUseManualDeparture(true);
    }
  }, [
    isRevision,
    selectedTourId,
    departures.isLoading,
    departures.isError,
    departures.data,
  ]);

  const field = (
    label: string,
    key: keyof BookingOfferForm,
    options: FieldOptions = {},
  ) => (
    <label className="block" key={key}>
      <span className="mb-1.5 block text-xs font-bold text-neutral-600">
        {label}
      </span>

      <input
        className={inputClass}
        type={options.type ?? "text"}
        required={options.required}
        min={options.min}
        max={options.max}
        step={options.step}
        value={form[key]}
        onChange={(event) => set(key, event.target.value)}
      />
    </label>
  );

  const submit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (revisionLoading) {
      toast.error("Wait until the existing offer has loaded.");
      return;
    }

    const enquiryId = Number(form.enquiryId);
    const tourId = Number(form.tourId);

    if (isIndependentBooking) {
      if (!customerAuthId) {
        toast.error("Select an existing customer account.");
        return;
      }
    } else if (
      !Number.isInteger(enquiryId) ||
      enquiryId < 1 ||
      !enquiry ||
      Number(enquiry.id) !== enquiryId
    ) {
      toast.error(
        "The enquiry has not finished loading. Try again.",
      );
      return;
    }

    if (!Number.isInteger(tourId) || tourId < 1) {
      toast.error("Select a valid tour.");
      return;
    }

    if (
      !isIndependentBooking &&
      enquiry?.tourId != null &&
      Number(enquiry.tourId) !== tourId
    ) {
      toast.error(
        "The selected tour does not match this enquiry.",
      );
      return;
    }

    if (!useManualDeparture) {
      if (departures.isLoading || departures.isError) {
        toast.error(
          "Wait until the departures list has loaded successfully.",
        );
        return;
      }
    }

    const adults = Number(form.adults);
    const children = Number(form.children);
    const infants = Number(form.infants);
    const discount = Number(form.discount);
    const additionalFees = Number(form.additionalFees);

    if (
      !Number.isInteger(adults) ||
      adults < 1 ||
      adults > 100 ||
      !Number.isInteger(children) ||
      children < 0 ||
      children > 100 ||
      !Number.isInteger(infants) ||
      infants < 0 ||
      infants > 100 ||
      adults + children + infants > 100
    ) {
      toast.error("Check the traveller counts.");
      return;
    }

    if (
      ![discount, additionalFees].every(Number.isFinite) ||
      discount < 0 ||
      additionalFees < 0
    ) {
      toast.error(
        "Check the discount and additional fees.",
      );
      return;
    }

    const expiry = new Date(
      `${form.validUntil}T23:59:59`,
    );

    if (
      !form.validUntil ||
      Number.isNaN(expiry.getTime()) ||
      expiry.getTime() <= Date.now()
    ) {
      toast.error("Choose a future offer expiry date.");
      return;
    }

    if (
      useManualDeparture &&
      form.returnDate &&
      form.departureDate &&
      form.returnDate < form.departureDate
    ) {
      toast.error(
        "Return date cannot be before departure.",
      );
      return;
    }

    try {
      let departureId: number;

      if (useManualDeparture) {
        if (!form.departureDate) {
          toast.error("Enter a departure date.");
          return;
        }

        if (!form.departureCity.trim()) {
          toast.error("Enter the departure city.");
          return;
        }

        // Manual departure creation collects schedule information only.
        // Passenger prices, taxes, capacity and room supplements are not sent.
        departureId =
          await createManualDeparture.mutateAsync({
            tourId,
            departureDate: form.departureDate,
            returnDate: form.returnDate || undefined,
            departureCity: form.departureCity.trim(),
           availableSeats: Number(form.availableSeats),
          });

        if (
          !Number.isInteger(departureId) ||
          departureId < 1
        ) {
          throw new Error(
            "The departure was not created successfully.",
          );
        }
      } else {
        departureId = Number(form.departureId);

        const departure = departures.data?.find(
          (item) => Number(item.id) === departureId,
        );

        if (
          !Number.isInteger(departureId) ||
          departureId < 1 ||
          !departure
        ) {
          toast.error("Select a valid departure.");
          return;
        }

        if (Number(departure.tourId) !== tourId) {
          toast.error(
            "The departure does not belong to the selected tour.",
          );
          return;
        }
      }

      // The server calculates the complete offer total from the
      // enquiry pricing snapshot or current tour configuration.
      // Do not send passenger prices or tax rates from the browser.
      await issue.mutateAsync({
        enquiryId: isIndependentBooking
          ? undefined
          : enquiryId,

        customerAuthId: isIndependentBooking
          ? customerAuthId
          : undefined,

        quotationId: isRevision
          ? revisionQuotationId
          : undefined,

        departureId,
        adults,
        children,
        infants,
        discount,
        additionalFees,
        validUntil: expiry.toISOString(),
        inclusions: parseLines(form.inclusions),
        exclusions: parseLines(form.exclusions),
        specialConditions:
          form.specialConditions.trim() || undefined,
        cancellationTerms:
          form.cancellationTerms.trim() || undefined,
        paymentTerms:
          form.paymentTerms.trim() || undefined,
        customerNotes:
          form.customerNotes.trim() || undefined,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to prepare the booking offer.",
      );
    }
  };

  const isSubmitting =
    issue.isPending || createManualDeparture.isPending;

  return (
    <div className="min-h-screen bg-[#fbfaf8] px-4 py-8 text-[#242321] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={
              isRevision
                ? "/admin/booking-history"
                : "/admin/crm"
            }
            className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-orange-700"
          >
            <ArrowLeft size={16} />
            {isRevision ? "Back to Booking History" : "Back to CRM"}
          </Link>

          <button
            type="button"
            onClick={() =>
              navigate("/admin/booking-history")
            }
            className="rounded-full border border-orange-700 px-5 py-2.5 text-sm font-bold text-orange-800 transition hover:bg-orange-50"
          >
            View Booking History
          </button>
        </div>

        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-orange-700">
            Sales &amp; counselling
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            {isRevision
              ? "Revise Booking Offer"
              : "Issue a Booking Offer"}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
            {isRevision
              ? "Review the customer's request, update the traveller or departure details, and issue the next version. The existing offer reference and previous versions are retained."
              : isIndependentBooking
                ? "Create a booking offer independently by selecting an existing registered customer, a tour and a departure. An enquiry is not required."
                : "Prepare a booking proposal using the customer's enquiry. The offer uses the enquiry's saved tour price and tax configuration."}
          </p>

          {isRevision && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              <strong>Revision mode:</strong> You are preparing
              the next version of an existing offer. The previous
              issued version remains in the offer history.
            </div>
          )}
        </div>

        {revisionLoading && (
          <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            Loading the existing offer details…
          </div>
        )}

        <form
          onSubmit={submit}
          className="mt-7 space-y-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7"
        >
          {/* CUSTOMER / ENQUIRY */}
          <section className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <h2 className="text-base font-bold">
              {isIndependentBooking
                ? "Select existing customer"
                : "Enquiry and customer"}
            </h2>

            {isIndependentBooking ? (
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                    Search customer by name, email or phone
                  </span>

                  <input
                    className={inputClass}
                    value={customerSearch}
                    onChange={(event) =>
                      setCustomerSearch(event.target.value)
                    }
                    placeholder="Search registered customers…"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                    Customer account
                  </span>

                  <select
                    className={inputClass}
                    value={customerAuthId}
                    onChange={(event) =>
                      setCustomerAuthId(event.target.value)
                    }
                    disabled={
                      customersQuery.isLoading ||
                      revisionLoading
                    }
                    required
                  >
                    <option value="">
                      {customersQuery.isLoading
                        ? "Loading customers…"
                        : "Select a registered customer"}
                    </option>

                    {customerAuthId &&
                      !selectedCustomer && (
                        <option value={customerAuthId}>
                          Customer account linked to existing offer
                        </option>
                      )}

                    {customers.map((customer) => (
                      <option
                        key={customer.id}
                        value={String(customer.id)}
                      >
                        {customer.full_name ||
                          customer.name ||
                          "Customer"}{" "}
                        —{" "}
                        {customer.email ||
                          customer.phone ||
                          customer.id}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedCustomer && (
                  <div className="rounded-lg border border-neutral-200 bg-white p-3 text-sm">
                    <p className="font-semibold">
                      {selectedCustomer.full_name ||
                        selectedCustomer.name ||
                        "Customer"}
                    </p>

                    {selectedCustomer.email && (
                      <p className="mt-1 text-neutral-600">
                        {selectedCustomer.email}
                      </p>
                    )}

                    {selectedCustomer.phone && (
                      <p className="mt-1 text-neutral-600">
                        {selectedCustomer.phone}
                      </p>
                    )}
                  </div>
                )}

                {customersQuery.isError && (
                  <p className="text-sm text-red-700">
                    {customersQuery.error.message}
                  </p>
                )}

                {!customersQuery.isLoading &&
                  !customersQuery.isError &&
                  customers.length === 0 &&
                  !customerAuthId && (
                    <p className="text-xs text-amber-800">
                      No matching registered customers were found.
                      Try another search term.
                    </p>
                  )}
              </div>
            ) : enquiryQuery.isLoading ? (
              <p className="mt-3 text-sm text-neutral-600">
                Loading enquiry details…
              </p>
            ) : enquiryQuery.isError || !enquiry ? (
              <p className="mt-3 text-sm text-red-700">
                Unable to load this enquiry. Return to CRM and
                open the offer from the correct enquiry.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-neutral-500">
                    Enquiry reference
                  </p>
                  <p className="font-semibold">
                    {enquiry.reference ||
                      `Enquiry #${enquiry.id}`}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-500">
                    Customer
                  </p>
                  <p className="font-semibold">
                    {enquiry.name}
                  </p>

                  {enquiry.email && (
                    <p className="text-sm text-neutral-600">
                      {enquiry.email}
                    </p>
                  )}

                  {enquiry.phone && (
                    <p className="text-sm text-neutral-600">
                      {enquiry.phone}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs text-neutral-500">
                    Requested destination
                  </p>
                  <p className="font-semibold">
                    {enquiry.destination || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-500">
                    Requested travel dates
                  </p>
                  <p className="font-semibold">
                    {enquiry.travelDates || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-500">
                    Travellers requested
                  </p>
                  <p className="font-semibold">
                    {enquiry.travellers ?? "Not specified"}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* TOUR */}
          <section>
            <h2 className="mb-2 text-base font-bold">
              Tour selection
            </h2>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                Select tour
              </span>

              <select
                className={inputClass}
                value={form.tourId}
                onChange={(event) => {
                  set("tourId", event.target.value);
                  set("departureId", "");
                  setUseManualDeparture(false);
                }}
                disabled={
                  toursQuery.isLoading ||
                  revisionLoading ||
                  (!isIndependentBooking &&
                    Boolean(enquiry?.tourId))
                }
                required
              >
                <option value="">
                  {toursQuery.isLoading
                    ? "Loading tours…"
                    : "Choose a published tour"}
                </option>

                {(toursQuery.data?.items ?? []).map((tour) => (
                  <option
                    key={tour.id}
                    value={String(tour.id)}
                  >
                    {tour.title} —{" "}
                    {formatMoney(Number(tour.priceFrom))}
                  </option>
                ))}
              </select>
            </label>

            {selectedTour && (
              <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <p className="text-sm font-semibold">
                  {selectedTour.title}
                </p>

                <p className="mt-1 text-xs text-neutral-600">
                  Published base price:{" "}
                  {formatMoney(Number(selectedTour.priceFrom))}{" "}
                  per traveller.
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                  The final amount is calculated by the server.
                  Passenger prices and tax rates cannot be manually
                  entered here.
                </p>
              </div>
            )}

            {toursQuery.isError && (
              <p className="mt-2 text-sm text-red-700">
                Unable to load tours. {toursQuery.error.message}
              </p>
            )}
          </section>

          {/* TRAVELLERS */}
          <section>
            <h2 className="mb-2 text-base font-bold">
              Traveller details
            </h2>

            <p className="mb-4 text-sm text-neutral-600">
              Enter the final traveller counts for this offer.
              The server calculates passenger pricing automatically.
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              {field("Adults", "adults", {
                type: "number",
                required: true,
                min: 1,
                max: 100,
                step: 1,
              })}

              {field("Children", "children", {
                type: "number",
                required: true,
                min: 0,
                max: 100,
                step: 1,
              })}

              {field("Infants", "infants", {
                type: "number",
                required: true,
                min: 0,
                max: 100,
                step: 1,
              })}
            </div>

            <div className="mt-4 rounded-lg bg-neutral-50 p-3">
              <span className="text-xs font-bold text-neutral-600">
                Total travellers
              </span>

              <p className="mt-1 text-lg font-bold">
                {Math.max(0, Number(form.adults) || 0) +
                  Math.max(0, Number(form.children) || 0) +
                  Math.max(0, Number(form.infants) || 0)}
              </p>
            </div>
          </section>

          {/* PRICING INFORMATION */}
          <section className="rounded-xl border border-green-200 bg-green-50 p-4">
            <h2 className="text-base font-bold text-green-900">
              Automatic tour pricing and taxes
            </h2>

            <p className="mt-2 text-sm leading-6 text-green-800">
              {isIndependentBooking
                ? "This independent offer uses the selected tour's current authoritative base price and GST/TCS configuration."
                : "This enquiry-based offer uses the original tour price and GST/TCS configuration captured with the enquiry."}
            </p>

            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-green-800">
              <li>Passenger prices are calculated automatically.</li>
              <li>GST and TCS use the applicable tour configuration.</li>
              <li>Departure records do not determine passenger prices.</li>
              <li>No manual tax-rate entry is required.</li>
              <li>Single-room supplements are not applied.</li>
            </ul>
          </section>

          {/* AUTHORISED ADJUSTMENTS */}
          <section>
            <h2 className="mb-2 text-base font-bold">
              Authorised adjustments
            </h2>

            <p className="mb-4 text-sm text-neutral-600">
              Enter only approved discounts or additional fees.
              Base prices and tax rates must not be entered here.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {field("Approved discount (₹)", "discount", {
                type: "number",
                required: true,
                min: 0,
                step: 0.01,
              })}

              {field("Additional fees (₹)", "additionalFees", {
                type: "number",
                required: true,
                min: 0,
                step: 0.01,
              })}
            </div>
          </section>

          {/* DEPARTURE */}
          <section className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <h2 className="text-base font-bold">
              Departure details
            </h2>

            <p className="mt-1 text-sm leading-6 text-neutral-600">
              Select an existing departure or create a new departure
              manually. A manual departure stores schedule details
              only. It does not contain passenger pricing, taxes
              or capacity.
            </p>

            <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={useManualDeparture}
                onChange={(event) => {
                  setUseManualDeparture(event.target.checked);
                  set("departureId", "");
                }}
              />
              Create a new departure manually
            </label>

            {useManualDeparture ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-600">
                    Departure date
                  </span>

                  <input
                    type="date"
                    required
                    min={datePlusDays(0)}
                    className={inputClass}
                    value={form.departureDate}
                    onChange={(event) =>
                      set("departureDate", event.target.value)
                    }
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-600">
                    Return date
                  </span>

                  <input
                    type="date"
                    min={
                      form.departureDate || datePlusDays(0)
                    }
                    className={inputClass}
                    value={form.returnDate}
                    onChange={(event) =>
                      set("returnDate", event.target.value)
                    }
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold text-neutral-600">
                    Departure city
                  </span>

                  <input
                    type="text"
                    required
                    maxLength={160}
                    className={inputClass}
                    value={form.departureCity}
                    onChange={(event) =>
                      set("departureCity", event.target.value)
                    }
                    placeholder="e.g. Pune"
                  />
                </label>

               <label className="block">
  <span className="mb-1 block text-xs font-bold text-neutral-600">
    Available Seats
  </span>

  <input
    type="number"
    required
    min={1}
    step={1}
    className={inputClass}
    value={form.availableSeats}
    onChange={(event) =>
      set("availableSeats", event.target.value)
    }
    placeholder="e.g. 30"
  />
</label>

                <div className="rounded-lg border border-green-200 bg-green-50 p-3 sm:col-span-2">
                  <p className="text-sm font-semibold text-green-900">
                    Schedule-only departure creation
                  </p>

                  <p className="mt-1 text-xs leading-5 text-green-800">
                    Only departure date, return date and departure
                    city are collected. Passenger prices, taxes
                    and capacity are not required for this step.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-600">
                    Existing departure
                  </span>

                  <select
                    required
                    className={inputClass}
                    value={form.departureId}
                    onChange={(event) =>
                      set("departureId", event.target.value)
                    }
                    disabled={
                      departures.isLoading ||
                      departures.isError ||
                      !selectedTourId
                    }
                  >
                    <option value="">
                      {!selectedTourId
                        ? "Select a tour first"
                        : departures.isLoading
                          ? "Loading departures…"
                          : departures.isError
                            ? "Unable to load departures"
                            : "Select a departure"}
                    </option>

                    {(departures.data ?? []).map((departure) => (
                      <option
                        key={departure.id}
                        value={String(departure.id)}
                      >
                        {departure.departure_date}
                        {departure.return_date
                          ? ` — Return: ${departure.return_date}`
                          : ""}
                        {` — ${departure.status}`}
                      </option>
                    ))}
                  </select>
                </label>

                {!departures.isLoading &&
                  !departures.isError &&
                  selectedTourId &&
                  (departures.data ?? []).length === 0 && (
                    <p className="mt-2 text-sm text-amber-800">
                      No existing departures were found. Select
                      “Create a new departure manually” above.
                    </p>
                  )}

                {departures.isError && (
                  <p className="mt-2 text-sm text-red-700">
                    {departures.error.message}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* TERMS AND NOTES */}
          <section>
            <h2 className="mb-4 text-base font-bold">
              Terms and notes
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                  Inclusions (one per line)
                </span>

                <textarea
                  rows={4}
                  maxLength={5000}
                  className={inputClass}
                  value={form.inclusions}
                  onChange={(event) =>
                    set("inclusions", event.target.value)
                  }
                  placeholder={
                    "Accommodation\nBreakfast\nAirport transfers"
                  }
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                  Exclusions (one per line)
                </span>

                <textarea
                  rows={4}
                  maxLength={5000}
                  className={inputClass}
                  value={form.exclusions}
                  onChange={(event) =>
                    set("exclusions", event.target.value)
                  }
                  placeholder={
                    "Personal expenses\nOptional activities"
                  }
                />
              </label>

              {(
                [
                  ["Special conditions", "specialConditions"],
                  ["Cancellation terms", "cancellationTerms"],
                  ["Payment terms", "paymentTerms"],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="block">
                  <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                    {label}
                  </span>

                  <textarea
                    rows={3}
                    maxLength={3000}
                    className={inputClass}
                    value={form[key]}
                    onChange={(event) =>
                      set(key, event.target.value)
                    }
                  />
                </label>
              ))}

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-bold text-neutral-600">
                  Customer-visible consultant notes
                </span>

                <textarea
                  rows={3}
                  maxLength={3000}
                  className={inputClass}
                  value={form.customerNotes}
                  onChange={(event) =>
                    set("customerNotes", event.target.value)
                  }
                  placeholder="Clarify what is included, excluded, or subject to confirmation."
                />
              </label>
            </div>
          </section>

          {/* OFFER EXPIRY */}
          <section>
            <h2 className="mb-4 text-base font-bold">
              Offer validity
            </h2>

            {field("Offer valid until", "validUntil", {
              type: "date",
              required: true,
              min: datePlusDays(1),
            })}
          </section>

          {/* ACTIONS */}
          <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 pt-5 sm:flex-row sm:justify-end">
            <Link
              href={
                isRevision
                  ? "/admin/booking-history"
                  : "/admin/crm"
              }
              className="rounded-full border border-neutral-300 px-5 py-2.5 text-center text-sm font-semibold"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={
                isSubmitting ||
                revisionLoading ||
                !form.tourId ||
                (!isIndependentBooking &&
                  (!enquiry ||
                    !form.enquiryId ||
                    !Number.isInteger(enquiryIdNumber) ||
                    enquiryIdNumber < 1)) ||
                (isIndependentBooking && !customerAuthId) ||
                (!useManualDeparture &&
                  (departures.isLoading ||
                    departures.isError ||
                    !form.departureId))
              }
              className="rounded-full bg-orange-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createManualDeparture.isPending
                ? "Creating departure…"
                : issue.isPending
                  ? isRevision
                    ? "Issuing revised offer…"
                    : "Issuing offer…"
                  : isRevision
                    ? "Issue revised offer"
                    : "Issue offer to customer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}