"use client";
import { useRouter } from "next/navigation";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { alertFilters, searchPath, type JobSearch } from "@/src/lib/jobSearch";
import { signInPath } from "@/src/lib/signIn";
import { useCreateSavedSearchMutation } from "@/src/redux/features/savedJobs/savedJobsApi";

/** Turns the search on screen into a daily alert. Shown once there is something to look for. */
export default function AlertButton({ search, name }: { search: JobSearch; name: string }) {
  const router = useRouter(), { isAuthenticated, isJobSeeker, sessionChecked } = useAuth();
  const [create, { isLoading }] = useCreateSavedSearchMutation();
  const { filters, leftOut } = alertFilters(search);
  if (!sessionChecked || (isAuthenticated && !isJobSeeker) || !Object.values(filters).some(Boolean)) return null;
  const save = async () => {
    if (!isAuthenticated) { router.push(signInPath(searchPath(search))); return; }
    try {
      await create({ name: (name || "Jobs").slice(0, 80), filters, alertsEnabled: true, frequency: "daily" }).unwrap();
      toast.success("Alert set. We look for new jobs once a day.", leftOut ? { description: "Pay, experience, date and company size are not part of an alert." } : undefined);
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The alert could not be set")); }
  };
  return <Button type="button" variant="outline" loading={isLoading} onClick={() => void save()}>{!isLoading && <BellRing />}Get alerts</Button>;
}
