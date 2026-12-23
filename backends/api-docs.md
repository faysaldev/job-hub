# JobHub API

Base URL: `/api/v1`. The exact fields of each request are defined by the Zod schemas in
`src/domains/*/*.validation.ts` (or beside the route), which are the source of truth.

## Conventions

- **Sign-in:** send `Authorization: Bearer <access token>`. Access tokens last 15 minutes; `POST /auth/refresh`
  exchanges the HTTP-only refresh cookie for a new one. A refresh token that was already replaced closes the session.
- **Success:** `{ "statusCode": 200, "status": "OK", "message": "...", "data": ... }`. Lists add `pagination`.
- **Errors:** the same envelope with a 4xx/5xx status. Validation errors list each field and message.
  Common codes: 400 invalid input, 401 not signed in, 403 not allowed, 404 not found, 409 conflicts with the current
  state, 413 too large, 429 too many requests, 503 a required service is unavailable.
- **Salary filters** on `GET /job` (`minSalary`, `maxSalary`, `salaryRanges`) are yearly amounts, compared with every
  pay period (40 hours a week, 52 weeks) in one `currency` (default `USD`).
- **Uploads:** `POST /assets/uploads` returns a URL valid for 90 seconds. `PUT` the file there with exactly the returned
  headers and the declared size, then call `POST /assets/uploads/:id/complete`.
- `POST /stripe/webhook` is called by Stripe only and verified by signature.

## Account

| Method | Path | Who |
|---|---|---|
| `GET` | `/users/self/in` | signed in |
| `PATCH` | `/users/update` | signed in |
| `PATCH` | `/users/change-password` | signed in |
| `DELETE` | `/users/delete-profile` | signed in |
| `GET` | `/users/export` | signed in |
| `GET` | `/users/blocked` | signed in |
| `PUT` | `/users/blocked/:userId` | signed in |

## Sign-in

| Method | Path | Who |
|---|---|---|
| `POST` | `/auth/register` | anyone |
| `POST` | `/auth/verify-email` | anyone |
| `POST` | `/auth/login` | anyone |
| `POST` | `/auth/forgot-password` | anyone |
| `POST` | `/auth/reset-password` | anyone |
| `POST` | `/auth/resend-verification` | anyone |
| `POST` | `/auth/refresh` | anyone |
| `POST` | `/auth/logout` | anyone |
| `DELETE` | `/auth/delete/:userId` | admin |

## Seeker profiles

| Method | Path | Who |
|---|---|---|
| `GET` | `/job-seekers/activities` | signed in |
| `POST` | `/job-seekers` | seeker |
| `GET` | `/job-seekers/profile` | seeker |
| `GET` | `/job-seekers/all` | anyone |
| `GET` | `/job-seekers/:id/engagement` | recruiter |
| `PATCH` | `/job-seekers/:id/engagement` | recruiter |
| `GET` | `/job-seekers/:id` | anyone |
| `PUT` | `/job-seekers` | seeker |

## Companies and teams

| Method | Path | Who |
|---|---|---|
| `POST` | `/recruiter-company` | recruiter |
| `GET` | `/recruiter-company/team` | recruiter |
| `POST` | `/recruiter-company/team` | recruiter |
| `PATCH` | `/recruiter-company/team/:id` | recruiter |
| `POST` | `/recruiter-company/verification-request` | recruiter |
| `PATCH` | `/recruiter-company/:id/verification` | admin |
| `GET` | `/recruiter-company/careers/:slug` | anyone |
| `GET` | `/recruiter-company/profile` | recruiter |
| `GET` | `/recruiter-company/all` | anyone |
| `GET` | `/recruiter-company/:id` | anyone |
| `PUT` | `/recruiter-company` | recruiter |

## Jobs

| Method | Path | Who |
|---|---|---|
| `GET` | `/job` | anyone |
| `GET` | `/job/search` | anyone |
| `GET` | `/job/sitemap` | anyone |
| `GET` | `/job/mine` | recruiter |
| `GET` | `/job/author/:authorId` | anyone (more for the owner) |
| `GET` | `/job/:jobId` | anyone (more for the owner) |
| `POST` | `/job` | recruiter |
| `PUT` | `/job/:jobId` | recruiter |
| `DELETE` | `/job/:jobId` | recruiter |

A job can ask up to 10 `screeningQuestions` of type `yes_no`, `number`, `choice` or `text`. An optional `knockout`
rule (`accept` for `yes_no` and `choice`, `min`/`max` for `number`) marks a must-have. Only the hiring team receives
the rule. `country` is an ISO 3166 code such as `BD`; the front end needs it for Google Jobs.

Skills are saved under one shared name (`react.js` becomes `React`) on jobs and seeker profiles, and searches find
every spelling. The list is in `src/lib/skills.ts` and at `GET /generals/skills`.

## Templates

| Method | Path | Who |
|---|---|---|
| `GET` | `/templates` | recruiter (owner, admin or recruiter in the team) |
| `POST` | `/templates` | recruiter (owner, admin or recruiter in the team) |
| `PUT` | `/templates/:id` | recruiter (owner, admin or recruiter in the team) |
| `DELETE` | `/templates/:id` | recruiter (owner, admin or recruiter in the team) |

