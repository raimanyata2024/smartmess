# SmartMess — Smart & Transparent Campus Mess Management

A full-stack campus mess system: digital identity with a **rotating QR meal pass**, **monthly plans or pay-per-meal wallets**, real-time meal tracking, **crowd-aware "best time to go"**, complaints that **auto-escalate to the warden**, inventory, a **forecast-driven shopping list**, and a **public income / expense / wastage board** for students.

Built with **Next.js 15 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS · Recharts**. Runs with zero setup: a local JSON data store is auto-seeded with 42 users and 35 days of realistic history on first launch.

```bash
npm install
npm run dev      # http://localhost:3000
```

## Demo accounts (also 1-click buttons on `/login`)

| Role | Email | Password |
| --- | --- | --- |
| Student — pay-per-meal wallet | `aarav@campus.edu` | `student123` |
| Student — monthly plan | `priya@campus.edu` | `student123` |
| Mess admin | `admin@campus.edu` | `admin123` |
| Hostel warden | `warden@campus.edu` | `warden123` |

## ⭐ Stand-out features

| Feature | How it works | Where |
| --- | --- | --- |
| **Moving QR pass** | Token = `SM1.<student>.<30-s window>.<HMAC>` signed with the app secret + a per-student secret. The scanner accepts only the current/previous window, so a forwarded screenshot dies within a minute. One scan per meal (duplicates blocked + logged). "Reset my pass" rotates the student's secret and kills every other device. | `/student/pass`, `/admin/scanner`, `lib/logic.ts → passToken / verifyToken / performScan` |
| **"Why was I charged?"** | Every wallet deduction links to its scan: time, gate, staff member, meal and dish. One click opens a billing dispute; the admin/warden can uphold it and the charge is refunded to the wallet automatically. | `/student/payments`, `/admin/complaints?f=disputes` |
| **Best time to go** | 10-minute crowd buckets from the last 4 weeks of scans for the same weekday, coloured quiet / moderate / busy, with the recommended window and a live "entries in the last 10 min" reading. | `/student/crowd`, dashboard hero |
| Cancel before deadline → money back | Eat / Skip toggle per meal with server-enforced cutoffs. Monthly subscribers get a configurable rebate credited to their wallet; undoing it reverses the rebate. Multi-day "mess leave" too. | `/student/menu`, `/student/my-meals` |
| Tomorrow's forecast → shopping list | Weighted moving average of the last 4 same weekdays (0.4/0.3/0.2/0.1) blended with tomorrow's planned headcount, +5 % buffer; multiplied by each dish's recipe and compared with stock to produce what to buy and its cost. | `/admin/attendance` |
| 48-hour escalation | Open tickets show a countdown; after 48 h (configurable) they become *escalated*, the warden and student are notified and it's written to the audit log. | `/student/complaints`, `/warden` |
| Transparency board | Monthly income (plans + meal charges − rebates/refunds), expenses by category, kg cooked vs wasted and month-on-month comparison — visible to all students. | `/student/transparency`, `/warden/accounts`, landing page |

## Everything else (problem-statement coverage)

1. **Digital identity & meal authentication** — registration with roll number, signed session cookies, role-based portals (student / admin / warden), camera scanner (`html5-qrcode`) with manual fallback, checks for plan validity, wallet balance, cancelled meals and duplicates.
2. **Flexible payments** — monthly subscription or prepaid wallet, top-ups via UPI/Card/NetBanking (demo gateway — plug Razorpay into `topUpAction`), full transaction ledger.
3. **Tracking & insights** — personal attendance chart, scan history and food-saved counter for students; daily turnout, served-vs-planned per slot, peak hours for managers.
4. **Complaints & feedback** — categorised tickets with remarks, status, SLA timer, admin broadcast announcements, in-app notifications; verified 1–5★ ratings (only for meals you were scanned for) and low-rating alerts.
5. **Inventory** — stock levels, minimum-stock alerts, purchase / consumed / wasted / adjust movements, purchases auto-booked as expenses; per-meal cooked vs leftover logs with wastage %.
6. **Financial & operational dashboard** — revenue mix, wallet float, top-up methods, expenses, cost per meal, rule-based AI insights, append-only audit log and CSV exports (transactions, scans, expenses, wastage, audit).

Also included from the MessMap reference: landing page with live menu, weekly signature menu, dining timings & FAQ; 7-day rolling menu editor that notifies students; dish library; light/dark theme; mobile drawer navigation.

## Project layout

```
app/
  actions.ts            all server actions (auth, meals, wallet, scans, complaints, admin)
  page.tsx              public landing page
  login/ register/      auth pages with demo buttons
  student/*             student portal (dashboard, pass, menu, my-meals, crowd, payments, feedback, complaints, transparency…)
  admin/*               admin portal (dashboard, scanner, menus, attendance, food-records, inventory, complaints, ratings, finance, insights, students, settings)
  warden/*              warden portal (escalations, all complaints, accounts)
  api/export/route.ts   CSV exports
lib/
  logic.ts              QR signing/verification, charging, cutoffs, forecast, shopping list, crowd model, finance, escalation
  seed.ts               deterministic demo data generator
  db.ts                 JSON file store (swap for Postgres/Supabase in production)
  auth.ts, crypto.ts    HMAC-signed sessions, scrypt password hashing
components/             shell (sidebar/header), charts, student/admin interactive widgets
```

## Dish photo library

- **46 photos** in `public/images/dishes/`, each tagged by what it actually shows (`lib/image-library.ts`): 28 menu-chart photos from the [MessMap](https://github.com/SupreethJS/MessMap) reference project and 18 real photos from Unsplash (files prefixed `u_`).
- **Auto-match:** when an admin adds a dish, the name is matched against the tags (e.g. "Kadai Paneer & Butter Naan" → paneer tikka, "Vada Pav" → pav bhaji). The add-dish form previews the match live and lets you pick another photo from the library.
- **Uploads grow the library:** admins can upload a JPG/PNG/WebP (≤ 3 MB) from *Menu Management*. It's tagged from its label, preferred over stock photos, and automatically applied to existing dishes that had no photo and to future dishes with similar names. Uploaded files live in `data/uploads/` and are served from `/api/uploads/…`.
- Dishes with no match fall back to an emoji card.

Unsplash photos are free to use under the Unsplash licence. The MessMap repository has no licence file, so confirm you may reuse its images before publishing (or replace them with your own, keeping the filenames).

## Configuration

Copy `.env.example` to `.env.local` and set `APP_SECRET` (signs sessions and QR passes). Meal times, cutoffs, prices, rebates, QR rotation period and escalation hours are editable in **Admin → Mess Settings**. `npm run seed` clears the data so it re-seeds; there's also a reset button in settings.

> **Production note:** the JSON store is perfect for demos and a single server. On Vercel it lives in `/tmp` and resets on cold starts — move `lib/db.ts` to Postgres/Supabase for real deployments.
