
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";

import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { handleStripeWebhook } from "../stripe";

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Do not disclose the Express implementation.
  app.disable("x-powered-by");

  // CORS configuration for production and local frontend domains.
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)
);

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS"
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type, trpc-accept"
    );
    res.setHeader("Vary", "Origin");
  }

  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) {
      return res.sendStatus(403);
    }

    return res.sendStatus(204);
  }

  next();
});

  // Baseline HTTP security headers.
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader(
      "Referrer-Policy",
      "strict-origin-when-cross-origin"
    );
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(self)"
    );

    if (process.env.NODE_ENV === "production") {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }

    next();
  });

  // Liveness endpoint. Does not expose credentials or infrastructure details.
  app.get("/healthz", (_req, res) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

  // Stripe requires the raw request body for signature verification.
  // This route must remain before express.json().
  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json" }),
    async (req, res) => {
      try {
        const result = await handleStripeWebhook(
          req.body as Buffer,
          req.headers["stripe-signature"] as string | undefined
        );

        return res.json(result);
      } catch (error) {
        console.error(
          "[Stripe Webhook] Rejected event:",
          error instanceof Error ? error.message : "Unknown error"
        );

        return res.status(400).json({
          error: "Webhook verification or processing failed",
        });
      }
    }
  );

  // Existing request parsers.
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Preserve existing application routes.
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // Existing tRPC API.
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // Render-only backend root response.
if (process.env.RENDER === "true") {
  app.get("/", (_req, res) => {
    res.status(200).json({
      service: "AeroFly Tours API",
      status: "running",
      health: "/healthz",
      api: "/api/trpc",
    });
  });
}

  // Existing Vite development server / production static serving.
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Managed hosting platforms assign their own port.
  const port = Number.parseInt(process.env.PORT || "3000", 10);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      "PORT must be a valid TCP port between 1 and 65535"
    );
  }

  server.listen(port, "0.0.0.0", () => {
    console.log(`[AeroFlyy] Server listening on port http://localhost:${port}`);
  });

  // Graceful shutdown for deployments and container restarts.
  let shuttingDown = false;

  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;

    console.log(`[AeroFlyy] ${signal} received; closing HTTP server`);

    server.close((error) => {
      if (error) {
        console.error("[AeroFlyy] Shutdown error:", error);
        process.exitCode = 1;
      }
    });

    const forceExit = setTimeout(() => {
      console.error("[AeroFlyy] Forced shutdown after 10 seconds");
      process.exit(1);
    }, 10_000);

    forceExit.unref();
  };

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}

startServer().catch((error) => {
  console.error("[AeroFlyy] Server startup failed:", error);
  process.exitCode = 1;
});
