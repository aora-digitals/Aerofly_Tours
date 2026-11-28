import { ArrowUpRight, Globe2, MapPinned, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import DestinationMapExplorer from "@/components/site/DestinationMapExplorer";
import Reveal from "@/components/site/Reveal";
import { trpc } from "@/lib/trpc";
import { usePageMeta } from "../hooks/usePageMeta";
// import { useLanguage } from "@/contexts/LanguageContext";

export default function Destinations() {
  usePageMeta({
    title: "Destinations | AeroFly Tours",
    description:
      "Explore AeroFly destinations across India and international routes.",
    canonical: window.location.origin + "/destinations",
  });
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"all" | "domestic" | "international">("all");
  const { data, isLoading, isError } = trpc.content.destinations.useQuery(
    { search: search || undefined, kind: kind === "all" ? undefined : kind },
    { staleTime: 60_000 },
  );
  const domestic = data?.filter((item) => item.kind === "domestic") ?? [];
  const international =
    data?.filter((item) => item.kind === "international") ?? [];
  // const { language } = useLanguage();

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <section className="border-b border-[#e8e4dd] pt-6 py-12 sm:pt-8 sm:pb-16">
          <div className="container grid gap-6 lg:grid-cols-[1fr_.85fr] lg:items-end">
            <div>
              <div className="eyebrow">Destination explorer</div>
             
              <h1 className="display mt-3 max-w-[660px] whitespace-nowrap text-5xl font-extrabold sm:text-7xl">
                Go a little{" "}
                <span className="text-[#f26b35]">further.</span>
              </h1>
              <p className="max-w-[570px] text-[15px] leading-7 text-[#6f6c66]">
              From weekend escapes close to home to international routes that
              deserve a little planning, start with the place that has your
              attention.
            </p>
            </div>
            
          </div>
          <div className="container mt-6 !px-0">
            <div className="flex max-w-[760px] flex-col gap-3 rounded-2xl bg-white p-3 shadow-[0_18px_45px_rgba(29,25,20,.08)] sm:flex-row">
              <div className="relative min-w-0 w-full">
  <Search
    size={18}
    aria-hidden="true"
    className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#908b83]"
  />

  <input
    id="tour-search"
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="Search Dubai, Kerala, family…"
    style={{
      display: "block",
      width: "100%",
      height: "48px",
      boxSizing: "border-box",
      paddingLeft: "48px",
      paddingRight: "16px",
      border: "1px solid #e8e4dd",
      borderRadius: "12px",
      backgroundColor: "#ffffff",
      color: "#292524",
      fontSize: "16px",
      lineHeight: "24px",
      outlineOffset: "2px",
    }}
  />
</div>
              <select
                className="field sm:max-w-[190px]"
                value={kind}
                onChange={(e) => setKind(e.target.value as any)}
              >
                <option value="all">India + international</option>
                <option value="domestic">India</option>
                <option value="international">International</option>
              </select>
            </div>
          </div>
        </section>
        {isError ? (
          <section className="section">
            <div className="container">
              <div className="card p-12 text-center">
                <h2 className="font-['Manrope'] text-2xl font-extrabold">
                  Destinations are temporarily unavailable.
                </h2>
              </div>
            </div>
          </section>
        ) : (
          <>
            <Reveal>
              <DestinationMapExplorer destinations={data ?? []} />
            </Reveal>
            <Reveal>
              <DestinationGroup
                title="India, thoughtfully"
                icon={MapPinned}
                items={domestic}
                isLoading={isLoading}
              />
            </Reveal>
            <Reveal>
              <DestinationGroup
                title="Beyond the familiar"
                icon={Globe2}
                items={international}
                isLoading={isLoading}
                dark
              />
            </Reveal>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
function DestinationGroup({
  title,
  icon: Icon,
  items,
  isLoading,
  dark,
}: {
  title: string;
  icon: typeof MapPinned;
  items: any[];
  isLoading: boolean;
  dark?: boolean;
}) {
  return (
    <section className={`section ${dark ? "bg-[#f3ede5]" : ""}`}>
      <div className="container">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-[#fff0e8] text-[#f26b35]">
            <Icon size={18} />
          </div>
          <div>
            <div className="eyebrow">{dark ? "International" : "Domestic"}</div>
            <h2 className="mt-1 font-['Manrope'] text-3xl font-extrabold">
              {title}
            </h2>
          </div>
        </div>
        {isLoading ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-[280px] animate-pulse rounded-2xl bg-[#e9e3db]" />
            <div className="h-[280px] animate-pulse rounded-2xl bg-[#e9e3db]" />
          </div>
        ) : items.length ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item, index) => (
              <Link
                key={item.slug}
                href={`/destinations/${item.slug}`}
                className={`group relative overflow-hidden rounded-2xl ${index === 0 ? "sm:col-span-2" : ""}`}
              >
                <img
                  src={item.imageUrl ?? ""}
                  alt={item.name}
                  loading="lazy"
                  className="aspect-[1.1] h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 text-white">
                  <div>
                    <div className="font-['Manrope'] text-2xl font-extrabold">
                      {item.name}
                    </div>
                    <div className="mt-1 text-[12px] text-white/70">
                      {item.tagline}
                    </div>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-[#f26b35]">
                    <ArrowUpRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl bg-white p-10 text-center text-sm text-[#77736c]">
            No destinations match this search.
          </div>
        )}
      </div>
    </section>
  );
}
