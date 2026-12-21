import { useEffect, type ReactNode } from "react";
import { useLocation } from "wouter";

import { useAuthContext, type AppRole } from "@/contexts/AuthContext";
import { defaultLandingPath } from "@/lib/workspaceAccess";

type ProtectedRouteProps = {
  children: ReactNode;
  requiredStaff?: boolean;
  customerOnly?: boolean;
  allowedRoles?: readonly AppRole[];
  requiredPermission?: string;
};



function LoadingScreen() {
  return (
    <div
      className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#f8f6f2] px-4"
      role="status"
      aria-live="polite"
      aria-label="Restoring your AeroFlyy session"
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


function AccessDenied({ onBack }: { onBack: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#191a18] p-6 text-white">
      <div className="max-w-md text-center">
        <div
          aria-hidden="true"
          className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#f26b35] font-black"
        >
          A
        </div>

        <h1 className="mt-6 font-['Manrope'] text-3xl font-extrabold">
          Workspace access is restricted.
        </h1>

        <p className="mt-4 text-[13px] leading-6 text-white/80">
          Your account does not have the role and permission required
          for this page. If you believe this is incorrect, contact
          your AeroFlyy administrator.
        </p>

        <button
          type="button"
          onClick={onBack}
          className="btn btn-primary mt-7"
        >
          Go to my workspace
        </button>
      </div>
    </main>
  );
}

export default function ProtectedRoute({
  children,
  requiredStaff = false,
  customerOnly = false,
  allowedRoles,
  requiredPermission,
}: ProtectedRouteProps) {
  const { user, loading, isAuthenticated } = useAuthContext();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    let robots = document.head.querySelector<HTMLMetaElement>(
      'meta[name="robots"]',
    );

    const existed = Boolean(robots);
    const previousContent = robots?.content ?? "";

    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }

    robots.content = "noindex,nofollow,noarchive";

    return () => {
      const current = document.head.querySelector<HTMLMetaElement>(
        'meta[name="robots"]',
      );

      if (!current) return;

      if (existed) {
        current.content = previousContent;
      } else {
        current.remove();
      }
    };
  }, []);

  useEffect(() => {
  if (loading || isAuthenticated) return;

  const requestedPath = location || "/";

  const isStaffRoute =
    requestedPath === "/admin" ||
    requestedPath.startsWith("/admin/");

  const currentPath = `${requestedPath}${
    window.location.search || ""
  }`;

  const query = new URLSearchParams({
    next: currentPath,
  });

  if (isStaffRoute) {
    query.set("audience", "staff");
  }

  setLocation(`/login?${query.toString()}`);
}, [loading, isAuthenticated, location, setLocation]);

  if (loading || !isAuthenticated || !user) {
    return <LoadingScreen />;
  }

  const roles = user.roles?.length ? user.roles : [user.role];
  const hasStaffRole = roles.some((role) => role !== "customer");
  const hasCustomerRole = roles.includes("customer");

  // A staff identity must not use customer-only account routes.
  const customerAllowed =
    !customerOnly || (!hasStaffRole && hasCustomerRole);

  const roleAllowed =
    !allowedRoles ||
    allowedRoles.some((role) => roles.includes(role));

  const permissionAllowed =
    !requiredPermission ||
    user.permissions?.includes(requiredPermission) === true;

  const staffAllowed = !requiredStaff || hasStaffRole;

  if (
    !customerAllowed ||
    !staffAllowed ||
    !roleAllowed ||
    !permissionAllowed
  ) {
    return (
      <AccessDenied
        onBack={() => setLocation(defaultLandingPath(user))}
      />
    );
  }

  return <>{children}</>;
}