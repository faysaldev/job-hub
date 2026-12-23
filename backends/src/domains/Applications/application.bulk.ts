import type { Types } from "mongoose";
import { invalidateMessages } from "../../config/redis";
import { emitToUser } from "../../config/realtime";
import { AppError } from "../../lib/errors";
import conversationService from "../Conversations/conversations.services";
import messageService from "../Messages/message.services";
import { createNotification } from "../Notifications/notifications.service";
import { companyForActor } from "../Company/company.access";
import { renderMessage } from "../Templates/template.render";
import Application from "./application.model";
import applicationService from "./application.services";

export type BulkInput = { ids: string[]; status?: "under_review" | "shortlisted" | "interview" | "rejected"; message?: string };
type Row = { _id: Types.ObjectId; status: string; applicant: { _id: Types.ObjectId; name?: string } | null;
  job_id: { _id: Types.ObjectId; title?: string; author: Types.ObjectId; companyId?: Types.ObjectId } | null };

/** Post a chat message on behalf of a recruiter, outside a socket connection. */
const sendChat = async (from: string, to: string, content: string) => {
  const conversation = await conversationService.createConversationService([to, from], from);
  if (!conversation) throw new AppError("The conversation could not be opened", 409);
  const conversationId = String(conversation._id);
  const message = await messageService.createMessageService({ conversationId, senderId: from, receiverId: to, content });
  await invalidateMessages(conversationId);
  for (const user of [from, to]) {
    emitToUser(user, "message:new", { message });
    emitToUser(user, "conversations:loaded", { conversations: await conversationService.getUserConversationsService(user) });
  }
  return conversationId;
};

/** Move and/or message several candidates. Each one follows the same rules as a single action, and one
 * failure never stops the rest: the result says what happened to each application. */
export const bulkAction = async (actorId: string, { ids, status, message }: BulkInput) => {
  const { company } = await companyForActor(actorId, "applications");
  const companyName = company.companyName || "the hiring team";
  const rows = await Application.find({ _id: { $in: ids }, isWithdrawn: { $ne: true } }).select("status applicant job_id")
    .populate("applicant", "name").populate("job_id", "title author companyId").lean() as unknown as Row[];
  const byId = new Map(rows.map((row) => [String(row._id), row]));

  const run = async (id: string) => {
    const row = byId.get(id);
    const job = row?.job_id;
    const ours = job && (job.companyId ? String(job.companyId) === String(company._id) : String(job.author) === String(company.userId));
    if (!row?.applicant || !ours) throw new AppError("Application not found", 404);
    if (status && row.status === status) throw new AppError("Already at this stage", 409);
    const candidate = String(row.applicant._id);
    const text = message && renderMessage(message, { candidate_name: row.applicant.name || "there",
      job_title: job.title || "the role", company_name: companyName });
    if (status) await applicationService.updateApplicationStatus(id, actorId, status, undefined, false, text);
    // A rejection carries its message in the email and on the application; there is no chat to continue.
    if (!text || status === "rejected") return;
    let conversationId: string;
    try { conversationId = await sendChat(actorId, candidate, text); }
    catch (error) {
      if (status && error instanceof AppError)
        throw new AppError(`Stage changed, but the chat message was not sent: ${error.message}`, 409);
      throw error;
    }
    // With a stage change, the stage email already contains the message.
    if (!status) await createNotification({ title: `New message from ${companyName}`, link: `/job-seeker/messages?conversation=${conversationId}`,
      sender: actorId, receiver: candidate, email: { subject: `Message about ${job.title || "your application"}`, body: text } })
      .catch((error) => console.error("Message notice failed", error));
  };

  const results: Array<{ id: string; ok: boolean; error?: string }> = [];
  for (const id of ids) {
    try { await run(id); results.push({ id, ok: true }); }
    catch (error) {
      const known = error instanceof AppError && error.statusCode < 500;
      if (!known) console.error(`Bulk action failed for application ${id}`, error);
      results.push({ id, ok: false, error: known ? error.message : "Something went wrong. Try this one again." });
    }
  }
  return { results, succeeded: results.filter((row) => row.ok).length, failed: results.filter((row) => !row.ok).length };
};
