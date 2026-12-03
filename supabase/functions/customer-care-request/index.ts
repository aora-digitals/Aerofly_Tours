
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  getEmailRouting,
  type EmailRouting,
} from "../_shared/email-routing.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY");
const ADMIN_NOTIFICATION_EMAIL =
  Deno.env.get("ADMIN_NOTIFICATION_EMAIL") ?? "desk@aeroflyytours.com";

const allowedOrigins = new Set([
  "https://www.aeroflyytours.com",
  "https://aeroflyytours.com",
  "http://localhost:5173",
  "http://localhost:3000",
]);

const headersFor = (origin: string | null) => {
  const allowedOrigin =
    origin && allowedOrigins.has(origin)
      ? origin
      : "https://www.aeroflyytours.com";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
};

type RequestBody = {
  type: "callback" | "appointment";
  name: string;
  email?: string;
  phone?: string;

  // Callback fields
  preferredAt?: string;
  reason?: string;

  // Appointment fields
  appointmentAt?: string;
  durationMinutes?: number;
  mode?: string;
  purpose?: string;

  // Optional tour context from the existing form
  tourId?: number | string;
  tourTitle?: string;
  tourSlug?: string;
  preferredTravelStartDate?: string;
  preferredTravelEndDate?: string;
  budgetPerPerson?: number;
};

const json = (data: unknown, status: number, headers: HeadersInit) =>
  new Response(JSON.stringify(data), { status, headers });

function cleanString(value: unknown, maxLength = 2000): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function makeReference(prefix: "CB" | "AP"): string {
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase();
  return `${prefix}-${Date.now()}-${suffix}`;
}

function validFutureDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) return null;
  return date.toISOString();
}

function buildTourContext(body: RequestBody): string {
  const details: string[] = [];

  if (body.tourTitle) details.push(`Tour: ${body.tourTitle}`);
  if (body.tourSlug) details.push(`Tour URL slug: ${body.tourSlug}`);
  if (body.tourId !== undefined) details.push(`Tour ID: ${body.tourId}`);
  if (body.preferredTravelStartDate) {
    details.push(`Preferred travel start: ${body.preferredTravelStartDate}`);
  }
  if (body.preferredTravelEndDate) {
    details.push(`Preferred travel end: ${body.preferredTravelEndDate}`);
  }
  if (typeof body.budgetPerPerson === "number") {
    details.push(`Budget per person: INR ${body.budgetPerPerson}`);
  }

  return details.join("\n");
}

async function sendBrevoEmail(args: {
  to: string;
  subject: string;
  html: string;
  routing: EmailRouting;
}): Promise<void> {
  if (!BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is not configured");
  }

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": BREVO_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: args.routing.fromName,
          email: args.routing.from,
        },
        to: [{ email: args.to }],
        replyTo: {
          email: args.routing.replyTo,
        },
        subject: args.subject,
        htmlContent: args.html,
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();

    console.error(
      "Brevo send failed:",
      response.status,
      errorText,
    );

    throw new Error(`Email provider returned ${response.status}`);
  }
}

