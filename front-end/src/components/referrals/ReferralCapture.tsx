"use client";
import { useEffect } from "react";
import { CODE, rememberReferral } from "@/src/lib/referral";
import { useRecordReferralVisitMutation } from "@/src/redux/features/referrals/referralsApi";
/** Keeps a working referral code for later, then takes it out of the address so it is not shared on by mistake. */
export default function ReferralCapture({ jobId }: { jobId: string }) {
  const [visit] = useRecordReferralVisitMutation();
  useEffect(() => {
    const url = new URL(window.location.href), code = url.searchParams.get("ref");
    if (!code) return;
    url.searchParams.delete("ref"); window.history.replaceState(window.history.state, "", url);
    if (CODE.test(code)) void visit({ code, jobId }).unwrap().then(({ valid }) => { if (valid) rememberReferral(jobId, code); }).catch(() => undefined);
  }, [jobId, visit]);
  return null;
}
