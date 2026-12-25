"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import ReportButton from "@/src/components/jobs/ReportJobButton";
import { ui } from "@/src/components/layout/workspaceUi";
import { useSocket } from "@/src/hooks/useSocket";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { mergeMessages } from "@/src/lib/events";
import { useLazyGetBoothMessagesQuery, usePostBoothMessageMutation, useRemoveBoothMessageMutation, type ChatMessage, type ChatPage } from "@/src/redux/features/events/eventsApi";
import { confirmAction } from "@/src/lib/confirm";

export default function BoothChat({ boothId, company, phase }: { boothId: string; company: string; phase: string }) {
  const socket = useSocket();
  const [load] = useLazyGetBoothMessagesQuery();
  const [post, { isLoading: sending }] = usePostBoothMessageMutation();
  const [remove] = useRemoveBoothMessageMutation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [page, setPage] = useState<Omit<ChatPage, "messages">>();
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const removed = useRef(new Set<string>()), list = useRef<HTMLOListElement>(null), stick = useRef(true);
  const add = useCallback((rows: ChatMessage[]) => setMessages((current) => mergeMessages(current, rows, removed.current)), []);
  const refresh = useCallback(async () => {
    try { const { messages: rows, ...rest } = await load({ boothId }).unwrap(); add(rows); setPage((old) => ({ ...rest, hasMore: old ? old.hasMore : rest.hasMore })); setFailed(false); }
    catch { setFailed(true); }
  }, [add, boothId, load]);
  // `phase` changes when the event starts or ends while the page is open; what the reader may do changes with it.
  useEffect(() => { void refresh(); }, [refresh, phase]);
  useEffect(() => {
    if (!socket) return;
    const onMessage = ({ message }: { message: ChatMessage }) => { if (message.boothId === boothId) add([message]); };
    const onRemoved = (row: { boothId: string; messageId: string }) => { if (row.boothId !== boothId) return; removed.current.add(row.messageId); add([]); };
    const join = () => socket.emit("booth:join", { boothId });
    // After a lost connection: join again, and fetch what was missed.
    const again = () => { join(); void refresh(); };
    socket.on("booth:message", onMessage); socket.on("booth:message-removed", onRemoved); socket.on("connect", again);
    if (socket.connected) join();
    return () => { socket.off("booth:message", onMessage); socket.off("booth:message-removed", onRemoved); socket.off("connect", again); socket.emit("booth:leave", { boothId }); };
  }, [add, boothId, refresh, socket]);
  useEffect(() => { if (stick.current && list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages]);
  const older = async () => {
    stick.current = false;
    try { const { messages: rows, hasMore } = await load({ boothId, before: messages[0]?._id }).unwrap(); add(rows); setPage((old) => old && { ...old, hasMore }); } catch { toast.error("Earlier messages could not be loaded"); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (!text.trim()) return;
    try { stick.current = true; add([await post({ boothId, text: text.trim() }).unwrap()]); setText(""); } catch (error: unknown) { toast.error(apiErrorMessage(error, "Your message was not sent")); }
  };
  const drop = async (id: string) => {
    if (!await confirmAction({ title: "Remove this message for everyone?", description: "This cannot be undone.", confirmLabel: "Remove message", danger: true })) return;
    try { await remove(id).unwrap(); removed.current.add(id); add([]); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The message was not removed")); }
  };
  if (failed && !page) return <p role="alert" className="text-sm text-red-700">The chat could not be loaded. <button type="button" className="underline" onClick={() => void refresh()}>Retry</button></p>;
  return <section aria-label={`Chat with ${company}`} className="rounded-lg border border-slate-200"><ol ref={list} aria-live="polite" onScroll={(event) => { const box = event.currentTarget; stick.current = box.scrollHeight - box.scrollTop - box.clientHeight < 60; }} className="max-h-96 min-h-32 space-y-3 overflow-y-auto p-4">
    {page?.hasMore && <li className="text-center"><button type="button" className="text-sm font-medium text-[#163B5C] underline" onClick={() => void older()}>Show earlier messages</button></li>}
    {page && !messages.length && <li className="py-6 text-center text-sm text-slate-600">{page.phase === "upcoming" ? "The chat opens when the event starts." : page.phase === "past" ? "No messages were written." : "No messages yet. Ask the first question."}</li>}
    {messages.map((message) => <li key={message._id} className="text-sm"><p className="text-xs text-slate-600"><strong className={message.staff ? "text-[#163B5C]" : "text-slate-800"}>{message.mine ? "You" : message.name}</strong>{message.staff && !message.mine && " · works here"} · {new Date(message.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
      {(message.mine || page?.canModerate) && <button type="button" className="ml-2 underline hover:text-slate-900" onClick={() => void drop(message._id)}>Remove</button>}</p><p className="mt-0.5 whitespace-pre-wrap break-words text-slate-800">{message.text}</p>
      {!message.mine && !page?.canModerate && <ReportButton targetId={message._id} targetKind="event-message" light />}</li>)}</ol>
    {page?.canWrite && <form onSubmit={submit} className="flex gap-2 border-t border-slate-200 p-3"><label className="sr-only" htmlFor={`chat-${boothId}`}>Message to {company}</label><input id={`chat-${boothId}`} className={`${ui.input} mt-0`} maxLength={1000} autoComplete="off" placeholder="Everyone in this booth can read it" value={text} onChange={(event) => setText(event.target.value)} />
      <button className={ui.primary} disabled={sending || !text.trim()}>Send</button></form>}</section>;
}
