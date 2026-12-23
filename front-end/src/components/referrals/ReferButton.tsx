"use client";
import { useState } from "react";
import { Gift } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useCreateReferralMutation } from "@/src/redux/features/referrals/referralsApi";
/** A personal link: the plain page address stays with the normal share button. */
export default function ReferButton({ jobId, className }: { jobId: string; className?: string }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const [create, { isLoading }] = useCreateReferralMutation();
  const [link, setLink] = useState("");
  if (!isAuthenticated || isAdmin) return null;
  const make = async () => {
    try {
      const { code } = await create(jobId).unwrap(), url = `${window.location.origin}/job/${jobId}?ref=${code}`;
      setLink(url);
      await navigator.clipboard.writeText(url).then(() => toast.success("Your referral link is copied"), () => toast.info("Copy your link from the box"));
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The link could not be made")); }
  };
  return <div className="space-y-2"><button type="button" className={className} disabled={isLoading} onClick={() => void make()}><Gift size={16} aria-hidden="true" />{isLoading ? "Making your link…" : "Refer someone"}</button>
    {link && <input readOnly aria-label="Your referral link" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700" value={link} onFocus={(event) => event.target.select()} />}</div>;
}
