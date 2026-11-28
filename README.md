<div align="center">

<a href="docs/media/demo-landing-3d.mp4"><img src="docs/media/demo-landing-3d.gif" alt="The Mezbaan landing page: a live 3D restaurant the camera walks through as you scroll, ending in a top-down view that becomes the host stand" width="100%" /></a>

<sub>The landing page: a live 3D restaurant. Scroll and the camera walks through a service, then rises until the room becomes the host stand. Click for the full-quality video.</sub>

# Mezbaan

**The front-of-house platform for restaurants: the door, the floor and the table on one screen.**

Capital Youth Expo 2026 · Innovation Sprint · Track: Open Innovation

[![CI](https://github.com/ahmedmalik07/cye_hacks/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmedmalik07/cye_hacks/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-0f172a?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-1b2f73?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-btree__gist-1b2f73?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-1b2f73?logo=typescript&logoColor=white)
![Tests](https://img.shields.io/badge/tests-62_unit_%2B_9_e2e-ea6a12)
![License: MIT](https://img.shields.io/badge/license-MIT-4a5468)

[**Live demo**](https://dishly.wyibe.com) · [Watch the demos](#see-it-in-action) · [Screenshots](#screens) · [How it works](docs/DESIGN.md) · [Run it locally](#run-it-locally)

</div>

---

Mezbaan (Urdu for "host") is an operating system for restaurant front of
house. It shows the live room, takes bookings that can never clash, runs a
waiting list on the guest's own phone, learns how long tables take to turn,
and puts no-show tables back on sale by itself.

> **Nobody queues just to order.** A QR on every table; guests order and ask for the bill from their phone.<br/>
> **Less running for your waiters.** Orders, bill requests and waiter calls land on one board.<br/>
> **Never two parties for one table.** The database itself refuses a clash.<br/>
> **A no-show is a table back on sale.** Released after a grace period, offered to the waiting list.<br/>
> **The wait you quote is the wait they get.** Turn times learned from the restaurant's own meals.<br/>
> **Nothing for guests to download.** Booking, waiting list and ordering run in the phone's browser.

All code in this repository was written during the Innovation Sprint build
window (17 to 28 November 2026).

| | |
|---|---|
| **Live site** | https://dishly.wyibe.com |
| **Demo video (2 min)** | _add the video link here_ |
| **Slides** | _add the deck link here_ |
| **Try it** | Sign in with one tap as **Owner** or **Host** on the login page. Credentials [below](#demo-credentials). |

## Contents

- [The problem](#the-problem)
- [See it in action](#see-it-in-action)
- [What Mezbaan does](#what-mezbaan-does)
- [Screens](#screens)
- [How it fits together](#how-it-fits-together)
- [Demo credentials](#demo-credentials)
- [Run it locally](#run-it-locally)
- [Libraries, services and tools used](#libraries-services-and-tools-used-full-disclosure)

## The problem

Restaurants run front of house on disconnected tools: a booking app here, a
chat group for the waiting list, a POS that only knows about bills. None of
them knows the floor. The host can't see which tables are about to free up,
so families are told "45 minutes" and walk away. Two channels book the same
table. A family that doesn't show holds a table for an hour while walk-ins
are turned away.

## See it in action

Every clip below was recorded from the running app on the seeded demo
restaurant. Click any clip for the full-quality MP4.

### The host stand

Sign in as the owner, seat a walk-in of two at the suggested table, slide the
evening forward to see tonight before it happens, then switch to the timeline.

<a href="docs/media/demo-host-stand.mp4"><img src="docs/media/demo-host-stand.gif" alt="Host stand demo: walk-in seated, time slider, timeline view" width="100%" /></a>

### On the guest's phone

<table>
  <tr>
    <th width="33%">Book a table</th>
    <th width="33%">Order from the table QR</th>
    <th width="34%">The kitchen sees it</th>
  </tr>
  <tr>
    <td valign="top"><a href="docs/media/demo-guest-booking.mp4"><img src="docs/media/demo-guest-booking.gif" alt="Guest booking: date, time, party, details, table, confirmed" width="100%" /></a></td>
    <td valign="top"><a href="docs/media/demo-qr-ordering.mp4"><img src="docs/media/demo-qr-ordering.gif" alt="QR ordering: add items and place the order" width="100%" /></a></td>
    <td valign="top"><a href="docs/media/demo-kitchen-board.mp4"><img src="docs/media/demo-kitchen-board.gif" alt="Kitchen board: the new order arrives, preparing, served" width="100%" /></a></td>
  </tr>
  <tr>
    <td valign="top">Pick a time, say who is coming, choose a table. Confirmed with a code in seconds. No account, no app.</td>
    <td valign="top">The table's own QR opens its menu. The order goes straight to the kitchen and marks the table seated.</td>
    <td valign="top">New orders arrive by themselves. Preparing and served move the table on the host's floor.</td>
  </tr>
</table>

## What Mezbaan does

| For | What |
|---|---|
| The host at the door | One screen (`/floor`): the room drawn from above with every table's state, the night's bookings, the waiting list. Pick a guest, tap a table, seated. Walk-in in two taps. |
| Guests | Book online with a WhatsApp number, no account or app (`/r/{slug}/reserve`). Join the waiting list from a QR at the door and wait in the car (`/r/{slug}/waitlist`). A private link to confirm, run late or cancel. At the table, scan its QR to order, ask for the bill or call a waiter (`/t/{code}`). |
| The kitchen and floor staff | An orders board (`/orders`): new orders, preparing, served, and tables asking for the bill or a waiter. |
| The owner | Tables, menu, printable table QR codes, floor plan, hours and closures, pacing, the guest book (VIPs, allergies, visits, no-shows), and Insights: covers, turn times, no-shows, revenue recovered from released tables. |

What makes it more than a booking form:

<details open>
<summary><b>1. Double booking is impossible, not just unlikely.</b></summary>

Every table a booking holds is a time range in Postgres, guarded by an
exclusion constraint (`btree_gist`). Two guests confirming the last table at
the same moment: exactly one wins, the other is offered the next times. An
end-to-end test races five bookings for one table to prove it.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "ReservationTable" ADD CONSTRAINT "ReservationTable_no_overlap"
  EXCLUDE USING gist ("tableId" WITH =, tsrange("blockStart", "blockEnd", '[)') WITH &&)
  WHERE ("active");
```
</details>

<details>
<summary><b>2. It learns your turn times.</b></summary>

From the restaurant's own finished meals it learns, per party size, how long
a table takes from seated, ordered, bill and paid. Each table gets an honest
"free around 9:10 (9:02 to 9:20)" with a confidence level, which tightens as
the meal moves along.
</details>

<details>
<summary><b>3. Allocation that thinks like a host.</b></summary>

Best-fit tables, keeps big tables for big parties, pushes tables together for
a family of nine, holds back a share for walk-ins, and respects kitchen
pacing per time slot.
</details>

<details>
<summary><b>4. No-shows go back on sale.</b></summary>

Reminder before, grace period after, then the table is released and offered
to the waiting list automatically.
</details>

<details>
<summary><b>5. WhatsApp-first.</b></summary>

Confirmations, reminders and "your table is ready" go through the WhatsApp
Cloud API when configured, or wait as one-tap `wa.me` messages the host sends
from their own phone (free, works on day one).
</details>

<details>
<summary><b>6. QR ordering that drives the floor.</b></summary>

A guest's first order marks the table occupied and "ordered"; asking for the
bill turns the tile to Bill; the kitchen marking orders served moves the table
to Eating; Paid with no typed total uses what was ordered. No staff typing, so
the turn-time estimates keep learning.
</details>

<details>
<summary><b>7. CCTV occupancy, never images.</b></summary>

An on-site camera box posts per-table occupancy counts (never images) with a
per-restaurant key the owner issues and can revoke. The host sees "the camera
has seen this table empty"; it can close a paid table by itself only if the
owner switches that on, and never seats anyone. `scripts/cctv-demo.ts` plays
the camera box for demos.
</details>

## Screens

<img src="docs/media/landing.png" alt="Landing page: Fill every table, next to a live 3D model of the restaurant" width="100%" />

<table>
  <tr>
    <td width="50%"><img src="docs/media/host-floor.png" alt="Host stand: the live floor" /><br /><b>Host stand.</b> The live room with every table's state, the night's bookings and the WhatsApp messages to send.</td>
    <td width="50%"><img src="docs/media/host-timeline.png" alt="Host stand: timeline" /><br /><b>Timeline.</b> Every table across the evening: who is eating, who is booked next, where the gaps are.</td>
  </tr>
  <tr>
    <td><img src="docs/media/host-walkin.png" alt="Walk-in dialog" /><br /><b>Walk-in.</b> Tap the party size; the best free tables are suggested first.</td>
    <td><img src="docs/media/insights.png" alt="Insights" /><br /><b>Insights.</b> Utilisation, turn times by party size, no-shows, waiting list accuracy.</td>
  </tr>
  <tr>
    <td><img src="docs/media/floor-plan-editor.png" alt="Floor plan editor" /><br /><b>Floor plan editor.</b> Drag tables to where they stand; add walls, windows, the kitchen.</td>
    <td><img src="docs/media/guest-book.png" alt="Guest book" /><br /><b>Guest book.</b> VIPs, allergies, visits and no-shows, built from bookings automatically.</td>
  </tr>
  <tr>
    <td><img src="docs/media/qr-codes.png" alt="Printable table QR codes" /><br /><b>Table QR codes.</b> One private code per table, ready to print.</td>
    <td><img src="docs/media/login.png" alt="Staff sign in" /><br /><b>Staff sign in.</b> Owner and host roles, with one-tap demo accounts.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%"><img src="docs/media/phone-landing.png" alt="Landing page on a phone" /><br /><sub>Landing page</sub></td>
    <td width="25%"><img src="docs/media/phone-booking.png" alt="Booking on a phone" /><br /><sub>Book a table</sub></td>
    <td width="25%"><img src="docs/media/phone-waitlist.png" alt="Waiting list on a phone" /><br /><sub>Join the waiting list</sub></td>
    <td width="25%"><img src="docs/media/phone-table-order.png" alt="Table ordering on a phone" /><br /><sub>Order at the table</sub></td>
  </tr>
</table>

Every screen is laid out for phones (360 px and up), laptops (1280 x 720) and
large desktop monitors; the host stand is also comfortable on a tablet at the door.

## How it fits together

```mermaid
flowchart LR
  subgraph Guests["Guest's phone"]
    R["/r/slug/reserve<br/>Book a table"]
    W["/r/slug/waitlist<br/>Waiting list"]
    T["/t/code<br/>Order at the table"]
  end
  subgraph Staff["Restaurant"]
    F["/floor<br/>Host stand"]
    O["/orders<br/>Kitchen board"]
    A["/admin<br/>Owner set-up and insights"]
  end
  E["Engine<br/>allocate · policy · predict<br/>waitlist · sweep"]
  DB[("PostgreSQL<br/>no-overlap constraint")]
  WA["WhatsApp<br/>Cloud API or wa.me"]
  CAM["On-site camera box<br/>counts only"]

  R & W & T --> E
  F & O & A --> E
  E <--> DB
  E --> WA
  CAM -- "occupancy key" --> E
  E -. "live revision" .-> F & O
```

The full design: [`docs/DESIGN.md`](docs/DESIGN.md) (engine, algorithm, data
model, limits) and [`docs/HOST_SCREEN.md`](docs/HOST_SCREEN.md) (the host screen).

## Demo credentials

After seeding (see below), the demo restaurant is **Saffron Courtyard**, a
fictional 14-table Islamabad family restaurant with 40 days of history and a
busy evening in progress.

| Role | Email | Password |
|---|---|---|
| Owner (everything) | `owner@mezbaan.demo` | `demo1234` |
| Host (host screen only) | `host@mezbaan.demo` | `demo1234` |

The sign-in page also has one-tap Owner and Host demo buttons.
Guest pages: `/r/saffron-courtyard/reserve` and `/r/saffron-courtyard/waitlist`.

The seeded evening is relative to the time you seed it, so re-run the seed
shortly before a demo.

## Run it locally

Needs Node 20+ and Postgres 14+ with the `btree_gist` extension (it ships
with standard Postgres, Neon, Supabase and Render).

```bash
npm ci
cp .env.example .env            # set DATABASE_URL; AUTH_SECRET for production
npx prisma migrate deploy       # creates tables and the no-overlap constraint
npm run db:seed                 # demo restaurant, staff, history, tonight
npm run dev                     # http://localhost:3000
```

## Tests

```bash
npm test                        # 62 unit tests: allocation, estimates, policy, room projection
npm run typecheck && npm run lint
```

End-to-end (Playwright, against a running server and a local test database):

```bash
createdb mezbaan_test
DATABASE_URL=postgresql://postgres@127.0.0.1:5432/mezbaan_test npx prisma migrate deploy
npm run build
AUTH_SECRET=$(openssl rand -hex 32) DATABASE_URL=postgresql://postgres@127.0.0.1:5432/mezbaan_test npx next start -p 3100 &
E2E_DATABASE_URL=postgresql://postgres@127.0.0.1:5432/mezbaan_test npm run test:e2e
```

The nine e2e tests cover: seating a booking, a walk-in and a pushed-together
group; closed days, pacing and the 360 px phone layout; dragging a waiting
family onto a table and playing the night forward; five guests racing for
one table; a table's full cycle by hand; staff sign-in and role checks; security (401s, cross-site writes refused, CSP); a guest ordering by QR and the floor following; the CCTV feed and its key.
GitHub Actions runs all of it on every push (`.github/workflows/ci.yml`).

## Deploy

Render (web service) + Neon (Postgres), both free tiers. Step by step in
[`docs/DEPLOY.md`](docs/DEPLOY.md); `render.yaml` is the blueprint.

## Project layout

```
prisma/schema.prisma            data model
prisma/migrations/              SQL, including the exclusion constraint
prisma/seed.ts                  demo restaurant
src/lib/reservations/           the engine: allocate, policy, predict, floorState,
                                waitlist, service, sweep, messages, insights, project
src/lib/{auth,jobs,bus}.ts      staff sign-in, job queue, live revision
src/components/host/            host screen: room, timeline, lists, booking panel
src/components/floor/           table dialogs and tiles
src/components/reserve/         guest booking, manage booking, waiting list
src/components/admin/           tables, floor plan editor, rules, guest book
src/app/                        pages and API routes
tests/e2e/                      Playwright
```

## Libraries, services and tools used (full disclosure)

Every external library, API and service, as the rules require.

**Runtime libraries (npm)**

| Package | Version | License | Used for |
|---|---|---|---|
| qrcode | 1.5.4 | MIT | Drawing the printable table QR codes |
| next | 16.4.6 | MIT | Web framework: pages, API routes, server rendering |
| react, react-dom | 19.2.4 | MIT | UI |
| @prisma/client, prisma | 6.19.3 | Apache-2.0 | Database client, schema and migrations |
| zod | 4.6.6 | MIT | Validating every API request body |
| swr | 2.4.2 | MIT | Client-side data fetching and refresh |
| bcryptjs | 3.0.3 | BSD-3-Clause | Hashing staff passwords |
| nanoid | 5.1.16 | MIT | Booking codes and manage-link tokens |
| lucide-react | 0.460.0 | ISC | Icons |
| three | 0.181.2 | MIT | The 3D restaurant on the landing page (WebGL rendering, lighting, post-processing) |
| @react-three/fiber | 9.8.2 | MIT | Drawing the three.js scene from React components |
| clsx, tailwind-merge | 2.1.1, 3.6.0 | MIT | Joining CSS class names |

**Development and test tools**

| Package | Version | License | Used for |
|---|---|---|---|
| tailwindcss, @tailwindcss/postcss | 4.3.2 | MIT | Styling |
| typescript | 5.9.3 | Apache-2.0 | Types |
| vitest | 4.1.12 | MIT | Unit tests |
| @playwright/test | 1.63.0 | Apache-2.0 | End-to-end browser tests |
| eslint, eslint-config-next | 9.39.4, 16.4.6 | MIT | Linting |
| tsx | 4.23.0 | MIT | Running the seed script |
| @types/node, @types/react, @types/react-dom, @types/three | | MIT | Type definitions |

**Database features:** PostgreSQL with the `btree_gist` extension (part of
standard PostgreSQL contrib) for the no-overlap exclusion constraint.

**External APIs (optional, off by default)**

| API | Used for | Without it |
|---|---|---|
| WhatsApp Cloud API (Meta, `graph.facebook.com`) | Sending booking confirmations, reminders and table-ready messages | Messages queue on the host screen as `wa.me` links staff send from their own WhatsApp |

No other third-party API is called. No analytics, no tracking, no AI model
API at runtime: the turn-time estimates are plain statistics (percentiles)
computed from the restaurant's own data.

**Hosting (for the live demo):** Render (web service) and Neon (Postgres).

**Fonts and assets:** Inter (SIL Open Font License), self-hosted at build time
through `next/font`, so the browser never calls Google; icons from Lucide; the
logo is drawn in SVG in `src/components/Brand.tsx`. The 3D restaurant on the
landing page (`src/components/landing/`) is built in code from primitive
shapes and canvas-drawn textures: no 3D model files, no stock images, nothing
loaded from another site. The
screenshots and clips in `docs/media/` were recorded with Playwright from the
running app on the seeded demo data.

**AI assistance:** AI coding assistants (Claude Code) were used while
building, as the rules allow.

## License

MIT
