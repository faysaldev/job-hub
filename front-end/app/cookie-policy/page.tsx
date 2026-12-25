import type { Metadata } from "next";
import LegalPage from "@/src/components/public/LegalPage";
import { CookieChoice } from "@/src/components/common/CookieNotice";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";

export const metadata: Metadata = { title: "Cookie policy", description: "The cookie and browser storage JobHub uses, what each item is for and how to change your choice.", alternates: { canonical: "/cookie-policy" } };
// Keep these lists complete: add a row whenever the site starts to store something new.
const needed = [
  ["Sign in cookie", "Keeps you signed in. Pages cannot read it.", "30 days, or until you close the browser if you did not choose to stay signed in"],
  ["Account details", "Your name, role and picture, so that pages show your account at once.", "Until you sign out"],
  ["Job drafts", "A job you are writing, so that a closed tab does not lose it.", "Until you publish or discard it"],
  ["Interview list", "What you ticked in the list that helps you get ready for an interview.", "Until you clear your browser"],
  ["Test answers", "Your answers during a skill test, in case the page reloads.", "Until the tab is closed"],
  ["This choice", "Remembers what you chose about cookies.", "Until you clear your browser"],
];
const optional = [["Referral link", "Who referred you to a job, so that they get the credit when you apply.", "30 days, or until you apply"]];
const Stored = ({ label, items }: { label: string; items: string[][] }) => (
  <div className="mt-2"><Table label={label} className="min-w-xl"><thead><tr>{["Name", "What it is for", "How long"].map((name) => <TableHead key={name}>{name}</TableHead>)}</tr></thead>
    <tbody>{items.map(([name, ...cells]) => <TableRow key={name}><th scope="row" className="px-5 py-3.5 align-top font-bold text-ink">{name}</th>{cells.map((cell) => <TableCell key={cell} className="align-top text-ink-soft">{cell}</TableCell>)}</TableRow>)}</tbody></Table></div>);

export default function Page() {
  return (
    <LegalPage title="Cookie policy" intro="JobHub uses only a few cookies, and most of them keep you signed in. There are no ads and there is no tracking." sections={[
      { id: "items", title: "Needed cookies", text: "They keep you signed in and protect your account. The site does not work without them.", body: <Stored label="Needed cookies" items={needed} /> },
      { id: "optional", title: "Cookies you can choose", text: "There is one, and you can turn it off.", body: <Stored label="Cookies you can choose" items={optional} /> },
      { id: "choice", title: "Change your choice", body: <CookieChoice /> },
      { id: "others", title: "Other companies", text: "If you pay for a plan, you go to Stripe's own page, which uses its own cookies. If you turn on notices in your browser, it keeps an address where it can receive them. You can turn them off in your settings." },
    ]} />
  );
}
