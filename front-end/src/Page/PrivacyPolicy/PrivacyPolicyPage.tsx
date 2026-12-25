import Link from "next/link";
import LegalPage, { type LegalSection } from "@/src/components/public/LegalPage";

const sections: LegalSection[] = [
  { id: "collected", title: "What we keep", points: [
    "Account details: your name, email address, password (stored so that nobody can read it) and, if you add them, a photo and phone number.",
    "For job seekers: your profile, resume, applications, interviews, reviews and messages.",
    "For employers: company details, jobs, decisions about applicants and team activity.",
    "Technical and security records needed to keep you signed in, prevent abuse and solve problems."] },
  { id: "usage", title: "What we use it for", points: [
    "To sign you in, send your applications and let employers manage their own hiring.",
    "To send the notifications and emails that belong to your account.",
    "To take payments from employers through our payment provider.",
    "To look into abuse, protect accounts and keep the service working."] },
  { id: "sharing", title: "Who can see it", points: [
    "When you apply, the employer who receives your application sees the details and resume you sent.",
    "Company pages, open jobs and candidate profiles set to public can be seen by anyone.",
    "Reviews are published without your name. Our staff can see who wrote them.",
    "We use other companies for hosting, file storage, email and payments, including Stripe and Cloudflare. Some older pictures are still stored with Cloudinary.",
    "Please do not put identity documents, passwords or other private details in a public profile or job."] },
  { id: "security", title: "How it is protected", points: [
    "Resumes are private files. Only people who are allowed to see them can open them.",
    "Every request is checked against the account and its role. No online service can promise perfect security.",
    "Sign out on shared devices, and contact us if you think someone else used your account."] },
  { id: "control", title: "What you can do", points: [
    "Download a copy of your data from Account settings.",
    "Choose who can find your profile on the Privacy page of your job seeker account.",
    "Delete your account from Account settings. It closes right away, and your personal data, files and messages are erased after 30 days. Employers keep the outcome of past applications, and payment records are kept where the law requires it."] },
  { id: "payments", title: "Payments", points: ["Card details are entered on Stripe's own page and handled under Stripe's terms. JobHub never receives your full card number."] },
  { id: "cookies", title: "Cookies and browser storage", body: <p className="mt-4 leading-7 text-ink-soft">The <Link href="/cookie-policy" className="font-medium text-brand underline underline-offset-2">cookie policy</Link> lists each item we store on your device and lets you change your choice.</p> },
];
export default function PrivacyPolicyPage() {
  return <LegalPage title="Privacy policy" intro="What JobHub knows about you, why, who can see it and how you can change that." sections={sections} question="A question about your data?" />;
}
