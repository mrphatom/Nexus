# Provider Configuration Reference

Nexus ships with notification rules and integration records disabled. A buyer activates a channel only after entering its own credentials through the deployment platform’s secure secret manager. The repository intentionally contains no credential file, private webhook destination, sender identity, or production value. A credential-free copy template is available in [Buyer Environment Template](./ENVIRONMENT_TEMPLATE.md).

## Required Configuration Names

| Channel | Secure variable names | Required format | Activation boundary |
|---|---|---|---|
| Resend Email | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | API key issued by Resend and a verified sender address such as `onboarding@company.example` | Verify the sender domain and send a test to a non-production recipient before enabling an email rule. |
| Twilio SMS | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Twilio account identifier, auth token, and E.164 sender number such as `+15551234567` | Confirm recipient-consent requirements and perform a controlled test before enabling an SMS rule. |
| Slack | `SLACK_WEBHOOK_URL` | Inbound webhook URL created in the target Slack workspace | The webhook must be created by an authorized workspace administrator and bound to an approved channel. |
| Microsoft Teams | `TEAMS_WEBHOOK_URL` | Incoming webhook or workflow URL created in the target Teams environment | The destination must be created by an authorized Teams administrator and bound to an approved channel. |
| Gemini | `GEMINI_API_KEY` | Server-side Gemini API key | Keep the key server-only. Nexus Assist uses it only for reviewable company-scoped drafts and summaries. |

## Buyer Setup Flow

First, add the values through the hosting platform’s secrets interface. Next, restart or redeploy the service so server-side configuration is refreshed. Then configure the channel in the Nexus administrative workspace, run a controlled non-production delivery, review the recorded status, and enable the relevant rule only after the result is accepted.

## Safety Constraints

Nexus will not activate Email, SMS, Slack, or Teams rules merely because a URL or configuration record exists. A production implementation must keep provider credentials server-side, validate externally supplied destinations, record delivery outcomes, and provide an administrator-controlled enablement step. Do not paste a credential, sender identity, or live webhook into a public repository issue, commit, or source file.
