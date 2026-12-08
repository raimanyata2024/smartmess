# SmartMess — Smart & Transparent Campus Mess Management

**Live application:** https://smartmess-two.vercel.app · **Vertical:** Campus

SmartMess is a working mess-management system for college hostels. Students eat with a rotating QR pass that can't be shared, pay by monthly plan or per meal, see exactly why every rupee was charged, and know when the mess is quiet. Managers get headcount forecasts, a ready-made shopping list, inventory, wastage tracking and an auditable ledger, and every student can see where the money goes.

---

## 1. Chosen vertical

**Campus** — dining services in college hostels (problem statement: *Smart and Transparent Campus Mess Management*).

## 2. Problem identified

**The hostel mess is the one campus service every residential student uses three or four times a day, and it still runs on trust, paper and guesswork.** Students pay large fees in advance, the kitchen doesn't know how many people will turn up, and when something goes wrong there is no record either side can point to.

### A normal day in a campus mess

- **7:55 AM:** a queue of 60 students for a 20-minute breakfast window. A paper register or a laminated ID card is checked by eye. A card lent to a friend, or a signature in someone else's name, goes unnoticed.
- **8:30 AM:** a student who went home for the weekend checks their dues: the monthly plan was charged for all 8 meals they missed. There is no way to cancel in advance, so the money is simply lost.
- **12:00 PM:** the kitchen cooks for the full registered strength because nobody knows how many will come. Exams, holidays, weekends and a disliked dish all change turnout, but the quantity stays the same.
- **3:00 PM:** the leftovers are thrown away. Nobody weighs them, so nobody knows the cost.
- **9:00 PM:** a pay-per-meal student sees a deduction for a lunch they didn't eat. Without a scan record they can't prove it, so they argue at the counter or give up.
- **The next week:** a complaint about dirty water coolers is still "noted". It never reaches the warden, because the person it complains about is the one who decides whether to pass it on.
- **End of the semester:** students ask why mess fees went up. The accounts are in a ledger only the contractor sees.

### Why this is a real, recurring problem

1. **Money leaks both ways.** Students on fixed plans pay for meals they never eat. On a ₹5,200 plan for about 120 meals (₹43 a meal), missing two weekends (about 16 meals) costs a student roughly **₹690 a month for food they didn't eat**. Pay-per-meal students meanwhile have no proof against wrong deductions.
2. **Food waste is built into the process.** A kitchen that cooks for the registered number rather than the expected number throws food away every day. As an illustration, a 500-student mess serving about 3 meals a day per student, at about 0.42 kg a plate, that wastes 12% of what it cooks throws away **about 2.3 tonnes of food a month, worth about ₹1.9 lakh at ₹85 per kg** (500 × 3 × 0.42 kg × 12% × 30 days; assumptions from our demo model, real figures vary by mess).
3. **Entry can't be trusted.** ID cards and registers can be lent, copied or signed for, so the mess either loses money or every honest student pays more to cover it.
4. **Accountability is missing.** Complaints and billing disputes have no timeline and no escalation, so the same problems repeat. Wardens hear about them only when they become a crisis.
5. **Nobody can see the accounts.** Fees are collected up front, but students, parents and mess committees rarely see where the money goes, which erodes trust and turns every price increase into a dispute.

### The root cause

Each of these is a **missing-information problem**. Who actually ate? Who will eat tomorrow? Why was this charged? What happened to that complaint? Where did the money go? A mess that records every entry with proof, and learns from that record, can answer all five. That is what SmartMess does.

### What success looks like

| Outcome | How SmartMess measures it |
| --- | --- |
| No proxy or duplicate meals | Rotating signed QR pass; duplicate and expired scans blocked and logged |
| Students pay only for what they eat | Cancel before the cutoff for a rebate; every charge linked to a scan, disputable in one click |
| Less food cooked and thrown away | Next-day headcount forecast with a 5% buffer; wastage % tracked for every meal |
| Complaints get resolved | 48-hour timer, then automatic escalation to the warden |
| Fees are trusted | Income, expenses and wastage visible to every student |

## 3. Target audience & personas

### Who actually benefits

