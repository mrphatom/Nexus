export type NotificationChannel = "email" | "sms" | "slack" | "teams";

export type DeliveryResult = {
  status: "skipped";
  reason: string;
};

const requiredConfiguration: Record<NotificationChannel, string[]> = {
  email: ["RESEND_API_KEY", "RESEND_FROM_EMAIL"],
  sms: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM_NUMBER"],
  slack: ["SLACK_WEBHOOK_URL"],
  teams: ["TEAMS_WEBHOOK_URL"],
};

export function getRequiredConfiguration(channel: NotificationChannel) {
  return requiredConfiguration[channel];
}

export async function deliverWhenConfigured(channel: NotificationChannel): Promise<DeliveryResult> {
  return { status: "skipped", reason: `Delivery is disabled until ${getRequiredConfiguration(channel).join(", ")} is configured securely.` };
}
