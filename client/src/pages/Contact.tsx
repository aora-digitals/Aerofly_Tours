import {
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  CalendarDays,
} from "lucide-react";
import { useState } from "react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import EnquiryModal from "@/components/site/EnquiryModal";
import CustomerCareBooking from "@/components/site/CustomerCareBooking";
export default function Contact() {
  const [open, setOpen] = useState(false);
  const [careOpen, setCareOpen] = useState(false);
  return (
    <div className="min-h-screen"> 
      <Header />
      <main>
        <section className="border-b border-[#e8e4dd] bg-[#20201e] py-20 text-white">
          <div className="container grid gap-10 lg:grid-cols-[1fr_.8fr] lg:items-end">
            <div>
              <div className="eyebrow text-[#ffac88]">The travel desk</div>
              <h1 className="display mt-4 max-w-[650px] text-5xl font-extrabold sm:text-7xl">
                Let’s talk
                <br />
                <span className="text-[#ff9c70]">about going.</span>
              </h1>
            </div>
            <p className="max-w-[420px] text-[15px] leading-7 text-white/60">
              Share the idea, the dates or even just the feeling. We’ll help
              turn it into a clear next step.
            </p>
          </div>
        </section>
        <section className="section">
          <div className="container grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <div className="eyebrow">Pune office</div>
              <h2 className="display mt-3 text-4xl font-extrabold">
                A familiar point of contact.
              </h2>
              <div className="mt-8 space-y-5 text-[13px] text-[#6f6c66]">
                <ContactItem
                  icon={MapPin}
                  label="Office"
                  value="Office No. 512, West Avenue, Opposite PMRDA, Breman Chowk, Aundh, Pune, Maharashtra 411067"
                />
                <ContactItem
                  icon={Phone}
                  label="Phone"
                  value="+91 7219656745 | +91 7620296745"
                />
                <ContactItem
                  icon={Mail}
                  label="Email"
                  value="support@aeroflyytours.com"
                />
                <ContactItem
                  icon={Clock3}
                  label="Travel desk hours"
                  value="Monday–Saturday · 9am–7pm"
                />
              </div>
            </div>
            <div className="card bg-[#f3ede5] p-7 sm:p-9">
              <div className="eyebrow">Choose your next step</div>
              <h2 className="mt-3 font-['Manrope'] text-3xl font-extrabold">
                A real person is ready to help.
              </h2>
              <p className="mt-3 max-w-[480px] text-[14px] leading-6 text-[#6f6c66]">
                Send a trip enquiry, request a callback, or reserve time with a
                travel counsellor. Every request gets a reference for follow-up.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <button onClick={() => setOpen(true)} className="btn btn-ghost">
                  <MessageCircle size={15} /> Send an enquiry
                </button>
                <button
                  onClick={() => setCareOpen(true)}
                  className="btn btn-primary"
                >
                  <CalendarDays size={15} /> Callback or appointment
                </button>
              </div>
            </div>
          </div>
        </section>
        <section className="section border-y border-[#e8e4dd] bg-[#fbfaf8]">
          <div className="container grid gap-6 md:grid-cols-3">
            <CareCard
              icon={Phone}
              title="Request a callback"
              copy="Tell us when you prefer to hear from the travel desk and what you need help with."
              onClick={() => setCareOpen(true)}
              label="Request callback"
            />
            <CareCard
              icon={CalendarDays}
              title="Book an appointment"
              copy="Choose a date, time, duration and conversation type for a focused planning session."
              onClick={() => setCareOpen(true)}
              label="Book appointment"
            />
            <CareCard
              icon={MessageCircle}
              title="Send a general enquiry"
              copy="Share your destination, dates or question and the team will pick it up."
              onClick={() => setOpen(true)}
              label="Start enquiry"
            />
          </div>
        </section>
      </main>
      <Footer />
      <EnquiryModal open={open} onClose={() => setOpen(false)} />
      <CustomerCareBooking open={careOpen} onClose={() => setCareOpen(false)} />
    </div>
  );
}
function ContactItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-4">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#fff0e8] text-[#f26b35]">
        <Icon size={16} />
      </div>
      <div>
        <div className="text-[10px] font-bold uppercase tracking-[.15em] text-[#908b83]">
          {label}
        </div>
        <div className="mt-1 leading-6">{value}</div>
      </div>
    </div>
  );
}
function CareCard({
  icon: Icon,
  title,
  copy,
  onClick,
  label,
}: {
  icon: typeof Phone;
  title: string;
  copy: string;
  onClick: () => void;
  label: string;
}) {
  return (
    <div className="card card-lift bg-white p-6">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-[#fff0e8] text-[#f26b35]">
        <Icon size={18} />
      </div>
      <h3 className="mt-6 font-['Manrope'] text-[17px] font-extrabold">
        {title}
      </h3>
      <p className="mt-2 text-[13px] leading-6 text-[#77736c]">{copy}</p>
      <button
        onClick={onClick}
        className="btn btn-ghost mt-6 min-h-9 px-3 text-[11px]"
      >
        {label}
      </button>
    </div>
  );
}
