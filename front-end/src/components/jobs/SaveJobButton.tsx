"use client";
import { Heart } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { useSavedJob } from "@/src/hooks/useSavedJob";

/** The same save button in lists (icon only), in the quick look and on the job page. */
export default function SaveJobButton({ jobId, title, icon, className }: { jobId: string; title?: string; icon?: boolean; className?: string }) {
  const { isSaved, saving, checking, toggle } = useSavedJob(jobId), wait = saving || (checking && !icon);
  const label = title ? isSaved ? `Remove ${title} from saved jobs` : `Save ${title}` : isSaved ? "Remove from saved jobs" : "Save this job";
  return <Button type="button" variant="outline" size={icon ? "icon-sm" : "default"} className={className} onClick={() => void toggle()} loading={wait} disabled={checking} aria-pressed={isSaved} aria-label={label}>
    {!wait && <Heart className={isSaved ? "fill-brand text-brand" : ""} />}{!icon && (isSaved ? "Saved" : "Save")}</Button>;
}
