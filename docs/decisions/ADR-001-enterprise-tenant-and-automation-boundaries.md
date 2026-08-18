# ADR-001: Enforce Organization-Scoped Data and Constrained Automation

## Status

Proposed.

## Date

2026-08-18

## Context

Nexus is expanding from a single-company onboarding portal into a multi-company system with documents, internal acknowledgements, notifications, integrations, analytics, learning modules, and Gemini-assisted administration. The expansion adds sensitive employee information, external delivery paths, and AI processing risks. A global administrator role alone cannot safely separate companies or preserve document audit context.

## Decision

Nexus will introduce an organization and membership model. Every company-owned record will carry an organization identifier, and all protected server procedures will authorize the actor’s membership before accessing the record. Internal document acknowledgements will capture typed name, acknowledgement timestamp, document version/checksum, and a server-derived audit reference; the product will not describe these records as legally binding e-signatures.

Notifications will use provider-neutral delivery records. Scheduled reminder processing will be platform-managed after deployment, while channel-specific providers remain disabled until credential setup. Gemini will be server-side, organization-scoped, rate-limited, and restricted to structured drafting, summarization, and risk analysis. It will not automatically transmit external notifications or mutate onboarding records.

## Alternatives Considered

| Alternative | Reason not selected |
|---|---|
| Global administrator role with frontend-only company filtering | It permits confused-deputy and insecure direct-object-reference failures because API access would not enforce resource ownership. |
| A legally binding in-app signature claim | Legal enforceability depends on jurisdiction, identity assurance, consent, and service controls outside the requested internal acknowledgement scope. |
| Direct provider-specific notification logic in onboarding routes | It entangles business rules with credentials and delivery mechanics, making all-channel expansion hard to test and maintain. |
| AI agents with direct action permissions | It creates excessive agency and cross-tenant risk; suggestions must remain reviewable administrator inputs. |

## Consequences

The data model and protected procedures grow in complexity, but tenant isolation, auditability, and provider extensibility become first-class properties. Each new company-owned resource must participate in organization-scoped authorization tests. The public repository can document integration setup without exposing any provider credential or claiming unsupported legal guarantees.