| Who | Today's pain | What SmartMess gives them |
| --- | --- | --- |
| **Hostel students** (anyone who eats at a college or university mess) | Pay for meals they skip, can't prove a wrong charge, wait in long queues, complaints go nowhere | Pay only for what they eat or get rebates for cancelled meals, proof behind every charge with one-click disputes, a quiet time to go, suggestions that learn their routine, complaints that escalate automatically |
| **Mess managers & catering contractors** | Cook a fixed amount and waste food, proxy/shared tokens, paper registers, unpredictable grocery buying | Tomorrow's headcount and a ready shopping list, fraud-proof QR entry, live stock and wastage, an auditable ledger and CSV exports |
| **Kitchen & counter staff** | Rushes at peak hours, no idea how many will turn up | Plates-to-cook per meal, a scanner that decides in under a second, the busiest window to open a second counter |
| **Wardens & hostel administration** | No visibility into the mess, complaints reach them too late | Complaints the mess didn't fix in 48 h land on their desk automatically, full access to the accounts |
| **Mess committees, student councils & parents** | Fees are paid with no idea where the money goes | A public board of income, expenses and wastage that every student can see |

### Personas used in the demo

| Persona | Situation | What they need |
| --- | --- | --- |
| **Aarav, 2nd-year student (pay-per-meal)** | Eats irregularly because of labs; tops up a wallet | Pay only for meals eaten, proof of every charge, a warning before the wallet runs out |
| **Priya, 1st-year student (monthly plan)** | Eats most meals, goes home some weekends | Cancel meals ahead and get money back, quick entry |
| **Raghav Rao, mess manager** | Runs the kitchen and the counters | Know how many will eat tomorrow, what to buy, stop fraud, track money and waste |
| **Dr. Shalini Menon, hostel warden** | Oversees the mess | See complaints the mess ignored, check the accounts |

### Demo accounts available

Open https://smartmess-two.vercel.app/login and click a one-click demo button, or sign in with the details below. Each account comes with about 5 weeks of realistic history.

| Demo button | Persona | Email | Password | What to try |
| --- | --- | --- | --- | --- |
| **Student (Wallet)** | Aarav Sharma — pay-per-meal | `aarav@campus.edu` | `student123` | Smart suggestions (wallet run-out date, Friday-snacks skip habit), rotating QR pass, "Why was I charged?" and a refunded dispute, mess leave |
| **Student (Monthly)** | Priya Iyer — monthly plan | `priya@campus.edu` | `student123` | Skip Saturday breakfast for a ₹30 rebate, upcoming leave with rebates, plan-savings advice, her complaints with staff replies |
| **Mess Admin** | Raghav Rao — mess manager | `admin@campus.edu` | `admin123` | QR scanner, headcount forecast and shopping list, inventory, wastage, complaints and disputes, finance and audit log, CSV exports, settings |
| **Warden** | Dr. Shalini Menon — hostel warden | `warden@campus.edu` | `warden123` | Escalated complaints (including ones she has replied to), the full complaint history with billing disputes, mess accounts, escalation alerts |

_These are demo accounts created by the seed data for evaluation, not real credentials. The live demo resets its data when the server restarts._

## 4. Proposed solution

One web app with three role-based portals (student, mess admin, warden) covering all six areas of the problem statement:

1. **Digital identity & meal authentication** — one account per roll number, one **rotating signed QR pass**, scanner that rejects screenshots, forgeries, duplicates, cancelled meals and empty wallets.
2. **Flexible payments** — monthly subscription *or* prepaid wallet (UPI / card / net banking), full ledger, **"Why was I charged?"** on every deduction with **one-click dispute** and refund.
3. **Real-time tracking & insights** — **personal smart suggestions** (meals you usually skip, when your wallet will run out, which plan is cheaper for you), personal attendance and history, daily turnout, served-vs-planned per meal, **best-time-to-go crowd forecast**, peak-hour detection.
4. **Complaints & feedback** — tickets with remarks and a visible SLA timer, **auto-escalation to the warden after 48 h**, verified 1–5★ ratings (only for meals you were scanned for).
5. **Inventory** — stock levels with minimum-stock alerts, purchases booked as expenses, per-meal cooked vs leftover logs, **tomorrow's forecast turned into a shopping list**.
6. **Financial & operational dashboard** — income, expenses, wallet float, subscription vs wallet mix, cost per meal, rule-based insights, append-only audit log, CSV exports, and a **public transparency board** of income, expenses and wastage for every student.

## 5. Approach and logic

