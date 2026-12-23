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

## Matching

| Method | Path | Who |
|---|---|---|
| `GET` | `/job-seekers/recommended-jobs` | seeker |
| `GET` | `/job/matches?ids=a,b` | seeker, at most 50 open jobs |
| `GET` | `/job/:jobId/candidates` | recruiter (owner, admin or recruiter in the team) |
| `POST` | `/job-seekers/resume/parse` | seeker, 20 an hour |
| `GET` | `/generals/salary-insights` | anyone |

**Score.** A fixed formula in `src/domains/Matching/match.score.ts`, worked out on every request and never stored:
skills 50, experience 20, location 15, expected pay 15. A part that cannot be compared (such as pay in another currency)
is left out and the others count for more. Without skills on both sides `match` is `null`. A `match` holds `score`,
`parts` (0-100 each), `matchedSkills` and `missingSkills`. Suggestions need a score of at least 40.

**Privacy.** Suggested candidates are people with a public, searchable profile who have not applied. Anyone who blocked,
or was blocked by, a member of the hiring team is left out. Recruiters never receive expected pay or preferences, and pay
is not part of the score they see. `GET /applications/recruiter` adds `match` for applicants with a public profile only.

**Resume suggestions.** `resume` is an uploaded `asset:<id>`; without it the resume on the profile is used. The answer has
the same field names as the profile. Nothing is saved, and links to other sites are never fetched. A scan without text
returns 422. PDFs are read in a separate thread with a memory and time limit.

**Salary insights.** Filters: `q` (title), `category`, `subcategory`, `experienceLevel`, `country`, `currency`. Pay from
jobs of the last 12 months as yearly amounts, in one currency. `overall` is `null` until there are 5 jobs from 3 companies;
the same rule applies to each entry in `levels`.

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

Plan limits are `activeJobs`, `teamSeats`, `monthlyCredits`, `suggestedCandidates` (per job), and `skillTests`,
`talentOffers` and `eventBooths` (per calendar month). The last four are optional: a plan saved without them gets defaults.
`usage` on the dashboard counts what was used this month.

## Interviews

| Method | Path | Who |
|---|---|---|
| `POST` | `/interviews` | recruiter |
| `POST` | `/interviews/hire` | recruiter |
| `GET` | `/interviews/my` | signed in |
| `PUT` | `/interviews/:interviewId/status` | recruiter |
| `PATCH` | `/interviews/:interviewId/scorecard` | recruiter |
| `PATCH` | `/interviews/:interviewId/reschedule` | recruiter |
| `GET` | `/interviews/invites` | seeker, recruiter |
| `POST` | `/interviews/invites` | recruiter |
| `POST` | `/interviews/invites/:inviteId/book` | seeker |
| `DELETE` | `/interviews/invites/:inviteId` | recruiter |
| `GET` | `/interviews/:interviewId/calendar.ics` | the people in the interview |

- **Self-booking:** an invite holds up to 14 time windows (`windows: [{ date, start_time, end_time }]`, `timeZone`) and a
  `durationMinutes`. The candidate books one start time with `{ startAt }`. Times that are taken or past are left out, and
  two people can never book the same one.
- `calendar.ics` is a calendar file that opens in Google Calendar, Outlook and Apple Calendar. There is no two-way sync.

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
| `GET` | `/notifications/push/key` | signed in |
| `POST` | `/notifications/push` | signed in |
| `DELETE` | `/notifications/push` | signed in |

Push notifications use the browser's own push service and need no paid key. The signing keys are made once and kept,
encrypted, in the database, unless `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` are set. Signing out ends push on that device.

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
| `booth:join`, `booth:leave` with `{ boothId }` | `booth:joined`, `booth:message`, `booth:message-removed` |
| | `socket:error`: why an event was refused |

## Health

`GET /healthz` (process is up) and `GET /readyz` (database is reachable) are at the server root, not under `/api/v1`.

## Reviews, reply times and startup profiles

| Method and path | Who | What |
|---|---|---|
| `GET /reviews/company/:companyId?kind=review\|interview&sort=newest\|highest\|lowest&page=` | Anyone | Published reviews and a summary. Never says who the author is; dates are given by month |
| `GET /reviews/mine` | Seeker | Own reviews with their status and any rejection reason |
| `POST /reviews` | Seeker | One `review` and one `interview` per company. Starts as `pending` |
| `PUT /reviews/:id`, `DELETE /reviews/:id` | Author | An edited review is checked again and loses the employer's reply |
| `PUT /reviews/:id/reply`, `DELETE /reviews/:id/reply` | Owner, company admin | Public reply `{ text }` to a published review |
| `GET /recruiter-company/:id/reply-time` | Anyone | `{ replies: { medianHours, replyPercent, replies } }`, or `null` below five answers in six months |
| `PATCH /applications/:id` `{ action: "viewed" }` | Hiring team | Records the first time the application was opened. The candidate sees it |
| `GET /recruiter-company/all?startup=any\|<stage>` | Anyone | Companies with a startup profile |

