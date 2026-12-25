"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Copy, Gift } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import { Panel, Rows, Strip, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { counted } from "@/src/lib/stages";
import { useGetMyReferralsQuery, type MyReferral } from "@/src/redux/features/referrals/referralsApi";

function List() {
  const { data, isLoading, isError, refetch } = useGetMyReferralsQuery(undefined, { refetchOnMountOrArgChange: true });
  const sum = (key: "clicks" | "applied" | "hired") => String((data || []).reduce((total, row) => total + row[key], 0));
  const copy = (row: MyReferral) => navigator.clipboard.writeText(`${window.location.origin}/job/${row.job!._id}?ref=${row.code}`).then(() => toast.success("Link copied"), () => toast.error("The link could not be copied"));
  return <><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your referrals" />
    {data && <Strip items={[["Visits from your links", sum("clicks")], ["Applied", sum("applied")], ["Hired", sum("hired")]]} />}
    {data && <Panel title="Your links">{!data.length ? <p className="text-field text-ink-soft">No links yet.</p> : <Rows className="*:first:pt-1 *:last:pb-0">{data.map((row) => { const company = row.job?.companyName || "Company"; return <li key={row.code} className="flex flex-wrap items-center gap-x-7 gap-y-3.5">
      <Who className="flex-[1_1_260px]" picture={<CompanyLogo name={company} className="size-11.5" />} name={row.job ? <Link href={`/job/${row.job._id}`} className="text-base hover:text-brand">{row.job.title}</Link> : <span className="text-base">This job was removed</span>} note={row.job && (row.job.open ? company : `${company}, closed`)} />
      <p className="flex flex-wrap gap-5 text-note text-ink"><span>{counted(row.clicks, "visit")}</span><span>{row.applied} applied</span><span>{row.hired} hired</span></p>{row.job?.open && <Button variant="outline" aria-label={`Copy the link for ${row.job.title}`} onClick={() => void copy(row)}><Copy />Copy link</Button>}</li>; })}</Rows>}</Panel>}
    <p className="flex items-start gap-2.5 rounded-xl bg-brand-100 px-4 py-3.5 text-sm leading-normal font-medium text-brand-700"><Gift aria-hidden="true" className="size-4.75 shrink-0" />Open any job and choose &ldquo;Refer someone&rdquo; to make a new link.</p></>;
}
export default function MyReferrals() {
  const { user, sessionChecked } = useAuth(), router = useRouter();
  const role = user?.role === "seeker" || user?.role === "recruiter" ? user.role : undefined;
  useEffect(() => { if (sessionChecked && !role) router.replace(user ? "/" : "/sign-in?next=/referrals"); }, [sessionChecked, role, user, router]);
  if (!role) return <WorkspaceLoading />;
  return <WorkspaceShell role={role}><div className="flex flex-col gap-6"><PageHeader title="People you referred">You see how many people your links brought, not who they are. The employer sees your name when somebody applies.</PageHeader><List /></div></WorkspaceShell>;
}
