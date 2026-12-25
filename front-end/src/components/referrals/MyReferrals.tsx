"use client";
import { Button } from "@/src/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import { useAuth } from "@/src/hooks/useAuth";
import { useGetMyReferralsQuery } from "@/src/redux/features/referrals/referralsApi";

function List() {
  const { data, isLoading, isError, refetch } = useGetMyReferralsQuery(undefined, { refetchOnMountOrArgChange: true });
  return <section className={ui.card} aria-label="Referral links"><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your referrals" />
    {data && !data.length && <Empty>No links yet. Open a job and choose &ldquo;Refer someone&rdquo;.</Empty>}
    {!!data?.length && <ul className="divide-y divide-line">{data.map((row) => <li key={row.code} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="text-sm">{row.job ? <Link href={`/job/${row.job._id}`} className="font-semibold text-ink hover:underline">{row.job.title}</Link> : <strong>Job removed</strong>}
      <p className="text-ink-soft">{row.job?.companyName}{row.job && !row.job.open ? " · closed" : ""}</p><p className="mt-1 text-ink-soft">{row.clicks} {row.clicks === 1 ? "visit" : "visits"} · {row.applied} applied · {row.inProgress} in progress · <strong className={row.hired ? "text-emerald-800" : ""}>{row.hired} hired</strong></p></div>
      {row.job?.open && <Button variant="outline" type="button" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/job/${row.job!._id}?ref=${row.code}`).then(() => toast.success("Link copied"), () => toast.error("The link could not be copied"))}>Copy link</Button>}</li>)}</ul>}</section>;
}
export default function MyReferrals() {
  const { user, sessionChecked } = useAuth(), router = useRouter();
  const role = user?.role === "seeker" || user?.role === "recruiter" ? user.role : undefined;
  useEffect(() => { if (sessionChecked && !role) router.replace(user ? "/" : "/sign-in?next=/referrals"); }, [sessionChecked, role, user, router]);
  if (!role) return <WorkspaceLoading />;
  return <WorkspaceShell role={role}><div className="max-w-4xl space-y-6 pb-12"><PageHeader kicker="Referrals" title="People you referred">You see how many people your links brought, not who they are. When someone applies with your link, the employer sees your name.</PageHeader><List /></div></WorkspaceShell>;
}
