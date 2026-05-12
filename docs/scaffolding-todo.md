# Scaffolding TODO

What the project needs *before* feature sprints can run productively. Feature work lives in `docs/todo.md`; this file is just the scaffolding.

Legend: `[ ]` todo · `[/]` partial · `[x]` done

> **No-Hand-Coding reminder.** Where scaffolding produces production code (backend skeleton, frontend skeleton, migrations), it must be triggered by an agent (`/claude-harness-engine:scaffold` or a custom one), not hand-written. Substrate files (`.claude/*`, specs, docs, config) can be hand-authored.

---

## 1. Git / repo foundation

- [x] `git init`, baseline commit, `main` + `chore/scaffold` PR-style merge
- [x] `.gitignore` covering Java/Maven, Node, IDE, OS, secrets, coverage, Playwright
- [ ] `.gitattributes` — normalize line endings (CRLF warnings showed up on staging)
- [x] `README.md` quickstart skeleton (refresh once backend/frontend scaffolds land)

## 2. Claude Code substrate (`.claude/`)

### Settings & plugin wiring
- [x] `.claude/settings.json` — local-harness marketplace + `claude-harness-engine` enabled
- [x] `~/claude-harness-engine/.claude-plugin/marketplace.json` (workaround for harness's directory structure)
- [x] `plugin.json` at repo root packaging substrate
- [x] `.mcp.json` with Playwright MCP

### Top-level memory
- [x] `AGENTS.md` (table of contents only)
- [ ] Root `CLAUDE.md` content (currently empty) — working agreement, four hard rules, layout
- [ ] Per-module `CLAUDE.md` (placeholders for `backend/`, `frontend/` until they exist)
- [ ] Per-folder `CLAUDE.md` for `src/domain/`, `tests/architecture/` once scaffolded

### Project-specific substrate (rubric minimums)
- [ ] ≥3 agents under `.claude/agents/`
- [ ] ≥2 skills under `.claude/skills/`
- [ ] ≥2 commands under `.claude/commands/`
- [ ] ≥2 hooks under `.claude/hooks/` + entries in `.claude/settings.json` `hooks` block
- [ ] ≥1 programmatic Agent SDK script in `scripts/`

## 3. Specs

- [x] `specs/app_spec.md` root with AC + NFR tables
- [ ] Per-feature spec skeletons (empty or section headers):
  - [ ] `specs/ticket_intake_spec.md`
  - [ ] `specs/routing_spec.md`
  - [ ] `specs/sla_engine_spec.md`
  - [ ] `specs/escalation_spec.md`
  - [ ] `specs/knowledge_base_spec.md`
  - [ ] `specs/admin_console_spec.md`
- [x] `specs/reviews/` dir (empty)
- [x] `sprint-contracts/` dir (empty)

## 4. Backend scaffold (Spring Boot · Java 24 · Maven)

> Trigger via `/claude-harness-engine:scaffold` (or an equivalent agent). Do not hand-write.

- [ ] `backend/` directory
- [ ] `pom.xml` — Spring Boot 3.x, Spring Web, Spring Data JPA, Validation, MySQL connector, H2 (test), Flyway, JUnit 5, ArchUnit, Jacoco
- [ ] Maven wrapper (`mvnw`, `mvnw.cmd`, `.mvn/wrapper/`)
- [ ] `src/main/java/<base-package>/HelpDeskProApplication.java` (entry point)
- [ ] `src/main/resources/application.yml` — `dev` (MySQL) and `test` (H2 in-memory) profiles
- [ ] `src/main/resources/db/migration/V0001__init.sql` (empty migration placeholder)
- [ ] `src/main/java/<base-package>/domain/` package placeholder
- [ ] `src/test/java/.../architecture/` ArchUnit harness class

## 5. Frontend scaffold (React + Vite · Node 25 · npm)

> Trigger via agent. Do not hand-write.

- [ ] `frontend/` directory via `npm create vite@latest -- --template react-ts`
- [ ] `package.json` — React 19+, TypeScript, Vite, ESLint, Vitest, Playwright, MSW (optional for API mocks)
- [ ] `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`
- [ ] `playwright.config.ts` + `tests/e2e/` directory
- [ ] `src/main.tsx`, `src/App.tsx` (Vite default — replace via sprint)
- [ ] `.env.example` — `VITE_API_BASE_URL`

## 6. Database / dev infrastructure

- [ ] `docker-compose.yml` — MySQL 8.x service with seeded volume mount
- [ ] `.env.example` — DB credentials, JWT secret placeholders
- [ ] Init SQL seed script under `infra/seed/` (teams, agents, sample tickets)

## 7. CI / CD

- [ ] `.gitlab-ci.yml` — stages: install / build / unit-test / arch-test / e2e / coverage / claude-review
- [ ] `.github/workflows/ci.yml` mirror (optional, useful if GitHub also targeted)
- [ ] Claude Code Action wired into the pipeline
- [ ] Coverage report uploaded as artifact (lcov / jacoco)
- [ ] Branch protection / merge rules documented in README (PR-Only enforced manually until GitLab remote)

## 8. Docs

- [x] `docs/business-case.md` skeleton — needs content
- [ ] `docs/architecture.md` with ≥1 diagram (Mermaid C4 + sequence)
- [ ] `docs/tdd.md` — red-green-refactor discipline
- [ ] `docs/knowledge-deposits.md` — empty starter
- [x] `docs/fix-loops/` dir for trace files
- [x] `docs/todo.md` rubric scorecard
- [x] `docs/scaffolding-todo.md` (this file)

## 9. Cross-cutting tooling

- [ ] `.editorconfig` for cross-IDE consistency
- [ ] Prettier config in `frontend/`
- [ ] Java code-style config (Spring Boot starter defaults are fine)
- [ ] Coverage tools wired (Jacoco for backend, c8/v8 for frontend via Vitest)

## 10. Test infrastructure (scaffold layer only — actual tests via sprints)

- [ ] JUnit 5 + ArchUnit dependencies in `pom.xml`
- [ ] Vitest + Testing Library + Playwright in `frontend/package.json`
- [ ] Playwright browsers installed (`npx playwright install` in CI)
- [ ] Test fixture dirs: `backend/src/test/resources/fixtures/`, `frontend/tests/fixtures/`

---

## Suggested next moves

1. Add `.gitattributes` (fastest, one file).
2. Author root `CLAUDE.md`.
3. Draft the 6 per-feature spec skeletons so substrate has something to anchor on.
4. Run `/claude-harness-engine:scaffold` to bootstrap backend + frontend (no hand-coding).
5. Hand-author the project substrate (3 agents · 2 skills · 2 commands · 2 hooks) against the now-grounded specs.
6. Wire CI (`.gitlab-ci.yml`).
7. Backfill per-module `CLAUDE.md` once `backend/` and `frontend/` exist.
