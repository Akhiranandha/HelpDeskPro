# Project-Specific Substrate — TODO with details

Concrete plan for the 10 hand-authored substrate files plus the `settings.json` hook wiring. Hits the §7.1 minimums (≥3 agents · ≥2 skills · ≥2 commands · ≥2 hooks) using PDF-named examples wherever the PDF gives one.

Legend: `[ ]` todo · `[/]` partial · `[x]` done

---

## Hooks · `.claude/hooks/` — 3 to author

Claude Code hooks are shell scripts triggered on tool events (`PreToolUse`, `PostToolUse`). They receive a JSON payload on stdin (containing `tool_name`, `tool_input.file_path`, etc.) and signal pass/block via exit code (`0` pass; non-zero blocks the tool with the stderr message). All three below are NFR enforcement at the moment code lands — they pay for themselves in agent-generated code by catching violations before they reach a PR.

### 1. `sla-precision-check.sh` — NFR-01 enforcement

- [ ] Status: TODO
- **Maps to:** NFR-01 ("SLA timer arithmetic uses fixed-point or integer minutes — never floating-point")
- **Trigger:** `PostToolUse` on `Edit|Write` tools
- **Scope:** Activates only when `tool_input.file_path` matches `**/*Sla*.java`, `**/sla/**.java`, or filename contains `sla` (case-insensitive)
- **Behavior:**
  1. Read the JSON payload from stdin.
  2. Extract `tool_input.file_path` and the post-edit content (from `tool_input.new_string` for Edit, or the file's current contents for Write).
  3. Grep the content for `float `, `double `, `Float`, `Double`, `BigDecimal` (any case where a non-integer numeric type is bound to an identifier).
  4. Allow `int`, `long`, `Integer`, `Long`, `Duration`, and integer-minute helpers.
- **Block condition:** Any of the forbidden types appear in the SLA-scoped file → exit 2 with stderr: `SLA precision violation in <path> at line N: '<token>' — NFR-01 requires integer minutes only.`
- **Dependencies:** None. Activates as soon as any SLA-named Java file is written, even before specs exist.

### 2. `ticket-immutability-check.sh` — NFR-02, NFR-08 enforcement

- [ ] Status: TODO
- **Maps to:** NFR-02 ("Ticket history, comments, assignments, SLA events are append-only"); NFR-08 ("closed tickets cannot be mutated")
- **Trigger:** `PostToolUse` on `Edit|Write`
- **Scope:** Activates when `file_path` matches `**/domain/Ticket*.java`, `**/entity/Ticket*.java`, `**/audit/*.java`, `**/history/*.java`, or `**/migration/*append*` SQL files
- **Behavior:**
  1. For Java files: parse for `public` or `protected` setter methods on entities whose name contains `History`, `Audit`, `Assignment`, `Comment`, `SlaEvent`. Setters on append-only entities are forbidden — only constructors / static factories.
  2. For `Ticket.java`: setters are allowed *except* on fields named `createdAt`, `closedAt`, `resolvedAt`, `id`, and *all* fields when current state is `CLOSED` (signaled by `@PreCondition` or a guard in the setter — checker requires either presence of such a guard or absence of the setter entirely).
  3. For migration SQL: forbid `UPDATE` / `DELETE` statements in audit tables (table names ending `_history`, `_audit`, `_events`).
- **Block condition:** Any forbidden mutation pattern found → exit 2 with line number and remediation hint ("use append-only insert / new factory call").
- **Dependencies:** None for the Java patterns. Migration check requires `**/db/migration/` to exist.

### 3. `role-boundary-check.sh` — NFR-04 enforcement

- [ ] Status: TODO
- **Maps to:** NFR-04 ("Authentication boundary enforced at controller layer; customer / agent / admin roles separated")
- **Trigger:** `PostToolUse` on `Edit|Write`
- **Scope:** Activates when `file_path` matches `**/controller/*Controller.java` or `**/web/*Controller.java`
- **Behavior:**
  1. Find every public method annotated with `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping`, `@PatchMapping`, or `@RequestMapping`.
  2. For each, require at least one of: `@PreAuthorize(...)`, `@RolesAllowed(...)`, `@Secured(...)`, or a class-level equivalent.
  3. Heuristic for cross-customer access: if the method signature includes a path variable named `customerId` / `tenantId` / `ownerId`, the `@PreAuthorize` must reference it (e.g. `@PreAuthorize("#customerId == authentication.principal.customerId or hasRole('AGENT')")`).
- **Block condition:** Any endpoint without an auth annotation, or a customer-scoped endpoint without principal-binding → exit 2 with method name and remediation snippet.
- **Dependencies:** Spring Security on the classpath (will be added when backend is scaffolded).

---

## Agents · `.claude/agents/` — 3 to author

Agents are markdown files with YAML frontmatter (`name`, `description`, `tools`, `model`). The body is the agent's system prompt + working instructions. Dispatchable by the orchestrator (or another agent) via the Agent tool. We have one technical agent (state-machine-validator) and two domain agents (ticket-router, sla-monitor) — mix matches PDF §7.1.

### 1. `state-machine-validator-agent.md` — AC-04 / NFR-08 (technical)

- [ ] Status: TODO
- **Maps to:** AC-04 (lifecycle transitions); NFR-08 (closed tickets cannot be mutated; rules enforced as tests)
- **Frontmatter:**
  - `name: state-machine-validator-agent`
  - `description: Validates that ticket lifecycle code enforces the AC-04 state machine — OPEN → IN_PROGRESS → PENDING_CUSTOMER → RESOLVED → CLOSED — and that invalid transitions raise InvalidTicketStateException. Inspects domain code + generates / updates ArchUnit tests.`
  - `tools: Read, Grep, Glob, Write, Edit`
  - `model: sonnet`
- **When dispatched:**
  - After `/claude-harness-engine:implement` lands ticket lifecycle code
  - Before any PR that touches `Ticket`, `TicketStatus`, `TicketService`, or anything in `**/domain/ticket/**`
  - As part of the `state-machine-validator` skill workflow
- **Inputs:**
  - The current domain code path(s) for ticket state transitions
  - `specs/app_spec.md` (AC-04 wording)
  - Current ArchUnit test file (if exists)
- **Outputs:**
  - A PASS/FAIL report listing every illegal transition the code would currently allow
  - If FAIL: a generated/updated ArchUnit + JUnit test file that proves the bug and would pass after the fix
  - Suggested code change as a diff (it does NOT auto-edit production code — the orchestrator dispatches the generator agent for that)
- **Dependencies:** Domain code must exist (post-first-sprint). Until then it returns "no ticket state machine found yet — defer."

### 2. `ticket-router-agent.md` — AC-02 (domain)

- [ ] Status: TODO
- **Maps to:** AC-02 ("Routing rules assign each new ticket to the correct team queue based on category — at least 3 teams: Billing, Technical, Account")
- **Frontmatter:**
  - `name: ticket-router-agent`
  - `description: Given a newly-created ticket and the active routing rule set, decides which team queue it belongs to and writes an immutable assignment-history record. Invokes the routing-rule-evaluator skill.`
  - `tools: Read, Grep, Glob`
  - `model: sonnet` (haiku also OK once the logic settles — this is mostly deterministic)
- **When dispatched:**
  - Called by the orchestrator immediately after `TicketService.create()` lands in the codebase
  - Re-runs whenever routing rules change (admin-console flow)
- **Inputs:** Ticket payload (`{ id, title, description, category, priority, customerId }`), active rule set (`backend/src/main/resources/routing-rules.yaml` or DB-loaded table)
- **Outputs:**
  - Target queue name (e.g. `BILLING_QUEUE`)
  - Reason string for the audit log
  - An append-only `AssignmentHistory` row with actor=`system`, timestamp, and reason
- **Dependencies:** `routing-rule-evaluator` skill must exist; ticket schema must exist.

### 3. `sla-monitor-agent.md` — AC-05, AC-06 (domain)

- [ ] Status: TODO
- **Maps to:** AC-05 (SLA timers); AC-06 (breach → ESCALATED + higher-tier queue)
- **Frontmatter:**
  - `name: sla-monitor-agent`
  - `description: Polls open tickets, computes time-to-breach for response and resolution timers, and on breach flags the ticket as ESCALATED while routing it to a higher-tier queue. Strictly uses integer-minute arithmetic (NFR-01).`
  - `tools: Read, Grep, Glob`
  - `model: sonnet`
- **When dispatched:**
  - On a periodic timer (production: scheduled job; dev: manual `/sla-monitor` command — TBD as a future command)
  - Also invoked by the test-engineer agent to author breach scenarios
- **Inputs:** All tickets in `OPEN` or `IN_PROGRESS` states, the active SLA policy version (via `sla-policy-evaluator` skill)
- **Outputs:**
  - List of tickets approaching breach (within X minutes — configurable)
  - Mutations: for tickets past breach, flip to `ESCALATED`, reassign to higher-tier queue, write `SlaEvent` audit row
- **Dependencies:** `sla-policy-evaluator` skill; ticket + SLA-event schemas.

---

## Skills · `.claude/skills/` — 2 to author

Skills are pure-function utilities encoded as `SKILL.md` files (frontmatter + body). Agents `Skill`-invoke them. Compared to agents, skills have no autonomy — they're a deterministic mapping from inputs to outputs. Best for business rules that need to be referenced from multiple agents *and* tested directly.

### 1. `.claude/skills/routing-rule-evaluator/SKILL.md` — AC-02

- [ ] Status: TODO
- **Maps to:** AC-02 (category → queue routing)
- **Frontmatter:**
  - `name: routing-rule-evaluator`
  - `description: Pure function — given a ticket and the active routing rule set, return the destination queue. Encodes AC-02 routing semantics so both the ticket-router-agent and the AC-02 tests reference the same logic.`
- **Body (algorithm):**
  1. Rules are an ordered list of `{ predicate, queue }` where `predicate` matches on `category` (exact), `category_in` (set), `priority` (>=), `customer_segment`, or composite AND.
  2. Evaluate top-to-bottom; first match wins.
  3. If no rule matches, fall through to `DEFAULT_TRIAGE_QUEUE` and emit a warning.
- **Required teams (PDF AC-02):** Billing, Technical, Account — the seed rule set must route each canonical category to its team.
- **Data shape:**
  ```yaml
  rules:
    - { when: { category: billing }, queue: BILLING_QUEUE }
    - { when: { category: technical }, queue: TECHNICAL_QUEUE }
    - { when: { category: account },   queue: ACCOUNT_QUEUE }
  default_queue: TRIAGE_QUEUE
  ```
- **Out of scope (deliberate):** no ML routing, no sentiment, no priority-based load balancing (PDF §6.3 "Out of scope").
- **Dependencies:** None for the skill definition. Implementation depends on `specs/routing_spec.md` finalizing the rule schema.

### 2. `.claude/skills/sla-policy-evaluator/SKILL.md` — AC-05, AC-10

- [ ] Status: TODO
- **Maps to:** AC-05 (timer starts on creation, runs until RESOLVED); AC-10 (admin configurable SLA per priority; published versions immutable)
- **Frontmatter:**
  - `name: sla-policy-evaluator`
  - `description: Pure function — given a ticket priority and an SLA policy version, return (response_minutes, resolution_minutes) as integer minutes. Used by sla-monitor-agent and AC-05/AC-10 tests.`
- **Body (algorithm):**
  1. Inputs: `priority ∈ { LOW, MEDIUM, HIGH, URGENT }`, `policy_version_id` (immutable once published per AC-10).
  2. Resolution:
     - Load the published policy at `policy_version_id` (read-only).
     - Look up `priority` in the policy's table.
     - Return `(response_minutes, resolution_minutes)` as `long` integers.
  3. Failure modes: unknown priority → throw; unpublished version → throw; published version with missing priority entry → throw with explicit message.
- **Data shape:**
  ```yaml
  policy_version: 3
  published_at: 2026-05-12T10:00:00Z
  immutable: true
  table:
    URGENT:  { response_minutes:   15, resolution_minutes:   240 }
    HIGH:    { response_minutes:   60, resolution_minutes:   480 }
    MEDIUM:  { response_minutes:  240, resolution_minutes:  1440 }
    LOW:     { response_minutes: 1440, resolution_minutes:  5760 }
  ```
- **NFR enforcement:** All minute values are `long` integers (NFR-01). Adding a `double` field is a `sla-precision-check.sh` hook violation.
- **Dependencies:** SLA policy table schema (specced in `specs/sla_engine_spec.md` — TBD).

---

## Commands · `.claude/commands/` — 2 to author

Commands are user-invocable slash commands. PDF gives no specific examples, only "≥2 beyond Harness defaults." Picks are workflow utilities I think we'll actually use in the rubric audit phase.

### 1. `.claude/commands/verify-ac-coverage.md` — §7.4 + §8.1 audit

- [ ] Status: TODO
- **Maps to:** §7.4 ("every spec AC has at least 1 corresponding test"); audit gate for §8.1 mandatory test suite
- **Frontmatter:**
  - `description: Scan tests for AC-NN tags and report which acceptance criteria are missing coverage.`
  - `argument-hint: [optional: AC-NN filter or feature spec path]`
- **Behavior (when run):**
  1. Parse every `specs/*.md` for AC-NN identifiers — build the canonical AC set.
  2. Grep `backend/src/test/**/*.java` and `frontend/tests/**/*.{ts,tsx}` for `AC-NN` tokens (in `@DisplayName`, `@Tag`, comments, test names).
  3. Output a table: AC ID → covering test count → list of test file paths.
  4. Highlight any AC with zero covering tests.
  5. Exit non-zero if any AC has zero coverage (so it's CI-friendly later).
- **Dependencies:** Specs in `specs/` with AC-NN identifiers (we already have AC-01..AC-10 in `specs/app_spec.md`). Tests don't need to exist yet — the command degrades gracefully ("0 tests scanned; 10 ACs need coverage").

### 2. `.claude/commands/new-feature-spec.md` — §7.1 spec scaffolding

- [ ] Status: TODO
- **Maps to:** §7.1 ("per major feature, each with explicit Acceptance Criteria sections")
- **Frontmatter:**
  - `description: Scaffold a new per-feature spec file from the template with AC-NN section, NFR pointers, and Given-When-Then test stubs.`
  - `argument-hint: <feature-slug>  (e.g. ticket_intake, routing, sla_engine, escalation, knowledge_base, admin_console)`
- **Behavior (when run):**
  1. Take the slug arg.
  2. Resolve target path `specs/<slug>_spec.md` — error if file already exists (don't clobber).
  3. Write a template with: title, parent-link to `specs/app_spec.md`, Goal / Out-of-Scope / Acceptance Criteria (AC-XX-01..) / Given-When-Then test stubs / Data shapes / Dependencies sections.
  4. Append a row to `features.json` linking this feature.
  5. Print "Spec scaffolded at specs/<slug>_spec.md — fill in the AC-XX-NN identifiers and run /claude-harness-engine:spec next."
- **Dependencies:** None. Useful immediately.

---

## `.claude/settings.json` hook wiring — required for hooks to activate

- [ ] Status: TODO
- **Why:** Authoring a `.sh` script under `.claude/hooks/` doesn't make Claude Code run it. The script has to be registered in `.claude/settings.json` under the `hooks` block with the right matcher.
- **Edit shape (additive — don't clobber the existing `extraKnownMarketplaces` and `enabledPlugins` blocks):**
  ```json
  {
    "extraKnownMarketplaces": { ... existing ... },
    "enabledPlugins":         { ... existing ... },
    "hooks": {
      "PostToolUse": [
        {
          "matcher": "Edit|Write",
          "hooks": [
            { "type": "command", "command": "bash .claude/hooks/sla-precision-check.sh" },
            { "type": "command", "command": "bash .claude/hooks/ticket-immutability-check.sh" },
            { "type": "command", "command": "bash .claude/hooks/role-boundary-check.sh" }
          ]
        }
      ]
    }
  }
  ```
- **Windows note:** Hooks run under Git Bash on this machine. `bash` resolves to Git Bash's `bash.exe` which handles `.sh` files cleanly.
- **Scoping note:** The matcher is on `Edit|Write` (tool name). Each script self-filters on `file_path` so only the relevant files trigger work. Hooks that fall through to "not my scope" exit 0 silently.

---

## Authoring order (recommended)

1. **Hooks first** (3 files + settings.json wiring) — purely defensive, no domain dependency, activate the moment any matching code lands.
2. **Skills next** (2 files) — pure functions, deterministic, testable in isolation. Define data shapes the agents will rely on.
3. **Agents** (3 files) — they invoke the skills. Easier to write once the skills are written.
4. **Commands** (2 files) — workflow utilities, useful immediately but not blocking anything.

Order rationale: bottom of the dependency graph first, so each layer can reference what's below without circular drafting.

---

## What we are NOT writing yet (deferred to after per-feature specs)

These would be PDF-named but premature without specs to ground them:

- `escalation-checker` skill — needs `specs/escalation_spec.md` for the breach-detection rules
- `kb-article-generator` skill — needs `specs/knowledge_base_spec.md` for the article schema
- `escalation-handler-agent`, `kb-publisher-agent` — same reason
- `audit-tracer-agent`, `archtest-author-agent` — useful but not yet bound to any failing case

Add them when their feature spec lands or when we hit a need.
