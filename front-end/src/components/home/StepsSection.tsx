import type { ReactNode } from "react";
import { CalendarDays, Check, CircleCheck, FileText, MessageSquare, Search, SlidersHorizontal, UserRound, type LucideIcon } from "lucide-react";
import Parallax from "@/src/components/motion/Parallax";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";

const card = "rounded-2xl border border-line bg-white shadow-xl";
const row = "flex items-center gap-3 rounded-xl border border-line px-3.5 py-2.5 text-sm font-medium text-ink";

// Simple drawings of the real screens. Screen readers get the text beside them.
export const pictures = {
  profile: <div className={`${card} mx-auto w-72 p-5`}><p className="mb-4 font-semibold text-ink">Profile</p><div className="space-y-2.5">{["Your details", "Work experience", "Skills", "Resume"].map((name, index) => <p key={name} className={row}>{name}<span className={`ml-auto grid size-5 place-items-center rounded-full ${index < 3 ? "bg-brand text-white" : "border border-line-strong"}`}>{index < 3 && <Check className="size-3" />}</span></p>)}</div></div>,
  search: <div className="mx-auto w-80 max-w-full space-y-3"><div className={`${card} flex items-center gap-3 p-3.5 text-sm text-ink-soft`}><Search className="size-4" />Designer<SlidersHorizontal className="ml-auto size-4 text-brand" /></div>
    <div className="flex flex-wrap gap-2">{["Remote", "Full time", "Pay from $50k"].map((name) => <span key={name} className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white">{name}</span>)}</div>
    <div className={`${card} space-y-3 p-5`}><span className="block h-3 w-40 rounded-full bg-gray-200" /><span className="block h-3 w-24 rounded-full bg-canvas" /><span className="inline-block rounded-full bg-button px-4 py-2 text-xs font-semibold text-white">Apply</span></div></div>,
  interview: <div className="relative mx-auto w-72"><div className={`${card} p-5`}><p className="mb-4 flex items-center gap-2 font-semibold text-ink"><CalendarDays className="size-4 text-brand" />Choose a time</p><div className="grid grid-cols-2 gap-2.5">{["09:00", "10:30", "13:00", "15:30"].map((time, index) => <span key={time} className={`rounded-xl border px-3 py-2.5 text-center text-sm font-medium ${index === 1 ? "border-brand bg-brand text-white" : "border-line text-ink"}`}>{time}</span>)}</div></div>
    <div className={`${card} absolute -bottom-9 -right-3 flex items-center gap-2 px-4 py-3 text-sm font-medium text-ink sm:-right-8`}><MessageSquare className="size-4 text-brand" />See you then</div></div>,
  offer: <div className={`${card} mx-auto w-72 p-6 text-center`}><span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand"><CircleCheck className="size-7" /></span><p className="mt-4 text-lg font-semibold text-ink">You have an offer</p><p className="mt-1 text-sm text-ink-soft">Read it, then decide</p><div className="mt-5 grid grid-cols-2 gap-2.5 text-sm font-semibold"><span className="rounded-full border border-line-strong py-2.5 text-ink">Decline</span><span className="rounded-full bg-button py-2.5 text-white">Accept</span></div></div>,
  post: <div className={`${card} mx-auto w-72 space-y-3 p-5`}><p className="font-semibold text-ink">New job</p>{["Job title", "Pay range", "Questions to ask"].map((name) => <p key={name} className={row}>{name}<CircleCheck className="ml-auto size-4 text-brand" /></p>)}<span className="block rounded-full bg-button py-2.5 text-center text-sm font-semibold text-white">Publish</span></div>,
  applicants: <div className="mx-auto grid w-80 max-w-full grid-cols-3 gap-2.5">{["Applied", "Shortlist", "Interview"].map((stage, column) => <div key={stage} className="space-y-2.5"><p className="text-center text-xs font-semibold text-ink-soft">{stage}</p>{Array.from({ length: 3 - column }, (_, index) => <div key={index} className={`${card} p-3`}><UserRound className={`mb-2 size-5 ${column === 2 ? "text-brand" : "text-gray-400"}`} /><span className="block h-2 rounded-full bg-gray-200" /></div>)}</div>)}</div>,
} satisfies Record<string, ReactNode>;

interface Step { icon: LucideIcon; title: string; text: string; picture: keyof typeof pictures }
export const SEEKER_STEPS: Step[] = [
  { icon: UserRound, title: "Create your profile", text: "Add your experience and skills, or upload a resume and check what we read from it.", picture: "profile" },
  { icon: Search, title: "Find jobs and apply", text: "Filter by pay, place and type of work. Save the ones you like and get an alert when new ones appear.", picture: "search" },
  { icon: CalendarDays, title: "Talk and pick a time", text: "Message the employer and choose an interview time that suits you. We remind you before it starts.", picture: "interview" },
  { icon: CircleCheck, title: "Decide on your offer", text: "Offers arrive in the same place as your application. Accept or decline when you are ready.", picture: "offer" },
];
export const EMPLOYER_STEPS: Step[] = [
  { icon: FileText, title: "Post a job", text: "Describe the work, add the pay range and write the questions you want answered.", picture: "post" },
  { icon: UserRound, title: "Review applicants", text: "Move people through your stages, leave notes for your team and send messages from one screen.", picture: "applicants" },
  { icon: CalendarDays, title: "Plan interviews", text: "Offer a few times and let the candidate choose. Everyone involved gets the details.", picture: "interview" },
  { icon: CircleCheck, title: "Send the offer", text: "Write the offer on JobHub and see the answer as soon as it is given.", picture: "offer" },
];

export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-6">
      {steps.map(({ icon: Icon, title, text, picture }, index) => (
        <li key={title}><Reveal className="grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
          <div aria-hidden="true" className={`grid min-h-80 place-items-center overflow-hidden rounded-3xl bg-canvas px-5 py-14 ${index % 2 ? "lg:order-2" : ""}`}><Parallax speed={-0.08} className="w-full">{pictures[picture]}</Parallax></div>
          <div className="max-w-md max-lg:pb-8"><span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand"><Icon aria-hidden="true" className="size-6" /></span>
            <h3 className="mt-5 text-2xl font-semibold tracking-tight text-ink">{title}</h3><p className="mt-3 leading-7 text-ink-soft">{text}</p></div>
        </Reveal></li>
      ))}
    </ol>
  );
}

export default function StepsSection({ joined = false }: { joined?: boolean }) {
  return (
    <section className={`bg-white pb-20 sm:pb-28 ${joined ? "pt-4" : "pt-20 sm:pt-28"}`} aria-labelledby="steps-heading">
      <div className="jh-container"><Reveal><SectionHeading id="steps-heading" title="From first search to signed offer">Four steps, all on JobHub.</SectionHeading></Reveal><StepList steps={SEEKER_STEPS} /></div>
    </section>
  );
}
