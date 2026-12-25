"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { signInPath } from "@/src/lib/signIn";
import { useGetSavedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";
import { useDeleteSavedJobMutation, useSaveJobMutation } from "@/src/redux/features/savedJobs/savedJobsApi";

/** Whether this job is saved, as the server knows it, and the button action that changes it. */
export function useSavedJob(jobId: string) {
  const router = useRouter(), { isAuthenticated, sessionChecked } = useAuth();
  const { data: savedJobIds = [], isFetching } = useGetSavedJobIdsQuery(undefined, { skip: !isAuthenticated });
  const [saveJob, { isLoading: isSaving }] = useSaveJobMutation();
  const [deleteSavedJob, { isLoading: isRemoving }] = useDeleteSavedJobMutation();
  const isSaved = savedJobIds.includes(jobId), saving = isSaving || isRemoving;
  const toggle = async () => {
    if (!isAuthenticated) {
      toast.info("Sign in to save this job.", { action: { label: "Sign in", onClick: () => router.push(signInPath(`/job/${jobId}`)) } });
      return;
    }
    if (isFetching || saving) return;
    try {
      if (isSaved) await deleteSavedJob(jobId).unwrap(); else await saveJob({ jobId }).unwrap();
      toast.success(isSaved ? "Removed from your saved jobs" : "Job saved");
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to update saved jobs. Please try again.")); }
  };
  return { isSaved, saving, checking: !sessionChecked || (isAuthenticated && isFetching), toggle };
}
