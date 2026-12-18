# Deadline Tracker

A MERN app that helps students manage assignments, labs, projects, and exams by deadline and urgency.

## Features

- Email verification, login, and password reset
- Create, edit, search, filter, complete, and delete tasks
- Task summaries and urgency-based ordering
- Secure cookie sessions and user-specific task access

## Technology

MongoDB · Express · React · Node.js · Mongoose · JWT · Nodemailer

## Project structure

```text
client/
  src/
    components/    Reusable UI: tasks, forms, modal, toolbar, and stats
    pages/         Login, registration, dashboard, and account recovery
  e2e/             Playwright browser tests
server/
  src/
    config/        MongoDB connection
    controllers/   Auth and task request handling
    middleware/    Authentication, cookies, validation, and errors
    models/        User, session, and task schemas
    routes/        REST API routes
    utils/         Email delivery and urgency calculation
  tests/           API and urgency tests
```

## Setup and run

Requirements: Node.js 20.19+ (or 22.12+) and MongoDB.

1. Install packages:
   ```sh
   npm --prefix server install
   npm --prefix client install
   ```
2. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`. Configure MongoDB, `JWT_SECRET`, SMTP settings, and API/client URLs. SMTP must support TLS. Never commit `.env` files.
3. Run these commands in separate terminals:
   ```sh
   npm run dev:server
   npm run dev:client
   ```
4. Open `http://localhost:5173`.

Run checks with `npm test`, `npm run test:e2e`, `npm run lint`, and `npm run build`. Tests use `MONGO_URI_TEST` and create a uniquely named temporary database.

## Screenshots

<details>
<summary>Authentication and account recovery</summary>

![Login](screenshots/login.png)
![Login with invalid email](screenshots/login-invalid-email.png)
![Forgot password](screenshots/forgot-password.png)
![Registration with duplicate account message](screenshots/registration-duplicate-account.png)
![Login requiring email verification](screenshots/login-email-unverified.png)
![Verification email](screenshots/verification-email.png)
![Verification pending](screenshots/verification-pending.png)
![Verification successful](screenshots/verification-success.png)

</details>

<details>
<summary>Tasks and dashboard</summary>

![Empty dashboard](screenshots/dashboard-empty.png)
![Create task form](screenshots/task-create-form.png)
![Dashboard with tasks](screenshots/dashboard-tasks.png)
![Pending filter with no matching tasks](screenshots/filter-pending-empty.png)
![In-progress task filter](screenshots/filter-in-progress.png)
![Completed task filter](screenshots/filter-completed.png)

</details>

## Demo

- **Video walkthrough:** [Watch on Google Drive](https://drive.google.com/file/d/1QCKI7tJS0OH3TdPPbxwQ-9pPFHe4lrO-/view?usp=sharing)

## AI development with Code0

Code0 helped me:

- Find and fix a React blank-page issue caused by a missing component export.
- Improve project setup, documentation, and API error handling.
- Build email verification, password recovery, and cookie-based sessions.
- Add API, React workflow, and browser end-to-end tests.

## Links

- **GitHub:** https://github.com/har5h1tha/deadline-tracker
