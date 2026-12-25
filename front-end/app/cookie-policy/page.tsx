import type { Metadata } from "next";
import LegalPage from "@/src/components/public/LegalPage";
import { CookieChoice } from "@/src/components/common/CookieNotice";

export const metadata: Metadata = { title: "Cookie policy", description: "The cookie and browser storage JobHub uses, what each item is for and how to change your choice.", alternates: { canonical: "/cookie-policy" } };
// Keep this list complete: add a row whenever the site starts to store something new.
const items = [
  ["Sign in cookie", "Necessary", "Keeps you signed in. Pages cannot read it.", "30 days, or until you sign out"],
  ["Account details", "Necessary", "Your name, role and picture, so that pages show your account at once.", "Until you sign out"],
  ["Job drafts", "Necessary", "A job you are writing, so that a closed tab does not lose it.", "Until you publish or discard it"],
  ["Test answers", "Necessary", "Your answers during a skill test, in case the page reloads.", "Until the tab is closed"],
  ["This choice", "Necessary", "Remembers what you chose about cookies.", "Until you clear your browser"],
  ["Referral link", "Optional", "Who referred you to a job, so that they get the credit when you apply.", "30 days, or until you apply"],
];
export default function Page() {
  return (
    <LegalPage title="Cookie policy" intro="JobHub has no ads and no tracking. This is everything we store on your device." question="A question about cookies?" sections={[
      { id: "choice", title: "Change your choice", body: <CookieChoice /> },
      { id: "items", title: "What we store", body: <div tabIndex={0} role="region" aria-label="What we store" className="mt-4 overflow-x-auto"><table className="w-full min-w-xl text-left text-sm"><thead><tr className="border-b border-line text-ink">{["Name", "Type", "What it is for", "How long"].map((name) => <th key={name} scope="col" className="py-3 pr-4 font-semibold">{name}</th>)}</tr></thead>
        <tbody>{items.map(([name, ...cells]) => <tr key={name} className="border-b border-line align-top last:border-0"><th scope="row" className="py-3.5 pr-4 font-medium text-ink">{name}</th>{cells.map((cell) => <td key={cell} className="py-3.5 pr-4 leading-6 text-ink-soft">{cell}</td>)}</tr>)}</tbody></table></div> },
      { id: "others", title: "Other companies", points: ["If you pay for a plan, you go to Stripe's own page. Stripe uses its own cookies there.", "If you turn on browser notifications, your browser keeps an address where it can receive them. You can turn them off in your settings."] },
    ]} />
  );
}
