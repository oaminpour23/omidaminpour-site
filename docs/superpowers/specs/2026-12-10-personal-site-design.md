# omidaminpour.com — Design

## Context
Omid bought omidaminpour.com (Squarespace) and wants a résumé-linked site that tells his story publicly and shows his program dashboards (Project Maxine/DoorDash, DataIn/Intuit, TPM Dashboard App template) behind a password, built in his GitHub and hosted live, with a bug/feature tracker from the start.

Will be committed as `docs/superpowers/specs/2026-12-10-personal-site-design.md` in the new repo once approved.

## Intent / why
Omid is a technical program manager (engineer → TPM, ~14 yrs at Netflix). omidaminpour.com goes on his résumé so recruiters and hiring teams can see who he is and what he can build. Public part tells his story; his work samples (program dashboards) sit behind one shared password. It must be easy to add future projects.

## Goals
- Public landing page, **story/résumé first**: about → experience timeline → project cards → contact. Editorial feel with a light AI/tech/TPM accent (Omid's choice).
- Project cards public (title, one-liner, screenshot); project detail pages + live dashboards gated by **one shared password** (Omid's choice).
- Showcase: Project Maxine (DoorDash case), DataIn (Intuit case), and the TPM Dashboard App template ("program hub"). Adding a project = adding one content file.
- Live on omidaminpour.com (domain bought at Squarespace).
- A tracker for bugs/fixes/features from day one.

## Non-goals / anti-goals
- No per-user accounts, analytics on who viewed (rejected in favor of shared password).
- No CMS / Squarespace builder.
- Anti-goal: anything that leaks confidential Netflix detail, or presents interview-case data as real company data.
- Anti-goal: a gate that is cosmetic (dashboards still reachable on open links).

## Approaches considered
1. **Astro on Vercel** — content site, one markdown file per project, static/fast, good link previews. **Picked by Omid.**
2. React + Vite on Vercel — matches his dashboard stack; weaker first-load and previews for a text-heavy site.
3. Squarespace template — fastest, but not in GitHub, can't gate dashboards, undercuts "TPM who builds". Ruled out.

## Design
**Repo:** new `oaminpour23/omidaminpour-site` (name is builder's call; Omid to confirm), local `~/Desktop/oaminpour23-github/<repo>`. node_modules kept out of iCloud sync per existing practice.

**Stack:** Astro + Tailwind, deployed on Vercel (Omid's existing Vercel account). Astro content collection `src/content/projects/*.md` with frontmatter: title, company/context, oneLiner, thumbnail, dashboardUrl, tags, order, `caseNote` (e.g. "Interview case — simulated data").

**Pages:** `/` (hero + about + timeline + project cards + contact), `/work/<slug>` (gated detail: problem, how he set up the program, views/metrics, link/embed to live dashboard), `/login`, `/resume` (PDF, public — to confirm).

**Auth (shared password):**
- Vercel Edge Middleware checks a signed, HttpOnly cookie on `/work/*`; otherwise redirect to `/login?next=…`.
- `/login` POSTs to a server endpoint comparing against env var `SITE_PASSWORD` (one password, or a comma-separated list where any entry works; added 2026-12-15); on success sets cookie `Domain=.omidaminpour.com`, ~30 days, signed with `SESSION_SECRET`. Changing the password = change env var (+ rotate secret to log everyone out).
- **Dashboards gated too:** each dashboard gets a subdomain (`maxine.omidaminpour.com`, `datain.omidaminpour.com`) on its existing Vercel project, plus a tiny middleware that verifies the same cookie (shared secret) and redirects to `omidaminpour.com/login` if missing. The open `*.vercel.app` URLs are then disabled/protected. `datain-dashboard` was marked "do not touch" — change it only with Omid's explicit OK (snapshot exists at `oaminpour23-github/snapshots/datain-2026-12-08/`).

**Domain:** Keep registration at Squarespace; set DNS records in Squarespace (apex A record + `www` and dashboard-subdomain CNAMEs) to Vercel. Omid does the Squarespace clicks; Claude gives exact records from Vercel.

**Tracker:** GitHub Issues on the site repo, labels `bug`, `fix`, `feature`, `design`, `content`, + a GitHub Project board (Backlog / In progress / Done). Seed with discovery items.

**Look:** Editorial, generous type, light + dark mode, restrained tech accent (monospace labels, subtle grid, one accent color). Mockups reviewed with Omid before build.

## Decisions from builder-check round (Omid, 2026-12-10)
- **DataIn may be changed** to add the gate. Tag `pre-site-gate` first, verify it renders identically after.
- **Dashboard repos go private** (`project-maxine-dashboard`, `datain-dashboard`). `tpm-dashboard-app` template stays public. Also check that linked Google Sheets/Docs are not "anyone with link".
- **Old `*.vercel.app` links have gone out** → redirect them (308) to the new subdomains, which then hit the login. No hard shutoff.
- **Case naming:** name with caveat, e.g. "Project Maxine — DoorDash interview case (simulated data)".

## Calls I made (Omid to check)
- **Program hub card:** links to the public `tpm-dashboard-app` GitHub repo; the template itself gets no auth (future clones stay clean). Gated detail page explains how it powers Maxine/DataIn.
- **Build order:** infrastructure first (repo, tracker, Astro skeleton, gate, Vercel, DNS) with placeholder copy; mockups reviewed with Omid before styling the real pages; all public copy approved by Omid before launch.
- **Netflix content:** only what's already public on his LinkedIn/résumé; no internal system names, metrics, or docs. Omid approves every line.
- **Résumé PDF** public at `/resume` and **contact** = email link + LinkedIn; Omid supplies the PDF and confirms the address to show.
- Repo name `omidaminpour-site`.

## Execution outline (detailed plan written via writing-plans after approval)
1. Repo + tracker: create `oaminpour23/omidaminpour-site`, commit this spec, labels + Project board, seed issues.
2. Mockups: 2–3 homepage directions (story/résumé first) shown in a browser tab; Omid picks.
3. Astro skeleton: home, `/work/[slug]`, `/login`, content collection with 3 projects, light/dark.
4. Gate: middleware + login endpoint + signed cookie; unit tests (no cookie → redirect, bad pw → error, good pw → access, expired/forged cookie → redirect).
5. Vercel: project, env vars (`SITE_PASSWORD`, `SESSION_SECRET`), preview deploy.
6. Dashboards: subdomain + cookie check in Maxine and DataIn (tag first), 308 redirects from old vercel.app URLs, make repos private, check Google file sharing.
7. DNS: exact records from Vercel → Omid enters in Squarespace; verify HTTPS on apex, www, subdomains.
8. Content + polish: real copy (Omid approves), screenshots, OG preview image, résumé PDF.
9. Launch check: full click-through as a recruiter on desktop + phone, then add URL to résumé.

## Left to the builder
Component structure, exact Tailwind tokens, cookie signing library, test setup, image optimization.

## Verification (for the plan)
Build + unit tests for middleware/login; local check of gate (no cookie → redirect, wrong password → error, correct → access across subdomain); browser check on Vercel preview; DNS live check on omidaminpour.com with HTTPS.
