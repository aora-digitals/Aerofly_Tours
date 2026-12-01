
import {
  createClient,
  type SupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.57.0";

import { getEmailRouting } from "../_shared/email-routing.ts";

// ============================================================
// CONFIGURATION
// ============================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const DISPATCH_SECRET =
  Deno.env.get("NOTIFICATION_DISPATCH_SECRET") ?? "";
const APP_ORIGIN = (Deno.env.get("APP_ORIGIN") ?? "").replace(/\/$/, "");

const MAX_BATCH = 30;
const MAX_REQUEST_BYTES = 4 * 1024;

// Default Brevo template IDs.
const DEFAULT_BREVO_TEMPLATE_MAP: Record<string, number> = {
  enquiry_customer_acknowledgement: 2,
  enquiry_staff_notification: 3,
};


const routing = getEmailRouting(delivery.template_key);


// Optional overrides through Supabase secrets.
function loadBrevoTemplateMap(): Record<string, number> {
  const raw = Deno.env.get("BREVO_TEMPLATE_MAP_JSON");

  if (!raw) {
    return DEFAULT_BREVO_TEMPLATE_MAP;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return DEFAULT_BREVO_TEMPLATE_MAP;
    }

    const validEntries = Object.entries(parsed).filter(
      ([, value]) =>
        typeof value === "number" &&
        Number.isInteger(value) &&
        value > 0,
    );

    return {
      ...DEFAULT_BREVO_TEMPLATE_MAP,
      ...Object.fromEntries(validEntries),
    };
  } catch {
    console.error("Invalid BREVO_TEMPLATE_MAP_JSON configuration.");
    return DEFAULT_BREVO_TEMPLATE_MAP;
  }
}

const BREVO_TEMPLATE_MAP = loadBrevoTemplateMap();

const ALLOWED_ORIGINS = (
  Deno.env.get("DISPATCH_ALLOWED_ORIGINS") ?? APP_ORIGIN
)
  .split(",")
  .map((value) => value.trim().replace(/\/$/, ""))
  .filter(Boolean);

// ============================================================
// TYPES
// ============================================================

type Delivery = {
  id: string;
  notification_id: string;
  recipient_user_id: string;
  channel: "email" | "sms" | "whatsapp";
  template_key: string;
  attempts: number;
  max_attempts: number;
};

type NotificationRow = {
  id: string;
  event_type: string;
  title: string;
  body: string;
  action_path: string | null;
  entity_type: string | null;
  entity_id: string | null;
};

type TemplateRow = {
  subject_template: string | null;
  html_template: string | null;
  text_template: string;
};

type DeliveryConfig = {
  recipient_email: string | null;
  template_params: Record<string, unknown> | null;
};

type DeliveryResult = {
  ok: boolean;
  retryable: boolean;
  providerMessageId?: string;
  code?: string;
  safeMessage?: string;
};

const db: SupabaseClient = createClient(
  SUPABASE_URL,
  SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

// ============================================================
// HELPERS
// ============================================================

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function replaceTokens(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(
    /\{\{([a-z_]+)\}\}/gi,
    (_match, key: string) => values[key] ?? "",
  );
}

function safeActionUrl(path: string | null): string {
  if (
    !APP_ORIGIN ||
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    /^(javascript|data|https?):/i.test(path)
  ) {
    return APP_ORIGIN || "";
  }

  return `${APP_ORIGIN}${path}`;
}

function toStringParams(
  value: unknown,
): Record<string, string> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      item === null || item === undefined
        ? ""
        : String(item),
    ]),
  );
}

async function fetchJson(
  url: string,
  init: RequestInit,
): Promise<{
  response: Response;
  json: Record<string, unknown>;
}> {
  const response = await fetch(url, init);

  let json: Record<string, unknown> = {};

  try {
    const parsed: unknown = await response.json();

    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
    ) {
      json = parsed as Record<string, unknown>;
    }
  } catch {
    // Providers may return non-JSON responses.
  }

  return { response, json };
}

// ============================================================
// BREVO EMAIL
// ============================================================


