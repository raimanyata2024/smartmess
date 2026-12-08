# SmartMess — Smart & Transparent Campus Mess Management

**Live application:** https://smartmess-two.vercel.app · **Vertical:** Campus

SmartMess is a working mess-management system for college hostels. Students eat with a rotating QR pass that can't be shared, pay by monthly plan or per meal, see exactly why every rupee was charged, and know when the mess is quiet. Managers get headcount forecasts, a ready-made shopping list, inventory, wastage tracking and an auditable ledger, and every student can see where the money goes.

## Screenshots

|                        Student: rotating QR meal pass                         |            Student: weekly menu with Eat / Skip            |
| :---------------------------------------------------------------------------: | :--------------------------------------------------------: |
|           ![Student QR pass](docs/screenshots/student-qr-pass.png)            |     ![Weekly menu](docs/screenshots/student-menu.png)      |
|                 **Student: dashboard and smart suggestions**                  |              **Admin: operations dashboard**               |
|         ![Student dashboard](docs/screenshots/student-dashboard.png)          |  ![Admin dashboard](docs/screenshots/admin-dashboard.png)  |
|            **Admin: complaints with AI triage and safety alerts**             |      **Admin: headcount forecast and shopping list**       |
| ![Complaints with AI triage](docs/screenshots/admin-complaints-ai-triage.png) | ![Headcount forecast](docs/screenshots/admin-forecast.png) |
|              **Admin: smart insights and Gemini weekly report**               |                      **Landing page**                      |
|            ![Smart insights](docs/screenshots/admin-insights.png)             |       ![Landing page](docs/screenshots/landing.png)        |

---

## 1. Chosen vertical

**Campus** — dining services in college hostels (problem statement: _Smart and Transparent Campus Mess Management_).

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

| Outcome                             | How SmartMess measures it                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------- |
| No proxy or duplicate meals         | Rotating signed QR pass; duplicate and expired scans blocked and logged                       |
| Students pay only for what they eat | Cancel before the cutoff for a rebate; every charge linked to a scan, disputable in one click |
| Less food cooked and thrown away    | Next-day headcount forecast with a 5% buffer; wastage % tracked for every meal                |
| Complaints get resolved             | 48-hour timer, then automatic escalation to the warden                                        |
| Fees are trusted                    | Income, expenses and wastage visible to every student                                         |

## 3. Target audience & personas

### Who actually benefits

| Who                                                                   | Today's pain                                                                                           | What SmartMess gives them                                                                                                                                                                                          |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Hostel students** (anyone who eats at a college or university mess) | Pay for meals they skip, can't prove a wrong charge, wait in long queues, complaints go nowhere        | Pay only for what they eat or get rebates for cancelled meals, proof behind every charge with one-click disputes, a quiet time to go, suggestions that learn their routine, complaints that escalate automatically |
| **Mess managers & catering contractors**                              | Cook a fixed amount and waste food, proxy/shared tokens, paper registers, unpredictable grocery buying | Tomorrow's headcount and a ready shopping list, fraud-proof QR entry, live stock and wastage, an auditable ledger and CSV exports                                                                                  |
| **Kitchen & counter staff**                                           | Rushes at peak hours, no idea how many will turn up                                                    | Plates-to-cook per meal, a scanner that decides in under a second, the busiest window to open a second counter                                                                                                     |
| **Wardens & hostel administration**                                   | No visibility into the mess, complaints reach them too late                                            | Complaints the mess didn't fix in 48 h land on their desk automatically, full access to the accounts                                                                                                               |
| **Mess committees, student councils & parents**                       | Fees are paid with no idea where the money goes                                                        | A public board of income, expenses and wastage that every student can see                                                                                                                                          |

### Personas used in the demo

| Persona                                    | Situation                                          | What they need                                                                        |
| ------------------------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Aarav, 2nd-year student (pay-per-meal)** | Eats irregularly because of labs; tops up a wallet | Pay only for meals eaten, proof of every charge, a warning before the wallet runs out |
| **Priya, 1st-year student (monthly plan)** | Eats most meals, goes home some weekends           | Cancel meals ahead and get money back, quick entry                                    |
| **Raghav Rao, mess manager**               | Runs the kitchen and the counters                  | Know how many will eat tomorrow, what to buy, stop fraud, track money and waste       |
| **Dr. Shalini Menon, hostel warden**       | Oversees the mess                                  | See complaints the mess ignored, check the accounts                                   |

