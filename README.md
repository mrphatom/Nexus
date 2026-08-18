# Nexus

Nexus is a company-scoped employee onboarding platform built for configurable onboarding journeys, policy acknowledgements, learning milestones, administrative automation, and operational visibility.

## Capabilities

Nexus provides role-separated onboarding for new hires and administrators. Administrators configure onboarding content, welcome media, documents, learning modules, notification rules, integration destinations, and analytics. New hires receive only their assigned onboarding tasks, documents, acknowledgements, and learning work.

The enterprise workspace adds organization-scoped document registration with internal typed-name acknowledgements, timestamps, document versions and checksums, plus a server-derived audit fingerprint. These acknowledgements are internal records and are not presented as legally binding electronic signatures.

## Architecture

| Layer | Technology | Responsibility |
|---|---|---|
| Client | React 19, Tailwind CSS, tRPC React Query | Responsive onboarding and administrative workspaces. |
| Server | Express 4, tRPC 11 | Authentication boundary, role checks, organization-scoped procedures, document upload route. |
| Database | MySQL/TiDB, Drizzle ORM | Users, organizations, memberships, onboarding data, acknowledgements, learning, automation, and audit records. |
| File storage | Built-in S3 storage helpers | Stores document bytes; the database keeps only metadata and storage references. |
| AI | Google Gemini server API | Company-scoped administrative drafting and summaries; generated text never sends messages or changes records automatically. |

## Quick Start

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

Apply database migrations through the project management workflow, then open the application. The platform assigns authenticated users to a company workspace on first use. Administrative users become workspace owners; new-hire users are members.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the local development server. |
| `pnpm check` | Type-check the TypeScript application. |
| `pnpm test` | Run the Vitest suite. |
| `pnpm drizzle-kit generate` | Generate a migration after editing `drizzle/schema.ts`. |
| `pnpm build` | Build the production application. |
| `pnpm audit --prod` | Review production dependency advisories. |

## Workspace Security

Organization membership is resolved server-side and used to scope enterprise documents, acknowledgements, learning modules, automation rules, integration drafts, analytics, and Gemini requests. Interface visibility is not the authorization boundary: privileged enterprise procedures validate organization administrator membership before processing mutations.

Document uploads accept only PDF, DOCX, and text content through a protected server route. Uploaded file bytes are stored in S3; the application records a SHA-256 checksum and version so each acknowledgement is bound to the specific accepted content.

## AI Assistance

Nexus Assist uses a server-side Gemini API key. It sends only the active organization name and an administrator-provided request. It does not receive credentials, other-company data, or autonomous action permissions. Review its output before copying it into onboarding content.

## Notifications and Integrations

Nexus models Email, SMS, Slack, Teams, Zapier, BambooHR, Workday, and Rippling configuration. New rules and integrations are deliberately stored as **disabled** until the corresponding provider credentials or approved HTTPS destination are configured. This prevents accidental external delivery during setup.

Scheduled reminder dispatch requires a deployed application callback and provider credentials. Configure those operational dependencies before enabling any live delivery rule.

Buyers can find the exact secure variable names and activation sequence in [`docs/PROVIDER_CONFIGURATION.md`](docs/PROVIDER_CONFIGURATION.md). The repository intentionally uses documentation rather than an environment template file so no credential-like configuration is accidentally published.

## PWA and Offline Behavior

The application includes a manifest and a service worker that provides an offline fallback for static navigation only. Protected onboarding, document, and API data are never cached for offline access.

## Documentation

The enterprise scope, success criteria, operational boundaries, and design rationale are recorded in [`docs/ENTERPRISE_EXPANSION_SPEC.md`](docs/ENTERPRISE_EXPANSION_SPEC.md) and [`docs/decisions/ADR-001-enterprise-tenant-and-automation-boundaries.md`](docs/decisions/ADR-001-enterprise-tenant-and-automation-boundaries.md).

## Release Notes

See [`CHANGELOG.md`](CHANGELOG.md) for user-facing release notes.
