# HelpDesk Pro — Business Case

> Read by the reviewer plugin. Keep this document current as the spec evolves.

## Elevator pitch

A B2B SaaS support-ticketing & SLA-management platform — think a stripped-down Zendesk / Jira Service Management for a SaaS company that sells to other businesses. The SaaS company's customers file tickets when something breaks; the SaaS company's support agents triage, work, and close those tickets under SLA commitments; admins tune the policy and watch the dashboard. Resolved tickets get republished as a knowledge-base article so future customers self-serve.

The differentiator isn't visual polish — it's system discipline: **append-only audit, integer-minute SLA arithmetic, role-separated access, immutable policy versions, and a state machine you can't trick into illegal transitions.**

## 1. Problem

Growing B2B SaaS companies hit a wall when support requests exceed what spreadsheets, shared inboxes, or generic chat tools can manage. They need:

- A consistent **ticket lifecycle** with auditable state transitions so nothing falls through the cracks
- **Per-team routing** so the right specialists see the right tickets (Billing vs Technical vs Account)
- **SLA timers** that make response/resolution commitments measurable and enforceable
- **Escalation** when SLAs are about to be missed, so urgent work gets eyes before customer trust degrades
- **A knowledge base** that converts resolved tickets into self-serve answers, reducing inbound volume over time

Without this discipline, support quality is invisible until customers churn. HelpDesk Pro replaces ad-hoc tracking with a defensible audit trail and explicit SLA governance.

## 2. Target Users

Three human personas plus four system actors. The system actors run inside the app — they're not human users but they show up in the audit trail and rubric.

| Persona | What they do | Sees |
|---|---|---|
| **Customer** | Files tickets, replies to their own, searches KB before filing | Only their own tickets |
| **Agent** | Owns a team queue, claims/reassigns tickets, replies publicly + writes internal notes, transitions state, publishes KB articles | Their team's queue + unassigned tickets in queue |
| **Admin** | Configures SLA policies, manages teams/agents, views dashboard | Everything across the org |

| System actor | Responsibility |
|---|---|
| **Routing Engine** | Places new tickets in the correct team queue based on category |
| **SLA Engine** | Tracks response + resolution timers per active policy version |
| **Escalation Handler** | On breach, flags tickets `ESCALATED` and reassigns to a higher-tier queue |
| **Knowledge Base** | Holds articles published from resolved tickets; agent/admin-scoped CRUD |

## 3. Success Metrics

Measurable outcomes the platform exists to drive:

| Metric | Target signal |
|---|---|
| **SLA attainment %** | Tickets resolved within their priority's resolution-SLA / total tickets resolved |
| **First-response time** | Median minutes between ticket creation and first agent reply (gated by response SLA) |
| **Escalation rate** | Tickets ever flagged `ESCALATED` / total tickets created — high rates indicate undersized queues or bad routing |
| **KB deflection rate** | KB searches that ended without a ticket file / KB searches initiated — measures self-serve effectiveness |
| **Queue depth p95** | 95th-percentile unclaimed ticket age per team — operational health indicator |
| **Audit completeness** | 100% of state transitions / assignments / SLA events have an immutable trail row (NFR-02 — a binary check, but rubric-relevant) |

The capstone doesn't need to wire these into a real BI tool — the dashboard endpoint can return seed-data computations. The point is that the data model makes them computable without lossy joins.

## 4. Domain Rules

The rules of the service-desk domain that the platform enforces. Each links to the acceptance criterion / non-functional requirement it satisfies.

### Core entities and mutability

| Entity | Mutability | Linked rule |
|---|---|---|
| `Ticket` | Mutable while not `CLOSED`; **frozen once `CLOSED`** | AC-04, NFR-08 |
| `TicketHistory` | **Append-only** | NFR-02 |
| `Comment` / `Reply` | **Append-only**, with `visibility = public \| internal` flag | AC-07, NFR-02 |
| `Assignment` | **Append-only** | AC-03, NFR-02 |
| `SlaEvent` | **Append-only** (`response_start`, `response_met`, `response_breach`, `resolution_breach`) | AC-06, NFR-02 |
| `SlaPolicy` | Versioned; **published versions immutable** | AC-10, NFR-05 |
| `Team` / `Agent` / `Customer` | Mutable (admin-managed) | NFR-04 |
| `KbArticle` | Mutable, CRUD restricted to `AGENT` and `ADMIN` | AC-09 |

