// import { useLanguage } from "@/contexts/LanguageContext";
import {
  ArrowUpRight,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { Link } from "wouter";

export default function Footer() {
  // const { t } = useLanguage();
  return (
    <footer className="bg-[#1d1d1b] text-white">
      <div className="container grid gap-12 py-16 md:grid-cols-[1.35fr_1fr_1fr_1fr] md:gap-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f26b35] text-white">
              <span className="text-[16px] font-black italic">A</span>
            </span>
            <span className="font-['Manrope'] text-[17px] font-extrabold tracking-[-.04em]">
              AeroFlyy Tours
            </span>
          </div>
          <p className="mt-6 max-w-[280px] text-[14px] leading-7 text-[#aaa8a2]">
            From the first idea to the journey home, we coordinate the details
            that make travel feel lighter.
          </p>
          <div className="mt-6 flex gap-3">
            <a
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-[#aaa8a2] hover:border-[#f26b35] hover:text-[#f26b35]"
              href="#"
              aria-label="Instagram"
            >
              <Instagram size={15} />
            </a>
            <a
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-[#aaa8a2] hover:border-[#f26b35] hover:text-[#f26b35]"
              href="#"
              aria-label="LinkedIn"
            >
              <Linkedin size={15} />
            </a>
          </div>
        </div>
        <FooterColumn
          title="Explore"
          links={[
            ["Domestic tours", "/tours?kind=domestic"],
            ["International tours", "/tours?kind=international"],
            ["Destinations", "/destinations"],
            ["Popular packages", "/tours"],
          ]}
        />
        <FooterColumn
          title="Services"
          links={[
            ["Visa assistance", "/services/visa-assistance"],
            ["Flights", "/services/flight-assistance"],
            ["Hotels", "/services/hotel-assistance"],
            ["Custom trips", "/plan-my-trip"],
          ]}
        />
        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-[.16em] text-[#f26b35]">
            Talk to us
          </h3>
          <div className="mt-5 space-y-4 text-[13px] text-[#d4d0ca]">
            <div className="flex gap-3">
              <MapPin size={16} className="mt-0.5 shrink-0 text-[#f26b35]" />
              <span>
                Pune, Maharashtra
                <br />
                <span className="text-[11px] text-[#8d8b85]">
                  Address to be configured
                </span>
              </span>
            </div>
            <div className="flex gap-3">
              <Phone size={16} className="mt-0.5 shrink-0 text-[#f26b35]" />
              <span>
                +91 20 0000 0000
                <br />
                <span className="text-[11px] text-[#8d8b85]">
                  Placeholder contact
                </span>
              </span>
            </div>
            <div className="flex gap-3">
              <Mail size={16} className="mt-0.5 shrink-0 text-[#f26b35]" />
              <span>hello@aeroflyytours.com</span>
            </div>
          </div>
          <Link
            href="/contact"
            className="mt-7 inline-flex items-center gap-2 text-[13px] font-bold text-white hover:text-[#f26b35]"
          >
            Contact the travel desk <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-col justify-between gap-3 py-5 text-[11px] text-[#8d8b85] sm:flex-row">
          <span>© 2026 AeroFlyy Tours. Built for thoughtful journeys.</span>
          <span>Privacy · Terms · Visa disclaimer</span>
        </div>
      </div>
    </footer>
  );
}
function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: [string, string][];
}) {
  return (
    <div>
      <h3 className="text-[12px] font-bold uppercase tracking-[.16em] text-[#f26b35]">
        {title}
      </h3>
      <nav className="mt-5 flex flex-col gap-3">
        {links.map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className="text-[13px] text-[#aaa8a2] transition hover:text-white"
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
