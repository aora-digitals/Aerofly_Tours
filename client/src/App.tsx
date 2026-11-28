import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy,useEffect } from "react";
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
                  <Router />
                  <FloatingTravelConcierge />
                  
              </TooltipProvider>
            </CurrencyProvider>
          </LanguageProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
