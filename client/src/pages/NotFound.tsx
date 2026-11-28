
import { useLocation } from "wouter";
import {
  ArrowRight,
  Compass,
  Home,
  Luggage,
  Map,
  MapPinned,
} from "lucide-react";

function TravelIllustration() {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf9" />
          <stop offset="68%" stopColor="#fff8ee" />
          <stop offset="100%" stopColor="#f9e4cb" />
        </linearGradient>

        <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c6e8ed" />
          <stop offset="100%" stopColor="#65b8cb" />
        </linearGradient>

        <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5d4a4" />
          <stop offset="100%" stopColor="#dfae73" />
        </linearGradient>

        <linearGradient id="suitcase" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff985d" />
          <stop offset="100%" stopColor="#ed5c2b" />
        </linearGradient>

        <radialGradient id="centerGlow">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#fffdf9" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#sky)" />

      {/* Soft clouds */}
      <g fill="#ffffff" opacity="0.65">
        <ellipse cx="100" cy="440" rx="180" ry="90" />
        <ellipse cx="210" cy="400" rx="130" ry="85" />
        <ellipse cx="1320" cy="370" rx="180" ry="100" />
        <ellipse cx="1230" cy="420" rx="150" ry="85" />
        <ellipse cx="700" cy="110" rx="310" ry="75" />
      </g>

      {/* Faint world map silhouette */}
      <g fill="#efdcc7" opacity="0.2">
        <path d="M130 155 L195 110 275 124 316 166 288 202 240 213 217 259 176 247 160 203 120 192Z" />
        <path d="M260 267 L306 285 330 345 315 404 289 456 272 415 278 365 247 320Z" />
        <path d="M480 150 L544 119 612 128 652 158 712 147 746 175 711 207 648 199 618 238 570 223 531 253 486 211Z" />
        <path d="M603 251 L657 267 679 325 655 397 621 443 595 390 606 335Z" />
        <path d="M753 150 L828 121 921 139 981 175 1034 184 1067 219 1024 244 955 229 920 269 871 248 839 209 783 211Z" />
        <path d="M1005 310 L1071 289 1134 323 1168 365 1120 398 1065 381 1027 350Z" />
      </g>

      {/* Distant coastal mountains */}
      <path
        d="M780 560 L925 380 1010 455 1110 325 1210 452 1320 340 1440 410 L1440 670 L760 670Z"
        fill="#d4d8d2"
      />
      <path
        d="M950 560 L1100 395 1170 464 1275 365 1360 456 1440 430 L1440 690 L930 690Z"
        fill="#aabebc"
      />
      <path
        d="M1110 395 L1170 464 1275 365 1250 438 1217 420 1181 485Z"
        fill="#f8f5ed"
        opacity="0.85"
      />

      {/* Sea */}
      <path
        d="M750 555 Q920 520 1080 555 T1440 530 L1440 900 L750 900Z"
        fill="url(#sea)"
      />
      <g fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.5">
        <path d="M870 620 Q1050 600 1190 624 T1440 610" />
        <path d="M920 675 Q1070 655 1240 678 T1440 664" />
        <path d="M840 742 Q1040 720 1210 744 T1440 735" />
      </g>

      {/* Foreground sandy shore */}
      <path
        d="M0 710 Q180 680 360 755 T730 810 Q920 820 1050 900 L0 900Z"
        fill="url(#sand)"
      />
      <path
        d="M1070 900 Q1150 780 1240 765 T1440 680 L1440 900Z"
        fill="#f3d0a0"
      />

      {/* Tropical foliage on the left */}
      <g stroke="#597c48" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M10 900 Q30 790 65 725" />
        <path d="M50 900 Q80 810 130 780" />
        <path d="M0 825 Q70 815 105 770" />
      </g>
      <g fill="#72965c">
        <ellipse cx="35" cy="784" rx="48" ry="15" transform="rotate(-40 35 784)" />
        <ellipse cx="65" cy="755" rx="49" ry="14" transform="rotate(18 65 755)" />
        <ellipse cx="108" cy="800" rx="55" ry="15" transform="rotate(-28 108 800)" />
        <ellipse cx="24" cy="845" rx="55" ry="14" transform="rotate(20 24 845)" />
        <ellipse cx="133" cy="851" rx="50" ry="13" transform="rotate(-45 133 851)" />
      </g>

      {/* Dotted flight path */}
      <path
        d="M0 290 C170 320 180 240 145 205 S270 150 340 125"
        fill="none"
        stroke="#f6a06f"
        strokeWidth="3"
        strokeDasharray="9 10"
        opacity="0.65"
      />

      {/* Small airplane */}
      <g transform="translate(350 125) rotate(-27)" fill="#f26b35">
        <path d="M-38 0 L-9 -5 L4 -26 L12 -25 L9 -5 L34 -1 Q43 0 34 4 L9 7 L12 24 L4 25 L-9 7Z" />
        <path d="M-22 0 L-34 -10 L-27 -10 L-12 -2Z" fill="#c94d1c" />
      </g>

      {/* Center glow keeps HTML copy readable */}
      <ellipse
        cx="720"
        cy="440"
        rx="490"
        ry="450"
        fill="url(#centerGlow)"
      />

      {/* Right-side suitcase */}
      <g transform="translate(1220 620)">
        <ellipse cx="100" cy="242" rx="115" ry="18" fill="#815a3d" opacity="0.18" />
        <path
          d="M68 38 L68 7 Q68 -10 84 -10 L116 -10 Q132 -10 132 7 L132 38"
          fill="none"
          stroke="#8b674c"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <rect x="12" y="30" width="170" height="218" rx="23" fill="url(#suitcase)" />
        <rect x="23" y="42" width="148" height="194" rx="16" fill="none" stroke="#db4d25" strokeWidth="3" />
        <path d="M45 44 L45 232 M149 44 L149 232" stroke="#e8a078" strokeWidth="4" opacity="0.7" />
        <rect x="0" y="92" width="14" height="75" rx="6" fill="#c94d1c" />
        <rect x="180" y="92" width="14" height="75" rx="6" fill="#c94d1c" />
        <rect x="36" y="72" width="66" height="57" rx="5" fill="#fff5e8" transform="rotate(-7 36 72)" />
        <path d="M45 114 L58 91 72 109 84 96 96 116Z" fill="#68a9b3" />
        <circle cx="60" cy="87" r="6" fill="#e9b568" />
        <rect x="96" y="150" width="62" height="47" rx="5" fill="#fff4e6" transform="rotate(8 96 150)" />
        <path d="M104 187 L120 161 143 191Z" fill="#759b77" />
        <path d="M105 163 L121 177 137 160" fill="none" stroke="#d7e7e2" strokeWidth="4" />
        <g transform="rotate(-15 70 165)">
          <rect x="40" y="144" width="55" height="40" rx="8" fill="#fff4dc" />
          <path d="M54 171 L76 151 66 166 81 165 58 180 64 168Z" fill="#353b3d" />
        </g>
        <circle cx="42" cy="244" r="10" fill="#594638" />
        <circle cx="150" cy="244" r="10" fill="#594638" />
      </g>

      {/* Decorative rocks */}
      <g fill="#d5b48a">
        <ellipse cx="1150" cy="865" rx="85" ry="30" />
        <ellipse cx="1300" cy="875" rx="105" ry="35" />
        <ellipse cx="65" cy="878" rx="85" ry="28" />
      </g>
    </svg>
  );
}

