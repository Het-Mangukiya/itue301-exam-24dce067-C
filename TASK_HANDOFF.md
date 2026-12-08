# SwiftParcel task handoff

This is the single source of truth for project progress and takeover. Update this file when work is completed or validation status changes.

## Source and scope

- Source task: `ITUE301_AWDF - Open-Book Practical Examination (CSPIT, CHARUSAT).pdf` (Set A, SwiftParcel).
- Required stack: React + Vite, Express, MongoDB + Mongoose, JWT, bcrypt, node-cache, Node.js EventEmitter.
- Required MongoDB collection names: `Customer`, `Hub`, `Parcel`.
- No existing application code was present in the workspace when implementation began.
- The exam explicitly permits AI assistance; the student remains responsible for understanding and explaining submitted code.

## Local prerequisite check

| Prerequisite | Check result |
|---|---|
| Node.js | Present: v24.19.0 |
| npm | Present: 11.17.0 |
| `mongod` executable | Present: `/opt/homebrew/bin/mongod` |
| `mongosh` executable | Present: `/opt/homebrew/bin/mongosh` |
| Running MongoDB service | Local `mongod` is currently running on `127.0.0.1:27017` with the existing `/opt/homebrew/var/mongodb` data directory. Started directly because Homebrew refused to start its untrusted MongoDB tap; no tap trust settings were changed. |
| Local application environment | Private `.env` created with mode `0600`, a random JWT secret, and local MongoDB URI; ignored by Git and never publish it. |
| Project npm dependencies | Installed; React Router 7 and bcrypt 6 are in the lockfile. `npm audit` reports zero vulnerabilities. |

## Requirements and implementation status

| Area | Status | Notes |
|---|---|---|
| Project structure and dependency manifests | Implemented | Root npm workspaces for `backend` and `frontend`; lockfile generated. |
| Task 1: React routes, auth state, protected routes | Implemented and browser-checked | Customer and agent sign-in route to the correct page; agent nav omits customer-only links. |
| Task 1: Parcel cards, status filter/cancel, charge estimate | Implemented and browser-checked | Verified `2 kg express = ₹135`, API-backed booking/list, filter behavior, cancel update without refetch. |
| Task 2: API consumption and lazy loading | Implemented and production-browser checked | Separate chunk is absent on login, fetched on `/agent`; loading, generic failure, and 401 logout/redirect states verified. |
| Express REST API and middleware | Implemented; live smoke test passed | 8 endpoints; request logger, JWT guard, role authorization, validation, 404/error handlers. |
| Mongoose schemas and validation | Implemented; schema and live tests passed | Exact collection names, required indexes, validation constraints, and three-hub seed script. |
| Parcel transition concurrency | Implemented; concurrent API tests passed | Conditional updates prevent duplicate agent transitions and cancel/dispatch overwrites. |
| Hub cache and invalidation | Implemented; live timing checks passed | node-cache 60-second TTL; three verified MISS/HIT pairs and invalidation. |
| Async booking notification | Implemented; live timing/error checks passed | Shared EventEmitter; 201 response precedes 2-second notification completion; listener failures are caught. |
| README/run instructions/analysis | Implemented | Includes Richardson level, scaling analysis, and evidence tables. |
| Build, dependency, and API verification | Passed for implemented flows | `npm run build`; `npm audit` zero vulnerabilities; browser checks, schema validators, API edge/concurrency tests, cache measurements, and async-event ordering. |
| Exam-only submission evidence | Not part of current submission | The user specified that the final submission needs the repository link only; screenshots and report evidence are not required for this publication and were not included in the push. |

## Takeover notes

1. Read this file and `README.md` before continuing; update this file after each completed chunk.
2. Read the exam PDF in full if task details are needed. Do not invent Postman timings, screenshots, bundle baselines, MongoDB data, report details, roll number, or final commit SHA.
3. Configure local environment from `.env.example` to `.env`; replace `JWT_SECRET` with a private random value. Never commit `.env`.
4. Install declared packages with `npm install`. Check that MongoDB is actually running before API testing. The smoke-test database is a temporary local database, not an Atlas account.
5. Start API and UI in separate terminals with `npm run dev:backend` and `npm run dev:frontend`.
6. To seed hubs, configure `.env`, then run `npm run seed`.
7. Roll number/batch confirmed as `24DCE067` / `C`; report draft is `24DCE067_SetA_Report.pdf`. The user's current submission direction is repository link only; do not add screenshots or report evidence unless asked again.
8. A local `main` Git repository is initialized and project files are committed. The supplied exam PDF is intentionally excluded from public publication; `.gitignore` keeps it local. Existing local commit: `c3c11021ab7fac75782c7d48381d951c42c5c3c6` (contains the supplied author email; do not publish this history).
9. The user explicitly chose Set A only on `main`, replacing the existing Set B branch, and approved a fresh Set A-only repository history using the GitHub noreply address. The public repository is `https://github.com/Het-Mangukiya/itue301-exam-24dce067-C`; the latest code publication is commit `2647c3ee3f1d8d106502e4cd0e6cc076759514c6`. Keep the existing local commit/history unchanged.
10. Local test setup is currently running: MongoDB on `127.0.0.1:27017`, API on `http://localhost:5000`, and Vite frontend on `http://localhost:5173`. Three sample hubs were seeded. The `.env` is local, private, and ignored by Git; do not copy it to the repository.

## Independent QA pass — 2026-12-08