### Demo accounts available

Open https://smartmess-two.vercel.app/login and click a one-click demo button, or sign in with the details below. Each account comes with about 5 weeks of realistic history.

| Demo button           | Persona                           | Email               | Password     | What to try                                                                                                                                  |
| --------------------- | --------------------------------- | ------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Student (Wallet)**  | Aarav Sharma — pay-per-meal       | `aarav@campus.edu`  | `student123` | Smart suggestions (wallet run-out date, Friday-snacks skip habit), rotating QR pass, "Why was I charged?" and a refunded dispute, mess leave |
| **Student (Monthly)** | Priya Iyer — monthly plan         | `priya@campus.edu`  | `student123` | Skip Saturday breakfast for a ₹30 rebate, upcoming leave with rebates, plan-savings advice, her complaints with staff replies                |
| **Mess Admin**        | Raghav Rao — mess manager         | `admin@campus.edu`  | `admin123`   | QR scanner, headcount forecast and shopping list, inventory, wastage, complaints and disputes, finance and audit log, CSV exports, settings  |
| **Warden**            | Dr. Shalini Menon — hostel warden | `warden@campus.edu` | `warden123`  | Escalated complaints (including ones she has replied to), the full complaint history with billing disputes, mess accounts, escalation alerts |

_These are demo accounts created by the seed data for evaluation, not real credentials. The live demo resets its data when the server restarts._

## 4. Proposed solution

One web app with three role-based portals (student, mess admin, warden) covering all six areas of the problem statement:

1. **Digital identity & meal authentication** — one account per roll number, one **rotating signed QR pass**, scanner that rejects screenshots, forgeries, duplicates, cancelled meals and empty wallets.
2. **Flexible payments** — monthly subscription _or_ prepaid wallet (UPI / card / net banking), full ledger, **"Why was I charged?"** on every deduction with **one-click dispute** and refund.
3. **Real-time tracking & insights** — **personal smart suggestions** (meals you usually skip, when your wallet will run out, which plan is cheaper for you), personal attendance and history, daily turnout, served-vs-planned per meal, **best-time-to-go crowd forecast**, peak-hour detection.
4. **Complaints & feedback** — tickets with remarks and a visible SLA timer, **auto-escalation to the warden after 48 h**, verified 1–5★ ratings (only for meals you were scanned for). **AI triage (Google Gemini)** gives every new complaint a priority, a one-line summary and a draft reply; **possible food-safety issues (insects, hair, food poisoning) alert the warden immediately** instead of waiting 48 hours.
   **Weekly mess report (Gemini)** — one click turns the week's numbers and students' written comments into a brief for the mess committee: what went well, concerns, and actions for next week.
   **Guest meals** — students book a prepaid meal for a visiting parent or friend before the cutoff; the kitchen's forecast includes them, the guest gets a signed single-use QR, and cancelling before the cutoff refunds the wallet.
5. **Inventory** — stock levels with minimum-stock alerts, purchases booked as expenses, per-meal cooked vs leftover logs, **tomorrow's forecast turned into a shopping list**.
6. **Financial & operational dashboard** — income, expenses, wallet float, subscription vs wallet mix, cost per meal, rule-based insights, append-only audit log, CSV exports, and a **public transparency board** of income, expenses and wastage for every student.

## 5. Architecture

