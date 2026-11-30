import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from "@shared/const";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  httpBatchLink,
  TRPCClientError,
} from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import "leaflet/dist/leaflet.css";

import App from "./App";
import { supabase } from "./lib/supabase";
import "./index.css";

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (
  error: unknown
) => {
  if (
    !(error instanceof TRPCClientError)
  ) {
    return;
  }

  if (
    typeof window === "undefined"
  ) {
    return;
  }

  const isUnauthorized =
    error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) {
    return;
  }

  if (
    window.location.pathname !== "/login"
  ) {
    const next =
      encodeURIComponent(
        window.location.pathname +
          window.location.search
      );

    window.location.assign(
      `/login?next=${next}`
    );
  }
};

queryClient
  .getQueryCache()
  .subscribe((event) => {
    if (
      event.type === "updated" &&
      event.action.type === "error"
    ) {
      const error =
        event.query.state.error;

      redirectToLoginIfUnauthorized(
        error
      );

      console.error("[API Query Error]", {
  name:
    error instanceof Error
      ? error.name
      : "UnknownError",
});
    }
  });

queryClient
  .getMutationCache()
  .subscribe((event) => {
    if (
      event.type === "updated" &&
      event.action.type === "error"
    ) {
      const error =
        event.mutation.state.error;

      redirectToLoginIfUnauthorized(
        error
      );
console.error("[API Mutation Error]", {
  name:
    error instanceof Error
      ? error.name
      : "UnknownError",
});
    }
  });

const apiBaseUrls = JSON.parse(
  import.meta.env.VITE_API_BASE_URLS || "{}"
) as Record<string, string>;

const hostname = window.location.hostname
  .toLowerCase()
  .replace(/^www\./, "");

const apiBaseUrl =
  apiBaseUrls[hostname] ||
  (import.meta.env.DEV
    ? "http://localhost:3000"
    : "");

if (!apiBaseUrl) {
  throw new Error(
    `No API base URL configured for ${window.location.hostname}`
  );
}

const normalizedApiBaseUrl = apiBaseUrl.replace(/\/+$/, "");

const trpcClient =
  trpc.createClient({
    links: [
      httpBatchLink({
        url: `${normalizedApiBaseUrl}/api/trpc`,

        transformer: superjson,

        async headers() {
          try {
            const {
              data,
              error,
            } =
              await supabase.auth.getSession();

            if (
              error ||
              !data.session?.access_token
            ) {
              return {};
            }

            return {
              Authorization: `Bearer ${data.session.access_token}`,
            };
          } catch {
            return {};
          }
        },

        fetch(input, init) {
          return globalThis.fetch(
            input,
            {
              ...(init ?? {}),
              credentials: "include",
            }
          );
        },
      }),
    ],
  });

createRoot(
  document.getElementById("root")!
).render(
  <trpc.Provider
    client={trpcClient}
    queryClient={queryClient}
  >
    <QueryClientProvider
      client={queryClient}
    >
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);