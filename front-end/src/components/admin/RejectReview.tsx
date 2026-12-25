"use client";
import { DecisionDialog } from "@/src/components/admin/parts";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Who } from "@/src/components/public/blocks";
import { Notice } from "@/src/components/ui/notice";
import { decisionsFor } from "@/src/lib/adminRecords";
import type { OpsRecord } from "@/src/redux/features/operations/operationsApi";

const STARS = ["no", "one", "two", "three", "four", "five"];
/** A review that does not go online, or comes off: sent back to its author, or closed. */
export default function RejectReview({ row, onClose }: { row: OpsRecord; onClose: () => void }) {
  const company = row.companyId?.companyName || "a company", stars = Math.round(row.rating || 0);
  return <DecisionDialog kind="reviews" id={row._id} title={row.status === "published" ? "Take this review offline" : "Do not publish this review"} options={decisionsFor("reviews", row).filter(({ value }) => value === "rejected" || value === "closed")} reasonNote="The author can read this" done={{ rejected: "The author can read your reason", closed: "The review is closed" }} onClose={onClose}>
    <Who picture={<CompanyLogo name={company} src={row.companyId?.companyLogo} className="size-11.5" />} name={row.title || `Interview for ${row.role || "a job"}`} note={`About ${company}${stars ? `, ${STARS[stars]} ${stars === 1 ? "star" : "stars"}` : ""}`} />
    {row.check?.names && <Notice tone="warning">It may name a person. Our rules allow writing about managers, but not by name.</Notice>}
    {row.check?.rude && <Notice tone="warning">It may use bad language. Read it again before you decide.</Notice>}</DecisionDialog>;
}