async function sendEmail(
  to: string,
  subject: string,
  html: string,
  textBody: string,
  idempotencyKey: string,
  brevoTemplateId?: number,
  templateParams?: Record<string, string>,
  fromEmail?: string,
  replyToEmail?: string,
  senderName?: string,
): Promise<DeliveryResult> {
  const apiKey = Deno.env.get("BREVO_API_KEY");

  const from = fromEmail ||
  Deno.env.get("NOTIFICATION_FROM_EMAIL");

const fromName =
  senderName ||
  Deno.env.get("NOTIFICATION_FROM_NAME") ||
  "AeroFly Tours";

const replyTo = replyToEmail ||
  Deno.env.get("NOTIFICATION_REPLY_TO");

  // ----------------------------------------------------------
  // Validate configuration
  // ----------------------------------------------------------

  if (!apiKey || !from) {
    return {
      ok: false,
      retryable: false,
      code: "EMAIL_PROVIDER_NOT_CONFIGURED",
      safeMessage: "Email provider configuration is missing.",
    };
  }

  // ----------------------------------------------------------
  // Build Brevo payload
  // ----------------------------------------------------------

  const payload: Record<string, unknown> = {
    sender: {
      name: fromName,
      email: from,
    },
    to: [{ email: to }],
    tags: ["aerofly-notification"],
    headers: {
      "X-Mailin-custom": `delivery_id:${idempotencyKey}`,
    },
  };

  // Use Brevo-hosted templates when configured.
  if (brevoTemplateId) {
    payload.templateId = brevoTemplateId;
    payload.params = templateParams ?? {};
  } else {
    // Preserve existing database-template delivery.
    payload.subject = subject;
    payload.htmlContent = html;
    payload.textContent = textBody;
  }

  // Automation-specific reply-to address.
  if (replyTo) {
    payload.replyTo = {
      email: replyTo,
      name: fromName,
    };
  }

  // ----------------------------------------------------------
  // Send through Brevo
  // ----------------------------------------------------------

  try {
    const { response, json } = await fetchJson(
      "https://api.brevo.com/v3/smtp/email",
      {
        method: "POST",
        headers: {
          "api-key": apiKey,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );

    if (response.ok) {
      return {
        ok: true,
        providerMessageId:
          typeof json.messageId === "string"
            ? json.messageId
            : undefined,
      };
    }

    const retryable =
      response.status === 408 ||
      response.status === 425 ||
      response.status === 429 ||
      response.status >= 500;

    return {
      ok: false,
      retryable,
      code: `BREVO_HTTP_${response.status}`,
      safeMessage: "Brevo rejected the email delivery request.",
    };
  } catch {
    return {
      ok: false,
      retryable: true,
      code: "BREVO_NETWORK_ERROR",
      safeMessage: "Unable to reach the email provider.",
    };
  }
}


// ============================================================
// TWILIO SMS
// ============================================================

async function sendSms(
  to: string,
  body: string,
): Promise<DeliveryResult> {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const token = Deno.env.get("TWILIO_AUTH_TOKEN");
  const from = Deno.env.get("TWILIO_SMS_FROM");

  if (!sid || !token || !from) {
    return {
      ok: false,
      retryable: false,
      code: "SMS_PROVIDER_NOT_CONFIGURED",
      safeMessage: "SMS provider configuration is missing.",
    };
  }

  if (!/^\+[1-9]\d{7,14}$/.test(to)) {
    return {
      ok: false,
      retryable: false,
      code: "INVALID_PHONE_FORMAT",
      safeMessage: "Recipient phone is not in E.164 format.",
    };
  }

  const params = new URLSearchParams({
    To: to,
    From: from,
    Body: body,
  });

  const statusCallback = Deno.env.get(
    "TWILIO_STATUS_CALLBACK_URL",
  );

  if (statusCallback) {
    params.set("StatusCallback", statusCallback);
  }

  const auth = btoa(`${sid}:${token}`);

  const { response, json } = await fetchJson(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    },
  );

  if (response.ok) {
    return {
      ok: true,
      providerMessageId:
        typeof json.sid === "string"
          ? json.sid
          : undefined,
    };
  }

  return {
    ok: false,
    retryable:
      response.status === 429 ||
      response.status >= 500,
    code: `TWILIO_HTTP_${response.status}`,
    safeMessage: "SMS provider rejected the delivery.",
  };
}

// ============================================================
// WHATSAPP
// ============================================================

async function sendWhatsApp(
  to: string,
  title: string,
  body: string,
  actionUrl: string,
  isMarketing = false,
  unsubscribeUrl = "",
): Promise<DeliveryResult> {
  const phoneId = Deno.env.get(
    "WHATSAPP_PHONE_NUMBER_ID",
  );

  const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN");

  const templateName = isMarketing
    ? Deno.env.get("WHATSAPP_MARKETING_TEMPLATE_NAME")
    : Deno.env.get("WHATSAPP_TEMPLATE_NAME");

  const language =
    Deno.env.get("WHATSAPP_TEMPLATE_LANGUAGE") ?? "en";

  const graphVersion =
    Deno.env.get("WHATSAPP_GRAPH_API_VERSION") ?? "v23.0";

  if (!phoneId || !token || !templateName) {
    return {
      ok: false,
      retryable: false,
      code: "WHATSAPP_PROVIDER_NOT_CONFIGURED",
      safeMessage:
        "WhatsApp provider or approved template is not configured.",
    };
  }

  if (!/^\+[1-9]\d{7,14}$/.test(to)) {
    return {
      ok: false,
      retryable: false,
      code: "INVALID_PHONE_FORMAT",
      safeMessage: "Recipient phone is not in E.164 format.",
    };
  }

  const messageBody =
    `${body}${isMarketing && unsubscribeUrl
      ? ` Manage preferences: ${unsubscribeUrl}`
      : ""}`;

  const { response, json } = await fetchJson(
    `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(phoneId)}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace("+", ""),
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: title.slice(0, 120),
                },
                {
                  type: "text",
                  text: messageBody.slice(0, 800),
                },
                {
                  type: "text",
                  text: actionUrl.slice(0, 500),
                },
              ],
            },
          ],
        },
      }),
    },
  );

  if (response.ok) {
    const messages = Array.isArray(json.messages)
      ? json.messages as Array<Record<string, unknown>>
      : [];

    return {
      ok: true,
      providerMessageId:
        typeof messages[0]?.id === "string"
          ? messages[0].id
          : undefined,
    };
  }

  return {
    ok: false,
    retryable:
      response.status === 429 ||
      response.status >= 500,
    code: `WHATSAPP_HTTP_${response.status}`,
    safeMessage: "WhatsApp provider rejected the delivery.",
  };
}

// ============================================================
// MARKETING UNSUBSCRIBE
// ============================================================

async function createMarketingUnsubscribeUrl(
  userId: string,
  channel: "email" | "whatsapp",
): Promise<string> {
  const tokenBytes = crypto.getRandomValues(
    new Uint8Array(32),
  );

  const token = btoa(
    String.fromCharCode(...tokenBytes),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );

  const tokenHash = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  const { error } = await db
    .from("marketing_unsubscribe_tokens")
    .insert({
      user_id: userId,
      channel,
      token_hash: tokenHash,
      expires_at: new Date(
        Date.now() + 90 * 24 * 60 * 60 * 1000,
      ).toISOString(),
    });

  if (error) {
    throw new Error("Unable to create unsubscribe token.");
  }

  return `${SUPABASE_URL}/functions/v1/marketing-unsubscribe?token=${token}`;
}

// ============================================================
// DELIVERY PROCESSING
// ============================================================


async function processOne(
  delivery: Delivery,
): Promise<{ status: string; code?: string }> {
  // ----------------------------------------------------------
  // 1. Load notification
  // ----------------------------------------------------------

  const { data: notification, error: notificationError } =
    await db
      .from("notifications")
      .select(
        "id,event_type,title,body,action_path,entity_type,entity_id",
      )
      .eq("id", delivery.notification_id)
      .maybeSingle();

  if (notificationError || !notification) {
    return markFailure(
      delivery,
      "NOTIFICATION_NOT_FOUND",
      "Notification record is unavailable.",
      false,
    );
  }

  const row = notification as NotificationRow;

  // ----------------------------------------------------------
  // 2. Load delivery configuration
  // ----------------------------------------------------------

  const { data: deliveryConfig, error: configError } =
    await db
      .from("notification_deliveries")
      .select("recipient_email,template_params")
      .eq("id", delivery.id)
      .maybeSingle();

  if (configError || !deliveryConfig) {
    return markFailure(
      delivery,
      "DELIVERY_CONFIG_NOT_FOUND",
      "Delivery configuration is unavailable.",
      true,
    );
  }

  const config = deliveryConfig as DeliveryConfig;

  // ----------------------------------------------------------
  // 3. Resolve recipient details
  // ----------------------------------------------------------

  const [{ data: authData }, { data: profileData }] =
    await Promise.all([
      db.auth.admin.getUserById(
        delivery.recipient_user_id,
      ),
      db
        .from("profiles")
        .select("phone")
        .eq("id", delivery.recipient_user_id)
        .maybeSingle(),
    ]);

  const email =
    typeof config.recipient_email === "string" &&
    config.recipient_email.trim()
      ? config.recipient_email.trim()
      : authData?.user?.email ?? null;

  const phone =
    typeof profileData?.phone === "string"
      ? profileData.phone
      : null;

  // ----------------------------------------------------------
  // 4. Resolve Brevo hosted template
  // ----------------------------------------------------------

  const brevoTemplateId =
    delivery.channel === "email"
      ? BREVO_TEMPLATE_MAP[delivery.template_key]
      : undefined;

  let template: TemplateRow | null = null;

  // Brevo hosted templates do not require DB templates.
  // SMS, WhatsApp and other email templates still use DB templates.
  if (!brevoTemplateId) {
    const { data, error } = await db
      .from("notification_templates")
      .select(
        "subject_template,html_template,text_template",
      )
      .eq("template_key", delivery.template_key)
      .eq("channel", delivery.channel)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return markFailure(
        delivery,
        "TEMPLATE_NOT_FOUND",
        "No active template is configured for this channel.",
        false,
      );
    }

    template = data as TemplateRow;
  }

  // ----------------------------------------------------------
  // 5. Prepare common notification values
  // ----------------------------------------------------------

  const actionUrl = safeActionUrl(row.action_path);

  const isMarketing =
    row.event_type === "marketing_campaign";

  let unsubscribeUrl = "";

  if (
    isMarketing &&
    (delivery.channel === "email" ||
      delivery.channel === "whatsapp")
  ) {
    try {
      unsubscribeUrl =
        await createMarketingUnsubscribeUrl(
          delivery.recipient_user_id,
          delivery.channel,
        );
    } catch {
      return markFailure(
        delivery,
        "UNSUBSCRIBE_TOKEN_FAILED",
        "Unable to create a marketing unsubscribe link.",
        true,
      );
    }
  }

  const values: Record<string, string> = {
    title: row.title,
    body: row.body,
    action_url: actionUrl,
    reference: row.entity_id ?? "",
    unsubscribe_url: unsubscribeUrl,
  };

  let result: DeliveryResult;

  // ----------------------------------------------------------
  // 6. EMAIL DELIVERY
  // ----------------------------------------------------------

  if (delivery.channel === "email") {
    if (!email) {
      return markFailure(
        delivery,
        "EMAIL_ADDRESS_MISSING",
        "Recipient has no email address.",
        false,
      );
    }

    // Dynamic parameters stored when the email was queued.
    const suppliedParams = toStringParams(
      config.template_params,
    );

    // Fallback for existing generic Brevo notifications.
    const genericBrevoParams: Record<string, string> = {
      TITLE: row.title,
      BODY: row.body,
      ACTION_URL: actionUrl,
      REFERENCE: row.entity_id ?? "",
      UNSUBSCRIBE_URL: unsubscribeUrl,
    };

    const brevoParams =
      Object.keys(suppliedParams).length > 0
        ? suppliedParams
        : genericBrevoParams;

    // --------------------------------------------------------
    // 6A. Database template content, if applicable
    // --------------------------------------------------------

    const t = template;

    const subject = t
      ? replaceTokens(
          t.subject_template ??
            "AeroFly Tours update",
          values,
        )
          .replace(/[\r\n]+/g, " ")
          .slice(0, 180)
      : "";

    const htmlValues = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        escapeHtml(value),
      ]),
    );

    const html = t
      ? replaceTokens(
          t.html_template ??
            '<h2>{{title}}</h2><p>{{body}}</p><p><a href="{{action_url}}">Open AeroFly</a></p>',
          htmlValues,
        )
      : "";

    const textBody = t
      ? replaceTokens(t.text_template, values)
      : "";

    // --------------------------------------------------------
    // 6B. Automation-specific sender and reply-to routing
    // --------------------------------------------------------

    const EMAIL_ROUTING: Record<
      string,
      { from: string; replyTo: string }
    > = {
      enquiry_customer_acknowledgement: {
        from: "notification@yourdomain.com",
        replyTo: "sales@yourdomain.com",
      },

      enquiry_staff_notification: {
        from: "notification@yourdomain.com",
        replyTo: "sales@yourdomain.com",
      },

      payment_confirmation: {
        from: "notification@yourdomain.com",
        replyTo: "finance@yourdomain.com",
      },

      booking_confirmation: {
        from: "notification@yourdomain.com",
        replyTo: "operations@yourdomain.com",
      },

      marketing_campaign: {
        from: "notification@yourdomain.com",
        replyTo: "marketing@yourdomain.com",
      },

      support_response: {
        from: "support@yourdomain.com",
        replyTo: "support@yourdomain.com",
      },
    };

    const routing =
      EMAIL_ROUTING[delivery.template_key] ?? {
        from:
          Deno.env.get("NOTIFICATION_FROM_EMAIL") ?? "",
        replyTo:
          Deno.env.get("NOTIFICATION_REPLY_TO") ?? "",
      };

    if (!routing.from) {
      return markFailure(
        delivery,
        "EMAIL_SENDER_NOT_CONFIGURED",
        "Email sender is not configured.",
        false,
      );
    }

    // --------------------------------------------------------
    // 6C. Send through Brevo
    // --------------------------------------------------------

    result = await sendEmail(
      email,
      subject,
      html,
      textBody,
      delivery.id,
      brevoTemplateId,
      brevoTemplateId ? brevoParams : undefined,
      routing.from,
      routing.replyTo,
      routing.fromName,
    );

  } else {
    // ----------------------------------------------------------
    // 7. SMS / WHATSAPP DELIVERY
    // ----------------------------------------------------------

    if (!phone) {
      return markFailure(
        delivery,
        "PHONE_NUMBER_MISSING",
        "Recipient has no phone number.",
        false,
      );
    }

    if (!template) {
      return markFailure(
        delivery,
        "TEMPLATE_NOT_FOUND",
        "No active template is configured for this channel.",
        false,
      );
    }

    const textBody = replaceTokens(
      template.text_template,
      values,
    ).slice(0, 1400);

    result =
      delivery.channel === "sms"
        ? await sendSms(phone, textBody)
        : await sendWhatsApp(
            phone,
            row.title,
            row.body,
            actionUrl,
            isMarketing,
            unsubscribeUrl,
          );
  }

  // ----------------------------------------------------------
  // 8. Update successful delivery
  // ----------------------------------------------------------

  if (result.ok) {
    const now = new Date().toISOString();

    const { error } = await db
      .from("notification_deliveries")
      .update({
        status: "sent",
        sent_at: now,
        locked_at: null,
        provider_message_id:
          result.providerMessageId ?? null,
        last_error_code: null,
        last_error_safe: null,
        updated_at: now,
      })
      .eq("id", delivery.id)
      .neq("status", "delivered");

    if (error) {
      console.error(
        "Delivery success state update failed:",
        delivery.id,
      );

      return {
        status: "sent_update_failed",
        code: "DELIVERY_STATE_UPDATE_FAILED",
      };
    }

    return { status: "sent" };
  }

  // ----------------------------------------------------------
  // 9. Handle failed delivery
  // ----------------------------------------------------------

  return markFailure(
    delivery,
    result.code ?? "PROVIDER_ERROR",
    result.safeMessage ?? "Provider delivery failed.",
    result.retryable,
  );
}


// ============================================================
// RETRY / FAILURE HANDLING
// ============================================================

async function markFailure(
  delivery: Delivery,
  code: string,
  safeMessage: string,
  retryable: boolean,
): Promise<{ status: string; code: string }> {
  const now = Date.now();

  const exhausted =
    delivery.attempts >= delivery.max_attempts;

  const retry = retryable && !exhausted;

  const backoffSeconds = Math.min(
    3600,
    30 * (2 ** Math.max(0, delivery.attempts - 1)),
  );

  const values = {
    status: retry
      ? "pending"
      : exhausted || !retryable
        ? "dead"
        : "failed",

    available_at: new Date(
      now + backoffSeconds * 1000,
    ).toISOString(),

    locked_at: null,
    last_error_code: code.slice(0, 80),
    last_error_safe: safeMessage.slice(0, 240),
    updated_at: new Date().toISOString(),
  };

  const { error } = await db
    .from("notification_deliveries")
    .update(values)
    .eq("id", delivery.id);

  if (error) {
    console.error(
      "Failed to update delivery failure state:",
      delivery.id,
    );
  }

  return {
    status: values.status,
    code,
  };
}

// ============================================================
// CONSTANT-TIME SECRET COMPARISON
// ============================================================

function constantTimeEqual(
  a: string,
  b: string,
): boolean {
  let mismatch = a.length ^ b.length;

  const max = Math.max(a.length, b.length);

  for (let i = 0; i < max; i++) {
    mismatch |=
      (a.charCodeAt(i) || 0) ^
      (b.charCodeAt(i) || 0);
  }

  return mismatch === 0;
}

// ============================================================
// MAIN DISPATCHER
// ============================================================

Deno.serve(async (request: Request): Promise<Response> => {
  const requestOrigin = request.headers.get("origin");

  const originAllowed =
    !requestOrigin ||
    ALLOWED_ORIGINS.includes(
      requestOrigin.replace(/\/$/, ""),
    );

  const responseHeaders = new Headers({
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-notification-dispatch-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  });

  if (requestOrigin && originAllowed) {
    responseHeaders.set(
      "Access-Control-Allow-Origin",
      requestOrigin,
    );
  }

  const respond = (
    body: Record<string, unknown>,
    status: number,
  ): Response => {
    return Response.json(body, {
      status,
      headers: responseHeaders,
    });
  };

  // ----------------------------------------------------------
  // CORS
  // ----------------------------------------------------------

  if (request.method === "OPTIONS") {
    if (!originAllowed) {
      return respond(
        { error: "Origin not allowed" },
        403,
      );
    }

    return new Response(null, {
      status: 204,
      headers: responseHeaders,
    });
  }

  if (!originAllowed) {
    return respond(
      { error: "Origin not allowed" },
      403,
    );
  }

  // ----------------------------------------------------------
  // METHOD
  // ----------------------------------------------------------

  if (request.method !== "POST") {
    responseHeaders.set("Allow", "POST, OPTIONS");

    return respond(
      { error: "Method not allowed" },
      405,
    );
  }

  // ----------------------------------------------------------
  // CONFIGURATION VALIDATION
  // ----------------------------------------------------------

  if (
    !SUPABASE_URL ||
    !SERVICE_ROLE_KEY ||
    !DISPATCH_SECRET ||
    !APP_ORIGIN
  ) {
    return respond(
      {
        error: "Notification dispatcher is not configured.",
      },
      503,
    );
  }

  // ----------------------------------------------------------
  // WORKER AUTHENTICATION
  // ----------------------------------------------------------

  const suppliedSecret =
    request.headers.get(
      "x-notification-dispatch-secret",
    ) ?? "";

  if (
    suppliedSecret.length !== DISPATCH_SECRET.length ||
    !constantTimeEqual(
      suppliedSecret,
      DISPATCH_SECRET,
    )
  ) {
    return respond(
      { error: "Unauthorized" },
      401,
    );
  }

  // ----------------------------------------------------------
  // REQUEST BODY SIZE VALIDATION
  // ----------------------------------------------------------

  const contentLength =
    request.headers.get("content-length");

  if (contentLength !== null) {
    const declaredLength = Number(contentLength);

    if (
      !Number.isSafeInteger(declaredLength) ||
      declaredLength < 0
    ) {
      return respond(
        { error: "Invalid Content-Length header" },
        400,
      );
    }

    if (declaredLength > MAX_REQUEST_BYTES) {
      return respond(
        { error: "Request body too large" },
        413,
      );
    }
  }

  // ----------------------------------------------------------
  // BATCH SIZE
  // ----------------------------------------------------------

  let batchSize = 20;

  try {
    const rawBody = await request.text();

    if (
      new TextEncoder().encode(rawBody).byteLength >
      MAX_REQUEST_BYTES
    ) {
      return respond(
        { error: "Request body too large" },
        413,
      );
    }

    if (rawBody.trim().length > 0) {
      let body: unknown;

      try {
        body = JSON.parse(rawBody);
      } catch {
        return respond(
          { error: "Invalid JSON request body" },
          400,
        );
      }

      if (
        body === null ||
        typeof body !== "object" ||
        Array.isArray(body)
      ) {
        return respond(
          {
            error: "Request body must be a JSON object",
          },
          400,
        );
      }

      const requestedBatchSize = (
        body as { batchSize?: unknown }
      ).batchSize;

      if (requestedBatchSize !== undefined) {
        if (
          typeof requestedBatchSize !== "number" ||
          !Number.isInteger(requestedBatchSize)
        ) {
          return respond(
            {
              error: "batchSize must be an integer",
            },
            400,
          );
        }

        batchSize = Math.min(
          MAX_BATCH,
          Math.max(1, requestedBatchSize),
        );
      }
    }
  } catch {
    return respond(
      { error: "Unable to read request body" },
      400,
    );
  }

  // ----------------------------------------------------------
  // CLAIM QUEUED DELIVERIES
  // ----------------------------------------------------------

  let deliveries: Delivery[];

  try {
    const { data, error } = await db.rpc(
      "phase9_claim_notification_deliveries",
      {
        p_batch_size: batchSize,
      },
    );

    if (error) {
      console.error(
        "Notification delivery claim failed:",
        error.message,
      );

      return respond(
        {
          error: "Unable to claim notification deliveries.",
        },
        500,
      );
    }

    deliveries = (data ?? []) as Delivery[];
  } catch {
    return respond(
      {
        error: "Unable to claim notification deliveries.",
      },
      500,
    );
  }

  // ----------------------------------------------------------
  // PROCESS CLAIMED DELIVERIES
  // ----------------------------------------------------------

  const results = await Promise.all(
    deliveries.map(async (delivery) => {
      try {
        const result = await processOne(delivery);

        return {
          id: delivery.id,
          channel: delivery.channel,
          ...result,
        };
      } catch (error) {
        console.error(
          "Unexpected delivery processing error:",
          delivery.id,
          error instanceof Error
            ? error.message
            : "Unknown error",
        );

        return {
          id: delivery.id,
          channel: delivery.channel,
          status: "worker_error",
          code: "UNEXPECTED_DELIVERY_ERROR",
        };
      }
    }),
  );

  // ----------------------------------------------------------
  // RESPONSE
  // ----------------------------------------------------------

  return respond(
    {
      claimed: deliveries.length,
      results,
    },
    200,
  );
});
