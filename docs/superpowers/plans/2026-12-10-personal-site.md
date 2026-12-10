# omidaminpour.com Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship omidaminpour.com: a public, story-first résumé site with project cards, where project detail pages and the live dashboards sit behind one shared password.

**Architecture:** An Astro site on Vercel with the `@astrojs/vercel` adapter. Public pages are prerendered. `/work/*` pages render on request and are gated by Astro middleware that checks an HMAC-signed cookie. The cookie is scoped to `.omidaminpour.com`, so each dashboard (Vite and React apps on their own Vercel projects at subdomains) can verify the same cookie with a small Vercel Routing Middleware. Old `*.vercel.app` hosts get a 308 redirect to the new subdomains.

**Tech Stack:** Astro 5, Tailwind 4, TypeScript, Vitest, `@astrojs/vercel`, Web Crypto (HMAC-SHA256), GitHub CLI (`gh`), Vercel CLI. Node v26 runs through nvm: run `source ~/.nvm/nvm.sh` first.

**Spec:** `docs/superpowers/specs/2026-12-10-personal-site-design.md`

## Global Constraints

- Repo: `oaminpour23/omidaminpour-site`, local `~/Desktop/oaminpour23-github/omidaminpour-site`. `node_modules` must be a symlink to `node_modules.nosync`, the same as in the dashboard repos, to keep it out of iCloud.
- Git: one feature branch per task group. Stage specific files only, never `git add -A` or `git add .`. Check `git status` and `git diff --stat` before each commit. Tag before risky changes (`git tag pre-<desc>`).
- Env vars: `SITE_PASSWORD`, `SESSION_SECRET` (≥32 random bytes, hex). They are identical across the site and both dashboard Vercel projects. Never commit them.
- Cookie: name `oa_session`, `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000` (30 days). Add `Domain=.omidaminpour.com` only when the request host ends with `omidaminpour.com`.
- Subdomains: `maxine.omidaminpour.com` → project-maxine-dashboard, `datain.omidaminpour.com` → datain-dashboard.
- Case naming on public cards: "<Project> — <Company> interview case (simulated data)".
- Netflix copy: only facts already on Omid's LinkedIn or résumé. No internal system names, metrics or docs. Omid approves all public copy before launch.
- Anything outward-facing (repo visibility, DNS, Vercel domains, publishing) needs Omid's OK at the time it happens.

## Review Focus

1. **Open redirect through `next`**: `/login?next=https://evil.com` must land on `/`. Only same-site paths, or `https://*.omidaminpour.com`, are allowed. Test in Task 4.
2. **Preview and localhost hosts**: login on a `*.vercel.app` preview or on `localhost` must still work, so the cookie gets no `Domain` there. Test in Task 4.
3. **Old dashboard deep links**: `project-maxine-dashboard.vercel.app/roadmap?x=1` must redirect to `maxine.omidaminpour.com/roadmap?x=1`, keeping the path and query. Test in Task 6.
4. **Dashboard data API**: `/api/sheets` with no cookie must return 401 JSON, not an HTML redirect, and the dashboard must not crash. Test in Task 6.
5. **Pasted password with stray whitespace**: a password typed with a trailing space or newline should still work, so input is trimmed. Wrong passwords show one generic error, and the comparison runs in constant time. Test in Task 3.

---

### Task 1: Repo, GitHub remote, tracker

**Files:**
- Create: `README.md`, `.gitignore` (node_modules, node_modules.nosync, dist, .vercel, .env*), `docs/TRACKER.md` (how labels and the board are used)
- Already present: spec and this plan under `docs/superpowers/`

- [ ] **Step 1:** Ask Omid whether the repo should be public or private. I recommend public: the code is part of the "TPM who builds" pitch, and no secrets live in it. Then run `gh repo create oaminpour23/omidaminpour-site --<visibility> --source . --remote origin`.
- [ ] **Step 2:** Create labels `bug`, `fix`, `feature`, `design`, `content`, `infra` with `gh label create` (use `--force` for the defaults that already exist).
- [ ] **Step 3:** Create the board with `gh project create --owner oaminpour23 --title "omidaminpour.com"`. If the `project` scope is missing, ask Omid to run `! gh auth refresh -s project`. Status columns: Backlog / In progress / Done.
- [ ] **Step 4:** Seed one issue per task in this plan (Tasks 2–9), with labels, and add them to the board. Also add these open content items:
  - `content`: résumé PDF from Omid
  - `content`: confirm the public contact email
  - `content`: Netflix copy review
