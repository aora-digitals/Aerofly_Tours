export type EmailRouting = {
  from: string;
  fromName: string;
  replyTo: string;
};

const DEFAULT_ROUTING: EmailRouting = {
  from: "notification@aeroflyytours.com",
  fromName: "AeroFlyy Tours",
  replyTo: "support@aeroflyytours.com",
};

const EMAIL_ROUTING: Record<string, EmailRouting> = {
  // Authentication
  auth_verification: {
    from: "auth@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "support@aeroflyytours.com",
  },

  welcome_email: {
    from: "welcome@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "support@aeroflyytours.com",
  },

  // Enquiries
  enquiry_customer_acknowledgement: {
    from: "sales@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "sales@aeroflyytours.com",
  },

  enquiry_staff_notification: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "sales@aeroflyytours.com",
  },

  // Payments
  payment_confirmation: {
    from: "billing@aeroflyytours.com",
    fromName: "AeroFlyy Tours Billing",
    replyTo: "finance@aeroflyytours.com",
  },

  // Bookings
  booking_confirmation: {
    from: "booking@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "operations@aeroflyytours.com",
  },

  // Marketing
  marketing_campaign: {
    from: "offers@aeroflyytours.com",
    fromName: "AeroFlyy Tours Offers",
    replyTo: "marketing@aeroflyytours.com",
  },

  // Support
  support_response: {
    from: "support@aeroflyytours.com",
    fromName: "AeroFlyy Tours Support",
    replyTo: "support@aeroflyytours.com",
  },
};

export function getEmailRouting(
  templateKey: string,
): EmailRouting {
  return EMAIL_ROUTING[templateKey] ?? DEFAULT_ROUTING;
}