All decisions live in [`lib/logic/`](lib/logic) (one module per concern: `pass`, `meals`, `complaints`, `forecast`, `finance`, `insights`, `suggestions`) and are covered by tests.

**Rotating QR pass**
- Token = `SM1.<studentId>.<window>.<signature>`, where `window = floor(now / 30 s)` and `signature = HMAC-SHA256(APP_SECRET + studentSecret, "pass:<id>:<window>")`.
- The scanner accepts the current or previous window only (≈ 30–60 s of validity), so a forwarded screenshot expires almost immediately. A per-student secret means one leaked code can't forge another student's, and "Reset my pass" rotates that secret to kill every other device.

**Scan decision** (in order): valid signature and window → meal being served now (30 min early entry allowed) → not already served this meal (duplicate blocked and logged) → not cancelled by the student → monthly plan covers it, otherwise wallet ≥ price → charge, write the transaction linked to the scan (time, gate, staff).

**Cancel before cutoff** — each meal has a cutoff enforced on the server. A monthly subscriber who cancels in time gets a configurable rebate in their wallet; undoing it reverses the rebate. Pay-per-meal students simply aren't counted or charged. Multi-day "mess leave" applies the same rule to every meal in the range.

**Headcount forecast** — for each meal tomorrow:
`blended = 0.5 × WMA(last 4 same weekdays, weights 0.4/0.3/0.2/0.1) + 0.5 × (planned students × historical turnout)`, then `cook = ceil(blended × 1.05)` (5 % kitchen buffer).
**Shopping list** = Σ(dish recipe per plate × plates to cook) per ingredient; order enough to keep stock above its minimum, priced per unit.

**Best time to go** — scans from the last 28 days for the same weekday, bucketed per 10 minutes; buckets coloured quiet / moderate / busy relative to the peak; recommended window = quietest bucket at least 20 minutes before closing. A live "entries in the last 10 min" figure is shown while a meal is served.

**48-hour escalation** — every open ticket shows the hours left; when it passes the SLA (configurable) it becomes *escalated*, the warden and student are notified and the audit log records it.

**Transparency** — `income = plan sales + meal charges − cancellation rebates − dispute refunds`; expenses come from salaries, gas, utilities, maintenance and grocery purchases; wastage % = leftover ÷ cooked.

