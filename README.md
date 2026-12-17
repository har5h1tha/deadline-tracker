# Deadline Tracker

Deadline Tracker helps students keep track of assignments, labs, projects, and exams. Users can register, sign in, create and update tasks, search/filter their task list, and see deadlines ordered by urgency.

## Features

- Email-verified registration and login using HttpOnly cookie sessions
- Rotating refresh sessions, logout/password-reset revocation, and password recovery
- Provider-neutral SMTP delivery for verification and reset links
- User-owned task creation, editing, status updates, and deletion
- Task validation and per-user API authorization
- Search, status filters, and urgency summaries in the React dashboard
- JSON API errors and MongoDB-backed persistence

## Technology and structure

- **Frontend:** React, Vite, React Router, Axios
- **Backend:** Node.js, Express, Mongoose, JWT, bcrypt, Nodemailer
- **Database:** MongoDB

```text
client/
  src/
    components/    Reusable dashboard components
    pages/         Authentication and dashboard pages
server/
  src/
    config/        MongoDB connection
    controllers/   Authentication and task handlers
    middleware/    Authentication, validation, and error handling
    models/        User, task, and session schemas
    routes/        Express API routes
    utils/         Deadline urgency calculation
  tests/           API integration and urgency tests
```

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB (local or hosted)

## Setup

Install dependencies from the repository root:

```sh
npm --prefix server install
npm --prefix client install
```

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`. Set:

- `MONGO_URI`: the application's MongoDB connection string
- `JWT_SECRET`: a long, random signing secret
- `CLIENT_ORIGIN`: the allowed frontend origin; defaults to `http://localhost:5173`
- `CLIENT_URL`: frontend base URL used in verification and password-reset links
- `COOKIE_SECURE`: set to `true` when serving over HTTPS; production always requires secure cookies
- `COOKIE_SAME_SITE`: cookie SameSite setting; defaults to `strict`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`: SMTP delivery settings
- `MONGO_URI_TEST`: MongoDB connection string used as the base for a unique temporary test database
- `VITE_API_URL`: API base URL; defaults in the example to `http://localhost:5000/api`

SMTP must use TLS: port `465` uses implicit TLS; other ports require STARTTLS and a valid server certificate. The test harness uses an explicit test-only local SMTP capture override; do not enable that override in deployment.

The API and browser test suites derive unique database names from `MONGO_URI_TEST`, reject using the configured application database, and drop only the temporary database they created. The MongoDB account used for tests must be allowed to create and drop databases. For local testing, for example, use `mongodb://127.0.0.1:27017/deadline_tracker_test`.

## Run locally

From the repository root, start the backend and frontend in separate terminals:

```sh
npm run dev:server
npm run dev:client
```

The API listens on port `5000` by default, and Vite serves the frontend on port `5173`. The root `npm run dev` command starts the backend; use the separate frontend command as shown above.

## Verification commands

```sh
npm test
npm run test:e2e
npm run lint
npm run build
```

`npm test` runs client workflow tests and server API tests. `npm run test:e2e` launches isolated local API, SMTP-capture, and Vite services and runs Playwright in Chromium; install Chromium with `npm --prefix client exec -- playwright install chromium` if needed. Both server test suites require a configured `MONGO_URI_TEST`.

## Known limitations

- No multi-factor authentication or account/email change workflow.
- Email delivery depends on the SMTP provider configured by the deployer.
