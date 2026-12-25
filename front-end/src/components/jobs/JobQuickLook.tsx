"use client";
import Link from "next/link";
import { ArrowUpRight, Briefcase, CalendarDays, Laptop, MapPin } from "lucide-react";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import ApplyJobModal from "@/src/components/jobs/ApplyJobModal";
import SaveJobButton from "@/src/components/jobs/SaveJobButton";
import { Fact } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Dialog, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { SheetContent } from "@/src/components/ui/sheet";
import { closingText, daysLeft, formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import { useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";

interface LookedAt { title: string; description: string; location: string; type: string; locationType?: string; salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string; applicationDeadline?: string; skills?: string[]; responsibilities?: string[]; requirements?: string[]; benefits?: string[]; company?: string | { _id?: string; companyName: string; companyLogo?: string } }

/** Reading and applying without leaving the list. */
export default function JobQuickLook({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const { data, isError, refetch } = useGetJobByIdQuery(jobId), job = data?.data as unknown as LookedAt | undefined;
  const company = typeof job?.company === "object" ? job.company : undefined, name = company?.companyName || (typeof job?.company === "string" ? job.company : "Company name not given");
  const days = daysLeft(job?.applicationDeadline);
  const lists = [["What you will do", job?.responsibilities], ["What we are looking for", job?.requirements], ["Benefits", job?.benefits]] as const;
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent footer={job && <div className="flex items-center gap-2"><div className="flex-1"><ApplyJobModal jobId={jobId} jobTitle={job.title} companyName={name} closed={days !== null && days < 0} /></div><SaveJobButton jobId={jobId} className="h-12" /></div>}>
        {!job ? <><DialogTitle className="sr-only">Job</DialogTitle><DialogDescription className="sr-only">Details of the job</DialogDescription>{isError ? <ErrorState description="This job could not be loaded." onRetry={() => void refetch()} /> : <div role="status" aria-label="Loading the job" className="space-y-5"><Skeleton className="size-16" /><Skeleton className="h-8 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-40" /></div>}</>
          : <div className="space-y-7">
            <div><CompanyLogo name={name} src={company?.companyLogo} className="size-16 text-2xl" />
              <DialogTitle className="mt-5 text-2xl font-semibold tracking-tight text-ink">{job.title}</DialogTitle>
              <DialogDescription className="mt-1 text-base">{company?._id ? <Link href={`/company/${company._id}`} className="hover:text-brand hover:underline">{name}</Link> : name}</DialogDescription>
              <p className="mt-4 text-xl font-semibold text-ink">{formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, false, job.salaryCurrency)}</p>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft"><Fact icon={MapPin}>{job.location}</Fact><Fact icon={Briefcase}>{jobWord(job.type)}</Fact>{job.locationType && <Fact icon={Laptop}>{jobWord(job.locationType)}</Fact>}{days !== null && <Fact icon={CalendarDays}>{closingText(days)}</Fact>}</ul></div>
            <div><h3 className="font-semibold text-ink">About this job</h3><p className="mt-2 whitespace-pre-line leading-7 text-ink-soft">{job.description}</p></div>
            {lists.map(([title, items]) => !!items?.length && <div key={title}><h3 className="font-semibold text-ink">{title}</h3><ul className="mt-2 list-disc space-y-1.5 pl-5 leading-7 text-ink-soft marker:text-brand">{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>)}
            {!!job.skills?.length && <ul aria-label="Skills" className="flex flex-wrap gap-1.5">{job.skills.map((skill) => <li key={skill}><Badge variant="secondary">{skill}</Badge></li>)}</ul>}
            <Link href={`/job/${jobId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">Open the full page<ArrowUpRight aria-hidden="true" className="size-4" /></Link>
          </div>}
      </SheetContent>
    </Dialog>
  );
}