### Lifecycle (state machine)

```
OPEN ──claim──> IN_PROGRESS ──ask-customer──> PENDING_CUSTOMER
                       │                            │
                       │                            └── customer-reply ──> OPEN
                       │
                       └── resolve ──> RESOLVED ──customer-confirm──> CLOSED
```

Invalid transitions (e.g. `CLOSED → IN_PROGRESS`, `RESOLVED → OPEN` without customer reply) raise `InvalidTicketStateException` — enforced both at the service layer and by ArchUnit tests (AC-04, NFR-08).

### Cross-cutting rules

- **NFR-01 — SLA arithmetic uses integer minutes only.** No floats, no doubles, no `BigDecimal`. The `.claude/hooks/sla-precision-check.sh` hook blocks any violation at write time.
- **NFR-02 — Ticket history, comments, assignments, SLA events are append-only.** Enforced by `.claude/hooks/ticket-immutability-check.sh` plus ArchUnit tests.
- **NFR-03 — PII redacted in logs.** Emails, phone numbers, names are masked before structured-log emission.
- **NFR-04 — Auth boundary enforced at the controller layer.** Customer/agent/admin roles are separated; a customer can never read another customer's tickets. Enforced by `.claude/hooks/role-boundary-check.sh` plus controller-layer tests.
- **NFR-05 — DB migrations and SLA-policy migrations are append-only.** Forbids `UPDATE` / `DELETE` on audit and policy tables.
- **NFR-06 — Structured JSON logs with request correlation IDs.**
- **NFR-07 — `/actuator/health` returns 200 within 1 second of successful startup.**
- **NFR-08 — Architecture rules enforced as tests.** Closed tickets cannot be mutated; one customer cannot access another's tickets; routing cannot be bypassed.

### Routing rules (AC-02 baseline)

Categories → team queues, evaluated top-to-bottom, first match wins, fall through to triage:

| Category | Target queue |
|---|---|
| `billing` | `BILLING_QUEUE` |
| `technical` | `TECHNICAL_QUEUE` |
| `account` | `ACCOUNT_QUEUE` |
| (anything else) | `TRIAGE_QUEUE` |

Admins can configure additional rules but the three above are baseline (PDF AC-02: "at least 3 teams: Billing, Technical, Account").

### SLA policy (AC-05, AC-10 baseline)

| Priority | Response (min) | Resolution (min) |
|---|---|---|
| `URGENT` | 15 | 240 |
| `HIGH` | 60 | 480 |
| `MEDIUM` | 240 | 1 440 |
| `LOW` | 1 440 | 5 760 |

Admins publish a new policy version; existing tickets keep the policy version active at their creation (so SLA disputes are settleable against a frozen contract).

## 5. Value Proposition

**Who:** Mid-stage B2B SaaS companies that have outgrown spreadsheets / shared inboxes but don't want to commit to Zendesk-scale licensing or a multi-month vendor procurement.

**What it replaces:**
- Shared support inboxes with no SLA tracking
- Spreadsheet-based queue management
- Vendor tools that don't expose enough auditing for compliance reviews

**What it makes possible:**
- **Defensible audit trail** — every state change, comment, assignment, and SLA event has an immutable, attributed row. Useful for compliance reviews, SLA dispute resolution, and post-incident analysis.
- **Explicit SLA contracts** — published policy versions are frozen at the moment they're applied to a ticket. Customers can't be retroactively held to a tightened SLA, and the company can't claim a looser one than was published.
- **Self-serve deflection** — KB articles published directly from resolved tickets create a virtuous loop: the more support solves, the more future support is deflected to self-serve.
- **Operational visibility** — queue depth, escalation rate, and SLA attainment are first-class metrics, not afterthoughts.

**What this capstone is *not* trying to be:**
- Real email/IMAP intake — web form only
- Real-time chat or WebSocket conversations — async tickets only
- Multi-channel intake — single channel
- ML routing or sentiment analysis — rules-based routing only
- Real SSO / OAuth identity providers — stubbed auth
- Production deployment / multi-region / secret management — local dev + Docker compose

These are explicit non-goals (PDF §6.3) so the team time can compound on the audit/SLA/state-machine discipline that the rubric actually grades.

## 6. User stories (numbered for spec cross-reference)

