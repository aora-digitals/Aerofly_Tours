import { useState } from "react";
import { CalendarDays, Check, Clock3, Loader2, Phone, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { recordCustomerActivity } from "@/lib/customer";
import { supabase } from "@/lib/supabase";

type Props = {
  open?: boolean;
  onClose?: () => void;
  compact?: boolean;
  tour?: {
    id: number | string;
    title: string;
    slug: string;
  } | null;
};

const toISTISOString = (date: string, time: string): string => {
  if (!date || !time) {
    throw new Error("Please select a valid date and time.");
  }

  // Interpret the selected date/time explicitly as Indian Standard Time.
  const istDate = new Date(`${date}T${time}:00+05:30`);

  if (Number.isNaN(istDate.getTime())) {
    throw new Error("Invalid date or time selected.");
  }

  return istDate.toISOString();
};

export default function CustomerCareBooking({
  open = true,
  onClose,
  compact = false,
  tour = null,
}: Props) {
  const isTourContext = Boolean(tour);
  const [mode, setMode] = useState<"callback" | "appointment">("callback");
  const [sent, setSent] = useState<{ type: string; reference: string } | null>(
    null,
  );
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    reason: "Discuss a new trip",
    callbackDate: "",
    callbackTime: "",
    appointmentDate: "",
    appointmentTime: "",
    appointmentMode: "phone" as "phone" | "video" | "office",
    purpose: "Plan my trip",
    durationMinutes: 30,
    preferredTravelStartDate: "",
    preferredTravelEndDate: "",
    budgetPerPerson: "",
  });

  const travelDateError =
    form.preferredTravelStartDate &&
    form.preferredTravelEndDate &&
    form.preferredTravelEndDate <= form.preferredTravelStartDate
      ? "Travel end date must be after the start date."
      : "";

  const callback = trpc.callback.request.useMutation({
    onSuccess: ({ reference }) => {
      setSent({ type: "callback", reference });
      if (user?.id)
        void recordCustomerActivity(
          user.id,
          "callback_requested",
          "callback",
        ).catch(() => undefined);
      toast.success("Callback request received");
    },
    onError: (error) => toast.error(error.message),
  });
  const appointment = trpc.appointment.book.useMutation({
    onSuccess: ({ reference }) => {
      setSent({ type: "appointment", reference });
      if (user?.id)
        void recordCustomerActivity(
          user.id,
          "appointment_requested",
          "appointment",
        ).catch(() => undefined);
      toast.success("Appointment request received");
    },
    onError: (error) => toast.error(error.message),
  });
  if (!open) return null;
  const update = (key: keyof typeof form, value: string | number) =>
    setForm((current) => ({ ...current, [key]: value }));

  const toISTISOString = (date: string, time: string): string => {
    if (!date || !time) {
      throw new Error("Please select a valid date and time.");
    }

    // Interpret the form's date and time as IST (UTC+05:30).
    const timestamp = new Date(`${date}T${time}:00+05:30`);

    if (Number.isNaN(timestamp.getTime())) {
      throw new Error("Invalid appointment date or time.");
    }

    return timestamp.toISOString();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (busy) return;

    if (travelDateError) {
      toast.error(travelDateError);
      return;
    }

    setBusy(true);

    try {
      const payload =
        mode === "callback"
          ? {
              type: "callback" as const,
              name: form.name,
              email: form.email,
              phone: form.phone,
              reason: form.reason,

              // Callback time: IST -> UTC
              preferredAt:
                form.callbackDate && form.callbackTime
                  ? toISTISOString(form.callbackDate, form.callbackTime)
                  : undefined,

              ...(tour
                ? {
                    tourId: tour.id,
                    tourTitle: tour.title,
                    tourSlug: tour.slug,
                    preferredTravelStartDate:
                      form.preferredTravelStartDate || undefined,
                    preferredTravelEndDate:
                      form.preferredTravelEndDate || undefined,
                    budgetPerPerson: form.budgetPerPerson
                      ? Number(form.budgetPerPerson)
                      : undefined,
                  }
                : {}),
            }
          : {
              type: "appointment" as const,
              name: form.name,
              email: form.email,
              phone: form.phone,

              // Appointment time: IST -> UTC
              appointmentAt: toISTISOString(
                form.appointmentDate,
                form.appointmentTime,
              ),

              durationMinutes: form.durationMinutes,
              mode: form.appointmentMode,
              purpose: form.purpose,

              ...(tour
                ? {
                    tourId: tour.id,
                    tourTitle: tour.title,
                    tourSlug: tour.slug,
                    preferredTravelStartDate:
                      form.preferredTravelStartDate || undefined,
                    preferredTravelEndDate:
                      form.preferredTravelEndDate || undefined,
                    budgetPerPerson: form.budgetPerPerson
                      ? Number(form.budgetPerPerson)
                      : undefined,
                  }
                : {}),
            };

      const { data, error } = await supabase.functions.invoke(
        "customer-care-request",
        { body: payload },
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || "Request submission failed");
      }

      setSent({
        type: mode,
        reference: data.reference,
      });

      if (user?.id) {
        void recordCustomerActivity(
          user.id,
          mode === "callback" ? "callback_requested" : "appointment_requested",
          mode,
        ).catch(() => undefined);
      }

      toast.success(
        mode === "callback"
          ? "Callback request received"
          : "Appointment request received",
      );

      if (data.emailWarnings?.length) {
        console.warn(
          "Some notification emails could not be sent:",
          data.emailWarnings,
        );
      }
    } catch (error) {
      console.error("Customer care request failed:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit your request. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={
        compact
          ? "rounded-2xl bg-[#f3ede5] p-6 sm:p-8"
          : "fixed inset-0 z-50 grid place-items-center bg-[#181817]/55 p-4 backdrop-blur-sm"
      }
    >
      {
        <div
          className={
            compact
              ? ""
              : "relative max-h-[92vh] w-full max-w-[600px] overflow-y-auto rounded-2xl bg-[#fbfaf8] p-6 shadow-2xl sm:p-8"
          }
        >
          {!compact && onClose && (
            <button
              onClick={onClose}
              className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full border border-[#e8e4dd]"
              aria-label="Close"
            >
              <X size={17} />
            </button>
          )}
          {sent ? (
            <div className="py-10 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e2f4e9] text-[#287444]">
                <Check size={25} />
              </div>
              <h2 className="mt-5 font-['Manrope'] text-2xl font-extrabold">
                {sent.type === "callback"
                  ? "We’ll call you back."
                  : "Your appointment is requested."}
              </h2>
              <p className="mx-auto mt-3 max-w-[380px] text-[13px] leading-6 text-[#6f6c66]">
                Your reference is <strong>{sent.reference}</strong>. Customer
                care will confirm the next step with you.
              </p>
              {onClose && (
                <button onClick={onClose} className="btn btn-dark mt-6">
                  Done
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="eyebrow">Customer care</div>
              <h2 className="mt-2 pr-8 font-['Manrope'] text-2xl font-extrabold sm:text-3xl">
                How can we make the next step easier?
              </h2>
              <p className="mt-3 text-[13px] leading-6 text-[#6f6c66]">
                Choose a callback or request a conversation at a time that works
                for you.
              </p>
              <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#f3ede5] p-1">
                <button
                  onClick={() => setMode("callback")}
                  className={`flex items-center justify-center gap-2 rounded-lg py-3 text-[12px] font-bold ${mode === "callback" ? "bg-white text-[#c94d1c] shadow-sm" : "text-[#77736c]"}`}
                >
                  <Phone size={14} /> Request a callback
                </button>
                <button
                  onClick={() => setMode("appointment")}
                  className={`flex items-center justify-center gap-2 rounded-lg py-3 text-[12px] font-bold ${mode === "appointment" ? "bg-white text-[#c94d1c] shadow-sm" : "text-[#77736c]"}`}
                >
                  <CalendarDays size={14} /> Book appointment
                </button>
              </div>
              <form
                onSubmit={submit}
                className="mt-6 grid gap-4 sm:grid-cols-2"
              >
                <Field
                  label="Your name"
                  value={form.name}
                  onChange={(value) => update("name", value)}
                  required
                />
                <Field
                  label="Email address"
                  type="email"
                  value={form.email}
                  onChange={(value) => update("email", value)}
                  required
                />
                <Field
                  label="Mobile number"
                  value={form.phone}
                  onChange={(value) => update("phone", value)}
                  required
                />

                {isTourContext && (
                  <>
                    <div className="sm:col-span-2 rounded-xl border border-[#f0dfd0] bg-[#fff8f2] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#c94d1c]">
                        Enquiry for selected tour
                      </p>
                      <p className="mt-1 font-bold text-[#292722]">
                        {tour?.title}
                      </p>
                    </div>

                    <Field
                      label="Preferred travel start date"
                      type="date"
                      value={form.preferredTravelStartDate}
                      onChange={(value) => {
                        update("preferredTravelStartDate", value);
                      }}
                    />

                    <Field
                      label="Preferred travel end date"
                      type="date"
                      value={form.preferredTravelEndDate}
                      onChange={(value) => {
                        update("preferredTravelEndDate", value);
                      }}
                      min={
                        form.preferredTravelStartDate
                          ? (() => {
                              const date = new Date(
                                `${form.preferredTravelStartDate}T00:00:00`,
                              );
                              date.setDate(date.getDate() + 1);
                              return date.toISOString().split("T")[0];
                            })()
                          : undefined
                      }
                    />

                    {travelDateError && (
                      <p
                        className="mt-1 text-sm font-medium text-red-600"
                        role="alert"
                      >
                        {travelDateError}
                      </p>
                    )}

                    <label className="sm:col-span-2">
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
                        Budget per person (₹)
                      </span>
                      <input
                        className="field"
                        type="number"
                        min="0"
                        step="500"
                        placeholder="e.g. 25000"
                        value={form.budgetPerPerson}
                        onChange={(event) =>
                          update("budgetPerPerson", event.target.value)
                        }
                      />
                    </label>
                  </>
                )}

                {mode === "callback" ? (
                  <>
                    <Field
                      label="Preferred callback date"
                      type="date"
                      value={form.callbackDate}
                      onChange={(value) => update("callbackDate", value)}
                    />
                    <Field
                      label="Preferred callback time"
                      type="time"
                      value={form.callbackTime}
                      onChange={(value) => update("callbackTime", value)}
                    />
                    {!isTourContext && (
                      <label className="sm:col-span-2">
                        <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
                          Reason for the call
                        </span>
                        <select
                          className="field"
                          value={form.reason}
                          onChange={(event) =>
                            update("reason", event.target.value)
                          }
                        >
                          <option>Discuss a new trip</option>
                          <option>Change an existing booking</option>
                          <option>Payment or quotation help</option>
                          <option>Visa or document assistance</option>
                          <option>General customer care</option>
                        </select>
                      </label>
                    )}
                  </>
                ) : (
                  <>
                    <Field
                      label="Appointment date"
                      type="date"
                      value={form.appointmentDate}
                      onChange={(value) => update("appointmentDate", value)}
                      required
                    />
                    <Field
                      label="Appointment time"
                      type="time"
                      value={form.appointmentTime}
                      onChange={(value) => update("appointmentTime", value)}
                      required
                    />
                    <label>
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
                        Conversation type
                      </span>
                      <select
                        className="field"
                        value={form.appointmentMode}
                        onChange={(event) =>
                          update("appointmentMode", event.target.value)
                        }
                      >
                        <option value="phone">Phone call</option>
                        <option value="video">Video meeting</option>
                        <option value="office">Pune office visit</option>
                      </select>
                    </label>
                    <label>
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
                        Duration
                      </span>
                      <select
                        className="field"
                        value={form.durationMinutes}
                        onChange={(event) =>
                          update("durationMinutes", Number(event.target.value))
                        }
                      >
                        <option value={15}>15 minutes</option>
                        <option value={30}>30 minutes</option>
                        <option value={45}>45 minutes</option>
                        <option value={60}>60 minutes</option>
                      </select>
                    </label>
                    <label className="sm:col-span-2">
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
                        What would you like to discuss?
                      </span>
                      <input
                        className="field"
                        value={form.purpose}
                        onChange={(event) =>
                          update("purpose", event.target.value)
                        }
                        required
                      />
                    </label>
                  </>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="btn btn-primary sm:col-span-2"
                >
                  {busy ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Submitting...
                    </>
                  ) : mode === "callback" ? (
                    <>
                      <Phone size={15} />
                      Request my callback
                    </>
                  ) : (
                    <>
                      <CalendarDays size={15} />
                      Request appointment
                    </>
                  )}
                </button>
              </form>
              <div className="mt-5 flex items-center gap-2 text-[11px] text-[#92928b]">
                <Clock3 size={13} /> Travel desk hours: Monday–Saturday, 9am–7pm
              </div>
            </>
          )}
        </div>
      }
    </div>
  );
}
function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  min,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  min?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-[#45413b]">{label}</span>

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        min={min}
        className="w-full rounded-xl border border-[#e8e4dd] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#f26b35] focus:ring-2 focus:ring-[#f26b35]/10"
      />
    </label>
  );
}
