"use client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import ReportButton from "@/src/components/jobs/ReportJobButton";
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
  const small = "text-note text-ink-soft";
  return <section aria-label={`Chat with ${company}`} className="flex flex-col gap-5 border-t border-line"><ol ref={list} aria-live="polite" tabIndex={0} aria-label="Messages" onScroll={(event) => { const box = event.currentTarget; stick.current = box.scrollHeight - box.scrollTop - box.clientHeight < 60; }} className="flex h-110 flex-col gap-4 overflow-y-auto pt-5 *:first:mt-auto">
    {page?.hasMore && <li className="text-center"><button type="button" className="min-h-8 cursor-pointer text-sm font-bold text-brand-700 hover:underline" onClick={() => void older()}>Show earlier messages</button></li>}
    {page && !messages.length && <li className="py-6 text-center text-field text-ink-soft">{page.phase === "upcoming" ? "The chat opens when the event starts." : page.phase === "past" ? "No messages were written." : "No messages yet. Ask the first question."}</li>}
    {messages.map((message) => <li key={message._id} className={`flex flex-col gap-1 ${message.mine ? "items-end" : "items-start"}`}>
      <p className={`max-w-[78%] px-4 py-3 text-field leading-normal wrap-break-word whitespace-pre-wrap ${message.mine ? "rounded-2xl rounded-br-sm bg-brand text-white" : "rounded-2xl rounded-bl-sm bg-gray-100 text-ink"}`}>{message.text}</p>
      <div className={`flex flex-wrap items-center gap-x-3 ${small}`}><p>{message.mine ? "You" : message.name}{message.staff && !message.mine && `, from ${company}`}, {new Date(message.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</p>
        {(message.mine || page?.canModerate) && <button type="button" className="cursor-pointer font-medium hover:text-ink hover:underline" onClick={() => void drop(message._id)}>Remove</button>}
        {!message.mine && !page?.canModerate && <ReportButton targetId={message._id} targetKind="event-message" light />}</div></li>)}</ol>
    {page?.canWrite && <form onSubmit={submit} className="flex items-center gap-2.5"><Input aria-label={`Message to ${company}`} maxLength={1000} autoComplete="off" placeholder="Write to the booth" value={text} onChange={(event) => setText(event.target.value)} />
      <Button type="submit" size="icon" loading={sending} disabled={!text.trim()} aria-label="Send message">{!sending && <Send />}</Button></form>}
    {page?.canWrite && <p className={`-mt-2 ${small}`}>Everyone at this booth can read it.</p>}</section>;
}
