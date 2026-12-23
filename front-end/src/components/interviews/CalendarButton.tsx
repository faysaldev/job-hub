"use client";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { saveFile } from "@/src/lib/download";
import { useGetInterviewCalendarMutation } from "@/src/redux/features/interviews/invitesApi";
/** Works with Google, Apple and Outlook calendars. Downloading again after a change updates the same entry. */
export default function CalendarButton({ interviewId, className = ui.secondary }: { interviewId: string; className?: string }) {
  const [get, { isLoading }] = useGetInterviewCalendarMutation();
  return <button type="button" className={className} disabled={isLoading} onClick={async () => {
    try { saveFile(await get(interviewId).unwrap(), "interview.ics", "text/calendar"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The calendar file could not be made")); }
  }}><CalendarPlus size={16} aria-hidden="true" />Add to calendar</button>;
}
