import { BadgeCheck } from "lucide-react";
/** Skills proven by passing a JobHub test. */
export default function BadgeList({ skills }: { skills: string[] }) {
  if (!skills.length) return null;
  return <ul className="flex flex-wrap gap-2">{skills.map((skill) => <li key={skill} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800">
    <BadgeCheck size={15} aria-hidden="true" />{skill}<span className="sr-only"> verified by test</span></li>)}</ul>;
}
