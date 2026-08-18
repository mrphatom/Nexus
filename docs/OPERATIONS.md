# Nexus Operations Guide

## Provider Activation

Nexus stores notification and integration configuration without storing provider credentials in the repository. Configure each credential through the application’s secure secret-management interface. Do not commit provider tokens, webhook secrets, SMS credentials, or Gemini keys.

| Capability | Required operational input | Default state |
|---|---|---|
| Gemini administrative assistance | `GEMINI_API_KEY` server secret | Available only to organization administrators. |
| Email reminders | An approved transactional-email provider credential | Disabled. |
| SMS reminders | An approved SMS provider credential | Disabled. |
| Slack and Teams | Approved inbound webhook or OAuth credentials | Disabled. |
| Zapier and HRIS relays | Approved public HTTPS destination and vendor agreement | Disabled. |

## Scheduled Work

The reminder model is designed for a platform-managed scheduled callback. Do not use in-process timers. After publishing the application and adding a provider credential, create the schedule through the project’s supported heartbeat mechanism, validate delivery in a non-production workspace, and enable individual company rules only after review.

## Document Retention

Document bytes live in S3 storage, while the database stores only document metadata, version, checksum, acknowledgement, and audit references. Avoid editing a document in place after acknowledgements begin; upload a new version instead so acknowledgement evidence remains correctly associated with the accepted content.

## Public Repository Hygiene

Before creating the public repository, run `pnpm check`, `pnpm test`, `pnpm build`, and `pnpm audit --prod`. Review the staged diff for credential-like values. Never include environment files, browser session material, storage URLs that expose private data, or production user data in the repository.

## Dependency Audit Status

The current production dependency audit reports unresolved upstream advisories after removal of the unused Streamdown dependency. Before a buyer publishes a production deployment, they should review the lockfile with their own security policy, update affected upstream packages through tested changes, and repeat the production audit. Nexus is distributed with this status documented rather than concealing a non-zero audit result.