`kind` is `message` (with `body`) or `job` (with `job`). Templates belong to the company. Ready-made ones have
`builtIn: true` and cannot be changed. Messages may use `{{candidate_name}}`, `{{job_title}}` and `{{company_name}}`;
any other placeholder is refused.

## Saved jobs, alerts and follows

| Method | Path | Who |
|---|---|---|
| `GET` | `/saved-jobs/searches` | seeker |
| `POST` | `/saved-jobs/searches` | seeker |
| `PATCH` | `/saved-jobs/searches/:id` | seeker |
| `DELETE` | `/saved-jobs/searches/:id` | seeker |
| `GET` | `/saved-jobs/companies` | seeker |
| `PATCH` | `/saved-jobs/companies/:companyId` | seeker |
| `POST` | `/saved-jobs` | seeker |
| `GET` | `/saved-jobs` | seeker |
| `DELETE` | `/saved-jobs/:jobId` | seeker |

## Applications

| Method | Path | Who |
|---|---|---|
| `POST` | `/applications` | seeker |
| `GET` | `/applications` | seeker |
| `GET` | `/applications/recruiter` | recruiter, admin |
| `POST` | `/applications/bulk` | recruiter |
| `PATCH` | `/applications/:applicationId` | signed in |
| `PUT` | `/applications/:applicationId/status` | recruiter, admin |
| `DELETE` | `/applications/:applicationId` | seeker |

Applying takes `screening_answers: [{ question_id, answer }]`. A missing or invalid answer returns 422 with the field
`screening_answers.<question id>`. A missed must-have only flags the application (`screeningFlagged`, visible to the
hiring team, filter with `?screening=flagged` or `passed`); nobody is rejected automatically.

`POST /applications/bulk` takes `ids` (at most 50) and a `status`, a `message`, or both. It returns a result for each
application, and one failure does not stop the rest. With `rejected`, the message goes out by email and is shown to the
candidate as `employer_message`; otherwise it goes to the chat and by email.

## Application boost payments

| Method | Path | Who |
|---|---|---|
| `GET` | `/stripe/boost-offer` | anyone |
| `POST` | `/stripe/create-checkout-session` | seeker |
| `GET` | `/stripe/payment-details/:sessionId` | signed in |

## Plans and billing

| Method | Path | Who |
|---|---|---|
| `GET` | `/billing/plans` | anyone |
| `GET` | `/billing/dashboard` | recruiter |
| `POST` | `/billing/actions` | recruiter |
| `GET` | `/billing/admin/plans` | admin |
| `POST` | `/billing/admin/plans` | admin |
| `PATCH` | `/billing/admin/plans/:id` | admin |

## Interviews

| Method | Path | Who |
|---|---|---|
| `POST` | `/interviews` | recruiter |
| `POST` | `/interviews/hire` | recruiter |
| `GET` | `/interviews/my` | signed in |
| `PUT` | `/interviews/:interviewId/status` | recruiter |
| `PATCH` | `/interviews/:interviewId/scorecard` | recruiter |
| `PATCH` | `/interviews/:interviewId/reschedule` | recruiter |

## Conversations

| Method | Path | Who |
|---|---|---|
| `POST` | `/conversations` | signed in |
| `DELETE` | `/conversations/:conversationId` | signed in |

## Messages

| Method | Path | Who |
|---|---|---|
| `DELETE` | `/messages/:messageId` | signed in |

## Notifications

| Method | Path | Who |
|---|---|---|
| `GET` | `/notifications/unread/count` | signed in |

## File uploads

| Method | Path | Who |
|---|---|---|
| `POST` | `/assets/uploads` | signed in |
| `POST` | `/assets/uploads/:id/complete` | signed in |
| `GET` | `/assets/:id/access` | signed in |
| `POST` | `/assets/upload` | signed in |

## Dashboards and contact form

| Method | Path | Who |
|---|---|---|
| `GET` | `/generals/header-stats` | signed in |
| `GET` | `/generals/discovery` | anyone |
| `GET` | `/generals/category-stats` | anyone |
| `GET` | `/generals/subcategory-stats` | anyone |
| `GET` | `/generals/top-jobs` | anyone |
| `GET` | `/generals/seeker-dashboard-stats` | seeker |
| `GET` | `/generals/applied-job-ids` | seeker |
| `GET` | `/generals/saved-job-ids` | seeker |
| `POST` | `/generals/contact` | anyone |
| `GET` | `/generals/recruiter-dashboard-stats` | recruiter |

## Moderation and administration

| Method | Path | Who |
|---|---|---|
| `POST` | `/operations/reports` | seeker, recruiter |
| `GET` | `/operations/recruiter/analytics` | recruiter |
| `GET` | `/operations/overview` | admin |
| `GET` | `/operations/records` | admin |
| `POST` | `/operations/actions` | admin |

## Live events (Socket.IO)

Connect to the server root with `auth: { token: <access token> }`. Limits per account: 150 events and 20 messages
every 10 seconds.

| You send | You receive |
|---|---|
| `conversations:get` | `conversations:loaded`: threads with last message and unread count |
| `conversation:join`, `conversation:leave` | |
| `message:send`, `message:edit`, `message:delete`, `message:read` | `message:new`, `message:read` and others |
| `notification:read`, `notification:readAll` | `notification:new` |
| | `socket:error`: why an event was refused |

## Health

`GET /healthz` (process is up) and `GET /readyz` (database is reachable) are at the server root, not under `/api/v1`.
