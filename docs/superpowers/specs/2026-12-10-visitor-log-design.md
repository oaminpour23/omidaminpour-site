# Visitor log — design (small change)

**Why:** Omid wants to know who is looking at his work (name, company) and what they opened.

**What Omid decided (2026-12-10):** login asks for password + name + company; log to a Google Sheet (no email — Omid uses Google Sheets' own change notifications as the alert); log the login **and** each project opened afterwards. Sheet: `1yP9Ne3iT0qPbNndoB8qEJaL55UKD7rXZWw4nqCL1BZw`.

## Approaches
1. **Google Sheet only, alerts via Sheets notifications (picked).** No extra accounts.
2. Sheet + Resend email — dropped: Omid doesn't want a Resend account.
3. Email only — no history to look back on.

## Design
- **Login form:** three required fields — Password, Your name, Company. Trimmed, each capped at 80 chars. Note under the form: "So I know who's looking at my work. Never shared."
- **Identity in the session:** the signed token carries name + company, so later page views are attributed without re-typing and can't be forged. Token format becomes `<base64url(JSON {exp, n, c})>.<hex HMAC>`; `verifySessionToken` returns the session `{ exp, name, company }` or `null`. (Dashboards will copy this verify.)
- **What gets logged (one row each):** `login` (on correct password) and `view` (each `/work/<slug>` page load, and each "Open the live dashboard" click via a new `/go/<slug>` hop that logs then redirects to the dashboard). Wrong passwords are not logged.
- **Sheet:** private sheet "omidaminpour.com visitor log", tab `log`, columns: `time (UTC ISO) | event | name | company | page`. Appended with the existing general service account (`google-auth-library` JWT, env `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `VISITOR_LOG_SHEET_ID`), same pattern as `project-maxine-dashboard/api/sheets.ts`. Sheet shared with the service account as Editor.
- **Never blocks the visitor:** logging runs after the response with a short timeout; any failure is caught and written to the Vercel log only.
- **Sheet formulas:** values written with `valueInputOption=RAW` so a name like `=HYPERLINK(...)` is stored as text.

## Calls I made (Omid to check)
- Both fields required; wrong-password attempts not logged.

## Left to the builder
Exact test names, helper file split.
