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

  appointment_submitted_customer: {
    from: "desk@aeroflyytours.com",
    fromName: "AeroFlyy Tours Desk",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_cancelled_customer: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_reminder_customer: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_missed_customer: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_submitted_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_cancelled_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_reminder_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

  appointment_missed_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

    // Callback requests
  callback_submitted_customer: {
    from: "desk@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_cancelled_customer: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_reminder_customer: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_missed_customer: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_submitted_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_cancelled_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_reminder_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },

  callback_missed_staff: {
    from: "notification@aeroflyytours.com",
    fromName: "AeroFlyy Tours Notifications",
    replyTo: "desk@aeroflyytours.com",
  },
};

export function getEmailRouting(
  templateKey: string,
): EmailRouting {
  // Exact template-key match
  const exactMatch = EMAIL_ROUTING[templateKey];

  if (exactMatch) {
    return exactMatch;
  }

  // Marketing campaign template keys are generated dynamically.
  if (
    templateKey === "marketing_campaign" ||
    templateKey.startsWith("marketing_")
  ) {
    return EMAIL_ROUTING.marketing_campaign;
  }

  return DEFAULT_ROUTING;
}