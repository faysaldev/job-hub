"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { PaidJob } from "@/src/lib/jobPresentation";
import { useSocket } from "@/src/hooks/useSocket";
import { generalsApi } from "@/src/redux/features/generals/generalsApi";
import { useAppDispatch } from "@/src/redux/hooks";

export interface Conversation { _id: string; participants: Array<{ _id: string; name: string; image?: string }>; role?: string; status?: string; updatedAt: string; lastMessage?: string; lastMessageSenderId?: string; unreadCount?: number;
  /** What the chat is about. Candidates also see the company. */
  about?: { company?: { _id: string; companyName?: string; companyLogo?: string } | null; job?: (PaidJob & { _id: string; title: string; locationType?: string }) | null; application?: { _id: string; status: string; isWithdrawn?: boolean; viewedAt?: string; createdAt: string } | null } }
export interface Message { _id: string; conversationId: string; senderId: string; receiverId: string; content: string; attachments?: Array<{ assetId: string; name: string }>; isRead: boolean; createdAt: string }
interface Page { currentPage: number; hasNext: boolean }

/** Everything between the message screen and the live connection. The open conversation lives in the address. */
export function useChat(userId: string, box: RefObject<HTMLDivElement | null>) {
  const dispatch = useAppDispatch(), socket = useSocket(), router = useRouter(), openId = useSearchParams().get("conversation");
  const [list, setList] = useState<Conversation[] | null>(null), [known, setKnown] = useState<Record<string, Conversation>>({}), [search, setSearch] = useState("");
  const [thread, setThread] = useState<{ id: string; messages: Message[]; page: Page } | null>(null), [loadingMore, setLoadingMore] = useState(false);
  const heightBefore = useRef<number | null>(null);
  const current = thread?.id === openId ? thread : null, open = openId ? known[openId] : undefined;

  useEffect(() => {
    if (!socket) return;
    const timer = setTimeout(() => socket.emit("conversations:get", search.trim() ? { search } : undefined), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [socket, search]);

  useEffect(() => {
    if (!socket) return;
    const change = (update: (messages: Message[]) => Message[]) => setThread((old) => old && { ...old, messages: update(old.messages) });
    const handlers: Record<string, (data: never) => void> = {
      "conversations:loaded": ({ conversations }: { conversations: Conversation[] }) => { setList(conversations); setKnown((old) => ({ ...old, ...Object.fromEntries(conversations.map((item) => [item._id, item])) })); },
      "messages:loaded": ({ messages, pagination, conversationId }: { messages: Message[]; pagination: Page; conversationId: string }) => {
        const incoming = messages.slice().reverse();
        setLoadingMore(false);
        if (pagination.currentPage > 1) heightBefore.current = box.current?.scrollHeight ?? null;
        setThread((old) => pagination.currentPage === 1 || old?.id !== conversationId ? { id: conversationId, messages: incoming, page: pagination }
          : { ...old, page: pagination, messages: [...incoming.filter((item) => !old.messages.some((shown) => shown._id === item._id)), ...old.messages] });
      },
      "message:new": ({ message }: { message: Message }) => {
        setThread((old) => old?.id === message.conversationId && !old.messages.some((item) => item._id === message._id) ? { ...old, messages: [...old.messages, message] } : old);
        setList((old) => old && old.map((item) => item._id === message.conversationId ? { ...item, lastMessage: message.content || "Sent a file", lastMessageSenderId: message.senderId, updatedAt: message.createdAt } : item));
      },
      "message:edited": ({ message }: { message: Message }) => change((all) => all.map((item) => item._id === message._id ? message : item)),
      "message:deleted": ({ messageId }: { messageId: string }) => change((all) => all.filter((item) => item._id !== messageId)),
      "message:read": ({ messageId }: { messageId: string }) => change((all) => all.map((item) => item._id === messageId ? { ...item, isRead: true } : item)),
      "socket:error": ({ message }: { message: string }) => { setLoadingMore(false); toast.error(message); },
    };
    for (const [event, handler] of Object.entries(handlers)) socket.on(event, handler as (data: unknown) => void);
    return () => { for (const [event, handler] of Object.entries(handlers)) socket.off(event, handler as (data: unknown) => void); };
  }, [socket, box]);

  useEffect(() => {
    if (!socket || !openId) return;
    socket.emit("conversation:join", { conversationId: openId });
    socket.emit("messages:get", { conversationId: openId, page: 1, limit: 20 });
    return () => { socket.emit("conversation:leave", { conversationId: openId }); };
  }, [socket, openId]);

  const messages = current?.messages;
  useEffect(() => {
    if (!socket || !openId || !messages) return;
    const unread = messages.filter((item) => !item.isRead && item.receiverId === userId);
    for (const item of unread) socket.emit("message:read", { messageId: item._id, conversationId: openId });
    if (!unread.length) return;
    // The number in the side menu follows once these are stored as read.
    const timer = setTimeout(() => void dispatch(generalsApi.endpoints.getHeaderStats.initiate(undefined, { forceRefetch: true, subscribe: false })), 800);
    return () => clearTimeout(timer);
  }, [messages, socket, openId, userId, dispatch]);

  // Newest at the bottom; when older ones are added on top, the reader stays at the same message.
  const newest = messages?.[messages.length - 1]?._id, oldest = messages?.[0]?._id;
  useLayoutEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [newest, openId, box]);
  useLayoutEffect(() => {
    if (box.current && heightBefore.current !== null) box.current.scrollTop += box.current.scrollHeight - heightBefore.current;
    heightBefore.current = null;
  }, [oldest, box]);

  const choose = useCallback((id: string | null) => {
    router.replace(id ? `?conversation=${id}` : "?", { scroll: false });
    if (id) setList((old) => old && old.map((item) => item._id === id ? { ...item, unreadCount: 0 } : item));
  }, [router]);
  return {
    ready: !!socket, list, search, setSearch, open, openId, choose, messages, hasOlder: !!current?.page.hasNext, loadingMore,
    older: () => { if (!socket || !current?.page.hasNext || loadingMore) return; setLoadingMore(true); socket.emit("messages:get", { conversationId: openId, page: current.page.currentPage + 1, limit: 20 }); },
    send: (content: string, attachment?: string) => socket?.emit("message:send", { conversationId: openId, receiverId: open?.participants[0]?._id, content, ...(attachment ? { attachments: [attachment] } : {}) }),
    edit: (messageId: string, content: string) => socket?.emit("message:edit", { messageId, content, conversationId: openId }),
    remove: (messageId: string) => socket?.emit("message:delete", { messageId, conversationId: openId }),
    forget: (id: string) => { setList((old) => old && old.filter((item) => item._id !== id)); choose(null); },
  };
}
