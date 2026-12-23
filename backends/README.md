# JobHub API

One Express 5 + TypeScript application with Socket.IO. Each folder in `src/domains` holds one area (jobs,
applications, billing...) with its routes, controller, services, model and validation. Endpoints: [api-docs.md](./api-docs.md).

## Run it locally

1. Install Node.js 24 and pnpm, then `pnpm install`.
2. Start MongoDB as a **replica set**. Billing, job quotas and team seats use transactions, which a standalone
   server does not support. MongoDB Atlas already is one. Locally:

   ```bash
   docker run -d --name jobhub-mongo -p 27017:27017 mongo:8 --replSet rs0 --bind_ip_all
   ```

   ```bash
   docker exec jobhub-mongo mongosh --quiet --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
   ```

   Then use `DATABASE_URL=mongodb://localhost:27017/job-hub?replicaSet=rs0`.
3. Copy `.env.example` to `.env` and fill it in. Redis is optional; without it, caching is off and rate limits are
   kept in memory.
4. `pnpm dev`

**First administrator:** register and verify an account in the app, then run `pnpm build` and
`pnpm admin:create you@example.com`. It refuses if an administrator already exists.

## Checks

| Command | What it does |
|---|---|
| `pnpm lint` | Types, plus unused code |
| `pnpm test` | Offline tests |
| `pnpm test:db` | Runs the real API against MongoDB. Set `TEST_DATABASE_URL`; each file uses its own temporary database |
| `pnpm audit --prod` | Known vulnerabilities in dependencies |

GitHub Actions runs all of these on every pull request.

## Deploy

`docker compose up -d --build` starts the API, Redis and Caddy (HTTPS). Change the host name in `Caddyfile` first.

- **Scheduled work** (publishing jobs, alerts, expiring offers, deleting old files and closed accounts) runs inside the
  API every 5 minutes and is safe with several instances. To use a cron job instead, set `SCHEDULER_ENABLED=false` and
  run `pnpm phase4:scheduler`.
- **`TRUST_PROXY`** must be `true` behind a proxy, or all visitors share one rate limit. Compose sets it.
- **Several API instances** need a shared Redis and `SOCKET_REDIS_ADAPTER=true` for live messages.
- **Stripe webhook** (`/api/v1/stripe/webhook`) needs these events: `checkout.session.completed`,
  `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed`,
  `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`,
  `charge.dispute.created`, `charge.dispute.funds_withdrawn`, `charge.dispute.closed`.
- **R2 bucket CORS** must allow `PUT` from the front end with the headers `content-type` and `if-none-match`.

## Personal data

People can download their data (`GET /users/export`) and close their account. After `ACCOUNT_ERASURE_DAYS` (30) the
scheduler erases the profile, files, messages and contact details. Employers keep the outcome of applications, and
invoices are kept as financial records. Accounts closed before this existed have no closing date and are not erased.
