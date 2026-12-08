# SwiftParcel

## Teacher demo login

| Role | Email | Password |
|---|---|---|
| Admin | admin@swiftparcel.test | SwiftParcelDemo!2026 |
| Customer | customer@swiftparcel.test | SwiftParcelDemo!2026 |
| Agent | agent@swiftparcel.test | SwiftParcelDemo!2026 |

These public demo logins are created on a **fresh local database** using the example environment. For the existing Atlas database, use the separately supplied private teacher handoff.

Roll: **24DCE091**. Batch: **5CE2-A**. Set A.


Courier booking and tracking. React + Express + MongoDB.

## Run

Requires Node.js 22+ and MongoDB or Atlas.

```sh
npm run setup
```

Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET` (32+ characters) and `PORT=4000`. Copy `frontend/.env.example` to `frontend/.env.local`.

The current workspace already has a configured environment. Keep it; do not commit `.env` files.

```sh
npm run seed
cd backend
node createAdmin.js
cd ..
npm run dev
```

Open **http://localhost:5173/**.

## Pages

| URL | Page |
|---|---|
| `/` or `/welcome` | Landing and price estimate |
| `/login` | Sign in or create account |
| `/book` | Route, parcel and review |
| `/my-parcels` | Customer parcels |
| `/admin` | Admin parcel operations |
| `/admin/hubs` | Admin hub management |
| `/agent` or `/agent/hubs` | Agent operations |
| `/design-system.html` | Design reference |

Customers register through the sign-in page. For a local admin, run `node createAdmin.js` from `backend`; credentials stay in the ignored environment file. Registration cannot create agents or admins.

## Build

```sh
npm run build
```

Backend alone: `cd backend` then `npm start` (or `node server.js`). Frontend alone: `cd frontend` then `npm run dev`.

Prices: â‚¹50 + â‚¹20/kg; express multiplies by 1.5. The server verifies the charge. Parcel drafts are not saved bookings until confirmation.

Parcel records highlight origin/destination and show hub, weight, service and charge. Hover or focus a tracking ID to copy it. Tracking opens a separate status-colored panel. Booking service lists expand inline so they do not overlap the navigation buttons.

Earlier exam measurements and submission notes are preserved in **EXAM_NOTES.md**. They predate later UI changes. Design decisions are in `PRODUCT.md`, `DESIGN.md` and `design/ASSETS.md`.

## API maturity

Richardson Level 2: resource URLs, HTTP methods and meaningful status codes. The API does not implement Level 3 hypermedia links. Base URL: `http://localhost:4000/api/v1`. Import the collection and environment from `postman/` for API requests.

## Bundle size

Controlled eager/lazy comparison captured on 8 December before later UI refinements; these are historical measurements, not the final interface bundle size.

| Build | Main JS bytes | Gzip bytes |
|---|---:|---:|
| Eager AgentPanel | 216,517 | 69,477 |
| Lazy AgentPanel | 214,835 | 69,400 |

The lazy build emits AgentPanel as a separate dynamic chunk. `evidence/build-lazy.txt` records the original comparison; `evidence/build-submission.txt` records the latest build.

## Cache response times

Actual Node fetch wall-clock measurements against the local API backed by Atlas; **not Postman timings**. Cache TTL is 60 seconds and a hub write invalidates the shared key within this process.

| Run | MISS (ms) | HIT (ms) |
|---|---:|---:|
| 1 | 69.15 | 3.47 |
| 2 | 120.24 | 3.36 |
| 3 | 85.51 | 2.20 |
| Average | 91.63 | 3.01 |

Cached responses were faster in these three local samples because they avoided the database read.

## Three-instance scaling

Each process has its own node-cache, so invalidation in one instance leaves stale entries in the others.
Use shared Redis with coordinated invalidation instead.
An in-process EventEmitter loses pending notifications on restart and cannot coordinate work between instances.
Use a durable queue with independent workers, retries and idempotency, plus an outbox for reliable delivery from database writes.
Keep API instances stateless by storing durable data and shared work outside each process.

## Submission report

`24DCE091_SetA_Report.docx` contains the current customer screenshot and recorded API, cache, bundle, notification and database evidence. The supplied Postman collection supports the assignment's Postman captures. The report labels exported evidence accurately; exports do not replace the specifically requested Postman, Slow 3G Network or Atlas/Compass screenshots.