function DirectionSign({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative flex min-h-[62px] items-center justify-center border-y-[3px] border-[#c79a60] bg-[#e6c18c] px-4 text-center font-bold leading-tight text-[#493321] shadow-[0_5px_8px_rgba(73,51,33,0.18)] ${className}`}
      style={{
        clipPath: "polygon(0 0, 86% 0, 100% 50%, 86% 100%, 0 100%, 5% 50%)",
      }}
    >
      {children}
    </div>
  );
}

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#fffaf4] font-['Manrope',sans-serif] text-[#292724]">
      {/* Illustration is vector artwork, not a screenshot */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <TravelIllustration />
      </div>

      {/* Left signpost */}
      <aside
        className="pointer-events-none absolute bottom-5 left-1 hidden w-[210px] md:block lg:left-5 lg:w-[240px]"
        aria-hidden="true"
      >
        <div className="relative mx-auto h-[280px] w-5 rounded bg-[#92613c] shadow-inner">
          <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-[#c29160]" />
        </div>
        <div className="absolute inset-x-0 bottom-[210px] space-y-3">
          <DirectionSign className="rotate-[-2deg]">
            New
            <br />
            Destinations
          </DirectionSign>
          <DirectionSign className="rotate-[1deg]">
            Amazing
            <br />
            Experiences
          </DirectionSign>
          <DirectionSign className="rotate-[-1deg]">
            Your Next
            <br />
            Adventure ♥
          </DirectionSign>
        </div>
      </aside>

      {/* Main content */}
      <section className="relative mx-auto flex min-h-screen w-full max-w-[1050px] flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f8d9c7] bg-white/80 text-[#f26b35] shadow-sm backdrop-blur">
          <Compass size={27} strokeWidth={1.8} />
        </div>

        <p className="text-[10px] font-extrabold uppercase tracking-[0.23em] text-[#c94d1c] sm:text-xs">
          Thoughtful travel, from home to the world
        </p>

        <div className="relative mt-2">
          <h1 className="bg-gradient-to-br from-[#ff9a68] via-[#f26b35] to-[#e95626] bg-clip-text text-[112px] font-extrabold leading-[0.98] tracking-[-0.08em] text-transparent sm:text-[160px]">
            404
          </h1>
        </div>

        <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Page Not Found
        </h2>

        <p className="mt-4 font-serif text-3xl font-bold italic text-[#f26b35] sm:text-4xl">
          Lost?
        </p>

        <p className="mt-2 max-w-xl text-base font-bold sm:text-xl">
          Don’t worry, AeroFly Tours is here to guide you!
        </p>

        <p className="mt-4 max-w-lg text-sm leading-6 text-[#77736c] sm:text-base sm:leading-7">
          The page you are looking for might have been moved, renamed, or is
          no longer available. But your next adventure is always just a click
          away.
        </p>

        <button
          type="button"
          onClick={() => setLocation("/")}
          className="mt-7 inline-flex min-h-[58px] items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#ff702f] to-[#f45e2a] px-9 text-base font-extrabold text-white shadow-[0_12px_28px_rgba(242,107,53,0.25)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(242,107,53,0.32)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f26b35]/30"
        >
          <Home size={21} />
          Go to Home
          <ArrowRight size={20} />
        </button>

        {/* Navigation shortcuts */}
        <div className="mt-9 grid w-full max-w-[570px] grid-cols-3 divide-x divide-[#e8d8ca]">
          <button
            type="button"
            onClick={() => setLocation("/tours")}
            className="group flex flex-col items-center gap-2 px-2 py-1 transition hover:-translate-y-1"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0e6] text-[#f26b35] transition group-hover:bg-[#f26b35] group-hover:text-white">
              <Compass size={26} />
            </span>
            <span className="text-sm font-bold leading-5">
              Find New
              <br />
              Destinations
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLocation("/tours")}
            className="group flex flex-col items-center gap-2 px-2 py-1 transition hover:-translate-y-1"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0e6] text-[#f26b35] transition group-hover:bg-[#f26b35] group-hover:text-white">
              <Luggage size={26} />
            </span>
            <span className="text-sm font-bold leading-5">
              Explore
              <br />
              Tour Packages
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLocation("/")}
            className="group flex flex-col items-center gap-2 px-2 py-1 transition hover:-translate-y-1"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0e6] text-[#f26b35] transition group-hover:bg-[#f26b35] group-hover:text-white">
              <MapPinned size={26} />
            </span>
            <span className="text-sm font-bold leading-5">
              Plan Your
              <br />
              Next Journey
            </span>
          </button>
        </div>

        <p className="mt-7 text-xs font-medium text-[#8f857b]">
          Every great journey has a detour. We’ll help you find your way.
        </p>
      </section>

      {/* Floating illustration detail on small screens */}
      <div
        className="pointer-events-none absolute bottom-4 right-4 z-[-1] text-[#f26b35]/20 md:hidden"
        aria-hidden="true"
      >
        <Map size={58} strokeWidth={1} />
      </div>
    </main>
  );
}
