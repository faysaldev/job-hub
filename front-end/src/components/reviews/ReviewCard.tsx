import type { ReactNode } from "react";
import type { MyReview, PublicReview, ScoreName } from "@/src/redux/features/reviews/reviewsApi";
import { Tags } from "@/src/components/public/blocks";
import { DIFFICULTY_LABELS, EXPERIENCE_LABELS, OUTCOME_LABELS, SCORE_LABELS } from "./reviewLabels";
import { Stars } from "./Stars";

const text = "whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-ink-soft", small = "text-sm font-bold text-ink";
/** One review or interview. Used on the company page, in "my reviews" and by staff. */
export default function ReviewCard({ review, when, replyFrom, own, children }: { /** Under a heading that already names the company, the job and the day. */ own?: boolean; review: PublicReview | MyReview; when: string; replyFrom?: string; children?: ReactNode }) {
  const scores = Object.entries(review.scores || {}) as [ScoreName, number][];
  return <article className="flex flex-col gap-3">
    {review.kind === "review" ? <>
      <div className="space-y-1"><h3 className="text-field font-bold wrap-break-word text-ink">{review.title}</h3><p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-note text-ink-soft"><Stars value={review.rating || 0} size={17} />{review.role}{!own && `, ${review.employment === "current" ? "works here now" : "worked here before"}, ${when}`}</p></div>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2"><div className="min-w-0"><h4 className={small}>Good</h4><p className={text}>{review.pros}</p></div><div className="min-w-0"><h4 className={small}>Could be better</h4><p className={text}>{review.cons}</p></div></div>
      <Tags items={[...(review.recommend !== undefined ? [review.recommend ? "Recommends working here" : "Does not recommend working here"] : []), ...scores.map(([name, value]) => `${SCORE_LABELS[name]} ${value} of 5`)]} />
    </> : <>
      {!own && <div className="space-y-1"><h3 className="text-field font-bold wrap-break-word text-ink">Interview for {review.role}</h3><p className="text-note text-ink-soft">{when}</p></div>}
      <Tags items={[...(review.experience ? [`${EXPERIENCE_LABELS[review.experience]} experience`] : []), ...(review.difficulty ? [DIFFICULTY_LABELS[review.difficulty - 1]] : []), ...(review.outcome ? [OUTCOME_LABELS[review.outcome]] : [])]} />
      <p className={text}>{review.process}</p>
      {!!review.questions?.length && <div><h4 className={small}>Questions asked</h4><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink-soft">{review.questions.map((question, index) => <li key={index}>{question}</li>)}</ul></div>}
    </>}
    {review.reply && <div className="rounded-xl bg-gray-100 px-4 py-3.5"><p className={small}>{replyFrom || "The company"} answered</p><p className={text}>{review.reply.text}</p></div>}
    {children}
  </article>;
}
