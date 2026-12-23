import { Rocket } from "lucide-react";
import { FUNDING_STAGES, dollars, equityRange, type StartupProfile } from "@/src/lib/companyInsights";
export default function StartupCard({ startup }: { startup: StartupProfile }) {
  const equity = equityRange(startup);
  const rows: [string, string | null | undefined][] = [["Funding stage", FUNDING_STAGES[startup.stage]], ["Total raised", startup.totalRaised !== undefined ? dollars(startup.totalRaised) : null],
    ["Founded", startup.foundedYear?.toString()], ["Team size", startup.teamSize?.toLocaleString("en-US")], ["Equity for new hires", equity], ["Investors", startup.investors?.join(", ")]];
  return <section aria-labelledby="startup-title" className="rounded-3xl border border-[#163B5C]/10 bg-white p-6 shadow-sm sm:p-8">
    <h2 id="startup-title" className="flex items-center gap-3 text-xl font-black text-[#163B5C]"><Rocket className="h-6 w-6" aria-hidden="true" />Startup profile</h2>
    <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">{rows.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-0.5 font-semibold text-[#163B5C]">{value}</dd></div>)}</dl>
    {startup.equityNote && <p className="mt-4 text-sm text-slate-600">{startup.equityNote}</p>}
    <p className="mt-4 text-xs text-slate-500">Provided by the company.</p>
  </section>;
}