serve(async (request) => {
  const origin = request.headers.get("origin");
  const corsHeaders = headersFor(origin);

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, corsHeaders);
  }

  if (origin && !allowedOrigins.has(origin)) {
    return json({ error: "Origin not allowed" }, 403, corsHeaders);
  }

  try {
    const body = (await request.json()) as RequestBody;

    if (body.type !== "callback" && body.type !== "appointment") {
      return json({ error: "Invalid request type" }, 400, corsHeaders);
    }

    const name = cleanString(body.name, 150);
    const email = cleanString(body.email, 254)?.toLowerCase() ?? null;
    const phone = cleanString(body.phone, 40);

    if (!name) {
      return json({ error: "Name is required" }, 400, corsHeaders);
    }

    if (!email && !phone) {
      return json(
        { error: "Please provide an email address or phone number" },
        400,
        corsHeaders,
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Enter a valid email address" }, 400, corsHeaders);
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Guest requests are supported. If a bearer token is supplied,
    // verify it before associating the request with a customer account.
    let authUserId: string | null = null;
    let legacyUserId: number | null = null;

    const authorization = request.headers.get("Authorization");
    if (authorization?.startsWith("Bearer ")) {
      const token = authorization.slice("Bearer ".length).trim();

      const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

      const { data, error } = await authClient.auth.getUser(token);

      if (error || !data.user) {
        return json({ error: "Your session is invalid. Please sign in again." }, 401, corsHeaders);
      }

      authUserId = data.user.id;

      // The existing application maps Supabase Auth users to public.users
      // through openId = "supabase:<auth-user-id>".
      const { data: legacyUser, error: legacyUserError } = await admin
        .from("users")
        .select("id")
        .eq("openId", `supabase:${authUserId}`)
        .maybeSingle();

      if (legacyUserError) {
        console.error("Could not resolve application user:", legacyUserError.message);
        return json({ error: "Could not resolve your customer profile" }, 500, corsHeaders);
      }

      if (legacyUser?.id !== undefined && legacyUser?.id !== null) {
        legacyUserId = Number(legacyUser.id);
      }
    }

    const tourContext = buildTourContext(body);
    const reference = makeReference(body.type === "callback" ? "CB" : "AP");

    let table: "callback_requests" | "appointments";
    let insertedRecord: Record<string, unknown>;

    if (body.type === "callback") {
      table = "callback_requests";

      const preferredAt = body.preferredAt
        ? validFutureDate(body.preferredAt)
        : null;

      if (body.preferredAt && !preferredAt) {
        return json({ error: "Preferred callback time must be in the future" }, 400, corsHeaders);
      }

      const reasonParts = [
        cleanString(body.reason, 3000),
        tourContext,
      ].filter(Boolean);

      insertedRecord = {
        reference,
        userId: legacyUserId,
        customer_auth_id: authUserId,
        name,
        email,
        phone,
        preferredAt,
        reason: reasonParts.join("\n\n") || null,
      };
    } else {
      table = "appointments";

      const appointmentAt = validFutureDate(body.appointmentAt);
      if (!appointmentAt) {
        return json({ error: "Appointment time must be in the future" }, 400, corsHeaders);
      }

      const durationMinutes = Number(body.durationMinutes ?? 30);
      if (
        !Number.isInteger(durationMinutes) ||
        durationMinutes < 15 ||
        durationMinutes > 240
      ) {
        return json({ error: "Appointment duration must be between 15 and 240 minutes" }, 400, corsHeaders);
      }

      const purposeParts = [
        cleanString(body.purpose, 3000),
        tourContext,
      ].filter(Boolean);

      insertedRecord = {
        reference,
        userId: legacyUserId,
        customer_auth_id: authUserId,
        name,
        email,
        phone,
        appointmentAt,
        durationMinutes,
        mode: cleanString(body.mode, 40) ?? "phone",
        purpose: purposeParts.join("\n\n") || null,
      };
    }

    const { error: insertError } = await admin
      .from(table)
      .insert(insertedRecord);

    if (insertError) {
      console.error("Customer-care request insert failed:", insertError.message);
      return json({ error: "Unable to submit your request. Please try again." }, 500, corsHeaders);
    }

    // Database insertion is authoritative. Email failures must not make
    // the customer submit the form again and create duplicate requests.
    const emailResults: PromiseSettledResult<void>[] = [];

    const dateValue =
      body.type === "callback" ? body.preferredAt : body.appointmentAt;

    const detailText = body.type === "callback"
      ? cleanString(body.reason, 3000) ?? "A customer has requested a callback."
      : cleanString(body.purpose, 3000) ?? "A customer has requested an appointment.";

    const adminHtml = `
      <h2>New ${body.type === "callback" ? "Callback" : "Appointment"} Request</h2>
      <p><strong>Reference:</strong> ${escapeHtml(reference)}</p>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email ?? "Not provided")}</p>
      <p><strong>Phone:</strong> ${escapeHtml(phone ?? "Not provided")}</p>
      <p><strong>Preferred time:</strong> ${escapeHtml(dateValue ?? "Not specified")}</p>
      <p><strong>Details:</strong><br/>${escapeHtml(detailText).replaceAll("\n", "<br/>")}</p>
      ${tourContext ? `<p><strong>Tour details:</strong><br/>${escapeHtml(tourContext).replaceAll("\n", "<br/>")}</p>` : ""}
      <p>Please review this request in the AeroFly Tours admin dashboard.</p>
    `;

    const emailResults: PromiseSettledResult<void>[] = [];

const isAppointment = body.type === "appointment";

// Resolve routing from the existing shared configuration.
const adminTemplateKey = isAppointment
  ? "appointment_submitted_staff"
  : "callback_submitted_staff";

const customerTemplateKey = isAppointment
  ? "appointment_submitted_customer"
  : "callback_submitted_customer";

const adminRouting = getEmailRouting(adminTemplateKey);
const customerRouting = getEmailRouting(customerTemplateKey);

const dateValue = isAppointment
  ? body.appointmentAt
  : body.preferredAt;

const detailText = isAppointment
  ? cleanString(body.purpose, 3000) ?? "A customer has requested an appointment."
  : cleanString(body.reason, 3000) ?? "A customer has requested a callback.";

const adminHtml = `
  <h2>New ${isAppointment ? "Appointment" : "Callback"} Request</h2>
  <p><strong>Reference:</strong> ${escapeHtml(reference)}</p>
  <p><strong>Name:</strong> ${escapeHtml(name)}</p>
  <p><strong>Email:</strong> ${escapeHtml(email ?? "Not provided")}</p>
  <p><strong>Phone:</strong> ${escapeHtml(phone ?? "Not provided")}</p>
  <p><strong>Preferred time:</strong> ${escapeHtml(dateValue ?? "Not specified")}</p>
  <p><strong>Details:</strong><br/>
    ${escapeHtml(detailText).replaceAll("\n", "<br/>")}
  </p>
  ${
    tourContext
      ? `<p><strong>Tour details:</strong><br/>
          ${escapeHtml(tourContext).replaceAll("\n", "<br/>")}
        </p>`
      : ""
  }
  <p>Please review this request in the AeroFly Tours admin dashboard.</p>
`;

// Admin/staff notification
emailResults.push(
  sendBrevoEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `New ${body.type} request — ${reference}`,
    html: adminHtml,
    routing: adminRouting,
  }),
);

// Customer acknowledgement
if (email) {
  const customerHtml = `
    <h2>We have received your request</h2>
    <p>Hello ${escapeHtml(name)},</p>
    <p>
      Thank you for contacting AeroFly Tours.
      Your ${body.type} request has been received.
    </p>
    <p><strong>Your reference:</strong> ${escapeHtml(reference)}</p>
    <p>Our team will contact you shortly.</p>
    <p>Regards,<br/>AeroFly Tours Team</p>
  `;

  emailResults.push(
    sendBrevoEmail({
      to: email,
      subject: `We received your ${body.type} request — ${reference}`,
      html: customerHtml,
      routing: customerRouting,
    }),
  );
}

const settled = await Promise.allSettled(emailResults);

const emailWarnings = settled
  .map((result, index) => ({ result, index }))
  .filter(({ result }) => result.status === "rejected")
  .map(({ index }) =>
    index === 0
      ? "admin_notification"
      : "customer_acknowledgement"
  );

if (emailWarnings.length > 0) {
  console.error(
    "Request saved, but some emails failed:",
    emailWarnings,
  );
}
    

    const settled = await Promise.allSettled(emailResults);
    const emailWarnings = settled
      .map((result, index) => ({ result, index }))
      .filter(({ result }) => result.status === "rejected")
      .map(({ index }) => index === 0 ? "admin_notification" : "customer_acknowledgement");

    if (emailWarnings.length) {
      console.error("Request saved, but some emails failed:", emailWarnings);
    }

    return json(
      {
        success: true,
        reference,
        emailWarnings,
      },
      200,
      corsHeaders,
    );
  } catch (error) {
    console.error(
      "customer-care-request error:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return json(
      { error: "An unexpected error occurred while submitting your request." },
      500,
      corsHeaders,
    );
  }
});
