"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/src/components/ui/button";
import { CONSENT_EVENT, chooseStorage, storageChoice, type Choice } from "@/src/lib/consent";
import { keepReferrals } from "@/src/lib/referral";

const follow = (changed: () => void) => {
  window.addEventListener(CONSENT_EVENT, changed); window.addEventListener("storage", changed);
  return () => { window.removeEventListener(CONSENT_EVENT, changed); window.removeEventListener("storage", changed); };
};
/** "unknown" while the page is built on the server. */
const useChoice = () => useSyncExternalStore(follow, () => storageChoice() ?? "none", () => "unknown");
const choose = (choice: Choice) => { chooseStorage(choice); if (choice === "all") keepReferrals(); };

/** Asks once. Both answers are equally easy to give. */
export default function CookieNotice() {
  const choice = useChoice(), path = usePathname();
  if (choice !== "none" || path === "/cookie-policy") return null;
  return (
    <section aria-label="Cookies" className="jh-rise fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-line bg-white p-5 shadow-2xl sm:left-5 sm:right-auto sm:bottom-5 sm:max-w-sm">
      <p className="font-semibold text-ink">Your choice about cookies</p>
      <p className="mt-1.5 text-sm leading-6 text-ink-soft">We store what is needed to keep you signed in. With your permission we also remember who referred you to a job. No ads and no tracking. <Link href="/cookie-policy" className="font-medium text-brand underline underline-offset-2">Read more</Link></p>
      <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="outline" size="sm" onClick={() => choose("necessary")}>Only necessary</Button><Button variant="outline" size="sm" onClick={() => choose("all")}>Allow both</Button></div>
    </section>
  );
}

/** The same question on the cookie policy page, where the answer can be changed. */
export function CookieChoice() {
  const choice = useChoice();
  return (
    <fieldset className="mt-5 grid gap-3 sm:grid-cols-2"><legend className="mb-3 text-sm font-medium text-ink">Your choice on this device</legend>
      {([["necessary", "Only necessary", "Referral links are forgotten when you close the page."], ["all", "Allow both", "Referral links are remembered for 30 days."]] as const).map(([value, title, text]) => (
        <label key={value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 has-checked:border-brand has-checked:bg-brand-50">
          <input type="radio" name="storage-choice" className="mt-1 accent-brand" checked={choice === value} onChange={() => choose(value)} /><span><span className="block text-sm font-semibold text-ink">{title}</span><span className="text-sm text-ink-soft">{text}</span></span></label>))}
    </fieldset>
  );
}