- [ ] **Step 5:** Commit the README, .gitignore, TRACKER.md, spec and plan on `main`, then push.
  Verify: `gh issue list` shows the seeded issues, and the board link opens.

### Task 2: Homepage mockups (design review with Omid)

**Files:** throwaway HTML in the scratchpad. Nothing is committed except the chosen direction, written up in `docs/design/direction.md`.

- [ ] **Step 1:** Build 2–3 static HTML mockups of the story-first homepage: hero, about, experience timeline, project cards, contact. Each one is editorial with a restrained tech accent: monospace labels, a subtle grid, one accent color. Each shows light and dark mode.
- [ ] **Step 2:** Show them in a browser tab (visual companion). Omid picks one and gives feedback.
- [ ] **Step 3:** Record the chosen direction as tokens in `docs/design/direction.md`: fonts, accent color, spacing scale, light and dark palettes. Commit it and close the issue.

### Task 3: Session library (sign, verify, password check)

**Files:**
- Create: `src/lib/session.ts`, `tests/session.test.ts`
- Scaffold first: `npm create astro@latest . -- --template minimal --typescript strict --no-install`, then set up the nosync symlink, then `npm i`, then `npx astro add vercel tailwind`, then `npm i -D vitest`. Set `output: 'static'` with the vercel adapter, so pages are prerendered unless they opt out.

**Interfaces — Produces:**
- `createSessionToken(secret: string, now?: number): Promise<string>`: returns `"<expiresAtMs>.<hexHmac>"`, where the HMAC-SHA256 covers `expiresAtMs`
- `verifySessionToken(token: string | undefined, secret: string, now?: number): Promise<boolean>`
- `checkPassword(input: string, expected: string): boolean`: trims `input`, then compares in constant time
- `SESSION_COOKIE = 'oa_session'`, `SESSION_MAX_AGE_S = 2592000`

- [ ] **Step 1: Write the failing tests** in `tests/session.test.ts`:
  - a fresh token verifies → `true`
  - a token with a tampered HMAC → `false`; a token signed with a different secret → `false`
  - an expired token (`now` = expiry + 1) → `false`; `undefined`, `""` or `"garbage"` → `false`
  - `checkPassword("hunter2 \n", "hunter2")` → `true`; `checkPassword("Hunter2", "hunter2")` → `false`; `checkPassword("", "hunter2")` → `false`
- [ ] **Step 2:** Run `npx vitest run tests/session.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement with `crypto.subtle` (it works in both Node and the edge runtime). Compare HMACs with a constant-time byte loop.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit on branch `feat/site-skeleton`.

### Task 4: Pages, content collection, gate

**Files:**
- Create: `src/content.config.ts`, `src/content/projects/{maxine,datain,program-hub}.md`, `src/layouts/Base.astro`, `src/pages/index.astro`, `src/pages/work/[slug].astro`, `src/pages/login.astro`, `src/pages/api/login.ts`, `src/pages/api/logout.ts`, `src/middleware.ts`, `src/lib/redirect.ts`, `src/lib/cookie.ts`
- Test: `tests/redirect.test.ts`, `tests/cookie.test.ts`, `tests/login.test.ts`, `tests/content.test.ts`

**Interfaces:**
- Consumes: Task 3 exports
- Produces:
  - `safeNext(next: string | null): string`: returns `next` if it is a path starting with `/` (not `//`) or an `https://` URL whose host is `omidaminpour.com` or ends with `.omidaminpour.com`. Otherwise it returns `/`.
  - `cookieDomainFor(host: string): string | undefined`: returns `.omidaminpour.com` or `undefined`
  - `POST /api/login` (form field `password`, query `next`): on success, sets the cookie and returns a 303 to `safeNext(next)`. On failure, returns a 303 to `/login?error=1&next=…`.
  - Project frontmatter schema: `title`, `company?`, `caseNote?`, `oneLiner`, `thumbnail`, `dashboardUrl?`, `repoUrl?`, `tags: string[]`, `order: number`

