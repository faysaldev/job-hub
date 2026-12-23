# JobHub - Recruitment Platform

JobHub connects job seekers with employers: job search and alerts, applications, interviews, offers, messaging and billing.

### 🌐 Live Platform
**Link:** [https://job-hubs.vercel.app/](https://job-hubs.vercel.app/)

![JobHub Demo](https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExOW11MzhwcG14cW00amE4czBwbHhxdXM1eTg5MHMwOW9yZXN2b3Z4MSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/kChY7vFiZq1BVRn8Yk/giphy.gif)

---

## 🔑 Demo Access / Credentials

You can log in with the following credentials, or register your own account:

* **Seeker Accounts**:
  * **Email**: `seeker@gmail.com` *(you can also use `seeker2@gmail.com` through `seeker4@gmail.com`)*
  * **Password**: `seeker@123!`
* **Recruiter Accounts**:
  * **Email**: `recruiter@gmail.com` *(you can also use `recruiter2@gmail.com` through `recruiter6@gmail.com`)*
  * **Password**: `Recruiter@123`
* **Admin Access**:
  * **Email**: `faysaladmin@gmail.com`
  * **Password**: `Password123@`

---

## Architecture Overview

A Next.js front end talks to one Express API over REST and Socket.IO.

- **[Front end](./front-end/README.md)**
- **[API](./backends/README.md)** and its [endpoint list](./backends/api-docs.md)

## Features

### For Job Seekers
- Browse and search job listings
- Create and manage profiles
- Upload and manage resumes
- Apply to jobs
- Track application status
- Answer employers' screening questions
- Fill a profile from a PDF or DOCX resume, without AI
- See a match score and missing skills on every job
- Get a list of jobs that fit their profile
- Compare pay by role, country and level
- Review companies and share interview experiences
- See when an application was opened and how fast a company usually answers
- Pick an interview time and add it to any calendar
- Take skill tests and show the badges
- Refer friends with a link and see who was hired
- Get offers with the pay shown, and stay anonymous until they accept
- Meet employers in live hiring events
- Get phone and browser notifications

### For Employers
- Post job listings
- Manage company profiles
- Review and manage applications, one by one or in bulk
- Ask screening questions and flag missed must-haves
- Reuse message and job templates
- Show open jobs in Google Jobs (set `NEXT_PUBLIC_SITE_URL`)
- Search for candidates and see suggestions for each job
- Schedule interviews, or let candidates choose from offered times
- Reply to reviews and show a startup profile (funding, team size, equity)
- Write skill tests and send them to applicants
- See which hires came from referrals
- Send offers to talk to people who are open to them
- Run a booth with live chat at hiring events

### For Administrators
- User management
- Content moderation, including reviews and event chat
- Skill tests, hiring events and plan limits
- Analytics and reporting
- System monitoring

## Technology Stack

- **Front end:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Redux Toolkit
- **API:** Node.js 24, Express 5, TypeScript, Socket.IO
- **Data:** MongoDB (replica set), Redis (optional cache and rate limits)
- **Services:** Stripe (billing), Cloudflare R2 (files), any SMTP provider (email)
- **Deployment:** Docker Compose with Caddy for the API; Vercel for the front end

## Project Structure

```
job-hub/
├── front-end/     # Next.js app
├── backends/      # API: one Express application, split by domain in src/domains
└── .github/       # Issue templates and CI
```

## Getting Started

You need Node.js 24, pnpm and a MongoDB replica set (see the [API README](./backends/README.md)).

```bash
cd backends && cp .env.example .env   # fill in the values
pnpm install && pnpm dev              # http://localhost:3001
```

```bash
cd front-end
pnpm install && pnpm dev              # http://localhost:3000
```

## Contributing

We welcome contributions to JobHub! Please read our contributing guidelines (to be added) for details on our code of conduct and development process.

### Reporting Issues

If you encounter any bugs or have feature requests, please use our [GitHub Issues](https://github.com/your-username/JobHub/issues) section. We have templates for:

- [Bug Reports](.github/ISSUE_TEMPLATE/bug_report.md) - Report bugs and issues
- [Feature Requests](.github/ISSUE_TEMPLATE/feature_request.md) - Suggest new features
- [General Issues](.github/ISSUE_TEMPLATE/general_issue.md) - For other types of issues

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Contact

For questions or support, please open an issue in this repository.