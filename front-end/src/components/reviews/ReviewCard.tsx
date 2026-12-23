import type { ReactNode } from "react";
import type { MyReview, PublicReview, ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { ui } from "@/src/components/layout/workspaceUi";
import { DIFFICULTY_LABELS, EXPERIENCE_LABELS, OUTCOME_LABELS, SCORE_LABELS } from "./reviewLabels";
import { Stars } from "./Stars";

const text = "mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700";
export default function ReviewCard({ review, when, replyFrom, children }: { review: PublicReview | MyReview; when: string; replyFrom?: string; children?: ReactNode }) {
  const scores = Object.entries(review.scores || {}) as [ScoreName, number][];
  return <article className="py-5">
    {review.kind === "review" ? <>
      <div className="flex flex-wrap items-center gap-2"><Stars value={review.rating || 0} /><h3 className="font-semibold text-[#163B5C]">{review.title}</h3></div>
      <p className="mt-1 text-xs text-slate-500">{review.role} · {review.employment === "current" ? "Current" : "Former"} employee · {when}</p>
      <h4 className="mt-3 text-sm font-semibold text-emerald-800">Pros</h4><p className={text}>{review.pros}</p>
      <h4 className="mt-3 text-sm font-semibold text-red-800">Cons</h4><p className={text}>{review.cons}</p>
      <div className="mt-3 flex flex-wrap gap-2">{review.recommend !== undefined && <span className={ui.chip}>{review.recommend ? "Recommends working here" : "Does not recommend working here"}</span>}
        {scores.map(([name, value]) => <span key={name} className={ui.chip}>{SCORE_LABELS[name]} {value}/5</span>)}</div>
    </> : <>
      <h3 className="font-semibold text-[#163B5C]">{review.role} interview</h3><p className="mt-1 text-xs text-slate-500">{when}</p>
      <div className="mt-2 flex flex-wrap gap-2">{review.experience && <span className={ui.chip}>{EXPERIENCE_LABELS[review.experience]} experience</span>}
        {review.difficulty && <span className={ui.chip}>{DIFFICULTY_LABELS[review.difficulty - 1]}</span>}{review.outcome && <span className={ui.chip}>{OUTCOME_LABELS[review.outcome]}</span>}</div>
      <p className={text}>{review.process}</p>
      {!!review.questions?.length && <><h4 className="mt-3 text-sm font-semibold text-slate-800">Questions asked</h4>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">{review.questions.map((question, index) => <li key={index}>{question}</li>)}</ul></>}
    </>}
    {review.reply && <div className="mt-4 rounded-lg border-l-4 border-[#7fa3bd] bg-slate-50 p-4"><p className="text-sm font-semibold text-[#163B5C]">Reply from {replyFrom || "the company"}</p>
      <p className={text}>{review.reply.text}</p></div>}
    {children}
  </article>;
}