### Customer (US-C)
- **US-C1** — As a customer, I can file a ticket so I can get help. *(AC-01)*
- **US-C2** — As a customer, I can only see my own tickets so my data is private. *(NFR-04, NFR-08)*
- **US-C3** — As a customer, I can reply on my open ticket so I can give more info. *(AC-08)*
- **US-C4** — As a customer, I can search the KB before filing so I can self-serve. *(§6.1)*
- **US-C5** — As a customer, I get notifications on ticket updates (stub). *(§6.1)*

### Agent (US-A)
- **US-A1** — As an agent, I see a queue filtered by priority/status/SLA so I pick the right work. *(§6.2)*
- **US-A2** — As an agent, I can claim a ticket so it's locked to me. *(AC-03, AC-04)*
- **US-A3** — As an agent, I can reassign a ticket so I can offload. *(AC-03)*
- **US-A4** — As an agent, I can add internal notes so I can collaborate without leaking. *(AC-07)*
- **US-A5** — As an agent, I can reply publicly so the customer is informed. *(AC-07)*
- **US-A6** — As an agent, I can transition state through the lifecycle so work moves. *(AC-04)*
- **US-A7** — As an agent, I can publish a resolved ticket as a KB article so future customers self-serve. *(AC-09)*
- **US-A8** — As an agent, I see SLA timers and breach warnings so I prioritize. *(AC-05, AC-06)*

### Admin (US-AD)
- **US-AD1** — As an admin, I can configure SLA policies per priority so commitments reflect reality. *(AC-10)*
- **US-AD2** — As an admin, I can manage teams and agents so org changes propagate. *(§6.2)*
- **US-AD3** — As an admin, I see an SLA-attainment dashboard so I report up. *(§6.2)*
- **US-AD4** — As an admin, I see all tickets across the org for audit. *(NFR-04)*

### System (US-S) — non-user-facing but rubric-visible
- **US-S1** — Routing places new tickets in the correct queue. *(AC-02)*
- **US-S2** — SLA timers run automatically per priority + active policy version. *(AC-05)*
- **US-S3** — Breaches auto-escalate and reroute. *(AC-06)*
- **US-S4** — All audit records are append-only. *(NFR-02)*
- **US-S5** — Logs redact PII. *(NFR-03)*
- **US-S6** — Health endpoint returns 200 within 1 s. *(NFR-07)*

## 7. Golden-path flow (end-to-end)

```
Customer opens app
  └─ Searches KB ── finds answer ──> done (deflected)
  └─ No match
       └─ Files ticket {title, desc, category, priority}
              ├─ Ticket created, state = OPEN, auto-ID                          (AC-01)
              ├─ Routing Engine → BILLING_QUEUE / TECHNICAL / ACCOUNT           (AC-02)
              └─ Response-SLA + Resolution-SLA timers start                    (AC-05)

Agent opens their team queue
  ├─ Picks highest-priority unclaimed ticket
  ├─ Claims it → state = IN_PROGRESS, assignment-row appended                  (AC-03, AC-04)
  ├─ Investigates
  │    ├─ Writes internal note (not visible to customer)                       (AC-07)
  │    └─ Replies publicly asking clarification → state = PENDING_CUSTOMER    (AC-07, AC-04)
  └─ Customer replies → state flips back to OPEN                              (AC-08)

Agent re-engages
  ├─ Solves, writes public reply, → state = RESOLVED                          (AC-04)
  │   └─ Resolution SLA timer stops
  └─ Customer confirms → state = CLOSED  (CLOSED tickets immutable)           (AC-04, NFR-08)

Agent publishes resolution as a KB article {title, body, tags}                (AC-09)
```

### Edge flow — SLA breach → escalation
```
HIGH-priority ticket sits OPEN for >60 min (response SLA per active policy)
  └─ SLA Engine detects breach
       ├─ Ticket flagged ESCALATED                                              (AC-06)
       ├─ Reassigned to higher-tier queue
       └─ SlaEvent("response_breach") appended
```

### Edge flow — Admin tunes SLA policy
```
Admin opens Admin Console → SLA Policies
  ├─ Edits HIGH priority: response_minutes 60 → 30
  └─ Publishes → new immutable policy_version=N+1                              (AC-10)
       └─ New tickets use v(N+1); in-flight tickets keep the version active at their creation
```

### Edge flow — Invalid state transition (the system blocks)
```
Agent (or buggy code) tries: CLOSED → IN_PROGRESS
  └─ State machine raises InvalidTicketStateException                          (AC-04)
       └─ ArchUnit test asserts no code path can reach this transition        (NFR-08)
```