- [ ] **Step 1: Write the failing tests:**
  - `safeNext`: `/work/maxine` → same; `//evil.com` → `/`; `https://evil.com` → `/`; `https://maxine.omidaminpour.com/x` → same; `https://omidaminpour.com.evil.com` → `/`; `null` → `/`
  - `cookieDomainFor`: `omidaminpour.com` and `www.omidaminpour.com` → `.omidaminpour.com`; `x.vercel.app` and `localhost:4321` → `undefined`
  - login handler (call the exported `POST` with a constructed `Request` and the env stubbed): right password returns 303 with a `Set-Cookie` containing `oa_session=` and `HttpOnly`; wrong password returns a 303 to `/login?error=1` with no cookie
  - content: every project file parses against the schema, and the `order` values are unique
- [ ] **Step 2:** Run `npx vitest run`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement the libs and the login and logout endpoints (both with `prerender = false`). In `src/middleware.ts`, for `/work/*`: verify the cookie, and if it fails, redirect to `/login?next=<path>`.
- [ ] **Step 4:** Build the pages with placeholder copy, following `docs/design/direction.md`. Light and dark mode follow the system setting, with a toggle in the header.
  - `index.astro` is prerendered and shows public cards from the collection.
  - `work/[slug].astro` uses `prerender = false` and shows the detail, plus a dashboard button (or a repo link for the program hub).
  - `login.astro` uses `prerender = false` and shows a generic "That password didn't work" message when `error=1`.
- [ ] **Step 5:** Run `npx vitest run` and `npm run build`. Expected: all PASS and the build succeeds.
- [ ] **Step 6:** Check manually with `npm run dev` and a `.env` holding test values:
  - `/work/maxine` with no cookie → redirects to login
  - wrong password → error message
  - right password → the page loads, and stays loaded after a reload
  - logout → `/work/maxine` redirects to login again
- [ ] **Step 7:** Commit, push the branch, open a PR, and link the issues.

### Task 4b: Login identity + visitor log (added 2026-12-10, spec: `docs/superpowers/specs/2026-12-10-visitor-log-design.md`)

**Files:**
- Modify: `src/lib/session.ts` (token carries identity), `src/lib/login.ts`, `src/middleware.ts`, `src/pages/login.astro`, `src/pages/work/[slug].astro`, `astro.config.mjs`
- Create: `src/lib/visitLog.ts`, `src/pages/work/[slug]/open.ts`, `src/env.d.ts`
- Test: `tests/session.test.ts`, `tests/login.test.ts`, `tests/visitLog.test.ts`

