import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  Images,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState ,useLayoutEffect} from "react";
import { Link, useLocation } from "wouter";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import EnquiryModal from "@/components/site/EnquiryModal";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import DirectBookingModal from "@/components/site/DirectBookingModal";
import CustomerCareBooking from "@/components/site/CustomerCareBooking";

import {
  addToWishlist,
  isTourWishlisted,
  recordCustomerActivity,
  removeFromWishlist,
} from "@/lib/customer";
import { toast } from "sonner";
import { useCurrency } from "@/contexts/CurrencyContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { rememberAnonymousTourView } from "@/lib/recommendations";
import TravelMap, { MapPoint } from "@/components/site/TravelMap";

export default function TourDetails() {
  const [location, navigate] = useLocation();

const slug =
  location.split("/").filter(Boolean).pop() ?? "";
  
const {
  data: tour,
  isLoading,
  isError,
} = trpc.content.tour.useQuery({ slug }, { staleTime: 60_000 });

const viewMutation = trpc.content.recordTourView.useMutation();

const [enquiryOpen, setEnquiryOpen] = useState(false);
const [careOpen, setCareOpen] = useState(false);
const { format, currency,convert } = useCurrency();
const { user, isAuthenticated } = useAuth();
const [wishlisted, setWishlisted] = useState(false);
const [wishlistBusy, setWishlistBusy] = useState(false);
const [directBookingOpen, setDirectBookingOpen] = useState(false);

const [galleryOpen, setGalleryOpen] = useState(false);
const [activeImageIndex, setActiveImageIndex] = useState(0);
const [priceBreakdownOpen, setPriceBreakdownOpen] = useState(false);

const showPreviousImage = () => {
  setActiveImageIndex((current) =>
    (current - 1 + galleryImages.length) % galleryImages.length
  );
};

const showNextImage = () => {
  setActiveImageIndex((current) =>
    (current + 1) % galleryImages.length
  );
};

useLayoutEffect(() => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "instant",
  });
}, [location]);

  useEffect(() => {
    if (!tour) return;
    const key = `AeroFlyy-tour-view:${tour.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      viewMutation.mutate({ tourId: tour.id });
    }
    if (user?.id) {
      rememberAnonymousTourView(Number(tour.id));
      void recordCustomerActivity(user.id, "tour_viewed", "tour", tour.id, {
        source: "tour_detail",
      }).catch(() => undefined);
      void isTourWishlisted(user.id, tour.id)
        .then(setWishlisted)
        .catch(() => undefined);
    }
  }, [tour?.id, user?.id]);

  const toggleWishlist = async () => {
    if (!user || !tour?.id) return;
    setWishlistBusy(true);
    try {
      if (wishlisted) {
        await removeFromWishlist(user.id, tour.id);
        setWishlisted(false);
        toast.success("Removed from wishlist.");
      } else {
        await addToWishlist(user.id, tour.id);
        setWishlisted(true);
        toast.success("Saved to your wishlist.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update wishlist.",
      );
    } finally {
      setWishlistBusy(false);
    }
  };

 
usePageMeta({
  title: tour
    ? `${tour.title} | AeroFlyy Tours`
    : "Tour Details | AeroFlyy Tours",
  description:
    tour?.metaDescription ??
    tour?.overview ??
    "Explore this AeroFlyy Tours itinerary.",
  canonical: `${window.location.origin}/tours/${slug}`,
  image: tour?.imageUrl ?? undefined,
  indexable: Boolean(tour),
  structuredData: tour
    ? {
        "@context": "https://schema.org",
        "@type": "TouristTrip",
        name: tour.title,
        description:
          tour.metaDescription ??
          tour.overview ??
          undefined,
        image: tour.imageUrl
          ? [tour.imageUrl]
          : undefined,
        provider: {
          "@type": "TravelAgency",
          name: "AeroFlyy Tours",
          url: "https://aeroflyytours.com/",
        },
      }
    : null,
});


  const gallery = useMemo(() => {
    const media = (tour?.media ?? [])
      .map(
        (item: any) =>
          item.public_url ||
          item.publicUrl ||
          item.storage_path ||
          item.storagePath,
      )
      .filter(Boolean);
    const legacy = Array.isArray(tour?.galleryUrls) ? tour.galleryUrls : [];
    return Array.from(
      new Set(
        [tour?.imageUrl, ...media, ...legacy].filter((value): value is string =>
          Boolean(value),
        ),
      ),
    ).slice(0, 8);
  }, [tour]);


  const galleryImages = useMemo(
  () =>
    Array.from(
      new Set(
        [tour?.imageUrl, ...gallery].filter(
          (image): image is string =>
            typeof image === "string" && image.trim().length > 0
        )
      )
    ),
  [tour?.imageUrl, gallery],
);


useEffect(() => {
  if (!galleryOpen || galleryImages.length <= 1) return;

  const handleGalleryKeyDown = (event: KeyboardEvent) => {
    // Don't intercept keyboard input inside form controls.
    const target = event.target as HTMLElement | null;
    if (
      target?.tagName === "INPUT" ||
      target?.tagName === "TEXTAREA" ||
      target?.isContentEditable
    ) {
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPreviousImage();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNextImage();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setGalleryOpen(false);
    }
  };

  window.addEventListener("keydown", handleGalleryKeyDown);

  return () => {
    window.removeEventListener("keydown", handleGalleryKeyDown);
  };
}, [
  galleryOpen,
  galleryImages.length,
  showPreviousImage,
  showNextImage,
  setGalleryOpen,
]);


  if (isLoading)
    return (
      <>
        <Header />
        <div className="container py-32">
          <div className="h-10 w-2/3 animate-pulse rounded bg-[#eee9e1]" />
          <div className="mt-5 h-5 w-1/2 animate-pulse rounded bg-[#eee9e1]" />
        </div>
        <Footer />
      </>
    );
  if (isError || !tour)
    return (
      <>
        <Header />
        <div className="container py-32 text-center">
          <div className="eyebrow">Route not found</div>
          <h1 className="display mt-3 text-5xl font-extrabold">
            Let’s find another way.
          </h1>
          <Link href="/tours" className="btn btn-primary mt-7">
            Back to tours
          </Link>
        </div>
        <Footer />
      </>
    );

  const includes = normalizeList(tour.inclusions);
  const excludes = normalizeList(tour.exclusions);
  const highlights = normalizeList(tour.highlights);
  const upcomingDepartures = (tour.departures ?? []).filter(
    (d: any) =>
      new Date(d.departure_date) >= new Date(new Date().toDateString()) &&
      d.status !== "sold_out",
  );

  
const itineraryDays = Array.isArray(tour?.itinerary)
  ? tour.itinerary
  : [];

const destination = tour?.destinationDetails;

const getCoordinate = (...values: unknown[]): number | null => {
  for (const value of values) {
    if (
      value !== null &&
      value !== undefined &&
      value !== "" &&
      Number.isFinite(Number(value))
    ) {
      const coordinate = Number(value);
      return coordinate;
    }
  }

  return null;
};

const itineraryMapPoints: MapPoint[] = itineraryDays
  .map((day: any, index: number): MapPoint | null => {
    const lat = getCoordinate(day.latitude, day.lat);
    const lng = getCoordinate(day.longitude, day.lng);

    // Do not plot a stop with missing or invalid coordinates.
    if (
      lat === null ||
      lng === null ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return null;
    }

    return {
  id: day.id ?? `itinerary-day-${index + 1}`,
  name: day.location || day.title || `Day ${day.dayNumber ?? index + 1}`,
  lat,
  lng,
  type: "itinerary",
  description: day.description ?? null,
  imageUrl: day.image_url ?? day.imageUrl ?? null,
  day: day.dayNumber ?? index + 1,
  source: "Published tour itinerary coordinates",
};
  })
  .filter((point): point is MapPoint => point !== null);

// If the itinerary has no mapped stops, fall back to the destination's
// coordinates, provided those coordinates exist and are valid.

const destinationLat = getCoordinate(
  destination?.latitude,
  destination?.lat,
);
const destinationLng = getCoordinate(
  destination?.longitude,
  destination?.lng,
);

const destinationMapPoints: MapPoint[] =
  itineraryMapPoints.length === 0 &&
  destinationLat !== null &&
  destinationLng !== null &&
  destinationLat >= -90 &&
  destinationLat <= 90 &&
  destinationLng >= -180 &&
  destinationLng <= 180
    ? [
        {
  id: `destination-${destination?.id ?? tour?.destinationSlug ?? "unknown"}`,
  name:
    destination?.name ??
    tour?.destination ??
    tour?.title ??
    "Destination",
  lat: destinationLat,
  lng: destinationLng,
  type: "destination",
  description: tour?.overview ?? null,
  imageUrl: tour?.imageUrl ?? null,
  country: tour?.country ?? null,
  source: "Destination coordinates",
}
      ]
    : [];

const tourMapPoints =
  itineraryMapPoints.length > 0
    ? itineraryMapPoints
    : destinationMapPoints;


  const basePrice = Number(tour.priceFrom) || 0;

const getValidRate = (rate: unknown): number => {
  if (rate === null || rate === undefined || rate === "") return 0;

  const value = Number(rate);

  return Number.isFinite(value) && value >= 0 && value <= 100
    ? value
    : 0;
};

const gstRate = getValidRate(tour.gst_rate);
const tcsRate = getValidRate(tour.tcs_rate);

const gstAmount = Math.round((basePrice * gstRate) / 100);
const tcsAmount = Math.round((basePrice * tcsRate) / 100);

// Only add taxes that are not already included in the listed price.
const additionalGst = tour.gst_included ? 0 : gstAmount;
const additionalTcs = tour.tcs_included ? 0 : tcsAmount;

const estimatedTotal =
  basePrice + additionalGst + additionalTcs;

const formatPrice = (amountInr: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(convert(amountInr));
};

const formattedPrice = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
}).formatToParts(convert(basePrice));

const additionalTaxLabels = [
  !tour.gst_included && gstRate > 0 ? `${gstRate}% GST` : null,
  !tour.tcs_included && tcsRate > 0 ? `${tcsRate}% TCS` : null,
].filter(Boolean);

const additionalTaxSummary = additionalTaxLabels.length
  ? `+ ${additionalTaxLabels.join(" & ")}`
  : "Applicable taxes included or not specified";

  return (
    <div className="min-h-screen">
      <Header />
      {priceBreakdownOpen && (
  <div
    className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    onClick={() => setPriceBreakdownOpen(false)}
    role="presentation"
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-breakdown-title"
      className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setPriceBreakdownOpen(false)}
        aria-label="Close price breakdown"
        className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-[#f3ede5] text-[#555149] transition hover:bg-[#fff0e8]"
      >
        <X size={18} />
      </button>

      <div className="eyebrow">Transparent pricing</div>

      <h2
        id="price-breakdown-title"
        className="mt-2 pr-8 font-['Manrope'] text-2xl font-extrabold text-[#292722]"
      >
        Price breakdown
      </h2>

      <p className="mt-1 text-xs text-[#908b83]">
        Estimated cost per person
      </p>

      <div className="mt-6 space-y-4">
        <div className="flex justify-between gap-4 text-sm">
          <span className="text-[#77736c]">Base tour price</span>
          <strong>{formatPrice(basePrice)}</strong>
        </div>

        <div className="flex justify-between gap-4 text-sm">
          <div>
            <div className="font-semibold text-[#555149]">
              GST ({gstRate > 0 ? `${gstRate}%` : "Not specified"})
            </div>
            <div className="mt-1 text-[11px] text-[#908b83]">
              {gstRate === 0
                ? "Rate not specified"
                : tour.gst_included
                  ? "Included in base price"
                  : "Additional tax"}
            </div>
          </div>

          <strong>
            {gstRate === 0
              ? "—"
              : tour.gst_included
                ? "Included"
                : formatPrice(gstAmount)}
          </strong>
        </div>

        <div className="flex justify-between gap-4 text-sm">
          <div>
            <div className="font-semibold text-[#555149]">
              TCS ({tcsRate > 0 ? `${tcsRate}%` : "Not specified"})
            </div>
            <div className="mt-1 text-[11px] text-[#908b83]">
              {tcsRate === 0
                ? "Rate not specified"
                : tour.tcs_included
                  ? "Included in base price"
                  : "Additional tax"}
            </div>
          </div>

          <strong>
            {tcsRate === 0
              ? "—"
              : tour.tcs_included
                ? "Included"
                : formatPrice(tcsAmount)}
          </strong>
        </div>

        <div className="border-t border-[#eee9e1] pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-extrabold text-[#292722]">
              Estimated total
            </span>

            <span className="font-['Manrope'] text-2xl font-extrabold text-[#c94d1c]">
              {formatPrice(estimatedTotal)}
            </span>
          </div>
        </div>
      </div>

      {tour.tax_note?.trim() && (
        <div className="mt-4 rounded-xl bg-[#fbfaf8] p-3 text-xs leading-5 text-[#77736c]">
          <strong className="text-[#555149]">Tax note: </strong>
          {tour.tax_note}
        </div>
      )}

      <p className="mt-4 text-[11px] leading-5 text-[#908b83]">
        TCS may be eligible for credit or adjustment in your income-tax
        return, subject to applicable tax rules and individual circumstances.
        Final taxes will be confirmed in your booking quotation.
      </p>

      <button
        type="button"
        onClick={() => setPriceBreakdownOpen(false)}
        className="btn btn-primary mt-6 w-full justify-center"
      >
        Close
      </button>
    </div>
  </div>
)}
      <main>
        <section className="border-b border-[#e8e4dd] bg-[#f3ede5] py-5">
          <div className="container">
            <button
              onClick={() => navigate("/tours")}
              className="flex items-center gap-2 text-[12px] font-bold text-[#6f6c66] hover:text-[#c94d1c]"
            >
              <ArrowLeft size={14} /> Back to all tours
            </button>

            <div className="mt-8">
              <div>
                <div className="eyebrow">
                  {tour.category} ·{" "}
                  {tour.kind === "domestic" ? "India" : "International"}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                <h1 className="display mt-4 max-w-[700px] text-5xl font-extrabold sm:text-7xl">
                  {tour.title}
                </h1>

    <div className="flex flex-wrap items-center gap-4 sm:justify-end">
                <div className="sm:text-left">
  <div className="text-[10px] font-bold uppercase tracking-[.14em] text-[#908b83]">
    Starting from
  </div>

  {/* Main price */}
  <div className="mt-1 flex flex-wrap items-baseline gap-2">
    <span className="font-['Manrope'] text-3xl font-extrabold">
      {formattedPrice.map((part, index) =>
        part.type === "currency" ? (
          <span key={index} className="text-[#f26b35]">
            {part.value}
          </span>
        ) : (
          <span key={index}>{part.value}</span>
        ),
      )}
    </span>

    <span className="text-[12px] font-medium text-[#77736c]">
      / person
    </span>
  </div>

  <div className="mt-1 text-[10px] text-[#92928b]">
    {currency} display · base price INR
  </div>

  {/* Short tax summary */}
  <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#c94d1c]">
  <span>{additionalTaxSummary}</span>

  <button
    type="button"
    onClick={() => setPriceBreakdownOpen(true)}
    aria-label="View price breakdown"
    className="grid h-7 w-7 place-items-center rounded-full border border-[#f0d8c9] bg-white transition hover:bg-[#fff0e8]"
  >
    <ChevronRight size={16} />
  </button>
</div>

  {/* Expandable price breakdown */}
  <div className="mt-3">
    

    {priceBreakdownOpen && (
      <div className="mt-3 w-full min-w-[260px] max-w-[340px] rounded-xl border border-[#eee4d9] bg-white p-4 shadow-sm">
        <div className="mb-3 text-xs font-extrabold text-[#292722]">
          Price breakdown · Per person
        </div>

        <div className="space-y-3">
          {/* Base price */}
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-[#77736c]">
              Base tour price
            </span>
            <span className="font-bold text-[#292722]">
              {formatPrice(basePrice)}
            </span>
          </div>

          {/* GST */}
          <div className="flex items-start justify-between gap-3 text-xs">
            <div>
              <div className="font-semibold text-[#555149]">
                GST ({gstRate > 0 ? `${gstRate}%` : "Not specified"})
              </div>
              <div className="mt-0.5 text-[10px] text-[#908b83]">
                {gstRate === 0
                  ? "Rate not specified"
                  : tour.gst_included
                    ? "Included in base price"
                    : "Additional tax"}
              </div>
            </div>

            <span className="font-bold text-[#292722]">
              {gstRate === 0
                ? "—"
                : tour.gst_included
                  ? "Included"
                  : formatPrice(gstAmount)}
            </span>
          </div>

          {/* TCS */}
          <div className="flex items-start justify-between gap-3 text-xs">
            <div>
              <div className="font-semibold text-[#555149]">
                TCS ({tcsRate > 0 ? `${tcsRate}%` : "Not specified"})
              </div>
              <div className="mt-0.5 text-[10px] text-[#908b83]">
                {tcsRate === 0
                  ? "Rate not specified"
                  : tour.tcs_included
                    ? "Included in base price"
                    : "Additional tax"}
              </div>
            </div>

            <span className="font-bold text-[#292722]">
              {tcsRate === 0
                ? "—"
                : tour.tcs_included
                  ? "Included"
                  : formatPrice(tcsAmount)}
            </span>
          </div>

          <div className="border-t border-[#eee9e1] pt-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-extrabold text-[#292722]">
                Estimated total
              </span>
              <span className="text-base font-extrabold text-[#c94d1c]">
                {formatPrice(estimatedTotal)}
              </span>
            </div>

            <p className="mt-2 text-[10px] leading-5 text-[#908b83]">
              TCS may be eligible for credit or adjustment in your
              income-tax return, subject to applicable tax rules and
              your individual circumstances.
            </p>
          </div>
        </div>

        {tour.tax_note?.trim() && (
          <div className="mt-3 rounded-lg bg-[#fbfaf8] p-3 text-[10px] leading-5 text-[#77736c]">
            <strong className="text-[#555149]">Additional note: </strong>
            {tour.tax_note}
          </div>
        )}
      </div>
    )}
  </div>
</div>
                <div className="flex flex-wrap gap-2">
                  
                  {isAuthenticated && user ? (
                    <button
                      type="button"
                      disabled={wishlistBusy}
                      onClick={() => void toggleWishlist()}
                      className="btn btn-ghost"
                    >
                      <Heart
                        size={15}
                        className={
                          wishlisted ? "fill-current text-[#f26b35]" : ""
                        }
                      />{" "}
                      {wishlisted ? "Saved" : "Save"}
                    </button>
                  ) : null}
                </div>
              </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-4 text-[13px] text-[#6f6c66]">
  <span className="flex items-center gap-1">
    <MapPin size={15} className="text-[#f26b35]" />
    {tour.destination}, {tour.country}
  </span>

  <span className="flex items-center gap-1">
    <Clock3 size={15} className="text-[#f26b35]" />
    {tour.durationDays} days / {tour.durationNights} nights
  </span>

  <span className="flex items-center gap-1">
    <Star size={14} className="fill-[#f26b35] text-[#f26b35]" />
    {tour.rating} ({tour.reviewCount})
  </span>

  {/* GST */}
  <span className="flex items-center gap-1">
    <span className="font-bold text-[#f26b35]">GST:</span>
    {tour.gst_rate != null ? `${tour.gst_rate}%` : "Not specified"}
    {tour.gst_rate != null && (
      <span className="text-[11px] text-[#908b83]">
        ({tour.gst_included ? "Included" : "Additional"})
      </span>
    )}
  </span>

  {/* TCS */}
  <span className="flex items-center gap-1">
    <span className="font-bold text-[#f26b35]">TCS:</span>
    {tour.tcs_rate != null ? `${tour.tcs_rate}%` : "Not specified"}
    {tour.tcs_rate != null && (
      <span className="text-[11px] text-[#908b83]">
        ({tour.tcs_included ? "Included" : "Additional"})
      </span>
    )}
  </span>
</div>

{tour.tax_note?.trim() && (
  <p className="mt-2 text-xs leading-5 text-[#908b83]">
    Tax information: {tour.tax_note}
  </p>
)}
              </div>
            </div>

  <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] lg:items-start">        
{galleryImages.length > 0 && (
  <div className="min-w-0">
    {/* Single cover image */}
    <div className="group relative overflow-hidden rounded-2xl bg-[#e8e4dd]">
      <img
        src={galleryImages[0]}
        alt={`${tour.title} cover`}
        loading="eager"
        className="h-[280px] w-full object-cover sm:h-[420px] lg:h-[500px] transition-transform duration-500 group-hover:scale-[1.02]"
      />

      {/* Image gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />

      {/* Image count */}
      <div className="absolute bottom-5 left-5 text-sm font-semibold text-white drop-shadow">
        {tour.title}
        <div className="mt-1 text-xs font-medium text-white/80">
          {galleryImages.length} photos
        </div>
      </div>

      {/* View all photos */}
      <button
        type="button"
        onClick={() => {
          setActiveImageIndex(0);
          setGalleryOpen(true);
        }}
        className="absolute bottom-4 right-4 flex items-center gap-2 rounded-xl border border-white/70 bg-white/95 px-4 py-3 text-xs font-extrabold text-[#292722] shadow-lg transition hover:bg-white sm:bottom-6 sm:right-6"
        aria-label={`View all ${galleryImages.length} photos`}
      >
        <Images size={17} className="text-[#c94d1c]" />
        View all photos
        <span className="rounded-md bg-[#f3ede5] px-2 py-1 text-[10px]">
          {galleryImages.length}
        </span>
      </button>
    </div>
  </div>
)}

{/* Full-screen gallery viewer */}
{galleryOpen && galleryImages.length > 0 && (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
    role="dialog"
    aria-modal="true"
    aria-label={`${tour.title} photo gallery`}
    onClick={() => setGalleryOpen(false)}
  >
    <div
      className="relative flex h-full max-h-[900px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-[#171717] text-white shadow-2xl"
      onClick={(event) => event.stopPropagation()}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold sm:text-base">
            {tour.title}
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Photo {activeImageIndex + 1} of {galleryImages.length}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setGalleryOpen(false)}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
          aria-label="Close gallery"
        >
          <X size={21} />
        </button>
      </div>

      {/* Main image and navigation */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
        <img
          key={galleryImages[activeImageIndex]}
          src={galleryImages[activeImageIndex]}
          alt={`${tour.title} photo ${activeImageIndex + 1}`}
          className="max-h-full max-w-full select-none object-contain"
        />

        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={showPreviousImage}
              className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/65 text-white shadow-lg transition hover:bg-[#c94d1c] sm:left-5 sm:h-12 sm:w-12"
              aria-label="Previous photo"
            >
              <ChevronLeft size={25} />
            </button>

            <button
              type="button"
              onClick={showNextImage}
              className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/65 text-white shadow-lg transition hover:bg-[#c94d1c] sm:right-5 sm:h-12 sm:w-12"
              aria-label="Next photo"
            >
              <ChevronRight size={25} />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip */}
      {galleryImages.length > 1 && (
        <div className="shrink-0 border-t border-white/10 bg-[#111111] px-3 py-3 sm:px-5">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {galleryImages.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setActiveImageIndex(index)}
                className={`relative h-14 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-[72px] sm:w-24 ${
                  activeImageIndex === index
                    ? "border-[#f26b35] opacity-100"
                    : "border-transparent opacity-55 hover:opacity-100"
                }`}
                aria-label={`View photo ${index + 1}`}
                aria-current={
                  activeImageIndex === index ? "true" : undefined
                }
              >
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  </div>
)}

<aside>
              <div className="card sticky top-28 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="eyebrow">Make it yours</div>
                    <h3 className="mt-2 font-['Manrope'] text-2xl font-extrabold">
                      Let’s shape the details.
                    </h3>
                  </div>
                  <div className="grid h-11 w-11 place-items-center rounded-full bg-[#fff0e8] text-[#f26b35]">
                    <ShieldCheck size={20} />
                  </div>
                </div>
                <p className="mt-4 text-[13px] leading-6 text-[#6f6c66]">
                  Availability, rooming, flights, transfers and the little
                  details can all be adjusted with our travel desk.
                </p>
                
<div className="mt-6 flex items-center gap-3">
  <button
    type="button"
    onClick={() => setCareOpen(true)}
    className="btn btn-primary flex min-w-0 flex-1 items-center justify-center gap-2"
  >
    Contact Us
    <ArrowRight size={15} />
  </button>

  <span className="shrink-0 text-xs font-bold text-[#908b83]">
    OR
  </span>

  <button
    type="button"
    onClick={() => setEnquiryOpen(true)}
    className="btn btn-primary flex min-w-0 flex-1 items-center justify-center gap-2"
  >
    Plan this trip
    <ArrowRight size={15} />
  </button>
</div>

                <button
  type="button"
  onClick={() => setDirectBookingOpen(true)}
  className="mt-4 w-full rounded-full border border-orange-700 px-5 py-3 text-sm font-bold text-orange-800 transition hover:bg-orange-50"
>
  Book Now <ArrowRight size={15} className="ml-1 inline" />
</button>


{/* <button
  type="button"
  onClick={() => setEnquiryOpen(true)}
  className="group mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#f26b35] bg-[#fff7f2] px-4 py-3 text-[12px] font-extrabold tracking-wide text-[#c94d1c] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#f26b35] hover:text-white hover:shadow-[0_8px_20px_rgba(242,107,53,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b35] focus-visible:ring-offset-2 active:translate-y-0"
>
  Plan this trip
  <ArrowRight
    size={15}
    className="transition-transform duration-300 group-hover:translate-x-1"
  />
</button> */}


                <div className="mt-5 border-t border-[#eee9e1] pt-5 text-[12px] leading-6 text-[#77736c]">
                  Prices are starting estimates and may change with dates,
                  availability and chosen inclusions. Your advisor will confirm
                  the final quotation.
                </div>
              </div>
            </aside>
</div>

          </div>
        </section>


        <section className="section">
          <div className="container">
            <div>
              <div className="eyebrow">The route</div>
              <h2 className="display mt-3 text-4xl font-extrabold">
                A trip that leaves room for the good bits.
              </h2>
              <p className="mt-5 text-[15px] leading-8 text-[#6f6c66]">
                {tour.overview}
              </p>
              {highlights.length > 0 && (
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {highlights.map((item, index) => (
                    <div
                      key={`${item}-${index}`}
                      className="rounded-xl bg-[#f3ede5] p-4 text-[13px] font-semibold text-[#4f4c46]"
                    >
                      <span className="mr-2 text-[#f26b35]">•</span>
                      {item}
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-10 grid gap-5 sm:grid-cols-2">
                <InfoList title="Included" items={includes} icon={Check} />
                <InfoList
                  title="Good to know"
                  items={excludes}
                  icon={Heart}
                  muted
                />
              </div>

              

<div className="mt-10">
  <div className="mb-6">
    <div className="eyebrow">Your journey, day by day</div>
    <h2 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
      Tour itinerary
    </h2>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77736c]">
      Explore the daily schedule, sightseeing experiences, meals and
      accommodation planned for your journey.
    </p>
  </div>

  {tour.itinerary?.length > 0 ? (
    <div className="relative space-y-5">
      {tour.itinerary.map((day: any, index: number) => {
        const activities = Array.isArray(day.activities)
          ? day.activities.filter(
              (item: unknown) =>
                typeof item === "string" && item.trim(),
            )
          : [];

        const spots = Array.isArray(day.spots)
          ? day.spots.filter(
              (spot: any) =>
                spot &&
                (spot.name?.trim() ||
                  spot.title?.trim() ||
                  spot.location?.trim()),
            )
          : [];

        const mapUrl = day.map_url?.trim();
        const streetViewUrl = day.street_view_url?.trim();

        return (
          <article
            key={day.id ?? `itinerary-${index}`}
            className="overflow-hidden rounded-2xl border border-[#e9e3da] bg-white shadow-sm"
          >
            {/* Day header */}
            <div className="flex flex-wrap items-center gap-4 border-b border-[#eee9e1] bg-[#fbfaf8] px-5 py-4 sm:px-6">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#fff0e8] font-['Manrope'] text-lg font-extrabold text-[#c94d1c]">
                {String(day.dayNumber ?? index + 1).padStart(2, "0")}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#c94d1c]">
                  Day {day.dayNumber ?? index + 1}
                </p>

                <h3 className="mt-1 break-words font-['Manrope'] text-lg font-extrabold text-[#292722] sm:text-xl">
                  {day.title?.trim() || `Day ${index + 1}`}
                </h3>

                {day.location?.trim() && (
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-[#77736c]">
                    <MapPin size={14} className="mt-0.5 shrink-0 text-[#c94d1c]" />
                    <span className="break-words">{day.location}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              {/* Description */}
              {day.description?.trim() && (
                <section>
                  <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#8a8176]">
                    Day overview
                  </h4>
                  <p className="whitespace-pre-line break-words text-sm leading-7 text-[#5f5b54]">
                    {day.description}
                  </p>
                </section>
              )}

              {/* Meals, accommodation and stay */}
              {(day.meals?.trim() ||
                day.accommodation?.trim() ||
                day.stay?.trim()) && (
                <section className="grid gap-3 sm:grid-cols-2">
                  {day.meals?.trim() && (
                    <div className="rounded-xl border border-[#eee9e1] bg-[#fbfaf8] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#999087]">
                        Meals
                      </p>
                      <p className="mt-2 whitespace-pre-line break-words text-sm font-semibold leading-6 text-[#37332d]">
                        {day.meals}
                      </p>
                    </div>
                  )}

                  {day.accommodation?.trim() && (
                    <div className="rounded-xl border border-[#eee9e1] bg-[#fbfaf8] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#999087]">
                        Accommodation
                      </p>
                      <p className="mt-2 whitespace-pre-line break-words text-sm font-semibold leading-6 text-[#37332d]">
                        {day.accommodation}
                      </p>
                    </div>
                  )}

                  {day.stay?.trim() && (
                    <div className="rounded-xl border border-[#eee9e1] bg-[#fbfaf8] p-4 sm:col-span-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#999087]">
                        Stay details
                      </p>
                      <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-[#37332d]">
                        {day.stay}
                      </p>
                    </div>
                  )}
                </section>
              )}

              {/* Activities */}
              {activities.length > 0 && (
                <section>
                  <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#8a8176]">
                    Activities and experiences
                  </h4>

                  <ul className="grid gap-2 sm:grid-cols-2">
                    {activities.map((activity: string, activityIndex: number) => (
                      <li
                        key={`${activity}-${activityIndex}`}
                        className="flex min-w-0 items-start gap-2.5 rounded-lg bg-[#fbfaf8] px-3 py-3 text-sm leading-6 text-[#555149]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e66b36]" />
                        <span className="min-w-0 break-words">{activity}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Day image */}
              {day.image_url?.trim() && (
                <img
                  src={day.image_url}
                  alt={`${day.title || `Day ${index + 1}`} itinerary`}
                  loading="lazy"
                  className="aspect-[16/9] max-h-[420px] w-full rounded-xl object-cover"
                />
              )}

              {/* Places to visit */}
              {spots.length > 0 && (
                <section>
                  <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#8a8176]">
                    Places and attractions
                  </h4>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {spots.map((spot: any, spotIndex: number) => {
                      const name =
                        spot.name || spot.title || spot.location;

                      const spotMapUrl =
                        spot.mapUrl || spot.map_url;

                      const spotStreetUrl =
                        spot.streetViewUrl || spot.street_view_url;

                      return (
                        <div
                          key={spot.id ?? `${name}-${spotIndex}`}
                          className="min-w-0 rounded-xl border border-[#eee9e1] p-4"
                        >
                          <div className="flex items-start gap-2">
                            <MapPin
                              size={16}
                              className="mt-0.5 shrink-0 text-[#c94d1c]"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-sm font-bold text-[#292722]">
                                {name}
                              </p>

                              {spot.description?.trim() && (
                                <p className="mt-2 whitespace-pre-line break-words text-xs leading-6 text-[#77736c]">
                                  {spot.description}
                                </p>
                              )}

                              <div className="mt-3 flex flex-wrap gap-3">
                                {spotMapUrl && (
                                  <a
                                    href={spotMapUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-bold text-[#c94d1c] hover:underline"
                                  >
                                    Open map ↗
                                  </a>
                                )}

                                {spotStreetUrl && (
                                  <a
                                    href={spotStreetUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-bold text-[#c94d1c] hover:underline"
                                  >
                                    Street View ↗
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Day-level map links */}
              {(mapUrl || streetViewUrl) && (
                <div className="flex flex-wrap gap-2 border-t border-[#eee9e1] pt-4">
                  {mapUrl && (
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-[#e8e2d9] px-4 py-2 text-xs font-bold text-[#c94d1c] hover:bg-[#fff0e8]"
                    >
                      View route on map ↗
                    </a>
                  )}

                  {streetViewUrl && (
                    <a
                      href={streetViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-[#e8e2d9] px-4 py-2 text-xs font-bold text-[#c94d1c] hover:bg-[#fff0e8]"
                    >
                      Explore Street View ↗
                    </a>
                  )}
                </div>
              )}

              {!day.description?.trim() &&
                !activities.length &&
                !spots.length &&
                !day.meals?.trim() &&
                !day.accommodation?.trim() &&
                !day.stay?.trim() && (
                  <p className="text-xs leading-6 text-[#908b83]">
                    Additional details for this day will be confirmed by
                    your travel advisor.
                  </p>
                )}
            </div>
          </article>
        );
      })}
    </div>
  ) : (
    <div className="rounded-xl border border-dashed border-[#e8e2d9] bg-[#fbfaf8] p-6 text-sm leading-6 text-[#77736c]">
      The detailed itinerary will be confirmed by your travel advisor.
    </div>
  )}
</div>



              {(tour.importantInfo || tour.terms) && (
                <div className="mt-12 grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl bg-[#f3ede5] p-6">
                    <div className="eyebrow">Important information</div>
                    <p className="mt-4 whitespace-pre-line text-[13px] leading-6 text-[#6f6c66]">
                      {tour.importantInfo}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#f3ede5] p-6">
                    <div className="eyebrow">Terms</div>
                    <p className="mt-4 whitespace-pre-line text-[13px] leading-6 text-[#6f6c66]">
                      {tour.terms}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-12">
                <div className="flex items-end justify-between gap-5">
                  <div>
                    <div className="eyebrow">Available departures</div>
                    <h2 className="mt-2 font-['Manrope'] text-2xl font-extrabold">
                      Choose a date to start the conversation.
                    </h2>
                  </div>
                </div>
                {upcomingDepartures.length ? (
                  <div className="mt-5 space-y-2">
                    {upcomingDepartures.map((departure: any) => (
                      <div
                        key={departure.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#e8e4dd] p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <CalendarDays size={17} className="text-[#f26b35]" />
                          <div>
                            <div className="text-[13px] font-bold">
                              {new Date(
                                departure.departure_date,
                              ).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </div>
                            <div className="text-[11px] text-[#908b83]">
                              {departure.label ?? "Scheduled departure"}
                              {departure.seats_available != null
                                ? ` · ${departure.seats_available} seats`
                                : ""}
                            </div>
                          </div>
                        </div>
                        <div className="text-[13px] font-bold">
                          {departure.price_from
                            ? format(Number(departure.price_from))
                            : "Price on request"}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl bg-[#f3ede5] p-5 text-[13px] text-[#6f6c66]">
                    Departures are currently on request. Enquire and our travel
                    desk will confirm the next available options.
                  </div>
                )}
              </div>
            </div>

          </div>
          <div className="mt-10">
  {tourMapPoints.length > 0 ? (
    <>
      <TravelMap
        title={
          itineraryMapPoints.length > 0
            ? "Tour itinerary map"
            : "Destination map"
        }
        points={tourMapPoints}
        showRoute={itineraryMapPoints.length > 1}
        showStreetView
        height={400}
      />

      {itineraryMapPoints.length === 0 && (
        <p className="mt-2 text-sm text-gray-600">
          This map shows the destination location. Individual itinerary
          stops will appear when verified coordinates are available.
        </p>
      )}
    </>
  ) : (
    <div className="rounded-xl border border-gray-200 p-5">
      <h2 className="text-lg font-bold">Tour map</h2>
      <p className="mt-2 text-sm text-gray-600">
        Map coordinates are not yet available for this tour or its
        destination. Please check the destination's coordinates in the
        admin map-locations page.
      </p>
    </div>
  )}
</div>
        </section>
      </main>
      <Footer />
      <EnquiryModal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        tour={{ id: tour.id, title: tour.title, destination: tour.destination }}
      />

      <CustomerCareBooking open={careOpen} 
      onClose={() => setCareOpen(false)}  
      tour={{
    id: tour.id,
    title: tour.title,
    slug: tour.slug,
  }}/>
  
      <DirectBookingModal
  open={directBookingOpen}
  onClose={() => setDirectBookingOpen(false)}
  
tour={{
  id: Number(tour.id),
  title: tour.title,
  destination: tour.destination,
  priceFrom: tour.priceFrom,
  departures: (tour.departures ?? []) as any,

  gst_rate: tour.gst_rate,
  tcs_rate: tour.tcs_rate,
  gst_included: tour.gst_included,
  tcs_included: tour.tcs_included,
  tax_note: tour.tax_note,
}}

/>
    </div>
  );
}

function normalizeList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value === "string")
    return value
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  return [];
}

function InfoList({
  title,
  items,
  icon: Icon,
  muted,
}: {
  title: string;
  items: string[];
  icon: typeof Check;
  muted?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-5 ${muted ? "bg-[#f3ede5]" : "bg-[#fff0e8]"}`}
    >
      <h3 className="font-['Manrope'] text-[15px] font-extrabold">{title}</h3>
      {items.length ? (
        <ul className="mt-4 space-y-3">
          {items.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="flex gap-2 text-[12px] leading-5 text-[#6f6c66]"
            >
              <Icon size={15} className="mt-0.5 shrink-0 text-[#f26b35]" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[12px] text-[#908b83]">
          Details available on request.
        </p>
      )}
    </div>
  );
}
