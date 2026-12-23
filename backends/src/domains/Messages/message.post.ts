import { invalidateMessages } from "../../config/redis";
import { emitToUser } from "../../config/realtime";
import { AppError } from "../../lib/errors";
import conversationService from "../Conversations/conversations.services";
import messageService from "./message.services";

/** Post a chat message on someone's behalf, outside a socket connection. The usual rules on who may write to whom apply. */
export const postChat = async (from: string, to: string, content: string) => {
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
/** For updates that are also sent another way: a closed or blocked chat must not fail the action itself. */
export const tryPostChat = async (from: string, to: string, content: string) => {
  try { await postChat(from, to, content); }
  catch (error) { if (!(error instanceof AppError)) console.error("Chat update failed", error); }
};
