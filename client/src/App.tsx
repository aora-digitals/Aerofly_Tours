import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy,useEffect ,Suspense} from "react";
import { Route, Switch } from "wouter";

import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/auth/ProtectedRoute";

import { AuthProvider } from "./contexts/AuthContext";
import { CurrencyProvider } from "./contexts/CurrencyContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import AdminBookingsWorkspace from "./components/admin/AdminBookingsWorkspace";
import AdminWorkQueue from "./pages/AdminWorkQueue";

// Public pages
const Home = lazy(() => import("./pages/Home"));
const Tours = lazy(() => import("./pages/Tours"));
const TourDetails = lazy(() => import("./pages/TourDetails"));
const Destinations = lazy(() => import("./pages/Destinations"));
const DestinationDetail = lazy(
  () => import("./pages/DestinationDetail"),
);
const Services = lazy(() => import("./pages/Services"));
const PlanMyTrip = lazy(() => import("./pages/PlanMyTrip"));
const Login = lazy(() => import("./pages/Login"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogDetail = lazy(() => import("./pages/BlogDetail"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Customer pages
const CustomerDashboard = lazy(
  () => import("./pages/CustomerDashboard"),
);
const CustomerAccount = lazy(
  () => import("./pages/CustomerAccount"),
);
const PaymentStatus = lazy(
  () => import("./pages/PaymentStatus"),
);
const CustomerOffers = lazy(
  () => import("./pages/CustomerOffers"),
);
const TravelAssistance = lazy(
  () => import("./pages/TravelAssistance"),
);
const CustomerSupport = lazy(
  () => import("./pages/CustomerSupport"),
);
const CustomerPreferences = lazy(
  () => import("./pages/CustomerPreferences"),
);
const NotificationCenter = lazy(
  () => import("./pages/NotificationCenter"),
);

// Admin pages
const AdminDashboard = lazy(
  () => import("./pages/AdminDashboard"),
);
const AdminCRM = lazy(() => import("./pages/AdminCRM"));
const AdminBookingOffer = lazy(
  () => import("./pages/AdminBookingOffer"),
);
const AdminTravelSupport = lazy(
  () => import("./pages/AdminTravelSupport"),
);
const AdminERP = lazy(() => import("./pages/AdminERP"));
const AdminERPAdministration = lazy(
  () => import("./pages/AdminERPAdministration"),
);
const AdminLocalizationSettings = lazy(
  () => import("./pages/AdminLocalizationSettings"),
);
const MarketingCampaigns = lazy(
  () => import("./pages/MarketingCampaigns"),
);
const KnowledgeBaseManager = lazy(
  () => import("./components/admin/KnowledgeBaseManager"),
);
const RecommendationAnalytics = lazy(
  () => import("./pages/RecommendationAnalytics"),
);
const AdminMapLocations = lazy(
  () => import("./pages/AdminMapLocations"),
);
const TourCatalogue = lazy(
  () => import("./components/admin/TourCatalogueWorkspace"),
);
const AdminReportsAnalytics = lazy(
  () => import("./pages/AdminReportsAnalytics"),
);
const AdminFinanceWorkspace = lazy(
  () => import("./components/admin/AdminFinanceWorkspace"),
);
const AdminSupportWorkspace = lazy(
  () => import("./components/admin/AdminSupportWorkspace"),
);
const AdminCouponWorkspace = lazy(
  () => import("./components/admin/AdminCouponWorkspace"),
);

// Shared site component
const FloatingTravelConcierge = lazy(
  () => import("./components/site/FloatingTravelConcierge"),
);

function SkipToMainContent() {
  return (
    <a className="skip-link" href="#main-content">
      Skip to main content
    </a>
  );
}

function AppLoadingScreen() {
   return (
    <div
      className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#f8f6f2] px-4"
      role="status"
      aria-live="polite"
      aria-label="Restoring your AeroFly session"
    >
      {/* Background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#f26b35]/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#f26b35]/[0.08] blur-3xl"
      />

      {/* Loading card */}
      <div className="relative w-full max-w-xl rounded-[36px] border border-[#eee4d9] bg-[#fffdf9] px-8 py-12 text-center shadow-[0_24px_70px_rgba(80,60,40,0.09)] sm:px-14 sm:py-16">
        {/* Animated airplane */}
        <div
          aria-hidden="true"
          className="relative mx-auto mb-9 flex h-28 w-28 items-center justify-center"
        >
          <div className="absolute inset-0 animate-ping rounded-full border-2 border-[#f26b35]/20 [animation-duration:2.5s] motion-reduce:animate-none" />

          <div className="absolute inset-2 animate-[spin_12s_linear_infinite] rounded-full border-2 border-dashed border-[#f26b35]/40 motion-reduce:animate-none" />

          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-[#fff0e7] text-[#f26b35] shadow-md">
            <svg
              viewBox="0 0 24 24"
              className="h-11 w-11 animate-[bounce_2s_ease-in-out_infinite] motion-reduce:animate-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.5 16.5 21 12 2.5 7.5l3 4.5-3 4.5Z" />
              <path d="M5.5 12H21" />
            </svg>
          </div>
        </div>

        <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#c94d1c] sm:text-sm">
          AeroFlyy Tours
        </p>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#292724] sm:text-4xl">
          Welcome aboard!
        </h1>

        <p className="mx-auto mt-4 max-w-sm text-base leading-7 text-[#77736c] sm:text-lg sm:leading-8">
          Restoring your AeroFlyy session…
          <br />
          Just a moment while we prepare your journey.
        </p>

        {/* Animated loading bar */}
        <div
          className="mx-auto mt-9 h-2 w-full max-w-[280px] overflow-hidden rounded-full bg-[#f0e8df]"
          role="progressbar"
          aria-label="Session restoration in progress"
          aria-valuetext="Loading"
        >
          <div className="h-full w-2/5 animate-[loading-slide_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#f7a16f] to-[#f26b35] motion-reduce:animate-none" />
        </div>
      </div>

      <style>{`
        @keyframes loading-slide {
          0% { transform: translateX(-110%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(280%); }
        }
      `}</style>
    </div>
  );
}

function Router() {
  useEffect(() => {
    const main = document.getElementById("main-content");

    if (main && !main.hasAttribute("tabindex")) {
      main.setAttribute("tabindex", "-1");
    }
  }, []);

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Home} />

      <Route path="/tours" component={Tours} />
      <Route path="/international" component={Tours} />
      <Route path="/tours/:slug" component={TourDetails} />

      <Route path="/destinations" component={Destinations} />
      <Route
        path="/destinations/:slug"
        component={DestinationDetail}
      />

      <Route path="/services" component={Services} />
      <Route path="/services/:slug" component={Services} />

      <Route path="/plan-my-trip" component={PlanMyTrip} />

      <Route path="/login" component={Login} />

      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />

      <Route path="/search" component={SearchPage} />

      <Route path="/blog/:slug" component={BlogDetail} />
      <Route path="/blog" component={Blog} />

      <Route path="/404" component={NotFound} />

      {/* Customer routes */}
      {/* <Route path="/dashboard/notifications">
        <ProtectedRoute customerOnly>
          <NotificationCenter />
        </ProtectedRoute>
      </Route> */}

      <Route path="/dashboard/travel-assistance">
        <ProtectedRoute customerOnly>
          <TravelAssistance />
        </ProtectedRoute>
      </Route>

      <Route path="/dashboard/support">
        <ProtectedRoute customerOnly>
          <CustomerSupport />
        </ProtectedRoute>
      </Route>

      {/* <Route path="/dashboard/preferences">
        <ProtectedRoute customerOnly>
          <CustomerPreferences />
        </ProtectedRoute>
      </Route> */}

      <Route path="/dashboard/offers">
        <ProtectedRoute customerOnly>
          <CustomerOffers />
        </ProtectedRoute>
      </Route>

      <Route path="/dashboard">
        <ProtectedRoute customerOnly>
          <CustomerDashboard />
        </ProtectedRoute>
      </Route>

      <Route path="/dashboard/:section">
        <ProtectedRoute customerOnly>
          <CustomerAccount />
        </ProtectedRoute>
      </Route>

      <Route path="/payment-status">
        <ProtectedRoute customerOnly>
          <PaymentStatus />
        </ProtectedRoute>
      </Route>

      {/* Admin routes */}
      <Route path="/admin/work">
  <ProtectedRoute
    requiredStaff
    requiredPermission="work.read"
  >
    <AdminWorkQueue />
  </ProtectedRoute>
</Route>

      <Route path="/admin/erp/administration">
        <ProtectedRoute requiredStaff>
          <AdminERPAdministration />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/erp">
        <ProtectedRoute 
        requiredStaff
        requiredPermission="roles.read">
          <AdminERP />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/localization">
        <ProtectedRoute requiredStaff>
          <AdminLocalizationSettings />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/map-locations">
        <ProtectedRoute requiredStaff>
          <AdminMapLocations />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/recommendation-analytics">
        <ProtectedRoute
          requiredStaff
          requiredPermission="reports.read"
        >
          <RecommendationAnalytics />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/notifications">
  <ProtectedRoute
    requiredStaff
    requiredPermission="admin.dashboard.read"
  >
    <NotificationCenter />
  </ProtectedRoute>
</Route>

      <Route path="/admin/travel-support">
        <ProtectedRoute requiredStaff>
          <AdminTravelSupport />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/marketing/campaigns">
  <ProtectedRoute
    requiredStaff
    requiredPermission="marketing.read"
  >
    <MarketingCampaigns />
  </ProtectedRoute>
</Route>

<Route path="/admin/reports">
  <ProtectedRoute
    requiredStaff
    requiredPermission="reports.read"
  >
    <AdminReportsAnalytics />
  </ProtectedRoute>
</Route>

      <Route path="/admin/knowledge-base">
  <ProtectedRoute
    requiredStaff
    requiredPermission="knowledge.read"
  >
    <KnowledgeBaseManager />
  </ProtectedRoute>
</Route>

      <Route path="/admin/crm">
  <ProtectedRoute
    requiredStaff
    requiredPermission="enquiries.read"
  >
    <AdminCRM />
  </ProtectedRoute>
</Route>

     <Route path="/admin/booking-offers/new">
  <ProtectedRoute
    requiredStaff
    requiredPermission="bookings.manage"
  >
    <AdminBookingOffer />
  </ProtectedRoute>
</Route>

      <Route path="/admin/booking-history">
        <ProtectedRoute requiredStaff>
          <AdminBookingsWorkspace />
        </ProtectedRoute>
      </Route>

      <Route path="/admin/catalogue">
  <ProtectedRoute
    requiredStaff
    requiredPermission="tours.read"
  >
    <TourCatalogue />
  </ProtectedRoute>
</Route>

<Route path="/admin/finance">
  <ProtectedRoute requiredStaff requiredPermission="finance.read">
    <AdminFinanceWorkspace />
  </ProtectedRoute>
</Route>

<Route path="/admin/support">
  <ProtectedRoute requiredStaff requiredPermission="support.read">
    <AdminSupportWorkspace />
  </ProtectedRoute>
</Route>

<Route path="/admin/coupons">
  <ProtectedRoute requiredStaff requiredPermission="coupons.read">
    <AdminCouponWorkspace />
  </ProtectedRoute>
</Route>

      <Route path="/admin">
        <ProtectedRoute requiredStaff>
          <AdminDashboard />
        </ProtectedRoute>
      </Route>

      {/* Fallback */}
      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <AuthProvider>
          <LanguageProvider>
            <CurrencyProvider>
              <TooltipProvider>
                <SkipToMainContent />

                <Toaster />

                 <Suspense fallback={<AppLoadingScreen />}>
                  <Router />
                  <FloatingTravelConcierge />
                </Suspense>
                  
              </TooltipProvider>
            </CurrencyProvider>
          </LanguageProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
