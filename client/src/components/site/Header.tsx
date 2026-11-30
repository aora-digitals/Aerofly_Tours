import { useState,useEffect,useRef } from "react";
import { Link, useLocation } from "wouter";
import { BriefcaseBusiness,ArrowRight,Check, ChevronDown, Menu, Search, User, X, LogOut } from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLanguage } from "@/contexts/LanguageContext";
// import LanguageSelect from "@/components/site/LanguageSelect";
import { useAuth } from "@/_core/hooks/useAuth";
import { defaultLandingPath } from "@/lib/workspaceAccess";

export default function Header() {
  const [open, setOpen] = useState(false);
  const {user,loading,logout} = useAuth();
  const [, navigate] = useLocation();
  const {
    currency,
    setCurrency,
    currencies,
    // rateSource,
    // rateStatus,
    // rateUpdatedAt,
  } = useCurrency();

  const { t } = useLanguage();

  const roles = user?.roles?.length
  ? user.roles
  : user?.role
    ? [user.role]
    : [];

const isOrganizationMember = roles.some(
  (role) => role !== "customer"
);

  const nav = [
    [t("nav_tours"), "/tours"],
    [t("nav_domestic"), "/tours?kind=domestic"],
    [t("nav_international"), "/tours?kind=international"],
    [t("nav_destinations"), "/destinations"],
    [t("nav_services"), "/services"],
    [t("nav_contact"), "/contact"],
    [t("nav_about"), "/about"],
  ];

  return (
    <>
      {/* <div className="border-b border-[#eee9e1] bg-[#fbfaf8] text-[11px] text-[#77736c]">
        <div className="container flex h-8 items-center justify-between">
          <span>Pune · Maharashtra · India</span>
          <span className="hidden sm:inline">
            Domestic & international travel, thoughtfully coordinated
          </span>
          <span className="font-semibold text-[#c94d1c]">
            Travel desk: 9am—7pm
          </span>
        </div>
      </div> */}
      <header className="sticky top-0 z-40 border-b border-[#eee9e1]/90 bg-[#fbfaf8]/95 backdrop-blur">
        <div className="container flex h-[74px] items-center justify-between gap-6">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full text-white">
              {/* <span className="text-[16px] font-black italic">A</span> */}
              <img src="/logo.png" alt="AeroFlyy Logo" />
            </span>
            <span className="leading-none">
              <span className="reveal eyebrow text-[#ffb18c]">
                AeroFlyy
              </span>
              <span className="mt-1 block text-[9px] font-bold uppercase tracking-[.22em] text-[#77736c]">
                Tours · Pune
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 lg:flex">
            {nav.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="text-[13px] font-semibold text-[#4f4c46] transition-colors hover:text-[#f26b35]"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <CurrencySelect
              currency={currency}
              currencies={currencies}
              onChange={setCurrency}
            />
            {/* <LanguageSelect/> */}
            <Link
              href="/search"
              aria-label="Search tours"
              className="grid h-10 w-10 place-items-center rounded-full text-[#4f4c46] hover:bg-[#fff0e8] hover:text-[#c94d1c]"
            >
              <Search size={17} />
            </Link>

           {!loading && (
  user ? (
    isOrganizationMember ? (
      <button
        type="button"
        onClick={() => navigate(defaultLandingPath(user))}
        aria-label="Open staff workspace"
        title="Open staff workspace"
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#4f4c46] hover:text-[#c94d1c]"
      >
        <BriefcaseBusiness size={17} />
        <span className="hidden sm:inline">
          Staff workspace
        </span>
      </button>
    ) : (
      <button
  type="button"
  onClick={() => navigate("/dashboard")}
  aria-label="Open your dashboard"
  className="
    inline-flex items-center gap-2 whitespace-nowrap
    rounded-full border border-[#e7d8cb]
    bg-[#fffaf5] px-3.5 py-2
    text-[13px] font-semibold text-[#4f4c46]
    shadow-sm
    transition-all duration-200 ease-out
    hover:border-[#f0b18f]
    hover:bg-[#fff0e6]
    hover:text-[#c94d1c]
    hover:shadow-md
    active:scale-[0.98]
    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-[#f26b35]/30
  "
>
  <User
    size={18}
    strokeWidth={1.8}
    className="transition-transform duration-200 group-hover:scale-105"
  />
  <span>Profile</span>
</button>
    )
  ) : (
    <button
      type="button"
      onClick={() => navigate("/login")}
      className="rounded-full border 
      border-orange-700 px-4 py-2 text-sm 
      font-bold text-orange-800 transition 
      hover:bg-orange-50"
    >
      Customer login
    </button>
  )
)}
            <Link
              href="/plan-my-trip"
              className="btn btn-primary 
              min-h-10 px-4 text-[12px]"
            >
              Plan my trip <ArrowRight size={14} />
            </Link>

            {user && <button
  type="button"
  onClick={() => void logout()}
  aria-label="Log out"
  className="
    inline-flex h-9 w-9 items-center justify-center
    rounded-xl border border-[#e8d8cc]
    bg-[#fff9f5] text-[#dc2626]
    shadow-sm
    transition-all duration-200 ease-in-out
    hover:text-[#ff0000]
    hover:border-[#f0b18f]
    hover:shadow-md
    active:scale-95
    focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-[#f26b35]/30
  "
>
  <LogOut size={19} strokeWidth={1.8} />
</button>}
          </div>
          <button
            className="grid h-10 w-10 place-items-center rounded-full border border-[#e8e4dd] lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <div className="border-t border-[#eee9e1] bg-[#fbfaf8] px-5 py-5 lg:hidden">
            <nav className="container flex flex-col gap-1 px-0">
              {nav.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className="border-b border-[#eee9e1] py-3 text-[15px] font-semibold"
                >
                  {label}
                </Link>
              ))}
              <div className="mt-4 border-b border-[#eee9e1] pb-4">
                <CurrencySelect
                  currency={currency}
                  currencies={currencies}
                  onChange={setCurrency}
                />
              </div>
              {/* <LanguageSelect/> */}

              <div className="flex flex gap-3">
                <Link
                  href="/plan-my-trip"
                  onClick={() => setOpen(false)}
                  className="btn btn-primary mt-4 inline-flex items-center justify-center gap-2"
                >
                  Plan my trip
                  <ArrowRight size={14} />
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate("/login");
                  }}
                  className="inline-flex items-center justify-center rounded-full border border-orange-700 px-4 py-2 text-sm 
                  font-bold text-orange-800 transition hover:bg-orange-50"
                >
                  Customer login
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}


function CurrencySelect({
  currency,
  currencies,
  onChange,
}: {
  currency: string;
  currencies: Array<{
    code: string;
    symbol: string;
    available: boolean;
  }>;
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const options = [
    { code: "INR", symbol: "₹", available: true },
    ...currencies.filter(
      (item) => item.code !== "INR" && item.available,
    ),
  ];

  const selectedIndex = Math.max(
    0,
    options.findIndex((item) => item.code === currency),
  );

  useEffect(() => {
    if (!open) return;

    setActiveIndex(selectedIndex);

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, selectedIndex]);

  const selectOption = (code: string) => {
    onChange(code);
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className="relative inline-block shrink-0 text-[11px] font-bold text-[#4f4c46]"
    >
      <button
        type="button"
        aria-label="Display currency"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          } else if (event.key === "ArrowDown" && open) {
            event.preventDefault();
            setActiveIndex((index) =>
              Math.min(index + 1, options.length - 1),
            );
          } else if (event.key === "ArrowUp" && open) {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
          } else if (event.key === "Enter" && open) {
            event.preventDefault();
            selectOption(options[activeIndex].code);
          }
        }}
        className="
          flex h-9 min-w-[104px] items-center justify-between gap-3
          rounded-lg border border-[#e7d8cb] bg-[#fffaf5]
          px-2.5 text-[11px] font-bold text-[#4f4c46]
          outline-none transition-colors
          hover:border-[#e5a17f]
          focus-visible:ring-2 focus-visible:ring-[#f26b35]/25
        "
      >
        <span>
          {options[selectedIndex].code}{" "}
          {options[selectedIndex].symbol}
        </span>

        <ChevronDown
          size={12}
          className={`shrink-0 text-[#77736c] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available currencies"
          className="
            absolute right-0 top-full z-[100]
            mt-1 max-h-64 min-w-full overflow-y-auto
            rounded-xl border border-[#e7d8cb]
            bg-[#fffaf5] p-1 shadow-xl shadow-[#4f2d1a]/10
          "
        >
          {options.map((item, index) => {
            const selected = item.code === currency;
            const active = index === activeIndex;

            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(item.code)}
                className={`
                  flex w-full items-center justify-between gap-4
                  whitespace-nowrap rounded-lg px-2.5 py-2
                  text-left text-[11px] font-bold
                  transition-colors
                  ${
                    active
                      ? "bg-[#fbe7d9] text-[#a94319]"
                      : "bg-transparent text-[#4f4c46]"
                  }
                  ${
                    selected
                      ? "text-[#c94d1c]"
                      : ""
                  }
                `}
              >
                <span>
                  {item.code} {item.symbol}
                </span>

                {selected && (
                  <Check
                    size={13}
                    className="shrink-0 text-[#c94d1c]"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
