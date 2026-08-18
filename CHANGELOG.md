# Changelog

## [1.1.0] - 2026-08-18

### Added

- A configurable welcome-video experience for employee onboarding, supporting approved embedded and direct video sources.
- An organization-scoped enterprise workspace for documents, internal acknowledgements, learning, automation setup, operational metrics, and Gemini-assisted drafting.
- Protected document uploads for PDF, DOCX, and text records, with version, checksum, typed-name acknowledgement, timestamp, and audit fingerprint capture.
- Multi-company foundation tables, membership records, learning modules and checks, integration configuration, notification records, and audit events.
- A privacy-preserving PWA manifest, service worker, and offline fallback that does not cache protected application data.

### Security

- Added organization-policy tests, integration destination validation, learning score tests, and a Gemini configuration test.
- Restricted externally configured integration destinations to public HTTPS URLs and rejected obvious local/private network targets.

### Changed

- Extended the administrator workspace with company-scoped enterprise navigation and operational surfaces.