- Staff check reviews with `GET /operations/records?kind=reviews` and the action `moderate-review` (`published`, `rejected`, `remove-reply`). The company rating (`reviewStats`) is recounted in the same transaction.
- A startup profile is the `startup` object of `PUT /recruiter-company`; `null` removes it.

## Skill tests and badges

| Method and path | Who | What |
|---|---|---|
| `GET /skill-tests` | Anyone | Public tests, written by staff |
| `GET /skill-tests/mine` | Seeker | Own attempts, badges and tests sent by employers |
| `POST /skill-tests/:id/start`, `POST /skill-tests/attempts/:id/start` | Seeker | Start a public test, or one an employer sent |
| `GET /skill-tests/attempts/:id`, `POST /skill-tests/attempts/:id/submit` | Seeker | The questions, and `{ answers }` (`null` for a skipped one) |
| `GET /skill-tests/manage`, `GET /skill-tests/manage/:id` | Recruiter, admin | Own tests, with the right answers |
| `POST /skill-tests`, `PUT /skill-tests/:id`, `PATCH /skill-tests/:id` | Recruiter, admin | Write, edit, and set `draft`, `published` or `archived` |
| `POST /skill-tests/:id/send` | Recruiter | Send a company test to up to 50 applicants. Counts towards the plan |

Right answers never leave the server while a test is open, and the server keeps the time. Only staff tests give a public
badge, which also counts in match scores. Results of a company test stay with that company.

## Referrals

| Method and path | Who | What |
|---|---|---|
| `POST /referrals` `{ jobId }` | Seeker, recruiter | Own link for a job. Asking again gives the same one |
| `GET /referrals/mine` | Seeker, recruiter | Visits, applications and hires from own links |
| `GET /referrals/company` | Recruiter | Referrals to the company's jobs |
| `POST /referrals/:code/visit` `{ jobId }` | Anyone | Counts a visit |

An application names its referrer with `referral_code`. People cannot refer themselves.

## Offers to talk (reverse hiring)

| Method and path | Who | What |
|---|---|---|
| `GET /talent?jobId=&skill=&location=&experienceLevel=&page=` | Recruiter | People open to offers, without names. `jobId` adds a match score |
| `POST /talent/offers` | Recruiter | `talentId`, `title`, `salaryMin`, `salaryMax`, `currency`, `period`, `message`, optional `jobId`. Counts towards the plan |
| `GET /talent/offers`, `DELETE /talent/offers/:id` | Recruiter | Offers sent, and withdrawing one |
| `GET /talent/offers/mine` | Seeker | Offers received |
| `POST /talent/offers/:id/answer` `{ answer: "accept"\|"decline" }` | Seeker | Accepting shares the name and email and opens a chat |

- People appear only with `privacy.openToOffers` on (off by default). Employers they work or worked for, and people they
  blocked or who blocked them, never see them. A headline that names the person or an employer is left out.
- An offer is open for 14 days. The same company can write to the same person again after 90 days.

## Hiring events

| Method and path | Who | What |
|---|---|---|
| `GET /events`, `GET /events/:id` | Anyone | Published events with their booths |
| `POST /events/:id/register`, `DELETE /events/:id/register` | Seeker | Join or leave |
| `PUT /events/:id/booth`, `DELETE /events/:id/booth` | Recruiter | Open, edit or close the company's booth. Counts towards the plan |
| `GET /events/booths/:id/messages?before=` | Joined seekers, booth team, admin | Chat, newest page first |
| `POST /events/booths/:id/messages` `{ text }` | Joined seekers, booth team | Only while the event is live |
| `DELETE /events/messages/:id` | Author, booth team, admin | Remove a message for everyone |
| `GET /events/manage`, `POST /events`, `PUT /events/:id`, `PATCH /events/:id` | Admin | Plan, edit, and set `published` or `cancelled` |

Chat is text only and visible to everyone in the booth. Report a message with `POST /operations/reports` and
`targetKind: "event-message"`.