**Interfaces — Produces (replaces Task 3's):**
- `createSessionToken(secret: string, who: { name: string; company: string }, now?: number): Promise<string>` → `"<base64url JSON {exp,n,c}>.<hex HMAC>"`
- `verifySessionToken(token, secret, now?): Promise<Session | null>`, `Session = { exp: number; name: string; company: string }`
- `parseIdentity(form: FormData): { name: string; company: string } | null` (trimmed, required, each ≤ 80 chars)
- `VisitEvent = { event: 'login' | 'view' | 'open'; name: string; company: string; page: string; time?: Date }`
- `appendVisit(e: VisitEvent, deps: { sheetId: string; getToken: () => Promise<string>; fetch: typeof fetch }): Promise<void>` → POST `values/A:E:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, row `[iso, event, name, company, page]`
- `logVisit(e: VisitEvent): Promise<void>`: reads env, 1500 ms timeout, never throws
- `handleLogin(request, env, log?: (e: VisitEvent) => Promise<void>)`: error=1 wrong password, error=2 missing name/company
- `Astro.locals.session: Session` set by middleware on `/work/*`
- Task 6 dashboards copy the new `verifySessionToken`.

Tests: identity round-trips; tampered payload rejected; login missing name → error=2, no cookie, no log; right login → one `login` event with page = next; appendVisit sends RAW + correct row; logVisit swallows fetch failure and timeout.

### Task 5: Vercel project and preview

- [ ] **Step 1:** Run `npx vercel link` and create the new project `omidaminpour-site` under Omid's account. Confirm the account with Omid.
- [ ] **Step 1b:** Also add `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `VISITOR_LOG_SHEET_ID` (Task 4b).
- [ ] **Step 2:** Generate `SESSION_SECRET` with `openssl rand -hex 32`. Omid chooses `SITE_PASSWORD` and types it in himself, so it never goes through chat. Add both to Production and Preview with `vercel env add`.
- [ ] **Step 3:** Deploy a preview from the PR branch. Verify with the browser tools that the Task 4 Step 6 checks pass on the preview URL. Then merge the PR after Omid's OK.

### Task 6: Gate the dashboards (Maxine, then DataIn)

Work in each dashboard repo on branch `feat/site-gate`. Run `git tag pre-site-gate` first. For DataIn, also confirm the snapshot at `oaminpour23-github/snapshots/datain-2026-12-08/` with `check.sh`.

**Files (per repo):**
- Create: `middleware.ts` (repo root, Vercel Routing Middleware), `src/gate/session.ts` (a copy of the site's `verifySessionToken`, with a header comment naming the source file), `tests/gate.test.ts`

**Interfaces:**
- Consumes: the token format from Task 3; env vars `SESSION_SECRET` and `CANONICAL_HOST` (`maxine.omidaminpour.com` or `datain.omidaminpour.com`); `LOGIN_URL = https://omidaminpour.com/login`
- Produces: `gate(request: Request, env): Promise<Response | undefined>`. It returns `undefined` when the request is allowed through.

- [ ] **Step 1: Write the failing tests** in `tests/gate.test.ts`:
  - host `project-maxine-dashboard.vercel.app`, path `/roadmap?x=1` → 308 to `https://maxine.omidaminpour.com/roadmap?x=1`
  - canonical host, no cookie, `/` → 307 to `https://omidaminpour.com/login?next=https%3A%2F%2Fmaxine.omidaminpour.com%2F`
  - canonical host, no cookie, `/api/sheets` → 401 with JSON body `{"error":"auth"}`
  - canonical host, valid cookie → `undefined`
  - preview hosts (`*-oaminpour23.vercel.app` branch previews) are not redirected; Vercel Deployment Protection covers those instead
- [ ] **Step 2:** Run `npx vitest run tests/gate.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `gate` and wire `middleware.ts`: `export default (req) => gate(req, process.env)`, matching all paths except static `assets/`. Put the production `*.vercel.app` host list in the gate file.
- [ ] **Step 4:** Run the full `npm test` and `npm run build`. Expected: PASS (existing tests stay green).
- [ ] **Step 5:** With Omid's OK, in Vercel:
  - add the env vars
  - add the domain `<sub>.omidaminpour.com`
  - deploy and check: logged out → login, logged in → the dashboard renders with data, and it looks the same as before for DataIn
- [ ] **Step 6:** With Omid's OK, run `gh repo edit oaminpour23/<repo> --visibility private --accept-visibility-change-consequences`. Then list the Google Sheets and Docs IDs from the config (and `program.json` for Maxine). Check them with the Drive `get_file_permissions` tool and report any that are open to "anyone with the link". Omid decides whether to change them.
- [ ] **Step 7:** Commit, open a PR, and merge after Omid's OK. Repeat for DataIn.

### Task 7: DNS on Squarespace

- [ ] **Step 1:** In Vercel, add `omidaminpour.com` and `www.omidaminpour.com` (www → 308 to apex) to the site project. Copy the exact records Vercel shows: the apex A record and the CNAMEs for `www`, `maxine` and `datain`.
- [ ] **Step 2:** Give Omid a click-by-click list for Squarespace → Domains → DNS: remove the default Squarespace records that conflict, then add the Vercel ones.
- [ ] **Step 3:** Verify with `dig +short omidaminpour.com A` and `dig +short maxine.omidaminpour.com CNAME`, which should match Vercel. `curl -sI https://omidaminpour.com` should return 200 with a valid certificate. Then do a cross-subdomain login check in the browser: log in on the site, then open `maxine.omidaminpour.com` with no second prompt.

### Task 8: Real content and polish

- [ ] **Step 1:** Draft the hero, about, timeline and project copy from Omid's résumé and LinkedIn (he supplies them). Follow his writing-style rules. Omid approves the copy line by line.
- [ ] **Step 2:** Add dashboard screenshots taken with the browser tools, the résumé PDF at `public/resume.pdf` linked from `/resume`, an OG image, a favicon, and contact links.
- [ ] **Step 3:** Run `npm run build` and Lighthouse on the preview (aim for ≥90 on Performance, Accessibility and SEO). Commit and open a PR.

### Task 9: Launch check

- [ ] **Step 1:** Click through as a recruiter, in a fresh browser profile, on desktop and on a phone-sized window:
  - home → card → password → detail → dashboard → back
  - an old vercel.app link → redirect → login
  - a shared link previewed in Slack or LinkedIn shows the OG image
- [ ] **Step 2:** Log each issue found in the tracker, fix the blockers, then tell Omid it's ready to add to his résumé.
