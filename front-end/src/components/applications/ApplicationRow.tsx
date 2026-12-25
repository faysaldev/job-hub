import Link from "next/link";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import StageLine from "@/src/components/common/StageLine";
import { Who } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { dayMonth, pastDay } from "@/src/lib/dates";
import { isClosed, storyStep, storyTag, type StoryApplication } from "@/src/lib/applicationStory";

type Row = StoryApplication & { _id: string; job_id?: { title: string; company?: { companyName?: string; companyLogo?: string } | null } | null };
/** One application in a list: the job, what to know now, and how far it is. */
export default function ApplicationRow({ row }: { row: Row }) {
  const company = row.job_id?.company?.companyName || "Company", tag = storyTag(row, dayMonth), { at, stopped } = storyStep(row), closed = isClosed(row);
  const badge = <Badge variant={tag.tone}>{tag.text}</Badge>;
  return <article className="flex flex-wrap items-center gap-x-6 gap-y-3.5">
    <div className="min-w-0 flex-[1_1_240px]"><Who picture={<CompanyLogo name={company} src={row.job_id?.company?.companyLogo} className="size-11.5" />}
      name={<Link href={`/job-seeker/applications/${row._id}`} className="text-base hover:text-brand">{row.job_id?.title || "This job was removed"}</Link>} note={`${company}, applied ${pastDay(row.createdAt)}`} />
      {!closed && <div className="pt-2 pl-14.5">{badge}</div>}</div>
    <div className="min-w-0 flex-[1_1_300px]"><StageLine at={at} stopped={stopped} /></div>{closed && badge}
  </article>;
}