- Scope: adversarial requirement review of the supplied 7-page Set A PDF, implementation files, production build, and live local API smoke tests. No in-scope reproducible source defect was found in this pass, so no implementation file was changed.
- Build: `npm run build` passed; Vite emitted the lazy `AgentPanel-D9no_F97.js` chunk (0.61 kB / 0.33 kB gzip) and main bundle `index-CD-ncXqo.js` (194.76 kB / 64.01 kB gzip).
- Dependency check: `npm audit --omit=dev` reports zero vulnerabilities.
- Backend syntax: direct `node --check` passed for project backend JavaScript files.
- Live MongoDB/API smoke tests used a project-local temporary MongoDB instance on port 27018, with data and process artifacts removed afterward; no real `.env` was created. Verified public/role-sensitive authentication, 201 registration, 409 duplicate email, malformed JSON 400, missing JWT 401, hub MISS→HIT headers, inoperative-hub and weight 400 paths, forged-charge protection (₹135 for 2 kg express), 200/400 cancel behavior, forward-only status transitions, invalid ObjectId 400, 403 role boundaries, 404 routing, hub cache invalidation, and status/cancel concurrency (one 200 and one 400).
- Remaining evidence gaps: genuine Postman 201 and validation/cache screenshots, a DevTools Network screenshot under Slow 3G, a server-console capture showing POST response log ordering before `[NOTIFY] done`, and a MongoDB Compass/Atlas saved-Parcel screenshot remain user-dependent. The public repository and final SHA are verified and are not pending evidence.

## Latest code publication

- Published the signup/authentication, customer booking and parcel-list UX, agent operations, demo-data seeder, environment examples, and updated run documentation in commit `2647c3ee3f1d8d106502e4cd0e6cc076759514c6`.
- Validation for this code batch passed: production build, `npm audit` (zero vulnerabilities), backend JavaScript syntax checks, `git diff --check`, demo-seeder syntax, Postman JSON syntax, and live API regressions for signup/login/roles, hub-cache invalidation, and parcel access.
- The public `main` branch was verified at the prior published parent before push and advanced normally to the code commit above. `.env`, screenshots, the generated Postman collection, the exam PDF, and personal-email history were excluded from the push.
- The build and live API/frontend were available locally during testing. The repository has no configured Git remote in this checkout; publication used authenticated GitHub HTTPS without changing the existing local `main` history.

## Validation log

- Initial inspection: workspace had only the supplied 7-page exam PDF.
- Initial runtime check: Node.js v24.19.0, npm 11.17.0, `mongod` and `mongosh` executables present.
- Backend JavaScript syntax check: `find backend -name '*.js' -print0 | xargs -0 -n1 node --check` passed.
- Dependency install: first `npm install` timed out and offline cache lacked Rollup; retry completed and installed 233 packages.
- Initial production dependency audit reported 6 advisories (including critical `tar` through bcrypt 5 and high React Router 6); upgraded to bcrypt 6 and React Router 7. Final `npm audit`: zero vulnerabilities.
- Frontend production build: eager baseline 193.94 kB (63.54 kB gzip); lazy main 194.76 kB (64.01 kB gzip), AgentPanel chunk 0.61 kB (0.33 kB gzip). Main-file difference is +0.82 kB because the panel is small; actual production browser check confirmed the chunk is absent on login and loaded only after visiting `/agent`. Removed a manual-chunk configuration after production HTML inspection showed it eagerly preloaded the agent code.
- Browser check passed: unauthenticated `/book` redirects to login; customer booking displays the calculated ₹135 express charge, returned tracking ID, list/filter/cancel updates; non-agent `/agent` access redirects; agent login opens `/agent` without hitting the customer-only parcel API; lazy AgentPanel module was requested on route entry.
- `bcrypt` hash + compare runtime check passed on Node 24.
- Started temporary MongoDB, seeded hubs, and passed API smoke checks covering registration role/hash response, JWT login, protected access, body validation before DB use, inoperative-hub rejection, server-computed express charge, parcel population, cancel rules, agent role access, cache HIT/MISS and invalidation, forward-only status flow, invalid ObjectId handling, 404 JSON, and booking response before notification completion.
- API edge tests passed for empty and malformed JSON bodies (400), duplicate registration (409), invalid/expired JWT tokens (401), and no password exposure. Mongoose schema tests passed for exact collection names, required/enum/min/max/pincode validation, password exclusion, and the customer/createdAt compound index.
- Concurrent status/status and cancel/status API checks each resulted in exactly one successful update and one 400 rejection; no stale transition overwrote another.
- Local Node `fetch` cache round-trip timings (ms): MISS 3.21, 3.42, 2.63 (average 3.09); HIT 2.43, 1.95, 1.65 (average 2.01). Headers were checked for each sample.
- Final API log sample: `[POST] [/api/v1/parcels] [201] [3.07 ms]` precedes `[NOTIFY] done` exactly 2 seconds after the notification starts. Booking returned 201 in 5 ms while ignoring a forged client charge and computing ₹120 server-side.
- Notification listener failure was injected locally and logged without terminating the process.
- Created and validated a four-page draft `24DCE067_SetA_Report.pdf` with genuine browser screenshots and measured local evidence. It explicitly marks Postman, DevTools Slow 3G, and Compass screenshots as pending instead of presenting substitutes as official evidence.
- Public repository publication is complete. Latest code commit: `2647c3ee3f1d8d106502e4cd0e6cc076759514c6` (`https://github.com/Het-Mangukiya/itue301-exam-24dce067-C`). The supplied exam PDF, `.env`, screenshots, and personal-email history are not published. Local `main` remains at `c3c11021ab7fac75782c7d48381d951c42c5c3c6`.
- MongoDB ping initially failed with `ECONNREFUSED`; a temporary local MongoDB instance was started for the smoke test, then both service sessions and test data were stopped/cleaned up.
