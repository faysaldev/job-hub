"use client";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { useGetCompanyReferralsQuery } from "@/src/redux/features/referrals/referralsApi";
export default function CompanyReferrals() {
  const { data, isLoading, isError, refetch } = useGetCompanyReferralsQuery(undefined, { refetchOnMountOrArgChange: true });
  return <RecruiterLayout><div className="mx-auto max-w-5xl space-y-6 pb-12"><PageHeader kicker="Hiring" title="Referrals">Who is sending people to your jobs, and how far those people get.</PageHeader>
    {data && <dl className="grid gap-3 sm:grid-cols-3">{([["Visits from links", data.totals.clicks], ["Applied", data.totals.applied], ["Hired", data.totals.hired]] as const).map(([label, value]) => <div key={label} className={ui.card}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-2xl font-semibold text-[#163B5C]">{value}</dd></div>)}</dl>}
    <section className={ui.card} aria-label="Referral links"><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="referrals" />{data && !data.referrals.length && <Empty>No referrals yet. Anyone signed in can share a referral link from your job pages, including your own team.</Empty>}
      {!!data?.referrals.length && <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="text-slate-600"><tr>{["Referred by", "Job", "Visits", "Applied", "In progress", "Hired"].map((label) => <th key={label} scope="col" className="px-2 py-2 font-medium">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{data.referrals.map((row) => <tr key={row._id}><th scope="row" className="px-2 py-3 font-semibold text-[#163B5C]">{row.referrer}</th><td className="px-2">{row.job.title}</td>{[row.clicks, row.applied, row.inProgress, row.hired].map((value, index) => <td key={index} className="px-2 tabular-nums">{value}</td>)}</tr>)}</tbody></table></div>}</section></div></RecruiterLayout>;
}
