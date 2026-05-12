# HelpDesk Pro — 100/100 Scorecard & TODO

Maps every PDF rubric line to a deliverable, with a suggested execution order. Tick boxes as work lands.

**Legend:** `[ ]` todo · `[/]` in progress · `[x]` done

---

## 7.1 — Claude Code Specs · target 40 marks

- [ ] Root `specs/app_spec.md` with explicit AC sections (skeleton exists with AC-01..AC-10 + NFR-01..NFR-08)
- [ ] Per-feature specs, each with own AC sections:
  - [ ] `specs/ticket_intake_spec.md`
  - [ ] `specs/routing_spec.md`
  - [ ] `specs/sla_engine_spec.md`
  - [ ] `specs/escalation_spec.md`
  - [ ] `specs/knowledge_base_spec.md`
  - [ ] `specs/admin_console_spec.md`
- [ ] Layered `CLAUDE.md` — root (empty) + per-module + per-folder
- [x] `AGENTS.md` as table of contents only
- [ ] ≥2 project-specific skills under `.claude/skills/`
- [ ] ≥2 project-specific custom commands under `.claude/commands/`
- [ ] ≥2 project-specific hooks under `.claude/hooks/` (e.g. ticket-immutability-check, role-boundary-check, sla-precision-check)
- [ ] ≥3 project-specific agents under `.claude/agents/` (domain and/or technical)
- [ ] ≥1 programmatic Claude Agent SDK script in `scripts/`
- [x] Own `plugin.json` at repo root (basic version — extend as substrate grows)
- [ ] ≥1 debugging-log or post-mortem under `docs/`
- [x] `.mcp.json` with Playwright MCP configured
- [ ] Playwright MCP **actively used** by the evaluator (sprint cycle evidence)

## 7.2 — Business Understanding · target 20 marks

- [ ] Fill `docs/business-case.md` — problem, target users, success metrics, domain rules, value proposition (skeleton exists)
- [ ] ≥4 rule/policy/validator files under `backend/src/main/java/.../domain/` (or equivalent)
- [ ] Frontend with ≥1 responsive layout (React + Vite)
- [ ] AC expressed in Given-When-Then or AC-NN form for ≥4 specs

## 7.3 — Architectural Discipline · target 8 marks

- [ ] `tests/architecture/` (or backend equivalent) with ≥3 structural tests
- [ ] ArchUnit configured + enforcing layering rules
- [ ] `docs/tdd.md` documenting the red-green-refactor approach
- [ ] ≥10 test files committed across history showing red-green-refactor pattern

## 7.4 — Technical Implementation · target 26 marks

- [ ] `docs/architecture.md` with ≥1 diagram (Mermaid or image) + explicit layered structure (controllers / services / repositories / domain)
- [ ] ≥3000 lines of meaningful generated code
- [ ] Playwright (or equivalent) UI tests with ≥1 snapshot directory
- [ ] Every spec AC has ≥1 corresponding test tagged with its AC ID
- [ ] ≥20 unit tests + coverage artifact (jacoco / lcov) + coverage tool declared in dependencies

## 7.5 — CI/CD · target 6 marks

- [ ] `.gitlab-ci.yml` with build + test pipeline (GitHub Actions also acceptable)
- [ ] Claude Code Action wired into CI workflow
- [ ] ≥3 PR-driven merges using `git merge --no-ff`; zero direct commits to `main`
  - [x] Merge 1: `chore/scaffold` → `main`
  - [ ] Merge 2
  - [ ] Merge 3

---

## 8.1 — Mandatory deliverables (deployable + complete)

- [ ] Working application — single-command run (`./mvnw spring-boot:run`, `npm run dev`); seed data (teams, agents, sample tickets); README quickstart
- [x] `docs/business-case.md` exists (skeleton — needs content)
- [ ] All specs in §7.1 committed
- [ ] Layered `CLAUDE.md` hierarchy
- [x] Substrate dirs (`.claude/{agents,skills,commands,hooks}`) — exist but empty
- [ ] Claude Harness Engine plugin used end-to-end for ≥1 full sprint cycle (Generator → Evaluator → ratchet → PR)
- [ ] Sprint contracts committed under `sprint-contracts/`
- [ ] Evaluator outputs committed under `specs/reviews/`
- [x] `plugin.json` + `.mcp.json`
- [ ] Test suite: unit + architecture + AC-tagged + Playwright UI + coverage report
- [ ] CI pipeline passing on `main`
- [ ] ≥3 PR-driven merges in git history

## 8.2 — Good-to-have (Merit/Distinction differentiators)

- [ ] `docs/architecture.md` with C4 context + sequence diagrams (ticket lifecycle, SLA escalation flow)
- [ ] `docs/tdd.md` with a worked red-green-refactor example (suggest AC-06 SLA breach)
- [ ] At least one fix-loop trace under `docs/fix-loops/` — agent detected failure, reproduced, fixed, validated, opened PR
- [ ] `docs/knowledge-deposits.md` — recurring mistakes encoded back into rules/hooks/skills
- [ ] Multiple harness sprint cycles: intake+routing → SLA+escalation → KB+admin
- [ ] Bonus agents (beyond required 3): janitor, performance-auditor, doc-writer, or other domain/technical agents

---

## Recommended execution order

1. **Fill substrate content first** (no agent work yet) — author root `CLAUDE.md`, complete `docs/business-case.md`, draft the 6 per-feature specs.
2. **Scaffold the apps** — `/claude-harness-engine:scaffold` for backend (Spring Boot) and frontend (React + Vite). Commit on `feature/scaffold-apps` → PR merge.
3. **Sprint 1: ticket-intake + routing** — `/claude-harness-engine:build` (or `spec → design → implement → evaluate`). Commit sprint contract + evaluator output. PR merge.
4. **Add architecture tests** (`tests/architecture/`) + per-module `CLAUDE.md` files.
5. **Sprint 2: sla-engine + escalation** — full cycle, PR merge.
6. **Sprint 3: knowledge-base + admin-console** — full cycle, PR merge.
7. **Populate `.claude/` substrate** — ≥3 agents, ≥2 skills, ≥2 commands, ≥2 hooks.
8. **Add Agent SDK script** in `scripts/` (≥1 programmatic usage).
9. **Coverage + AC tagging audit** — ensure every AC has a tagged test; coverage artifact published.
10. **Diagrams + docs** — `docs/architecture.md` (Mermaid C4 + sequence), `docs/tdd.md` worked example.
11. **Capture a real fix-loop** under `docs/fix-loops/` (anything the evaluator catches works).
12. **`docs/knowledge-deposits.md`** — log learnings as rules/hooks/skills.
13. **CI pipeline** — `.gitlab-ci.yml` with build + test + Claude Code Action.
14. **Pre-submission audit** — re-run rubric, verify ≥3 `--no-ff` merges, coverage ≥80%, all specs have AC-tagged tests, README quickstart works on a fresh clone.

---

## Live marks tracker

| Category | Target | Earned (est.) | Notes |
|---|---|---|---|
| 7.1 Specs | 40 | ~3 | spec skeletons + AGENTS.md + plugin.json + .mcp.json scaffolded |
| 7.2 Business Understanding | 20 | 0 | skeleton only |
| 7.3 Architectural Discipline | 8 | 0 | nothing yet |
| 7.4 Technical Implementation | 26 | 0 | no code yet |
| 7.5 CI/CD | 6 | 1 | 1/3 PR merges done; no CI yet |
| **Total** | **100** | **~4** | bootstrap complete; substantive work starts at step 1 |
