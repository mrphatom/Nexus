# Buyer Environment Template

Copy the following names into the deployment platform's secure secret manager, or into a local `.env` file that remains untracked. Do **not** place any real credential, sender identity, or workspace webhook in the public repository.

```dotenv
# Resend email
RESEND_API_KEY=
RESEND_FROM_EMAIL=

# Twilio SMS
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=

# Authorized workspace-owned inbound webhook destinations
SLACK_WEBHOOK_URL=
TEAMS_WEBHOOK_URL=

# Server-side Gemini access
GEMINI_API_KEY=
```

Provider delivery is intentionally disabled until the buyer supplies valid configuration, verifies its sender identities, performs controlled non-production tests, and explicitly enables relevant notification rules. See [Provider Configuration Reference](./PROVIDER_CONFIGURATION.md) for activation and safety requirements.
