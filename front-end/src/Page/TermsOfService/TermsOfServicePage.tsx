import LegalPage, { type LegalSection } from "@/src/components/public/LegalPage";

const sections: LegalSection[] = [
  { id: "accounts", title: "Your account", points: ["Give correct details when you sign up and keep your password to yourself.", "Employers must act for a real business. We may ask for proof before a company is marked as verified.", "Tell us soon if you think someone else has used your account."] },
  { id: "employers", title: "If you are hiring", points: ["Post real, open jobs with the true pay, place and type of work.", "Use what you learn about applicants only to fill the job they applied for.", "Close a job when it is filled.", "Never ask applicants for money."] },
  { id: "job-seekers", title: "If you are looking for work", points: ["Be truthful about your experience, education and skills.", "Do not share confidential information that belongs to a former employer.", "Write reviews only about places where you worked or interviewed."] },
  { id: "not-allowed", title: "What is not allowed", points: ["Fake jobs, scams and harassment.", "Collecting data from JobHub with automated tools without our permission.", "Trying to get around security, limits or payment."] },
  { id: "payments", title: "Paying for a plan", points: ["Employers pay for plans and promotion through Stripe.", "Plans renew each month until you cancel. After you cancel, the plan stays active until the end of the month you paid for.", "Our prices are on the pricing page. An upgrade starts right away, and a smaller plan starts at your next renewal."] },
  { id: "action", title: "What we may do", points: ["We may hide content, reject reviews or close accounts that break these terms.", "We may change or pause parts of JobHub, for example for maintenance."] },
];
export default function TermsOfServicePage() {
  return <LegalPage title="Terms of service" intro="The rules for using JobHub, for people looking for work and for employers." sections={sections} question="A question about these terms?" />;
}