**Smart suggestions (personal model)** — each student gets suggestions learned from *their own* last 4 weeks ([`smartSuggestions`](lib/logic/suggestions.ts)):
- **Attendance model:** for every upcoming meal, `P(eat) = (times eaten on the last 4 same weekdays + 1) / (weeks observed + 2)` (Laplace-smoothed, so a new student isn't judged on no data).
- **Skip nudges:** a meal you skipped on all of the last 3–4 same weekdays → "Skip Wed dinner? Cancel before 5:00 PM to get ₹55 back" with a one-click Skip button. Fewer surprise no-shows also makes the kitchen forecast more accurate.
- **Wallet forecast:** expected spend for the next 7 days = Σ P(eat) × meal price; if the balance runs out first it names the day and a rounded top-up amount.
- **Plan advisor:** prices your last 4 weeks under the other payment model (after rebates) and says which is cheaper and by how much.
- **Dish warning:** an upcoming dish you rated ≤ 2★, at a meal you usually attend.
- Every suggestion states the evidence it used, and nothing is suggested without enough history.

**Insights (admin)** — explainable rules: wastage above 12 %, dishes rated below 3.2★ with at least 5 reviews, items below minimum stock, escalated complaints, and the busiest window to staff a second counter.

**Dish photos** — 46 tagged photos; a new dish gets the photo whose tags best match its name (longest matching phrases win). Admin uploads join the library and are preferred.

## 6. Technology stack

- **Next.js 15** (App Router, Server Components, Server Actions) · **React 19** · **TypeScript**
- **Tailwind CSS** (dark/light theme) · **Recharts** (charts) · **lucide-react** (icons) · **sonner** (toasts)
- **qrcode** (pass rendering) · **html5-qrcode** (camera scanner)
- Node `crypto`: HMAC-SHA256 signed sessions and passes, scrypt password hashing
- Data: a JSON file store ([`lib/db.ts`](lib/db.ts)), auto-seeded with 42 users and 35 days of history
- **Vitest** for unit and integration tests · **ESLint 9** (`next/core-web-vitals`, zero warnings) · **GitHub Actions** CI
- `next/image` for resized, lazy-loaded dish photos (AVIF/WebP)

## 7. How it works (features and usage)

Use the one-click demo buttons on `/login` (accounts and what to try with each are listed in [section 3](#demo-accounts-available)).

**Try the main flow**
1. As a student open **Meal Pass (QR)** — the code and timer refresh every 30 s. Expand "Demo: copy token" and copy it.
2. Log in as admin → **QR Scanner**, paste the token (or use the camera). You get ALLOW and the charge. Paste it again → duplicate blocked. Wait a minute and paste the old one → expired.
3. Back as the student → **Payments & Plan** → **Why was I charged?** shows the scan time, gate and staff; dispute it in one click. As admin → **Complaints & Disputes** → Respond → uphold to refund.
4. Student **Dashboard** → **Smart suggestions**: Aarav (pay-per-meal) sees when his wallet will run out and whether a plan would be cheaper; one-click Skip on meals the model thinks you'll miss.
5. Student **Weekly Menu**: Eat / Skip before cutoff (monthly-plan students see the rebate). **Best Time to Go** shows crowd charts. **Mess Accounts** shows income, expenses and wastage.
6. Admin **Headcount & Forecast** shows tomorrow's plates and the shopping list; **Inventory**, **Wastage**, **Finance & Audit** (CSV export), **Smart Insights**, **Menu Management** (dish photos, uploads), **Mess Settings** (times, prices, rebates, QR period, SLA).
7. Warden **Escalations** lists complaints the mess didn't resolve in 48 h.

**Project layout**
```
app/actions.ts         server actions (auth, meals, wallet, scans, complaints, admin) with input validation
app/student|admin|warden/*   role-based portals (role checked on the server in each layout)
app/api/export         CSV exports (admin/warden only)
app/api/uploads        serves uploaded dish photos (strict filename check)
lib/logic/             domain logic split by concern:
  pass.ts              signed rotating QR tokens and scan rules
  meals.ts             slot times, cutoffs, eat/skip choices
  complaints.ts        disputes, complaint codes, 48 h auto-escalation
  forecast.ts          headcount forecast, shopping list, crowd model
  finance.ts / insights.ts / suggestions.ts   accounts, analytics, personal suggestions
  core.ts              shared lookups with memoised indexes (rebuilt only after a write)
lib/auth.ts            signed session cookies with server-side revocation
lib/rate-limit.ts      sign-in / sign-up / complaint throttling
lib/seed.ts            deterministic demo data
lib/image-library.ts   tagged photo library + name matcher
lib/validate.ts        input validation rules used by every server action
tests/                 86 tests: core logic, input validation, end-to-end server-action workflows
.github/workflows/ci.yml   lint → typecheck → test → build on every push
```

## 8. Running locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local   # set APP_SECRET to a long random string
npm run dev                   # http://localhost:3000
npm test                      # run the test suite
npm run lint && npm run typecheck
npm run build && npm start    # production build
npm run seed                  # clear local data; it re-seeds on next start
```

**Deploying (e.g. Vercel):** import the repository, set the `APP_SECRET` environment variable, deploy. No database setup is needed for the demo.

## 9. Testing

`npm test` runs 86 Vitest tests against a throwaway data store with the clock fixed at lunchtime:
- QR: live token accepted; previous window accepted, older rejected; tampered, forged, malformed tokens rejected; pass reset invalidates old codes.
- Scanning: correct charge linked to the scan, duplicate blocked, plan covers meal, insufficient balance and cancelled meals rejected, no scans outside meal hours.
- Cutoffs and rebates: locked after cutoff, rebate credited and reversed, idempotent cancel, no rebate for pay-per-meal.
- Disputes: one per charge, can't dispute others' or non-meal transactions.
- Escalation after 48 h only for unresolved tickets; forecast buffer; shopping-list maths; crowd window inside serving hours; finance identity; photo matching; password hashing.
- Smart suggestions: learns a weekly skip habit, warns before the wallet runs out, recommends the cheaper plan, makes no guesses without history.
- **End-to-end workflows** ([`tests/actions.test.ts`](tests/actions.test.ts)) call the real server actions with only cookies/headers/redirect stubbed: sign-in sets a valid cookie and opens the right portal; wrong passwords are refused and an account locks after 5 guesses; forged cookies are rejected; signed-out users and students are bounced from admin actions; **pass → scan → duplicate blocked → dispute → warden refund (once only) → audit + notification** across three roles; changing a password revokes the old session; top-ups, settings, menu and stock edits reject bad input without changing data.
- **Invalid and unexpected input** ([`tests/validation.test.ts`](tests/validation.test.ts)): impossible dates (`2026-02-30`), unknown meals, reversed or 30+ day leave, top-ups of `-100`, `NaN`, `Infinity`, `99.5` or a string, half stars, over-long text, unknown categories, leftover > cooked, bad emails and roll numbers, and every mess-settings rule (rebate > price, `25:00`, cutoff after start, QR period of 2 s…). Junk and oversized QR tokens are rejected without crashing.

**Latest run**
```
 ✓ tests/validation.test.ts (41 tests)
 ✓ tests/actions.test.ts (12 tests)
 ✓ tests/core.test.ts (33 tests)
 Test Files  3 passed (3)
      Tests  86 passed (86)
```

Every push runs lint, type-check, tests and a production build in GitHub Actions. The deployed site was also checked by hand: all four demo logins, every student, admin and warden page, the scanner (expired pass rejected), and all five CSV exports.

## 10. Security

- Passwords hashed with scrypt + per-user salt; sessions are HMAC-signed, `httpOnly`, `SameSite=Lax`, `Secure` cookies. The signature covers a per-user session version, so **changing a password signs out every other device**.
- **Brute-force protection:** sign-in is limited to 5 attempts per account and 20 per IP every 10 minutes; sign-ups and complaints are throttled too ([`lib/rate-limit.ts`](lib/rate-limit.ts)).
- **Security headers** on every response ([`next.config.mjs`](next.config.mjs)): Content-Security-Policy (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` (camera only for the scanner), COOP; `X-Powered-By` removed.
- Every server action re-checks the user's role on the server; students can only act on their own data.
- QR passes are signed and short-lived; duplicate scans are blocked and audited.
- Every input is validated on the server by pure functions in [`lib/validate.ts`](lib/validate.ts) (dates, meals, amounts, payment methods, star ratings, text lengths, categories, complaint statuses, stock reasons and quantities, dish ids, settings), and the settings form is all-or-nothing: one bad field rejects the save instead of half-applying it. Uploads are checked for type and size and served only by a strict filename pattern.
- Secrets come from `APP_SECRET` (never committed; `.env*.local` and `data/` are git-ignored). Without it, production uses a random per-process secret rather than a known default.

## 11. Accessibility

- Every form field has a linked label; icon-only buttons have names; option groups use `role="group"` with `aria-pressed`.
- Dialogs are real dialogs (`role="dialog"`, `aria-modal`, labelled by their title), move focus inside on open, return it on close and close with Esc.
- "Skip to content" link, one `h1` per page, `main` landmark, `lang="en"`, visible focus outlines.
- Light theme uses darker accent shades so text meets WCAG AA contrast; the dark theme is the default.
- Animations are switched off for users who prefer reduced motion; the layout is responsive from phone to desktop.

## 12. Assumptions and limitations

- **Payments are simulated** — no real gateway; plug Razorpay/UPI into `topUpAction` / `buyPlanAction`.
- **Storage is a JSON file**, fine for a demo or one server. On serverless hosts (e.g. Vercel) it lives in `/tmp`, so data and uploaded photos reset on cold starts and may differ between instances. Move `lib/db.ts` to Postgres/Supabase for production.
- All times are IST (UTC+05:30). One mess hall, four meals a day.
- Demo data is generated; crowd and forecast numbers come from that synthetic history.
- The forecasts and suggestions are small, explainable statistical models (weighted averages and smoothed frequencies) rather than a large trained model: they run instantly, need no external API keys, and every output can be traced to the data behind it.
- **Dish photos:** 28 come from the [MessMap](https://github.com/SupreethJS/MessMap) reference project (its repository has no licence file); 18 (`u_*` files) are from Unsplash under the Unsplash licence. Replace them with your own if needed, keeping the filenames.

## 13. Live application

**https://smartmess-two.vercel.app** (hosted on Vercel)

Open `/login` and use the one-click demo buttons (Student — Wallet, Student — Monthly, Mess Admin, Warden). The deployed demo resets its data when the server restarts.
