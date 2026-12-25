"use client";

import { useSetBlockedMutation } from "@/src/redux/features/user/userApi";
import { useState, useEffect, useRef, useCallback, KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSocket } from "@/src/hooks/useSocket";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import {
  User,
  Send,
  Ban,
  Trash2,
  Pencil,
  Check,
  X,
  MessageSquare,
  ChevronUp,
  Loader2,
  Search,
  Paperclip,
  FileText,
} from "lucide-react";
import { useDeleteConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { toast } from "sonner";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import { confirmAction } from "@/src/lib/confirm";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Participant {
  _id: string;
  name: string;
  email: string;
  image?: string;
}

interface ConvItem {
  _id: string;
  participants: Participant[];
  role?: string;
  status?: string;
  updatedAt: string;
  lastMessage?: string;
  lastMessageSenderId?: string;
  unreadCount?: number;
}

interface MsgItem {
  _id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  attachments?: Array<{ assetId: string; name: string; mimeType: string; size: number }>;
  isRead: boolean;
  createdAt: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalMessages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

const JobSeekerMessages = ({ userId, viewerRole = "seeker" }: { userId: string; viewerRole?: "seeker" | "recruiter" }) => {
  const socket = useSocket();
  const router = useRouter();
  const searchParams = useSearchParams();

  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = useCallback(
    (behavior: "smooth" | "auto" = "smooth") => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTo({
          top: chatContainerRef.current.scrollHeight,
          behavior,
        });
      }
    },
    [],
  );
  const messageInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // ── State ──────────────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<ConvItem[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const handleSearch = useCallback(() => {
    if (socket) {
      socket.emit("conversations:get", { search: searchInput });
    }
  }, [socket, searchInput]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handleSearch();
      }
    },
    [handleSearch],
  );
  const [isLoadingConvs, setIsLoadingConvs] = useState(true);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MsgItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoadingMsgs, setIsLoadingMsgs] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [uploadFile, { isLoading: isUploadingFile }] = useUploadFileMutation();
  const [attachment, setAttachment] = useState<{ assetId: string; fileName: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const handleAttachment = async (file?: File) => {
    if (!file) return;
    try {
      const result = await uploadFile({ file, kind: "attachment" }).unwrap();
      setAttachment({ assetId: result.data.assetId, fileName: result.data.fileName });
      toast.success("Attachment uploaded securely");
    } catch (error: any) {
      toast.error(error?.data?.message || error?.error || "Attachment failed");
    }
  };

  const [setBlocked] = useSetBlockedMutation();
  const [deleteConversation] = useDeleteConversationMutation();

  // ── Derived ────────────────────────────────────────────────────────────────
  const selectedConv = conversations.find((c) => c._id === selectedConvId);
  const otherParticipant = selectedConv?.participants[0];

  // ─── URL sync ──────────────────────────────────────────────────────────────
  // Read ?conversation= from URL on mount
  useEffect(() => {
    const convId = searchParams.get("conversation");
    setSelectedConvId(convId);
  }, [searchParams]);

  // Push selected conversation to URL query
  const selectConversation = useCallback(
    (convId: string) => {
      if (selectedConvId === convId) return;
      setSelectedConvId(convId);
      setMessages([]);
      setCurrentPage(1);
      setPagination(null);
      router.replace(`?conversation=${convId}`, { scroll: false });
    },
    [router, selectedConvId],
  );

  // ─── Socket events ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Load conversations
    socket.emit("conversations:get");
    socket.on(
      "conversations:loaded",
      ({ conversations: convs }: { conversations: ConvItem[] }) => {
        setConversations(convs);
        setIsLoadingConvs(false);

        // Auto-select from URL
        const urlConv = searchParams.get("conversation");
        if (urlConv) {
          setSelectedConvId(urlConv);
        } else {
          setSelectedConvId(null);
        }
      },
    );

    // New message
    socket.on("message:new", ({ message }: { message: MsgItem }) => {
      if (message.conversationId === selectedConvId) {
        setMessages((prev) => {
          if (prev.find((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        setTimeout(() => scrollToBottom("smooth"), 50);
      }
    });

    // Edited message
    socket.on("message:edited", ({ message }: { message: MsgItem }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === message._id ? message : m)),
      );
    });

    // Deleted message
    socket.on("message:deleted", ({ messageId }: { messageId: string }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    });

    // Mark read broadcast
    socket.on(
      "message:read",
      ({ messageId }: { messageId: string; isRead: boolean }) => {
        setMessages((prev) =>
          prev.map((m) => (m._id === messageId ? { ...m, isRead: true } : m)),
        );
      },
    );

    // Messages loaded (paginated)
    socket.on(
      "messages:loaded",
      ({
        messages: msgs,
        pagination: pag,
      }: {
        messages: MsgItem[];
        pagination: Pagination;
        conversationId: string;
      }) => {
        setIsLoadingMsgs(false);
        setIsLoadingMore(false);
        setPagination(pag);

        if (pag.currentPage === 1) {
          setMessages(msgs.slice().reverse()); // oldest → newest
          setTimeout(() => scrollToBottom("smooth"), 50);
        } else {
          // Prepend older messages, preserve scroll position
          const container = chatContainerRef.current;
          const prevHeight = container?.scrollHeight ?? 0;
          setMessages((prev) => {
            const incoming = msgs
              .slice()
              .reverse()
              .filter((m) => !prev.find((p) => p._id === m._id));
            return [...incoming, ...prev];
          });
          requestAnimationFrame(() => {
            if (container) {
              container.scrollTop = container.scrollHeight - prevHeight;
            }
          });
        }
      },
    );

    socket.on("socket:error", ({ message: msg }: { message: string }) => {
      toast.error(msg);
    });

    return () => {
      socket.off("conversations:loaded");
      socket.off("message:new");
      socket.off("message:edited");
      socket.off("message:deleted");
      socket.off("message:read");
      socket.off("messages:loaded");
      socket.off("socket:error");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, selectedConvId]);

  // ─── Join conversation room + load messages on conversation change ─────────
  useEffect(() => {
    if (!socket || !selectedConvId) return;

    socket.emit("conversation:join", { conversationId: selectedConvId });
    setIsLoadingMsgs(true);
    setMessages([]);
    setCurrentPage(1);
    setPagination(null);
    socket.emit("messages:get", {
      conversationId: selectedConvId,
      page: 1,
      limit: 20,
    });

    return () => {
      socket.emit("conversation:leave", { conversationId: selectedConvId });
    };
  }, [socket, selectedConvId]);

  // ─── Mark incoming messages as read ──────────────────────────────────────
  useEffect(() => {
    if (!socket || !selectedConvId) return;
    messages.forEach((m) => {
      if (!m.isRead && m.receiverId === userId) {
        socket.emit("message:read", {
          messageId: m._id,
          conversationId: selectedConvId,
        });
      }
    });
  }, [messages, socket, selectedConvId, userId]);

  // ─── Load more (scroll to top) ─────────────────────────────────────────────
  const loadMoreMessages = useCallback(() => {
    if (!socket || !selectedConvId || !pagination?.hasNext || isLoadingMore)
      return;
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    setIsLoadingMore(true);
    socket.emit("messages:get", {
      conversationId: selectedConvId,
      page: nextPage,
      limit: 20,
    });
  }, [socket, selectedConvId, pagination, currentPage, isLoadingMore]);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (e.currentTarget.scrollTop === 0) loadMoreMessages();
    },
    [loadMoreMessages],
  );

  // ─── Send message ─────────────────────────────────────────────────────────
  const handleSendMessage = useCallback(() => {
    const content = messageInputRef.current?.value?.trim();
    if ((!content && !attachment) || !socket || !selectedConvId || !otherParticipant) return;

    setIsSending(true);
    socket.emit("message:send", {
      conversationId: selectedConvId,
      receiverId: otherParticipant._id,
      content: content || "",
      ...(attachment ? { attachments: [attachment.assetId] } : {}),
    });

    if (messageInputRef.current) messageInputRef.current.value = "";
    setAttachment(null);
    setIsSending(false);
  }, [socket, selectedConvId, otherParticipant, attachment]);

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // ─── Edit message ──────────────────────────────────────────────────────────
  const startEdit = (msg: MsgItem) => {
    setEditingMsgId(msg._id);
    setTimeout(() => {
      if (editInputRef.current) editInputRef.current.value = msg.content;
    }, 0);
  };

  const commitEdit = useCallback(() => {
    const newContent = editInputRef.current?.value?.trim();
    if (!newContent || !socket || !editingMsgId || !selectedConvId) {
      setEditingMsgId(null);
      return;
    }
    socket.emit("message:edit", {
      messageId: editingMsgId,
      content: newContent,
      conversationId: selectedConvId,
    });
    setEditingMsgId(null);
  }, [socket, editingMsgId, selectedConvId]);

  // ─── Delete message ────────────────────────────────────────────────────────
  const handleDeleteMessage = useCallback(
    (msgId: string) => {
      if (!socket || !selectedConvId) return;
      socket.emit("message:delete", {
        messageId: msgId,
        conversationId: selectedConvId,
      });
    },
    [socket, selectedConvId],
  );

  // ─── Block ────────────────────────────────────────────────────────────────
  const handleBlock = async () => {
    const person = conversations.find((c) => c._id === selectedConvId)?.participants[0];
    if (!person || !await confirmAction({ title: `Block ${person.name}?`, description: "Neither of you will be able to send messages. You can undo this in account settings.", confirmLabel: "Block", danger: true })) return;
    try {
      await setBlocked({ userId: person._id, blocked: true }).unwrap();
      toast.success(`${person.name} is blocked`);
    } catch {
      toast.error("Could not block this person");
    }
  };

  // ─── Delete conversation ───────────────────────────────────────────────────
  const handleDeleteConversation = async () => {
    if (!selectedConvId) return;
    if (!await confirmAction({ title: "Delete this conversation?", description: "You will no longer see its messages.", confirmLabel: "Delete", danger: true })) return;
    try {
      await deleteConversation(selectedConvId).unwrap();
      setConversations((prev) => prev.filter((c) => c._id !== selectedConvId));
      setSelectedConvId(null);
      setMessages([]);
      router.replace("?", { scroll: false });
      toast.success("Conversation deleted");
    } catch {
      toast.error("Failed to delete conversation");
    }
  };

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const diff = today.getDate() - d.getDate();
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    return d.toLocaleDateString();
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="grid h-full grid-cols-1 gap-0 lg:grid-cols-[360px_1fr]">
      {/* ── Conversations Sidebar ────────────────────────────────────── */}
      <div className="flex flex-col overflow-hidden border-r border-[#163B5C]/10 bg-white">
        <div className="space-y-3 border-b border-[#E1E8EF]/70 bg-gradient-to-r from-[#163B5C]/8 to-[#516C83]/8 px-5 py-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#516C83]">
              Inbox
            </p>
            <h3 className="flex items-center gap-2 font-black text-[#163B5C]">
              <MessageSquare className="h-5 w-5" />
              {viewerRole === "recruiter" ? "Candidate Chats" : "Recruiter Chats"}
            </h3>
          </div>
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#516C83]" />
            <input
              type="text"
              placeholder="Type the name and hit enter"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-11 w-full rounded-2xl border border-transparent bg-white/80 pl-11 pr-4 text-sm font-semibold text-[#163B5C] outline-none transition-all placeholder:text-[#516C83]/55 focus:border-[#163B5C]/15 focus:bg-white focus:ring-2 focus:ring-[#163B5C]/10"
            />
          </div>
        </div>

        <div className="custom-scrollbar flex-1 space-y-2 overflow-y-auto p-3">
          {isLoadingConvs ? (
            [1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 w-full animate-pulse rounded-2xl bg-[#F4F7F8]"
              />
            ))
          ) : conversations.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-[#163B5C]/10">
                <MessageSquare className="h-7 w-7 text-[#163B5C]/45" />
              </div>
              <p className="text-sm font-semibold text-[#516C83]">
                No conversations yet
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const other = conv.participants[0];
              const isSelected = selectedConvId === conv._id;

              return (
                <button
                  key={conv._id}
                  onClick={() => selectConversation(conv._id)}
                  className={`w-full rounded-3xl p-3 text-left transition-all duration-200 ${
                    isSelected
                      ? "bg-[#163B5C] text-white shadow-lg shadow-[#163B5C]/15"
                      : "border border-transparent hover:border-[#163B5C]/10 hover:bg-[#F6F8FB]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-11 w-11 flex-shrink-0 overflow-hidden rounded-2xl border ${isSelected ? "border-white/20" : "border-[#163B5C]/10"}`}
                    >
                      {other?.image ? (
                        <img
                          src={other.image}
                          alt={other.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#163B5C]/10">
                          <User className="h-5 w-5 text-[#163B5C]" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-0.5">
                        <h4
                          className={`truncate text-sm font-black ${isSelected ? "text-white" : "text-[#163B5C]"}`}
                        >
                          {other?.name}
                        </h4>
                        <span
                          className={`ml-1 flex-shrink-0 text-[10px] font-bold ${isSelected ? "text-white/60" : "text-[#516C83]/60"}`}
                        >
                          {formatTime(conv.updatedAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-xs font-semibold ${isSelected ? "text-white/80" : "text-[#516C83]"}`}
                        >
                          {conv.role}
                        </p>
                        <Badge
                          className={`${isSelected ? "bg-white/20 text-white" : "bg-[#163B5C]/5 text-[#163B5C]"} h-4 flex-shrink-0 rounded-full border-none px-2 py-0 text-[9px] font-black capitalize`}
                        >
                          {conv.status?.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      {conv.lastMessage && (
                        <p className={`mt-1 flex items-center justify-between gap-2 text-xs ${isSelected ? "text-white/70" : "text-[#516C83]"} ${!isSelected && conv.unreadCount ? "font-bold" : ""}`}>
                          <span className="truncate">{conv.lastMessageSenderId === userId ? "You: " : ""}{conv.lastMessage}</span>
                          {!isSelected && !!conv.unreadCount && (
                            <span aria-label={`${conv.unreadCount} unread`} className="flex-shrink-0 rounded-full bg-[#163B5C] px-1.5 text-[10px] font-black leading-4 text-white">
                              {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── Chat Window ──────────────────────────────────────────────── */}
      <div className="flex flex-col overflow-hidden bg-[#F6F8FB]">
        {selectedConv && otherParticipant ? (
          <>
            {/* Header */}
            <div className="flex flex-shrink-0 items-center justify-between border-b border-[#E1E8EF]/70 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB]">
                  {otherParticipant.image ? (
                    <img
                      src={otherParticipant.image}
                      alt={otherParticipant.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#163B5C]/5">
                      <User className="h-4 w-4 text-[#163B5C]" />
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#163B5C]">
                    {otherParticipant.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    {selectedConv.role && (
                      <Badge className="h-5 rounded-full border-none bg-[#163B5C]/5 px-2 py-0 text-[10px] font-black text-[#163B5C]">
                        {selectedConv.role}
                      </Badge>
                    )}
                    {selectedConv.status && (
                      <Badge className="h-5 rounded-full border-none bg-[#E1E8EF]/70 px-2 py-0 text-[10px] font-black capitalize text-[#516C83]">
                        {selectedConv.status.replace(/_/g, " ")}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center">
              <button
                onClick={handleBlock}
                className="rounded-2xl p-2 text-[#516C83] transition-all hover:bg-[#163B5C]/5"
                title="Block this person"
                aria-label="Block this person"
              >
                <Ban className="h-4 w-4" />
              </button>
              <button
                onClick={handleDeleteConversation}
                className="rounded-2xl p-2 text-red-400 transition-all hover:bg-red-50 hover:text-red-600"
                title="Delete conversation"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              </div>
            </div>

            {/* Load-more button */}
            {pagination?.hasNext && (
              <div className="flex flex-shrink-0 justify-center border-b border-[#E1E8EF]/70 bg-white/70 py-2">
                <button
                  onClick={loadMoreMessages}
                  disabled={isLoadingMore}
                  className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-black text-[#163B5C] transition-all hover:bg-[#163B5C]/5"
                >
                  {isLoadingMore ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ChevronUp className="h-3 w-3" />
                  )}
                  Load earlier messages
                </button>
              </div>
            )}

            {/* Messages */}
            <div
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="custom-scrollbar flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-[#F6F8FB] to-white p-5"
            >
              {isLoadingMsgs ? (
                <div className="flex justify-center items-center h-full">
                  <Loader2 className="h-6 w-6 text-[#163B5C] animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-10">
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#163B5C]/5">
                    <MessageSquare className="h-7 w-7 text-[#163B5C]/30" />
                  </div>
                  <p className="text-xs text-[#516C83] font-medium">
                    No messages yet — say hello!
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((msg, idx) => {
                    const isMe = msg.senderId === userId;
                    const isEditing = editingMsgId === msg._id;
                    const prevMsg = messages[idx - 1];
                    const showDate =
                      !prevMsg ||
                      formatDate(msg.createdAt) !==
                        formatDate(prevMsg.createdAt);

                    return (
                      <div key={msg._id}>
                        {showDate && (
                          <div className="flex justify-center my-3">
                            <span className="rounded-full bg-[#E1E8EF]/70 px-3 py-1 text-[10px] font-black text-[#516C83]">
                              {formatDate(msg.createdAt)}
                            </span>
                          </div>
                        )}

                        <div
                          className={`flex ${isMe ? "justify-end" : "justify-start"} group`}
                        >
                          <div
                            className={`relative max-w-[78%] ${
                              isMe
                                ? "rounded-3xl rounded-tr-md bg-[#163B5C] text-white"
                                : "rounded-3xl rounded-tl-md border border-[#163B5C]/10 bg-white text-[#163B5C] shadow-sm"
                            } px-4 py-3`}
                          >
                            {isEditing ? (
                              <div className="flex items-center gap-2 min-w-[180px]">
                                <input
                                  ref={editInputRef}
                                  className="flex-1 bg-transparent outline-none text-sm border-b border-white/40 pb-0.5"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitEdit();
                                    if (e.key === "Escape")
                                      setEditingMsgId(null);
                                  }}
                                />
                                <button
                                  onClick={commitEdit}
                                  className="text-white/70 hover:text-white"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => setEditingMsgId(null)}
                                  className="text-white/70 hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-end gap-3">
                                <div className="min-w-0 space-y-2">
                                  {msg.content && <p className="text-sm leading-relaxed">{msg.content}</p>}
                                  {msg.attachments?.map((file) => (
                                    <SecureAssetLink key={file.assetId} reference={`asset:${file.assetId}`}
                                      className="flex items-center gap-2 rounded-lg border border-current/20 px-2 py-1.5 text-xs underline underline-offset-2">
                                      <FileText className="h-4 w-4 shrink-0" /><span className="truncate">{file.name}</span>
                                    </SecureAssetLink>
                                  ))}
                                </div>
                                <div className="flex items-center gap-1.5 flex-shrink-0 mb-[-2px]">
                                  <span className="text-[9px] opacity-50">
                                    {formatTime(msg.createdAt)}
                                  </span>
                                  {isMe && (
                                    <span
                                      className={`text-[9px] opacity-60 ${msg.isRead ? "text-blue-300" : ""}`}
                                    >
                                      {msg.isRead ? "✓✓" : "✓"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {!isEditing && isMe && (
                              <div className="absolute -top-8 right-0 hidden items-center gap-1 rounded-2xl border border-[#163B5C]/10 bg-white px-1.5 py-1 shadow-lg group-hover:flex">
                                <button
                                  onClick={() => startEdit(msg)}
                                  className="p-1 text-[#516C83] hover:text-[#163B5C] hover:bg-gray-50 rounded-lg transition-all"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => handleDeleteMessage(msg._id)}
                                  className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="flex-shrink-0 border-t border-[#E1E8EF]/70 bg-white p-4">
              {attachment && <div className="mb-2 flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                <FileText className="h-4 w-4" /> <span className="truncate">{attachment.fileName}</span>
                <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment" className="ml-auto"><X className="h-4 w-4" /></button>
              </div>}
              <input ref={fileRef} type="file" className="sr-only" accept=".jpg,.jpeg,.png,.webp,.pdf,.docx"
                aria-label="Choose message attachment" onChange={(event) => { void handleAttachment(event.target.files?.[0]); event.target.value = ""; }}/>

              <div className="flex gap-2 rounded-3xl border border-[#163B5C]/10 bg-[#F6F8FB] p-2 shadow-inner">
                <button type="button" aria-label="Attach a private file" title="Attach a file" disabled={isUploadingFile || isSending}
                  onClick={() => fileRef.current?.click()} className="rounded-xl p-2 text-[#163B5C] hover:bg-white focus-visible:ring-2 focus-visible:ring-[#163B5C]">
                  {isUploadingFile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                </button>
                <input
                  ref={messageInputRef}
                  type="text"
                  placeholder="Type a message..."
                  onKeyDown={handleKeyPress}
                  className="h-11 flex-1 border-none bg-transparent px-3 text-sm text-[#163B5C] placeholder:text-[#516C83]/50 outline-none focus:outline-none focus:ring-0 shadow-none"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={isSending || isUploadingFile}
                  className="h-11 w-11 flex-shrink-0 rounded-2xl bg-[#163B5C] p-0 text-white hover:bg-[#0C2C48]"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center bg-[#F6F8FB] p-8 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#163B5C]/5">
              <MessageSquare className="h-8 w-8 text-[#163B5C]/40" />
            </div>
            <h3 className="text-xl font-black text-[#163B5C]">Your Messages</h3>
            <p className="mt-2 max-w-[240px] text-sm text-[#516C83]">
              Select a conversation from the left to start chatting
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default JobSeekerMessages;
