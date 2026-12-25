"use client";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { saveFile } from "@/src/lib/download";
import { useGetInterviewCalendarMutation } from "@/src/redux/features/interviews/invitesApi";
/** Works with Google, Apple and Outlook calendars. Downloading again after a change updates the same entry. */
export default function CalendarButton({ interviewId, size }: { interviewId: string; size?: "default" | "sm" }) {
  const [get, { isLoading }] = useGetInterviewCalendarMutation();
  return <Button type="button" variant="outline" size={size} loading={isLoading} onClick={async () => {
    try { saveFile(await get(interviewId).unwrap(), "interview.ics", "text/calendar"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The calendar file could not be made")); }
  }}>{!isLoading && <CalendarPlus />}Add to calendar</Button>;
}
