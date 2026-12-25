import LegalPage, { type LegalSection } from "@/src/components/public/LegalPage";

const sections: LegalSection[] = [
  { id: "accounts", title: "Your account", text: "One person per account. Keep your password to yourself.", points: ["Give correct details when you sign up.", "Employers must act for a real business. We may ask for proof before a company is marked as verified.", "Tell us soon if you think someone else used your account."] },
  { id: "employers", title: "Posting jobs", text: "A job must be real, open and legal, with the true pay, place and type of work. We take jobs offline that break these rules.", points: ["Use what you learn about applicants only to fill the job they applied for.", "Close a job when it is filled.", "Never ask applicants for money."] },
  { id: "job-seekers", title: "Applying", text: "Tell the truth in your profile. Employers decide for themselves whom they hire.", points: ["Do not share confidential information that belongs to a former employer."] },
  { id: "reviews", title: "Reviews", text: "Write about your own experience, at a place where you worked or interviewed. We read each review before it is shown." },
  { id: "payments", title: "Plans and payment", text: "Paid plans renew each month until you cancel. [REFUND TERMS]", points: ["Employers pay for plans and promotion through Stripe.", "After you cancel, the plan stays active until the end of the month you paid for.", "A larger plan starts right away. A smaller plan starts at your next renewal."] },
  { id: "not-allowed", title: "What is not allowed", points: ["Fake jobs, scams and harassment.", "Collecting data from JobHub with automated tools without our permission.", "Trying to get around security, limits or payment."] },
  { id: "action", title: "What we may do", text: "We may hide content, reject reviews or close accounts that break these terms. We may change or pause parts of JobHub, for example for maintenance." },
];
export default function TermsOfServicePage() {
  return <LegalPage title="Terms of service" intro="The rules for using JobHub, for people who look for work and for people who hire." sections={sections} />;
}
