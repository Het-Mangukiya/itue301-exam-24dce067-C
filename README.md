# SwiftParcel

SwiftParcel is a React + Vite and Express + MongoDB courier booking and tracking application for the ITUE301 Set A practical examination.

## Prerequisites

- Node.js 20+ and npm
- MongoDB running locally or a MongoDB Atlas connection string

Runtime versions and dependency status are tracked in [TASK_HANDOFF.md](./TASK_HANDOFF.md).

## Setup

1. Install project dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`, set `MONGO_URI`, choose a private random `JWT_SECRET`, and set `PORT` (default example: `5000`). Do not commit `.env`.
3. Seed hubs (including one non-operational hub), or seed full local demo data (hubs, sample customer/agent accounts, and parcels across all statuses):

   ```sh
   npm run seed
   # or for hubs + demo accounts + sample parcels:
   npm run seed:demo
   ```

4. Start the API and frontend in separate terminals:

   ```sh
   npm run dev:backend
   npm run dev:frontend
   ```

   The backend can also be started with `npm start` (or `node server.js` inside `backend/`). The frontend runs at the URL printed by Vite (normally `http://localhost:5173`). Its API base defaults to `http://localhost:5000/api/v1`; set `VITE_API_URL` in the frontend environment if needed.

5. Register a customer from the **Create account** tab in the UI (or `POST /api/v1/auth/register`) and sign in. Public registration always assigns the `customer` role; `npm run seed:demo` also provisions a local `agent` account (`agent@swiftparcel.test`) and sample customer (`customer@swiftparcel.test`) for testing the Agent Panel.

## Project structure

```text
backend/
  events/             shared parcel EventEmitter
  listeners/          asynchronous booking notification listener
  middleware/         request logger, auth, authorization, validation, errors
  models/             Customer, Hub, Parcel Mongoose schemas
  routes/             auth, hubs, parcels REST endpoints
  scripts/            hub and demo seed scripts
  server.js
frontend/
  src/components/     NavBar, ParcelCard, ProtectedRoute
  src/context/        AuthContext
  src/pages/          Login/Register, booking, parcel list, lazy AgentPanel
  src/App.jsx         browser routes and lazy route setup
TASK_HANDOFF.md       implementation status and agent takeover notes
```

## API

All endpoints are under `/api/v1`:

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | Public; always creates a customer |
| POST | `/auth/login` | Public; returns a one-hour JWT |
| GET | `/auth/me` | Authenticated; returns current user profile |
| GET | `/hubs` | Public; cached for 60 seconds |
| PATCH | `/hubs/:id` | Agent; toggle or set operation status |
| POST | `/parcels` | Customer; validates and books a parcel |
| GET | `/parcels` | Agent / Admin; lists all parcels (optional `?status=`) |
| GET | `/parcels/my` | Customer; own parcels, newest first |
| PATCH | `/parcels/:id/cancel` | Customer; owner only, booked parcels only |
| PATCH | `/parcels/:id/status` | Agent; advances one step in the status flow |

The API uses the Richardson Maturity Model **Level 2**: it exposes resource-oriented URIs and uses HTTP methods and status codes to represent operations and outcomes. It does not implement hypermedia controls (HATEOAS), so it does not reach Level 3.

Parcel status changes use conditional database updates, so concurrent agent updates or a cancellation racing with dispatch cannot overwrite a newer status.

## Performance and scaling evidence

Capture measurements from actual builds and requests; do not use estimates as evidence.

### Main JavaScript bundle before/after lazy loading

The eager-loading baseline was measured by temporarily importing AgentPanel directly, then restoring the lazy route; this gives a same-source comparison, not a pre-existing historical build.

| Build | Main JS bundle | Main JS gzip |
|---|---:|---:|
| Before lazy loading (eager AgentPanel) | 218.55 kB | 69.73 kB |
| After lazy loading (current build) | 211.91 kB | 68.77 kB |

The lazy route keeps AgentPanel in a separate 8.00 kB chunk (2.59 kB gzip), fetched only when `/agent` is opened, reducing the initial main JS bundle by 6.64 kB. Vite's normal chunking is used; forcing a manual chunk caused the production HTML to preload AgentPanel eagerly, so that configuration was removed. Capture the build output and a DevTools Network screenshot using Slow 3G showing that the chunk loads only after opening `/agent`.

### Hub response times

Three local `GET /api/v1/hubs` samples were measured with Node.js `fetch` against a temporary MongoDB-backed API. These are client round-trip measurements, not Postman measurements; capture Postman headers/screenshots separately if required for the report.

| Cache state | Sample 1 (ms) | Sample 2 (ms) | Sample 3 (ms) | Average (ms) |
|---|---:|---:|---:|---:|
| MISS | 3.21 | 3.42 | 2.63 | 3.09 |
| HIT | 2.43 | 1.95 | 1.65 | 2.01 |

The HIT average was 2.01 ms versus 3.09 ms for MISS, about 35% faster in this local run because a HIT avoids querying MongoDB; on localhost, HTTP and measurement overhead still make up a significant part of these short times.

### Three-instance scaling analysis

With three backend instances, each process has its own node-cache, so a hub update handled by one instance does not invalidate the other instances' cached copies; replace it with Redis or another shared cache with cross-instance invalidation.
An in-process EventEmitter exists only in the instance that receives a booking, so notifications are not a durable shared work queue; replace it with RabbitMQ, Redis Streams, or Kafka and dedicated consumers.
Stateless API instances should use those shared external services instead of depending on process-local memory.

## Evidence and submission checklist

The application source alone cannot provide authentic environment screenshots or student-specific details. Before submission, capture and add the evidence required by the examination:

- MyParcels page with status badges and the status filter.
- Postman `POST /api/v1/parcels` returning 201.
- Postman 400 or 409 response showing validation/error mapping.
- Build output showing the separate AgentPanel chunk; DevTools Network with Slow 3G showing lazy download.
- Postman `X-Cache: MISS` and then `X-Cache: HIT` headers; update the response-time table above if your exam-environment timings differ from the local samples.
- Server console showing the POST request log before `[NOTIFY] done`.
- MongoDB Compass/Atlas showing a saved Parcel document.
- Public repository with the exact student-specific name and final commit SHA.
- `[RollNo]_SetA_Report.pdf` with the required screenshots.

Keep the evidence and remaining work list current in [TASK_HANDOFF.md](./TASK_HANDOFF.md).

The current student-specific report draft is [24DCE067_SetA_Report.pdf](./24DCE067_SetA_Report.pdf). It includes genuine local browser screenshots and measured results, and clearly lists the faculty-required Postman, DevTools Slow 3G, and Compass screenshots that still need to be attached.
