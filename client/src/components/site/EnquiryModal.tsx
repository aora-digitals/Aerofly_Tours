import { useEffect, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { recordCustomerActivity } from "@/lib/customer";
import { useLanguage } from "@/contexts/LanguageContext";

type Props = {
  open: boolean;
  onClose: () => void;
  tour?: { id?: number; title?: string; destination?: string };
};

const CONTACT_TOPICS = [
  "General enquiry",
  "Domestic tour packages",
  "International tour packages",
  "Booking and reservations",
  "Payment and refunds",
  "Passport and visa assistance",
  "Cancellation or itinerary changes",
  "Group and corporate travel",
  "Travel insurance",
  "Other",
] as const;

const CONTACT_QUESTIONS: Record<string, string[]> = {
  "General enquiry": [
    "How can I contact AeroFlyy Tours?",
    "What are your office hours?",
    "How do I get assistance?",
  ],
  "Domestic tour packages": [
    "Which destinations do you cover in India?",
    "Are customized domestic packages available?",
    "What is included in a domestic package?",
  ],
  "International tour packages": [
    "Which international destinations do you offer?",
    "Do you assist with visas?",
    "Are flights and accommodation included?",
  ],
  "Booking and reservations": [
    "How do I confirm a booking?",
    "Can I change my travel dates?",
    "How can I check my booking status?",
  ],
  "Payment and refunds": [
    "What payment methods are accepted?",
    "Can I pay in installments?",
    "How do refunds work?",
  ],
  "Passport and visa assistance": [
    "What documents are required?",
    "Can you help with a visa application?",
    "How early should I apply?",
  ],
  "Cancellation or itinerary changes": [
    "What is the cancellation policy?",
    "Can I modify my itinerary?",
    "Are cancellation charges applicable?",
  ],
  "Group and corporate travel": [
    "Do you arrange group tours?",
    "Can you prepare a corporate travel package?",
    "Are group discounts available?",
  ],
  "Travel insurance": [
    "Is travel insurance available?",
    "What coverage should I consider?",
    "Can you help me arrange travel insurance?",
  ],
  Other: [
    "I have a different question.",
    "I need help with an existing request.",
  ],
};

export default function EnquiryModal({ open, onClose, tour }: Props) {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const { user } = useAuth();
  const isTourEnquiry = Boolean(tour?.title || tour?.id);
  const { language } = useLanguage();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    travelDates: "",
    travellers: "2",
    budget: "",
    message: "",
    topic: "General enquiry",
commonQuestion: "",
  });
  useEffect(() => {
    if (open && user?.id)
      void recordCustomerActivity(
        user.id,
        "enquiry_started",
        tour?.id ? "tour" : null,
        tour?.id ?? null,
      ).catch(() => undefined);
  }, [open, user?.id, tour?.id]);

  useEffect(() => {
  if (!open) return;

  setSent(false);
  setSubmitting(false);
  setConfirmed(false);

  setForm({
    name: "",
    email: "",
    phone: "",
    travelDates: "",
    travellers: "2",
    budget: "",
    message: "",
    topic: "General enquiry",
    commonQuestion: "",
  });
}, [open]);

  if (!open) return null;
  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!confirmed) {
      toast.error("Please confirm your enquiry before submitting.");
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "ai-travel-request",
        {
          body: {
  type: "enquiry",
  confirmed: true,
  name: form.name.trim(),
  email: form.email.trim(),
  phone: form.phone.trim(),

  destination: isTourEnquiry
    ? tour?.destination || ""
    : "",

  travelDates: isTourEnquiry
    ? form.travelDates
    : "",

  travellers: isTourEnquiry
    ? Number(form.travellers || "2")
    : null,

  budget: isTourEnquiry
    ? form.budget
    : "",

  topic: isTourEnquiry
    ? "Tour enquiry"
    : form.topic,

  commonQuestion: isTourEnquiry
    ? ""
    : form.commonQuestion,

  message: form.message.trim(),

  tourId: isTourEnquiry
    ? tour?.id ?? null
    : null,

  tourTitle: isTourEnquiry
    ? tour?.title ?? ""
    : "",

  language,
},
        },
      );

      if (error) {
        throw new Error(
          "Your enquiry could not be submitted. Please try again.",
        );
      }

      if (!data?.success) {
        throw new Error(data?.error ?? "Your enquiry could not be submitted.");
      }

      setSent(true);

      // if (user?.id) {
      //   void recordCustomerActivity(
      //     user.id,
      //     "enquiry_submitted",
      //     "enquiry",
      //   ).catch(() => undefined);
      // }

      toast.success(
        `Enquiry submitted successfully. Reference: ${data.reference}`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Your enquiry could not be submitted.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#181817]/55 
  p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Travel enquiry"
    >
      <div className="relative max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-2xl bg-[#fbfaf8] p-6 shadow-2xl sm:p-8">
        <button
          className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full border border-[#e8e4dd]"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={17} />
        </button>
        {sent ? (
          <div className="py-12 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#e2f4e9] text-[#287444]">
              <Check size={27} />
            </div>
            <h2 className="mt-6 font-['Manrope'] text-2xl font-extrabold tracking-[-.04em]">
              Thank you. We have your note.
            </h2>
            <p className="mx-auto mt-3 max-w-[340px] text-[14px] leading-6 text-[#6f6c66]">
              An AeroFlyy travel expert will contact you shortly to shape the
              right next step.
            </p>
            <button className="btn btn-dark mt-7" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <>
            
<div className="eyebrow">
  {isTourEnquiry ? "Your next journey" : "Contact AeroFlyy Tours"}
</div>

<h2 className="mt-2 pr-8 font-['Manrope'] text-3xl font-extrabold tracking-[-.055em]">
  {isTourEnquiry
    ? "Plan this journey with us."
    : "How can we help you?"}
</h2>

<p className="mt-3 text-[13px] leading-6 text-[#6f6c66]">
  {isTourEnquiry
    ? `Tell us a little about your plans for ${tour?.title ?? "this tour"}. Our travel team will help you with the details.`
    : "Have a question about our tours, bookings, payments, or travel services? Choose a topic and send us your enquiry. Our team will get back to you."}
</p>

            <form onSubmit={submit} className="mt-7 grid gap-4 sm:grid-cols-2">
              <Field
                label="Your name"
                value={form.name}
                onChange={(v) => update("name", v)}
                required
              />
              <Field
                label="Email address"
                type="email"
                value={form.email}
                onChange={(v) => update("email", v)}
                required
              />
              <Field
                label="Mobile number"
                value={form.phone}
                onChange={(v) => update("phone", v)}
                required
              />
              {isTourEnquiry && (
  <>
    <Field
      label="Preferred dates"
      value={form.travelDates}
      onChange={(v) => update("travelDates", v)}
      placeholder="e.g. Dec 12–18"
    />

    <Field
  label="Travellers"
  value={form.travellers}
  onChange={(v) => update("travellers", v)}
  type="number"
  required
/>

    <Field
      label="Budget per person"
      value={form.budget}
      onChange={(v) => update("budget", v)}
      placeholder="e.g. ₹50,000"
    />
  </>
)}

{!isTourEnquiry && (
  <>
    <label className="sm:col-span-2">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
        What can we help you with?
      </span>

      <select
        className="field"
        value={form.topic}
        onChange={(e) =>
          setForm((current) => ({
            ...current,
            topic: e.target.value,
            commonQuestion: "",
          }))
        }
      >
        {CONTACT_TOPICS.map((topic) => (
          <option key={topic} value={topic}>
            {topic}
          </option>
        ))}
      </select>
    </label>

    <label className="sm:col-span-2">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
        Frequently asked question
      </span>

      <select
        className="field"
        value={form.commonQuestion}
        onChange={(e) =>
          update("commonQuestion", e.target.value)
        }
      >
        <option value="">Choose a question (optional)</option>

        {CONTACT_QUESTIONS[form.topic]?.map((question) => (
          <option key={question} value={question}>
            {question}
          </option>
        ))}
      </select>
    </label>
  </>
)}
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
  {isTourEnquiry
    ? "Anything we should know about your trip?"
    : "Your message"}
</span>

<textarea
  className="field"
  value={form.message}
  onChange={(e) => update("message", e.target.value)}
  placeholder={
    isTourEnquiry
      ? "Interests, hotel preferences, special occasions…"
      : "Tell us your question or how we can help…"
  }
/>

                {/* Customer confirmation checkbox */}
                <label className="sm:col-span-2 flex items-start gap-3 text-xs leading-5 text-[#6f6c66]">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                    required
                    className="mt-1"
                  />
                  <span>
                    I confirm that the contact details and travel preferences
                    I've provided are correct, and I want AeroFlyy Tours to
                    receive this enquiry and contact me about my travel request.
                  </span>
                </label>

                {/* Submit enquiry */}
                <button
                  type="submit"
                  disabled={submitting || !confirmed}
                  className="btn btn-primary sm:col-span-2 mt-4"
                >
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    "Send"
                  )}
                </button>
              </label>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label>
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[.13em] text-[#77736c]">
        {label}
      </span>
      <input
        className="field"
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
