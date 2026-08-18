# Nexus Enterprise Expansion Specification

## Status

**Proposed for approval.** This specification translates the approved feature request into deliverable, testable slices. It preserves the existing onboarding portal while adding company isolation, internal document acknowledgements, automation foundations, analytics, learning, mobile support, and administrative AI assistance.

## Objective

Nexus will become a transferable, multi-company onboarding application. Each company will operate in a separate workspace with independently managed people, branding, onboarding content, documents, notification settings, learning modules, and reporting. Administrators will have configuration authority only within their assigned company. New hires will access only their own onboarding work, assigned documents, learning activities, and acknowledgements.

## Approved Product Decisions

| Area | Approved decision |
|---|---|
| Document signature | An internal typed-name acknowledgement, timestamp, session audit reference, document version, and content checksum. It is an acknowledgement workflow, **not** a legally binding e-signature service. |
| Notifications | Email, SMS, Slack, and Teams are represented through a unified delivery model. Live delivery remains disabled until the relevant provider credentials or webhook endpoints are securely configured. |
| AI assistance | Gemini runs server-side only for company-scoped administrative drafting, policy summarization, and onboarding-risk assistance. It does not perform destructive actions, send messages, or access another company’s records. |
| Repository | The final `Nexus` repository will be public, contain no secrets, and be created and pushed only after the implementation and release review are complete. |
| Tenant isolation | Companies, users, documents, analytics, integrations, and AI inputs are isolated. No cross-company query is permitted outside an explicitly privileged platform-owner workflow. |

## Scope and Success Criteria

| Capability | Success criteria |
|---|---|
| Multi-company workspaces | Every protected read and mutation resolves the acting user’s company membership and filters resource access by that company. Tests prove cross-company access is denied. |
| Documents and acknowledgements | Administrators create document requirements referencing private file storage. New hires view the assigned document and submit a typed-name acknowledgement. The resulting audit record captures the assigned version, acknowledgement time, session-derived audit reference, and immutable document checksum. |
| Notification foundation | Administrators configure reminder policies and delivery channels. The system records queued, sent, skipped, and failed attempts without exposing credentials. Provider adapters are disabled by default until configured. |
| Integrations | A company-scoped outbound webhook model supports Zapier, Slack, Teams, and HRIS relay endpoints through validated HTTPS destinations. Direct HRIS synchronization is not activated until a vendor credential and integration contract are supplied. |
| Gemini assistance | Administrators can request structured onboarding drafts, policy summaries, and risk summaries from approved company data. Input size, output schema, tenant scope, and request rate are controlled server-side. |
| Analytics and reporting | Company administrators view completion, section, document, learning, and timing metrics scoped to their company. Reports export only the fields permitted for that company. |
| Learning modules | Administrators create modules with resource links, video URLs, and knowledge checks. New hires complete modules and receive progress credit only after satisfying the configured requirements. |
| Mobile/PWA | The web application supplies a responsive installable shell, manifest, icons, and cache-safe offline fallback for static application surfaces. Protected data remains online-only unless explicitly and safely cached. |
| Transferability | The repository includes a README, environment template, architecture decisions, security notes, setup instructions, migrations, tests, and a release changelog. |

## Architecture

The application remains a React, TypeScript, Express, tRPC, Drizzle, and MySQL/TiDB full-stack project. Tenant security is enforced at server boundaries rather than through interface visibility. Each multi-company resource is associated with an `organizationId`; protected procedures resolve the actor’s organization membership before reading or changing a resource.

Documents are stored through the project’s S3-backed storage layer. The database stores only document metadata and storage references. An acknowledgement references a specific document version and captures the user’s typed name, the server timestamp, a salted audit fingerprint derived from the request session context, and a checksum of the accepted document. This provides a durable internal audit trail without claiming legal enforceability.

The notification system separates business events, reminder rules, provider configuration, and delivery attempts. Scheduled reminder processing will use the platform-supported heartbeat mechanism after deployment, not in-process timers. The first delivery pass will preserve channel adapters and delivery state safely; live Email, SMS, Slack, and Teams sending requires each provider’s credential or inbound webhook endpoint.

Gemini is called only from authenticated server procedures. Prompts include only the requesting company’s allowed content, exclude credentials and other-company data, require structured JSON responses, and never cause automatic sending, deletion, role changes, or data exports.

## Commands

| Command | Purpose |
|---|---|
| `pnpm check` | Type-check the full application. |
| `pnpm test` | Run the Vitest suite. |
| `pnpm drizzle-kit generate` | Generate reviewed schema migrations. |
| `pnpm build` | Produce the production application build. |
| `pnpm audit --prod` | Review production dependency advisories before release. |

## Boundaries

| Always | Ask before | Never |
|---|---|---|
| Validate input at every server boundary; enforce company-scoped authorization; use storage references rather than file bytes in the database; test new business logic; keep AI output as untrusted data. | Add a vendor credential, activate a live notification channel, create or push the public repository, change hosting, or publish a deployment. | Commit credentials, create a legally binding signature claim, expose cross-company data, let AI send messages or alter records without an administrator action, or create schedules before a deployed callback exists. |

## Open Operational Inputs

The requested all-channel notification capability requires provider configuration. Until the user provides provider credentials or webhook endpoints, the system will include secure company-scoped configuration records and testable disabled adapters rather than attempting live delivery. The first supported credential choices will be documented in the repository rather than guessed.

## Approval Gate

Implementation begins after approval of this specification. Any change to the tenant isolation model, document acknowledgement semantics, live notification providers, or AI action boundaries requires an update to this document before code changes.
