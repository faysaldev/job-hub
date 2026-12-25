"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSocket } from "@/src/hooks/useSocket";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useGetOwnApplicationQuery } from "@/src/redux/features/applications/applicationsApi";
import { useCreateConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { useGetMyInterviewsQuery } from "@/src/redux/features/interviews/interviewsApi";
import { useGetInterviewInvitesQuery } from "@/src/redux/features/interviews/invitesApi";

interface Meeting { _id: string; application_id?: { _id: string } | string; status: string; date: string; startAt?: string; endAt?: string; createdAt?: string; updatedAt?: string; interviewer?: { name?: string } | null }
/** One application of the signed-in person, with what belongs to it: times to choose, interviews and the chat. */
export function useApplication(id: string) {
  const { data: application, error, isError, refetch } = useGetOwnApplicationQuery(id, { refetchOnMountOrArgChange: true });
  const { data: invites = [] } = useGetInterviewInvitesQuery(undefined, { refetchOnMountOrArgChange: true }), { data: meetings = [] } = useGetMyInterviewsQuery({ role: "interviewee" });
  const [create, { isLoading: opening }] = useCreateConversationMutation(), router = useRouter(), socket = useSocket();
  const failed = isError ? (error as { status?: unknown }).status : undefined;
  /** Opens the chat, and sends the text if there is one. */
  const message = async (text?: string) => {
    let conversation = application?.conversationId;
    try {
      // The API answers with the chat these two already have, if there is one.
      if ((text || !conversation) && application?.contactId) conversation = (await create({ participants: application.contactId }).unwrap())._id;
      if (text && !(socket && conversation && application?.contactId)) { toast.error("Your message was not sent. Please try again."); return; }
      if (text) socket!.emit("message:send", { conversationId: conversation, receiverId: application!.contactId, content: text });
      router.push(`/job-seeker/messages${conversation ? `?conversation=${conversation}` : ""}`);
    } catch (cause: unknown) { toast.error(apiErrorMessage(cause, "The chat could not be opened")); }
  };
  return { application, message, opening, retry: () => void refetch(), status: failed === 404 || failed === 400 ? "missing" as const : failed ? "error" as const : "ok" as const,
    company: application?.job_id?.company?.companyName || "The employer", invite: invites.find((row) => row.application_id === id),
    interviews: (meetings as unknown as Meeting[]).filter((row) => (typeof row.application_id === "string" ? row.application_id : row.application_id?._id) === id) };
}
