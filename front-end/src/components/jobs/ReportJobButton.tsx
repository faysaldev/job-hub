"use client";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useState, type FormEvent } from "react";
import { Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/src/hooks/useAuth";
import { useSubmitAbuseReportMutation, type AbuseReport } from "@/src/redux/features/operations/operationsApi";

/** Reports a job, or anything else staff can look into. `light` is for white backgrounds. */
export default function ReportButton({ targetId, targetKind = "job", light = false, boxed = false }: { /** Looks like the other buttons beside it. */ boxed?: boolean; targetId: string; targetKind?: AbuseReport["targetKind"]; light?: boolean }) {
  const fieldId = `report-${targetId}`;
  const { isAuthenticated } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [category, setCategory] = useState<AbuseReport["category"]>("misleading");
  const [description, setDescription] = useState("");
  const [submit, { isLoading }] = useSubmitAbuseReportMutation();
  if (!isAuthenticated) return null;
  const report = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await submit({ targetKind, targetId, category, description: description.trim() }).unwrap();
      toast.success("Report sent to the moderation team"); setExpanded(false); setDescription("");
    } catch (error: any) { toast.error(error?.data?.message || "Could not submit report"); }
  };
  return (
    <div className={boxed ? expanded ? "w-full" : "" : "mt-3 max-w-lg"}>
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        aria-expanded={expanded}
        className={boxed ? buttonVariants({ variant: "outline" }) : light ? "inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-700" :
          "inline-flex items-center gap-1.5 rounded-full border border-gray-700 bg-gray-900 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white hover:bg-gray-800 transition-colors focus-visible:outline-2 focus-visible:outline-gray-400"}
      >
        <Flag className={boxed ? "" : "h-3.5 w-3.5 text-gray-400"} />
        {targetKind === "job" ? "Report this listing" : targetKind === "review" ? boxed ? "Report review" : "Report this review" : targetKind === "event-message" ? "Report message" : "Report"}
      </button>
      {expanded && (
        <form onSubmit={report} className="mt-3 rounded-2xl border border-line bg-white p-4 text-ink shadow-xs">
          <p className="font-semibold text-ink">Tell us what seems wrong</p>
          <label htmlFor={`${fieldId}-category`} className="mt-2.5 block text-xs font-medium text-ink-soft">Category</label>
          <NativeSelect className="mt-1"
            id={`${fieldId}-category`}
           
            value={category}
            onChange={e => setCategory(e.target.value as AbuseReport["category"])}
          >
            <option value="misleading">Misleading information</option>
            <option value="fraud">Suspected fraud</option>
            <option value="spam">Spam</option>
            <option value="harassment">Harassment</option>
            <option value="other">Other</option>
          </NativeSelect>
          <label htmlFor={`${fieldId}-description`} className="mt-2.5 block text-xs font-medium text-ink-soft">Details</label>
          <Textarea className="mt-1"
            id={`${fieldId}-description`}
            rows={3}
            minLength={15}
            maxLength={2000}
            required
           
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Explain your concern with specific details"
          />
          <Button className="mt-3"
            type="submit"
            disabled={isLoading || description.trim().length < 15}
           
          >
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin"/>}
            Submit report
          </Button>
        </form>
      )}
    </div>
  );
}
