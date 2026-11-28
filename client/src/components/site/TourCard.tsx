
import {
  ArrowUpRight,
  Clock3,
  Heart,
  MapPin,
  Star,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  addToWishlist,
  isTourWishlisted,
  removeFromWishlist,
} from "@/lib/customer";
import { useCurrency } from "@/contexts/CurrencyContext";
// import { useLanguage } from "@/contexts/LanguageContext";

type Tour = {
  id?: number;
  slug: string;
  title: string;
  destination: string;
  country: string;
  durationDays: number;
  durationNights: number;
  priceFrom: string | number;
  originalPrice?: string | number | null;
  rating: string | number;
  reviewCount: number;
  imageUrl: string;
  tags?: string | string[] | null;
  category?: string;
  availability?: string;
};

export default function TourCard({
  tour,
  onTourClick,
}: {
  tour: Tour;
  onTourClick?: () => void;
}) {
  const price = Number(tour.priceFrom);
  const original = tour.originalPrice ? Number(tour.originalPrice) : 0;

  const {
    format,
    currency,
    rateSource,
    rateStatus,
    rateUpdatedAt,
  } = useCurrency();

  // const { language, t } = useLanguage();

  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || !tour.id) {
      setSaved(false);
      return;
    }

    void isTourWishlisted(user.id, tour.id)
      .then(setSaved)
      .catch(() => undefined);
  }, [user?.id, tour.id]);

  const toggleWishlist = async () => {
    if (!isAuthenticated || !user) {
      navigate(`/login?next=${encodeURIComponent(`/tours/${tour.slug}`)}`);
      return;
    }

    if (!tour.id || saving) return;

    setSaving(true);

    try {
      if (saved) {
        await removeFromWishlist(user.id, tour.id);
        setSaved(false);
        toast.success("Removed from wishlist.");
      } else {
        await addToWishlist(user.id, tour.id);
        setSaved(true);
        toast.success("Saved to your wishlist.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update wishlist.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="card card-lift group overflow-hidden">
      {/* Tour image, category, wishlist and destination */}
      
<div className="group relative h-[220px] overflow-hidden rounded-t-2xl">
  <Link
    href={`/tours/${tour.slug}`}
    onClick={onTourClick}
    className="absolute inset-0 z-0 block"
  >
    <img
      src={tour.imageUrl}
      alt={`${tour.title} in ${tour.destination}`}
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
    />
  </Link>

  {/* Decorative overlay must not block image clicks */}
  <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

  <span className="pointer-events-none absolute left-4 top-4 z-20 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-[#c94d1c]">
    {tour.category ?? "Curated journey"}
  </span>

  <button
    type="button"
    aria-label={saved ? "Remove tour from wishlist" : "Save tour"}
    aria-pressed={saved}
    disabled={saving}
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      void toggleWishlist();
    }}
    className={`absolute right-4 top-4 z-30 grid h-9 w-9 place-items-center rounded-full backdrop-blur transition ${
      saved
        ? "bg-white text-[#f26b35]"
        : "bg-black/20 text-white hover:bg-white hover:text-[#f26b35]"
    }`}
  >
    <Heart size={16} className={saved ? "fill-current" : ""} />
  </button>

  <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex items-center gap-1 text-[12px] font-semibold text-white">
    <MapPin size={13} />
    {tour.destination}, {tour.country}
  </div>
</div>

      {/* Tour title and rating */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-['Manrope'] text-[19px] font-extrabold leading-tight tracking-[-.04em]">
            {tour.title}
          </h3>

          <div
            className="flex shrink-0 items-center gap-1 text-[12px] font-bold"
            aria-label={`Rating: ${tour.rating}`}
          >
            <Star
              size={13}
              className="fill-[#f26b35] text-[#f26b35]"
            />
            {tour.rating}
          </div>
        </div>

        {/* Duration and review count */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-[#77736c]">
          <span className="flex items-center gap-1">
            <Clock3 size={13} />
            {tour.durationDays} days / {tour.durationNights} nights
          </span>

          <span aria-hidden="true">·</span>

          <span>{tour.reviewCount} reviews</span>
        </div>

        {/* Price, currency status and details navigation */}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[.14em] text-[#908b83]">
              Starting from
            </div>

            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <strong className="font-['Manrope'] text-[21px] font-extrabold">
                {format(price)}
              </strong>

              {original > price && (
                <del className="text-[11px] text-[#a29d95]">
                  {format(original)}
                </del>
              )}
            </div>

            <div
              title={`${rateSource}${
                rateUpdatedAt
                  ? ` · Updated ${new Date(rateUpdatedAt).toLocaleString()}`
                  : ""
              }`}
              className={
                rateStatus === "stale"
                  ? "mt-1 text-[10px] text-amber-700"
                  : "mt-1 text-[10px] text-[#92928b]"
              }
            >
              {rateStatus === "stale"
                ? "Stale rate · indicative only"
                : `${currency} display · base price INR`}
            </div>
          </div>

          <Link
            href={`/tours/${tour.slug}`}
            onClick={onTourClick}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff0e8] text-[#c94d1c] transition group-hover:bg-[#f26b35] group-hover:text-white"
            aria-label={`View ${tour.title}`}
          >
            <ArrowUpRight size={17} />
          </Link>
        </div>

        {/* Availability */}
        <div className="mt-4 border-t border-[#eee9e1] pt-3 text-[11px] font-semibold text-[#77736c]">
          {tour.availability ?? "Availability on request"}
        </div>
      </div>
    </article>
  );
}
