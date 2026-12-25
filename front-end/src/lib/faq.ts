export interface Question { question: string; answer: string }

// Every answer describes what JobHub does today. Change them when the product changes.
export const FAQ: Array<{ id: string; title: string; questions: Question[] }> = [
  { id: "job-seekers", title: "Looking for work", questions: [
    { question: "Does it cost anything to look for work?", answer: "No. Searching, applying, skill tests and messages are free for job seekers." },
    { question: "Do I need an account to see jobs?", answer: "No. Anyone can search and read jobs, salaries and company reviews. You need an account to apply, save jobs or get alerts." },
    { question: "How do I know what happened to my application?", answer: "Each application shows its stage. You get a notice when the employer moves it, plans an interview or makes an offer." },
    { question: "What are skill tests?", answer: "Short timed quizzes. When you pass one, a badge appears on your profile so employers can see the skill was tested." },
  ] },
  { id: "employers", title: "Hiring", questions: [
    { question: "Can I post a job for free?", answer: "Yes. The free plan includes one open job. Paid plans allow more jobs, team members and suggested candidates." },
    { question: "Why does every job show its pay?", answer: "Employers cannot publish a job without a pay range. The same figures feed the salaries page." },
    { question: "Can my team work on hiring together?", answer: "Yes. Invite colleagues and choose what each of them may do. The number of seats depends on your plan." },
    { question: "How does a company become verified?", answer: "The company owner asks for it on the Team page. Our staff check the details before the badge appears." },
    { question: "Can I change or cancel my plan?", answer: "Yes, from Plans and billing. An upgrade starts right away. A smaller plan starts at your next renewal, and you keep what you paid for until then." },
  ] },
  { id: "account", title: "Your account and privacy", questions: [
    { question: "Who can see my profile?", answer: "Your resume goes only to employers you apply to. You decide in your privacy settings whether other people can find your profile." },
    { question: "How can I delete my account?", answer: "Open Account settings and choose to delete your account. You are signed out everywhere right away, and your personal data is erased after 30 days." },
  ] },
  { id: "trust", title: "Reviews and reports", questions: [
    { question: "Are company reviews anonymous?", answer: "Your name is never shown, and the date is only a month. Our staff read each review before it appears." },
    { question: "How do I report a job that looks wrong?", answer: "Sign in, open the job and choose Report this listing. Our team looks into it." },
  ] },
];
/** The ones people ask before they start, for the landing page. */
export const FIRST_QUESTIONS = [FAQ[0].questions[0], FAQ[1].questions[1], FAQ[2].questions[0], FAQ[0].questions[2]];
