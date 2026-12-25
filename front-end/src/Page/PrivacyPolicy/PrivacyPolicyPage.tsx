import Link from "next/link";
import LegalPage, { legalLink, type LegalSection } from "@/src/components/public/LegalPage";

const sections: LegalSection[] = [
  { id: "collected", title: "What we collect", text: "Your account details, your profile, the applications you send and the messages you write.", points: [
    "Your account: your name, email and password, which is stored so that nobody can read it. If you add them, a photo and a phone number.",
    "If you look for work: your profile, resume, interviews, reviews and test results.",
    "If you hire: your company's details, its jobs, your decisions about applicants and what your team does.",
    "The technical records we need to keep you signed in, stop abuse and solve problems."] },
  { id: "usage", title: "Why we keep it", text: "To sign you in, to send your applications, and to let employers run their own hiring.", points: [
    "To send the notices and emails that belong to your account.",
    "To take payments from employers through our payment provider.",
    "To look into abuse and protect accounts."] },
  { id: "sharing", title: "Who sees it", text: "Employers you apply to see the details and the resume you sent. You decide who else can find your profile.", points: [
    "Anyone can see company pages, open jobs and profiles that are set to public.",
    "Reviews are shown without your name. Our staff can see who wrote them.",
    "Other companies work for us: for hosting, files, email and payments, among them Stripe and Cloudflare. Some older pictures are still stored with Cloudinary.",
    "Please do not put identity documents, passwords or other private details in a public profile or job."] },
  { id: "security", title: "How it is protected", text: "A resume is a private file. Only people who may see it can open it. No online service can promise perfect security, so sign out on shared devices and write to us if you think someone used your account." },
  { id: "kept", title: "How long we keep it", text: "While your account is open. When you delete it, it closes at once, and your personal data, files and messages are erased after 30 days. Employers keep the result of past applications, and payment records stay for as long as the law requires." },
  { id: "control", title: "Your choices", text: "You can download your data, decide who can find your profile, or delete your account from your settings." },
  { id: "payments", title: "Payments", text: "Card details are written on Stripe's own page. JobHub never receives your full card number." },
  { id: "cookies", title: "Cookies", text: <>The <Link href="/cookie-policy" className={legalLink}>cookie policy</Link> lists everything we store on your device and lets you change your choice.</> },
  { id: "contact", title: "How to reach us", text: <>Use the <Link href="/contact" className={legalLink}>contact page</Link>. [LEGAL NAME AND ADDRESS]</> },
];
export default function PrivacyPolicyPage() {
  return <LegalPage title="Privacy policy" intro="What we keep, why we keep it and how to have it removed." sections={sections} />;
}
