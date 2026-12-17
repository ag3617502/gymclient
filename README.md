# IronDesk Web (frontend)

The React web app for IronDesk, a multi-tenant gym management system. Gym owners and staff use it to manage members, plans, fees, check-ins and reports. It works on desktop and mobile.

**Stack:** React 18 · Vite 6 · Tailwind CSS v4 · React Router 6 · Recharts · Axios · lucide-react · react-hot-toast

> Backend / API docs: [../server/README.md](../server/README.md)

---

## Contents

- [Getting started](#getting-started)
- [Scripts & configuration](#scripts--configuration)
- [Screenshots](#screenshots)
  - [Login & signup](#login--signup)
  - [Dashboard](#dashboard)
  - [Members](#members)
  - [Member profile](#member-profile)
  - [Fee alerts](#fee-alerts)
  - [Payments](#payments)
  - [Analytics](#analytics)
  - [Check-ins](#check-ins)
  - [Plans](#plans)
  - [Settings](#settings)
  - [Mobile](#mobile)
- [Who sees what](#who-sees-what)
- [Project structure](#project-structure)
- [Design system](#design-system)
- [Conventions](#conventions)

---

## Getting started

The API must be running first (see the [server README](../server/README.md)). The quickest way is `cd server && npm run dev:memdb`.

```bash
cd client
npm install
npm run dev          # http://localhost:5173
```

Log in with **owner@ironforge.demo / Demo@1234**. In development, the login page has a one-click "Dev demo" button that fills these in.

If port 5173 is busy, run `npx vite --port 5174`.

## Scripts & configuration

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload. `/api` is proxied to `http://localhost:5000` |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |

| Env variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api` | API base URL. Keep the default when the app and API are served from the same site (recommended, because the auth cookie is SameSite=Strict). |

The dev proxy is set in [vite.config.js](vite.config.js). The app never stores the auth token in JavaScript. The browser sends it automatically as an httpOnly cookie.

---

## Screenshots

All screenshots use the demo gym *Iron Forge Fitness*, logged in as the owner.

### Login & signup

A new gym registers in one step. That creates its own private workspace, an owner account and four starter plans.

| Login | Register a gym |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Register](docs/screenshots/02-register.png) |

### Dashboard

The day at a glance:
- red/orange/yellow **fee alert** tiles
- active members
- revenue this month vs last month
- **how many members have fully paid**
- pending dues (partial / unpaid)
- fee-status split, today's check-ins and recent payments

Every tile links to the matching filtered list.

![Dashboard](docs/screenshots/03-dashboard.png)

### Members

Search by name, phone, email or member code. Filter by **status** (active, expiring soon, expired, no plan), **fee status** (paid, partial, unpaid) and **plan**. Sort by newest, name, expiry date or **highest paying**. Each row shows the current plan, days left with its colour, fee status, amount due and lifetime total paid.

![Members](docs/screenshots/04-members.png)

**Expiring soon** filter, here memberships ending within 5 days:

![Members, expiring filter](docs/screenshots/05-members-expiring-filter.png)

**Add member.** Create the member and, optionally, sell their first plan and record the first payment in the same step. Leave the amount at 0 if the fee is still pending.

![Add member modal](docs/screenshots/08-add-member-modal.png)

### Member profile

Everything about one client:
- lifetime **total paid**, number of purchases and pending dues
- every subscription with each individual payment (date, mode, reference)
- **plans taken**: how many times each plan was bought and how much was paid for it
- profile and visit history

From here you can check the member in, collect a due, renew, edit or archive.

![Member detail](docs/screenshots/06-member-detail.png)

**Renew / new plan.** If no start date is given, the new plan starts the day after the current one ends.

![Renew plan modal](docs/screenshots/07-renew-plan-modal.png)

### Fee alerts

The notification centre for memberships that are ending or have ended. Colours always come with an icon and a text label:

| Colour | Meaning |
|---|---|
| 🔴 **Red** | Expired (within the chosen window, not renewed) or ends **today** |
| 🟠 **Orange** | Ends in **1–2 days** |
| 🟡 **Yellow** | Ends in **3–5 days** |

Click a band to filter. You can also change "ending within" (2–30 days) and "include expired in last" (0–60 days). Each member has buttons to **call**, **send a WhatsApp reminder** (pre-filled message with plan, end date and due amount), **collect the due fee** and **renew**. The count also shows as a badge in the navigation.

![Fee alerts](docs/screenshots/09-fee-alerts.png)

Filtered to **orange** only:

![Fee alerts, orange](docs/screenshots/10-fee-alerts-orange.png)

### Payments

For owners and managers. Three views, all with filters for **month**, date range, **plan**, **amount range**, payment mode and fee status, plus **CSV export** of every matching row.

**Member-wise spend.** Which member paid how much in total, which plans they took and how many times (e.g. *Quarterly ×2*), months bought, and dues. Sort by highest paid, most purchases or highest due.

![Payments, member-wise spend](docs/screenshots/11-payments-member-spend.png)

**Transactions.** Every individual payment, with total collected and average payment for the filtered range.

![Payments, transactions](docs/screenshots/12-payments-transactions.png)

**Plans sold.** Every subscription sold, with discount, period, fee status and paid / total.

![Payments, plans sold](docs/screenshots/13-payments-plans-sold.png)

### Analytics

For owners and managers. Range: 3, 6, 12 or 24 months, or custom dates.
- Revenue collected, average per month, new members, **renewal rate**
- **Revenue by month** trend
- **Best-paying plans**, ranked by money actually collected, with a scorecard of sales, members and value per month, which shows the highest-paying scheme
- **What time new members join**: sign-ups by hour, with the busiest and quietest hours called out
- **Peak training hours**: check-ins by hour, with an off-peak suggestion
- New members per month, busiest weekdays, payment modes, member goals

Every chart has a **Table** toggle that shows the exact numbers.

![Analytics](docs/screenshots/14-analytics.png)

### Check-ins

Front-desk screen. Search a member and check them in with one click. Expired members are blocked, and double check-ins within 30 minutes are prevented. The list shows check-ins for any day. These check-ins feed the peak-hours report.

![Check-ins](docs/screenshots/15-check-ins.png)

### Plans

The membership packages a gym sells, with live **active members, number sold and revenue** per plan. Plans that have been sold are deactivated instead of deleted, so history stays correct.

![Plans](docs/screenshots/16-plans.png)

### Settings

Owner only: gym profile (timezone and currency drive the dates and reports), password change, and **team & roles** (add managers or front-desk staff, change roles, deactivate).

![Settings](docs/screenshots/17-settings.png)

### Mobile

On phones the layout becomes a top bar, a slide-in menu and a bottom tab bar (Dashboard, Members, Fee Alerts, Check-ins). Tables become cards and modals open as bottom sheets.

| Dashboard | Fee alerts | Members | Analytics | Menu |
|---|---|---|---|---|
| ![Mobile dashboard](docs/screenshots/m-dashboard.png) | ![Mobile fee alerts](docs/screenshots/m-fee-alerts.png) | ![Mobile members](docs/screenshots/m-members.png) | ![Mobile analytics](docs/screenshots/m-analytics.png) | ![Mobile menu](docs/screenshots/m-menu.png) |

---

## Who sees what

The UI hides what a role can't use, and the API enforces the same rules.

| Screen | Owner | Manager | Front desk |
|---|:-:|:-:|:-:|
| Dashboard | ✅ | ✅ | ✅ (no revenue tile) |
| Members, member profile, fee alerts, check-ins | ✅ | ✅ | ✅ |
| Plans | ✅ edit + delete | ✅ edit | 👁 view |
| Payments, Analytics | ✅ | ✅ | ❌ |
| Settings (gym, staff) | ✅ | ❌ | ❌ |
| Delete a payment entry | ✅ | ❌ | ❌ |

## Project structure

```
src/
├── main.jsx                 router, auth provider, toaster
├── App.jsx                  routes, lazy-loaded pages, role-protected routes
├── index.css                Tailwind v4 theme tokens (colours, fonts) + base styles
├── context/AuthContext.jsx  session (user, tenant), login/register/logout, can(...roles)
├── hooks/useFetch.js        GET with params, ignores stale responses; useDebounced
├── lib/
│   ├── api.js               axios instance (withCredentials), 401 handler, errorMessage, cleanParams
│   ├── format.js            money (per-gym currency), dates, labels
│   └── csv.js               CSV export (formula-injection safe), fetch all pages
├── components/
│   ├── ui.jsx               Button, Card, StatCard, Input, Select, Segmented, Modal, Table, Badge, BandBadge, Pagination…
│   ├── Layout.jsx           sidebar / mobile drawer / bottom tabs, fee-alert badge
│   ├── charts.jsx           Bars, RankBars, Trend, SplitBar (Recharts)
│   └── modals.jsx           MemberFormModal, SubscriptionModal, PaymentModal
└── pages/                   AuthPage, Dashboard, Members, MemberDetail, FeeAlerts, Payments, Analytics, Attendance, Plans, Settings
docs/screenshots/            images used in this README
```

## Design system

A dark, high-contrast "gym floor" look, defined as Tailwind v4 theme tokens in [src/index.css](src/index.css).

| Token | Value | Use |
|---|---|---|
| `ink` | `#0a0a0b` | page background |
| `surface` / `surface-2` | `#141417` / `#1b1b1f` | cards, inputs |
| `line` | `#2a2a30` | borders, gridlines |
| `fg` / `muted` | `#efeff1` / `#9c9ca3` | text |
| `volt` | `#c6ff00` | brand accent, primary buttons, single-series charts |
| `blaze` | `#ff6b1a` | secondary accent |
| `critical` / `serious` / `warning` / `good` | red / orange / yellow / green | fee bands and status only, always paired with an icon + label |

- **Fonts:** *Bebas Neue* for headings and big numbers, *Inter* for everything else.
- **Charts:** single-series charts use volt, with the peak bar highlighted. The categorical colours for payment modes (`#338ced`, `#e76624`, `#00a888`) were checked for colour-blind separation and contrast on the dark surface. Every chart has a table view.
- **Accessibility:** visible focus rings, `aria-label` on icon buttons, Esc closes modals, reduced-motion respected, and colour never carries meaning alone.

## Conventions

- Filters live in the **URL query string** (`?status=expiring&feeStatus=unpaid`), so a filtered view can be bookmarked, shared or reloaded.
- Pages fetch with `useFetch(url, params)`. Pass `null` as the URL to skip a fetch.
- Calendar dates (plan start/end, DOB) are formatted in UTC; timestamps (payments, check-ins) in local time. See [lib/format.js](src/lib/format.js).
- Show server error messages with `toast.error(errorMessage(err))`.
- **Regenerating screenshots:** start the API with `npm run dev:memdb` and the client, then capture each page at 1440 px width (desktop) and 390 px (mobile). Save them under `docs/screenshots/` with the same file names.
