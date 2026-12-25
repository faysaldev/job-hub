"use client";
import Avatar from "@/src/components/common/Avatar";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel, Strip, Who } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { useGetCompanyReferralsQuery } from "@/src/redux/features/referrals/referralsApi";

export default function CompanyReferrals() {
  const { data, isLoading, isError, refetch } = useGetCompanyReferralsQuery(undefined, { refetchOnMountOrArgChange: true });
  return <RecruiterLayout><div className="flex flex-col gap-6"><PageHeader title="Referrals">Who sends people to your jobs, and how far those people get.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="referrals" />
    {data && <><Strip items={[["Visits from links", data.totals.clicks.toLocaleString("en-US")], ["Applied", String(data.totals.applied)], ["Hired", String(data.totals.hired)]]} />
      {data.referrals.length ? <Table label="Links people shared" className="min-w-180"><thead><tr><TableHead className="w-[34%]">Who shared</TableHead><TableHead className="w-[28%]">Job</TableHead><TableHead className="text-right">Visits</TableHead><TableHead className="text-right">Applied</TableHead><TableHead className="text-right">Hired</TableHead></tr></thead>
        <tbody>{data.referrals.map((row) => <TableRow key={row._id}><TableCell><Who picture={<Avatar name={row.referrer} src={row.image} className="size-9.5" />} name={row.referrer} note={row.team === undefined ? undefined : row.team ? "Your team" : "On JobHub"} /></TableCell><TableCell>{row.job.title}</TableCell>{[row.clicks, row.applied, row.hired].map((value, index) => <TableCell key={index} className="text-right tabular-nums">{value.toLocaleString("en-US")}</TableCell>)}</TableRow>)}</tbody></Table>
        : <Panel as="div"><p className="text-field text-ink-soft">Nobody has shared a link yet. Anyone signed in can share one from a job page, also your own team.</p></Panel>}</>}
  </div></RecruiterLayout>;
}
