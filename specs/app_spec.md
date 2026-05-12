# HelpDesk Pro — Root Application Spec

> **Spec-Is-Truth.** When this spec and the code disagree, this spec wins. Update the spec deliberately, then regenerate the code.

## Feature specs

- `specs/ticket_intake_spec.md`
- `specs/routing_spec.md`
- `specs/sla_engine_spec.md`
- `specs/escalation_spec.md`
- `specs/knowledge_base_spec.md`
- `specs/admin_console_spec.md`

(Each feature spec carries its own Acceptance Criteria; this root spec is the master index.)

## Acceptance Criteria

Every AC below **must** have ≥1 test that references its `AC-NN` identifier.

| ID | Criterion |
|---|---|
| AC-01 | Customer can create a ticket with title, description, category, and priority; ticket enters `OPEN` state with an auto-generated ID. |
| AC-02 | Routing rules assign each new ticket to the correct team queue based on category (≥3 teams: Billing, Technical, Account). |
| AC-03 | Agent can claim or reassign a ticket; assignment history is captured immutably with actor and timestamp. |
| AC-04 | Ticket lifecycle states `OPEN → IN_PROGRESS → PENDING_CUSTOMER → RESOLVED → CLOSED` are enforced; invalid transitions raise `InvalidTicketStateException`. |
| AC-05 | Response-SLA timer starts on ticket creation; resolution-SLA timer continues until the ticket reaches `RESOLVED`. |
| AC-06 | SLA breach (response or resolution) flags the ticket as `ESCALATED` and routes it to a higher-tier queue. |
| AC-07 | Agent can add an internal note (not visible to customer) and a public reply (visible to customer); both are append-only. |
| AC-08 | Customer can reply on a ticket; ticket state moves from `PENDING_CUSTOMER` back to `OPEN`. |
| AC-09 | Agent can publish a resolved ticket as a Knowledge Base article (title, body, tags); KB CRUD is restricted to `AGENT` and `ADMIN`. |
| AC-10 | Admin can configure SLA policies per priority (`response_minutes`, `resolution_minutes`) without code changes; published policy versions are immutable. |

## Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | SLA timer arithmetic uses fixed-point or integer minutes — never floating-point. |
| NFR-02 | Ticket history, comments, assignments, and SLA events are append-only. |
| NFR-03 | PII in ticket bodies (emails, phone numbers, names) is redacted in logs. |
| NFR-04 | Authentication boundary enforced at the controller layer; customer / agent / admin roles separated. |
| NFR-05 | Database migrations and SLA-policy migrations are append-only. |
| NFR-06 | Structured JSON logs with request correlation IDs. |
| NFR-07 | Health endpoint returns 200 within 1 second of a successful startup. |
| NFR-08 | Architecture rules enforced as tests — closed tickets cannot be mutated; one customer cannot access another customer's tickets; routing cannot be bypassed. |

## Out of scope

Real email/IMAP intake · real-time chat · multi-channel intake · ML routing or sentiment · real SSO/OAuth · production deployment · multi-region · secret management.