Four diagrams cover the core flows; they are [Mermaid](https://mermaid.js.org/) and render directly on GitHub. The forecast maths is described in section 6.

### 5.1 System overview

One Next.js app serves all three portals. Pages are React Server Components that read data on the server; every write goes through a Server Action that checks the session, the role, the rate limit and the input before touching the data.

```mermaid
flowchart LR
  subgraph Clients["Browsers / phones"]
    S["Student portal"]
    A["Mess admin portal<br/>+ QR scanner"]
    W["Warden portal"]
  end

  subgraph Edge["Vercel edge, Mumbai (bom1)"]
    H["Security headers<br/>CSP, X-Frame-Options, nosniff"]
    IC["Image cache<br/>AVIF / WebP, 30 days"]
  end

  subgraph App["Next.js 15 server, Mumbai (bom1)"]
    RSC["Server Components<br/>pages, read-only"]
    SA["Server Actions<br/>app/_actions/*"]
    API["Route handlers<br/>/api/export CSV, /api/uploads"]
    G["Guard<br/>session cookie, role, rate limit"]
    V["Validation<br/>lib/validate.ts"]
    L["Domain logic<br/>lib/logic/*"]
    AI["Gemini client<br/>lib/ai.ts"]
    DB[("Data store<br/>lib/db.ts<br/>in-memory + JSON file")]
  end

  GEM["Google Gemini API"]
  UN["Unsplash CDN<br/>4K dish photos"]

  S & A & W --> H
  H --> RSC
  H --> SA
  H --> API
  S & A & W -. "dish photos" .-> IC
  IC -. "first request only" .-> UN
  RSC --> G
  SA --> G
  API --> G
  G --> V --> L
  RSC --> L
  L --> DB
  L --> AI
  AI -. "JSON schema, 6-15 s timeout" .-> GEM
  AI -. "no key / error" .-> L
```

### 5.2 Life of a write (every Server Action)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant B as Browser
  participant SA as Server Action
  participant G as Guard
  participant V as Validator
  participant L as Domain logic
  participant D as Data store
  U->>B: clicks a button (e.g. Skip dinner)
  B->>SA: POST with arguments
  SA->>G: requireUser(role)
  alt no session or wrong role
    G-->>B: redirect to /login or own portal
  end
  SA->>G: rate limit (login, sign-up, complaints, reports)
  SA->>V: check input
  alt invalid
    V-->>B: { ok: false, message }
  end
  SA->>L: apply business rule
  L->>D: mutate() - one atomic change + audit entry
  D->>D: bump revision, clear memoised indexes, write file
  SA->>B: revalidatePath + { ok: true, message }
  B->>U: toast, page re-renders with fresh data
```

### 5.3 QR scan at the counter

```mermaid
flowchart TD
  T["Token from camera or paste"] --> K{"Prefix?"}
  K -- "SMG. (guest)" --> GS{"Signature valid?"}
  GS -- no --> D1["DENY: invalid guest pass"]
  GS -- yes --> GU{"Already used<br/>or cancelled?"}
  GU -- yes --> D2["DENY: used / cancelled"]
  GU -- no --> GM{"Today and<br/>this meal?"}
  GM -- no --> D3["DENY: pass is for another meal"]
  GM -- yes --> A1["ALLOW guest<br/>mark used, notify host"]

  K -- "SM1. (student)" --> SG{"HMAC signature<br/>matches?"}
  SG -- no --> D4["DENY: tampered or forged"]
  SG -- yes --> TW{"Current or previous<br/>30 s window?"}
  TW -- no --> D5["DENY: expired screenshot"]
  TW -- yes --> MS{"A meal is<br/>being served?"}
  MS -- no --> D6["DENY: outside meal hours"]
  MS -- yes --> DU{"Already served<br/>this meal?"}
  DU -- yes --> D7["DENY: duplicate, logged"]
  DU -- no --> CX{"Cancelled before<br/>cutoff?"}
  CX -- yes --> D8["DENY: meal was cancelled"]
  CX -- no --> PL{"Monthly plan<br/>active?"}
  PL -- yes --> A2["ALLOW, covered by plan"]
  PL -- no --> WB{"Wallet ≥ price?"}
  WB -- no --> D9["DENY: low balance"]
  WB -- yes --> A3["ALLOW, charge wallet<br/>transaction linked to scan"]
```

### 5.4 Complaint lifecycle with AI triage

```mermaid
flowchart TD
  N["Student files complaint"] --> VAL{"Valid input and<br/>under 5 per hour?"}
  VAL -- no --> R["Rejected with reason"]
  VAL -- yes --> KW["Keyword triage<br/>(always runs)"]
  KW --> GK{"Gemini key set and<br/>valid answer in time?"}
  GK -- no --> USEKW["Use keyword result"]
  GK -- yes --> FLOOR{"Keywords found a safety risk<br/>that Gemini rated lower?"}
  FLOOR -- yes --> RAISE["Keep it critical"]
  FLOOR -- no --> USEAI["Use Gemini result:<br/>priority, summary, draft reply"]
  USEKW --> SAVE["Save ticket with triage"]
  RAISE --> SAVE
  USEAI --> SAVE
  SAVE --> SF{"Possible<br/>health risk?"}
  SF -- yes --> NOW["Alert warden and admin now"]
  SF -- no --> Q["Admin queue, sorted by priority"]
  NOW --> Q
  Q --> RESP["Staff respond<br/>(can use the draft reply)"]
  RESP --> RES{"Resolved within<br/>48 h?"}
  RES -- yes --> DONE["Resolved, student notified"]
  RES -- no --> ESC["Auto-escalate to warden"]
  ESC --> WD["Warden resolves<br/>refund if a dispute is upheld"]
  WD --> DONE
```

## 6. Approach and logic

All decisions live in [`lib/logic/`](lib/logic) (one module per concern: `pass`, `meals`, `complaints`, `triage`, `report`, `guests`, `forecast`, `finance`, `insights`, `suggestions`) and are covered by tests.

**Rotating QR pass**

- Token = `SM1.<studentId>.<window>.<signature>`, where `window = floor(now / 30 s)` and `signature = HMAC-SHA256(APP_SECRET + studentSecret, "pass:<id>:<window>")`.
- The scanner accepts the current or previous window only (≈ 30–60 s of validity), so a forwarded screenshot expires almost immediately. A per-student secret means one leaked code can't forge another student's, and "Reset my pass" rotates that secret to kill every other device.

**Scan decision** (in order): valid signature and window → meal being served now (30 min early entry allowed) → not already served this meal (duplicate blocked and logged) → not cancelled by the student → monthly plan covers it, otherwise wallet ≥ price → charge, write the transaction linked to the scan (time, gate, staff).

**Cancel before cutoff** — each meal has a cutoff enforced on the server. A monthly subscriber who cancels in time gets a configurable rebate in their wallet; undoing it reverses the rebate. Pay-per-meal students simply aren't counted or charged. Multi-day "mess leave" applies the same rule to every meal in the range.

**Headcount forecast** — for each meal tomorrow:
`blended = 0.5 × WMA(last 4 same weekdays, weights 0.4/0.3/0.2/0.1) + 0.5 × (planned students × historical turnout)`, then `cook = ceil(blended × 1.05)` (5 % kitchen buffer).
**Shopping list** = Σ(dish recipe per plate × plates to cook) per ingredient; order enough to keep stock above its minimum, priced per unit.

**Best time to go** — scans from the last 28 days for the same weekday, bucketed per 10 minutes; buckets coloured quiet / moderate / busy relative to the peak; recommended window = quietest bucket at least 20 minutes before closing. A live "entries in the last 10 min" figure is shown while a meal is served.

**48-hour escalation** — every open ticket shows the hours left; when it passes the SLA (configurable) it becomes _escalated_, the warden and student are notified and the audit log records it.

**Transparency** — `income = plan sales + meal charges − cancellation rebates − dispute refunds`; expenses come from salaries, gas, utilities, maintenance and grocery purchases; wastage % = leftover ÷ cooked.

**Smart suggestions (personal model)** — each student gets suggestions learned from _their own_ last 4 weeks ([`smartSuggestions`](lib/logic/suggestions.ts)):

- **Attendance model:** for every upcoming meal, `P(eat) = (times eaten on the last 4 same weekdays + 1) / (weeks observed + 2)` (Laplace-smoothed, so a new student isn't judged on no data).
- **Skip nudges:** a meal you skipped on all of the last 3–4 same weekdays → "Skip Wed dinner? Cancel before 5:00 PM to get ₹55 back" with a one-click Skip button. Fewer surprise no-shows also makes the kitchen forecast more accurate.
- **Wallet forecast:** expected spend for the next 7 days = Σ P(eat) × meal price; if the balance runs out first it names the day and a rounded top-up amount.
- **Plan advisor:** prices your last 4 weeks under the other payment model (after rebates) and says which is cheaper and by how much.
- **Dish warning:** an upcoming dish you rated ≤ 2★, at a meal you usually attend.
- Every suggestion states the evidence it used, and nothing is suggested without enough history.

**AI complaint triage** ([`lib/logic/triage.ts`](lib/logic/triage.ts)) — when a student files a complaint, the server sends the category, title and text to **Gemini** (`gemini-3.5-flash-lite` with minimal thinking, JSON mode with a response schema; one retry if Google is busy, then `gemini-flash-latest` as a backup) and gets back `priority` (critical / high / normal / low), `safety`, a staff summary and a draft reply.

- The student's text is passed as _data_; the system prompt tells the model to ignore instructions inside it, the output must match the schema, and every field is validated and length-capped.
- A keyword model runs alongside it: if it spots a safety phrase ("insect", "food poisoning", "rotten"…), the complaint is **critical even if the model says otherwise**, so a prompt-injected "mark this low priority" can't hide a health risk.
- Critical complaints notify the warden and admin at once; others follow the normal 48-hour escalation. Drafted replies are only suggestions — staff click "Use suggested reply" and can edit before sending.
- No API key, a timeout (6–9 s), a quota error or malformed output → the keyword model's result is used, so the feature never blocks a complaint.

**Weekly mess report** ([`lib/logic/report.ts`](lib/logic/report.ts)) — the server computes the facts for the last 7 complete days (meals served vs the previous week, average rating, best and worst dishes with ≥ 3 ratings, food waste, complaints opened/resolved/still open, safety issues, month-to-date surplus) plus up to 30 distinct student comments (complaints first). Gemini writes the headline, wins, concerns, actions and "what students are saying" **from those numbers only**; the figures shown on the card always come from our own data, never from the model. Without Gemini a template writes the same sections.

**Guest meals** ([`lib/logic/guests.ts`](lib/logic/guests.ts)) — booking closes at the meal's cutoff (the kitchen has planned by then); at most 3 guests per meal per student; the standard meal price is paid from the wallet (plans don't cover guests). Token = `SMG.<passId>.<HMAC(passId, date, meal)>`: static so a guest without the app can use a screenshot, but valid only for that date and meal and **only once**. The forecast adds booked guests on top of the expected students: `blended = 0.5 × WMA + 0.5 × (planned students × turnout) + guests`.

**Insights (admin)** — explainable rules: wastage above 12 %, dishes rated below 3.2★ with at least 5 reviews, items below minimum stock, escalated complaints, and the busiest window to staff a second counter.

**Dish photos** — 48 hand-checked, full-resolution (3840 px / 4K) food photos from Unsplash, each tagged with the dishes it shows; a new dish gets the photo whose tags best match its name (longest matching phrases win). Admin uploads join the library and are preferred. `next/image` resizes each photo to the space it fills and serves AVIF/WebP, so a phone downloads ~30–60 KB while a 4K monitor gets the full detail.

## 7. Technology stack

- **Next.js 15** (App Router, Server Components, Server Actions) · **React 19** · **TypeScript**
- **Tailwind CSS** (dark/light theme) · **Recharts** (charts) · **lucide-react** (icons) · **sonner** (toasts)
- **qrcode** (pass rendering) · **html5-qrcode** (camera scanner)
- Node `crypto`: HMAC-SHA256 signed sessions and passes, scrypt password hashing
- **Google Gemini API** (REST, server-side only) for complaint triage and the weekly report, with rule-based fallbacks
- Data: a JSON file store ([`lib/db.ts`](lib/db.ts)), auto-seeded with 42 users and 35 days of history
- **Vitest** for unit and integration tests · **ESLint 9** (`next/core-web-vitals`, zero warnings) · **Prettier** (checked in CI) · **GitHub Actions** CI
- `next/image` for resized, lazy-loaded 4K Unsplash dish photos (AVIF/WebP)
- **Performance:** server functions run in Vercel's Mumbai region (`bom1`, [`vercel.json`](vercel.json)), next to the users; visited pages stay in the browser's router cache for 30 s (`staleTimes`), so moving between pages is instant; photos are cached at the edge for 30 days and the first one on screen is preloaded. Dish photos are never cropped: the whole dish is shown, with a blurred copy of the photo filling the frame.

## 8. How it works (features and usage)

Use the one-click demo buttons on `/login` (accounts and what to try with each are listed in [section 3](#demo-accounts-available)).

**Try the main flow**

1. As a student open **Meal Pass (QR)** — the code and timer refresh every 30 s. Expand "Demo: copy token" and copy it.
2. Log in as admin → **QR Scanner**, paste the token (or use the camera). You get ALLOW and the charge. Paste it again → duplicate blocked. Wait a minute and paste the old one → expired.
3. Back as the student → **Payments & Plan** → **Why was I charged?** shows the scan time, gate and staff; dispute it in one click. As admin → **Complaints & Disputes** → Respond → uphold to refund.
4. Student **Dashboard** → **Smart suggestions**: Aarav (pay-per-meal) sees when his wallet will run out and whether a plan would be cheaper; one-click Skip on meals the model thinks you'll miss.
5. Student **Weekly Menu**: Eat / Skip before cutoff (monthly-plan students see the rebate). **Best Time to Go** shows crowd charts. **Mess Accounts** shows income, expenses and wastage.
6. Admin **Headcount & Forecast** shows tomorrow's plates and the shopping list; **Inventory**, **Wastage**, **Finance & Audit** (CSV export), **Smart Insights**, **Menu Management** (dish photos, uploads), **Mess Settings** (times, prices, rebates, QR period, SLA).
7. Warden **Escalations & Safety Alerts** lists complaints the mess didn't resolve in 48 h, plus any possible health risk the moment it is reported (the seeded "Small insect in the sambar" shows this).
8. **AI features:** as a student, file a complaint mentioning e.g. "insect in the dal" → it is marked critical and the warden is alerted at once. As admin → **Complaints → Urgent** shows triaged tickets; **Respond → Use suggested reply** fills the draft. **Smart Insights → Generate** writes the weekly mess report.
9. **Guest meals:** student → **Guest Meals** → book dinner for a visitor (₹ from wallet) → copy the demo token → admin **QR Scanner**, choose dinner, paste → ALLOW "guest of …"; a second scan is refused.

**Project layout**

```
app/_actions/          server actions split by user (auth, student, account, admin) with input validation;
                       app/actions.ts re-exports them
app/student|admin|warden/*   role-based portals (role checked on the server in each layout)
app/api/export         CSV exports (admin/warden only)
app/api/uploads        serves uploaded dish photos (strict filename check)
lib/logic/             domain logic split by concern:
  pass.ts              signed rotating QR tokens and scan rules
  triage.ts / report.ts      Gemini complaint triage and weekly report, each with a rule-based fallback
  guests.ts            prepaid guest meals and single-use guest QR
  meals.ts             slot times, cutoffs, eat/skip choices
  complaints.ts        disputes, complaint codes, 48 h auto-escalation
  forecast.ts          headcount forecast, shopping list, crowd model
  finance.ts / insights.ts / suggestions.ts   accounts, analytics, personal suggestions
  core.ts              shared lookups with memoised indexes (rebuilt only after a write)
lib/auth.ts            signed session cookies with server-side revocation
lib/rate-limit.ts      sign-in / sign-up / complaint / report throttling
lib/ai.ts              Gemini client (JSON schema output, timeout, no key → null)
lib/seed.ts            builds the demo database from lib/demo/ (fixed random seed, same data every install):
  demo/data.ts         settings, stock items, dishes with recipes, weekly rotation
  demo/history.ts      35-day meal simulation: scans, charges, cancellations, ratings, cooked vs leftover
  demo/records.ts / operations.ts   complaints and disputes; expenses, stock moves, notifications, audit log
components/            UI split by area: shell + page search, landing + sections, scanner, meal pass, wallet, student requests, menu/stock/admin widgets
lib/image-library.ts   tagged photo library + name matcher
lib/validate.ts        input validation rules used by every server action
tests/                 129 tests: core logic, input validation, AI features (Gemini mocked), guest meals, server-action workflows, UI components + axe
.github/workflows/ci.yml   format → lint → typecheck → test → build on every push
```

## 9. Running locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local   # set APP_SECRET; optionally GEMINI_API_KEY (free at aistudio.google.com)
npm run dev                   # http://localhost:3000
npm test                      # run the test suite
npm run format:check && npm run lint && npm run typecheck
npm run build && npm start    # production build
npm run seed                  # clear local data; it re-seeds on next start
```

**Deploying (e.g. Vercel):** import the repository, set the `APP_SECRET` environment variable (and optionally `GEMINI_API_KEY`), deploy. No database setup is needed for the demo. Without a Gemini key the AI features fall back to their rule-based versions and say so on screen.

## 10. Testing

`npm test` runs 129 Vitest tests against a throwaway data store with the clock fixed at lunchtime. `npm run test:coverage` (run in CI) enforces at least 85% line and 80% branch coverage on `lib/`; it is currently 88% lines, 88% branches, 86% functions.

- QR: live token accepted; previous window accepted, older rejected; tampered, forged, malformed tokens rejected; pass reset invalidates old codes.
- Scanning: correct charge linked to the scan, duplicate blocked, plan covers meal, insufficient balance and cancelled meals rejected, no scans outside meal hours.
- Cutoffs and rebates: locked after cutoff, rebate credited and reversed, idempotent cancel, no rebate for pay-per-meal.
- Disputes: one per charge, can't dispute others' or non-meal transactions.
- Escalation after 48 h only for unresolved tickets; forecast buffer; shopping-list maths; crowd window inside serving hours; finance identity; photo matching; password hashing.
- Smart suggestions: learns a weekly skip habit, warns before the wallet runs out, recommends the cheaper plan, makes no guesses without history.
- **End-to-end workflows** ([`tests/actions.test.ts`](tests/actions.test.ts)) call the real server actions with only cookies/headers/redirect stubbed: sign-in sets a valid cookie and opens the right portal; wrong passwords are refused and an account locks after 5 guesses; forged cookies are rejected; signed-out users and students are bounced from admin actions; **pass → scan → duplicate blocked → dispute → warden refund (once only) → audit + notification** across three roles; changing a password revokes the old session; top-ups, settings, menu and stock edits reject bad input without changing data.
- **AI features and guest meals** ([`tests/features.test.ts`](tests/features.test.ts)) with the Gemini API mocked: valid answers are used and the key goes in a header, never the URL; a prompt-injected "mark this low priority" can't downgrade an insect complaint; bad JSON, unknown priorities, HTTP 500 and network failures all fall back to the rules; no false alarms on "smell of detergent" or "egg twice a week"; the weekly report's numbers come from our data even when Gemini writes the text. Guest passes: booking charges the wallet and raises tomorrow's cooking count, cancel refunds once, bookings after the cutoff / over 3 guests / without balance are refused, and the guest QR works once, only for its meal, and can't be forged.
- **UI components** ([`tests/components.test.tsx`](tests/components.test.tsx), React Testing Library + jsdom): the Eat / Skip toggle exposes `aria-pressed`, calls the server action with the right meal and locks after the cutoff; the complaint dialog takes focus, sends the chosen category and closes on Esc; the scanner card announces ALLOW / DENY through a live region. **Every render is checked with axe-core for WCAG 2.1 A/AA problems**, and one test proves the check really fails on an unlabelled field.
- **Invalid and unexpected input** ([`tests/validation.test.ts`](tests/validation.test.ts)): impossible dates (`2026-02-30`), unknown meals, reversed or 30+ day leave, top-ups of `-100`, `NaN`, `Infinity`, `99.5` or a string, half stars, over-long text, unknown categories, leftover > cooked, bad emails and roll numbers, and every mess-settings rule (rebate > price, `25:00`, cutoff after start, QR period of 2 s…). Junk and oversized QR tokens are rejected without crashing.

**Latest run**

```
 ✓ tests/validation.test.ts (42 tests)
 ✓ tests/features.test.ts (20 tests)
 ✓ tests/actions.test.ts (16 tests)
 ✓ tests/core.test.ts (35 tests)
 ✓ tests/components.test.tsx (14 tests)
 ✓ tests/must.test.ts (2 tests)
 Test Files  6 passed (6)
      Tests  129 passed (129)
Coverage (lib/): Statements 87.67% · Branches 87.57% · Functions 85.92% · Lines 87.67%
```

Every push runs a Prettier format check, lint, type-check, tests with coverage thresholds and a production build in GitHub Actions. ESLint enforces size and complexity limits on all code (tests are exempt only from the per-file limit): cyclomatic complexity ≤ 15, ≤ 5 parameters, nesting ≤ 4, functions ≤ 120 lines and files ≤ 300 lines; the code has no `any`, no `@ts-ignore`, no non-null `!` assertions outside tests (a lookup that must succeed goes through `must()`, which throws a clear "user not found" error), under 1% duplicated lines (jscpd), and each of the three `eslint-disable` lines states its reason (unused ones fail lint). The deployed site was also checked by hand: all four demo logins, every student, admin and warden page, the scanner (expired pass rejected), and all five CSV exports.

## 11. Security

- Passwords hashed with scrypt + per-user salt; sessions are HMAC-signed, `httpOnly`, `SameSite=Lax`, `Secure` cookies. The signature covers a per-user session version, so **changing a password signs out every other device**.
- **Brute-force protection:** sign-in is limited to 5 attempts per account and 20 per IP every 10 minutes; sign-ups and complaints are throttled too ([`lib/rate-limit.ts`](lib/rate-limit.ts)).
- **Security headers** on every response ([`next.config.mjs`](next.config.mjs)): Content-Security-Policy (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` (camera only for the scanner), COOP; `X-Powered-By` removed.
- Every server action re-checks the user's role on the server; students can only act on their own data.
- QR passes are signed and short-lived; duplicate scans are blocked and audited.
- Every input is validated on the server by pure functions in [`lib/validate.ts`](lib/validate.ts) (dates, meals, amounts, payment methods, star ratings, text lengths, categories, complaint statuses, stock reasons and quantities, dish ids, settings), and the settings form is all-or-nothing: one bad field rejects the save instead of half-applying it. Uploads are checked for type and size and served only by a strict filename pattern.
- **AI safety:** the Gemini key stays on the server and is sent in a header; student text is treated as data, model output is schema-checked and length-capped, a safety keyword can raise but never lower a complaint's priority, and drafted replies are never sent without a staff member choosing to.
- Found a problem? See [`SECURITY.md`](SECURITY.md) for how to report it.
- Secrets come from `APP_SECRET` (never committed; `.env*.local` and `data/` are git-ignored). Without it, production uses a random per-process secret rather than a known default.

## 12. Accessibility

- Every form field has a linked label; icon-only buttons have names; option groups use `role="group"` with `aria-pressed`.
- The mobile navigation menu is a modal dialog too: the menu button reports `aria-expanded`, focus moves into the menu, Esc closes it and focus returns to the button.
- Sign-in and sign-up fields carry `autocomplete` hints (WCAG 1.3.5) so password managers and autofill work.
- Dialogs are real dialogs (`role="dialog"`, `aria-modal`, labelled by their title), move focus inside on open, return it on close and close with Esc.
- "Skip to content" link, one `h1` per page, `main` landmark, `lang="en"`, visible focus outlines.
- Light theme uses darker accent shades so text meets WCAG AA contrast; the dark theme is the default.
- Animations are switched off for users who prefer reduced motion; the layout is responsive from phone to desktop.
- Scrollable tables are keyboard-focusable regions; charts carry a text summary for screen readers; table header cells are never empty.
- **Audited with axe-core** (WCAG 2.1 and 2.2 A/AA + best practices) on all 31 pages as student, admin and warden, in light and dark themes: **0 violations**. Lighthouse on the home page: Accessibility 100. Component tests run axe on every render, so regressions fail CI.

## 13. Assumptions and limitations

- **Payments are simulated** — no real gateway; plug Razorpay/UPI into `topUpAction` / `buyPlanAction`.
- **Storage is a JSON file**, fine for a demo or one server. On serverless hosts (e.g. Vercel) it lives in `/tmp`, so data and uploaded photos reset on cold starts and may differ between instances. Move `lib/db.ts` to Postgres/Supabase for production.
- All times are IST (UTC+05:30). One mess hall, four meals a day.
- Demo data is generated; crowd and forecast numbers come from that synthetic history.
- The forecasts and suggestions are small, explainable statistical models (weighted averages and smoothed frequencies) rather than a large trained model: they run instantly, need no external API keys, and every output can be traced to the data behind it.
- **Dish photos** are free-to-use images under the [Unsplash licence](https://unsplash.com/license), loaded from Unsplash's CDN and optimised by `next/image`; none are stored in the repository.
- **AI features need a Gemini API key** (`GEMINI_API_KEY`); without one they use the rule-based fallbacks described above. The keyword triage can't understand negation ("not a hair issue") — that's what Gemini adds.

## 14. Live application

**https://smartmess-two.vercel.app** (hosted on Vercel)

Open `/login` and use the one-click demo buttons (Student — Wallet, Student — Monthly, Mess Admin, Warden). The deployed demo resets its data when the server restarts.
