"use client";
import { useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { ArrowLeft, Ban, Check, CheckCheck, FileText, MessageSquare, MoreVertical, Paperclip, Pencil, Search, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import Avatar from "@/src/components/common/Avatar";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Input } from "@/src/components/ui/input";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { stageOf } from "@/src/lib/stages";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { useDeleteConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { useSetBlockedMutation } from "@/src/redux/features/user/userApi";
import { useChat, type Conversation, type Message } from "./useChat";

const clock = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const day = (iso: string) => {
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime(), date = new Date(iso);
  const ago = Math.round((start(new Date()) - start(date)) / 86400_000);
  return ago === 0 ? "Today" : ago === 1 ? "Yesterday" : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};

/** The same screen for people looking for work and for employers. */
export default function MessagesPage({ role }: { role: "seeker" | "recruiter" }) {
  const { user } = useAuth(), box = useRef<HTMLDivElement>(null), chat = useChat(user?._id || "", box);
  return (
    <div className="space-y-6">
      <PageHeader kicker={role === "recruiter" ? "Hiring" : "Your applications"} title="Messages">{role === "recruiter" ? "Talk with candidates and share files in private." : "Talk with employers about your applications."}</PageHeader>
      <div className="grid h-[calc(100dvh-15rem)] min-h-120 overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside aria-label="Conversations" className={cn("flex min-h-0 flex-col lg:border-r lg:border-line", chat.openId && "max-lg:hidden")}>
          <div className="relative border-b border-line p-4"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-7.5 size-4 -translate-y-1/2 text-gray-400" />
            <Input type="search" className="pl-10" placeholder="Search by name" aria-label="Search conversations by name" value={chat.search} onChange={(event) => chat.setSearch(event.target.value)} /></div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {!chat.list ? <div role="status" className="space-y-2 p-2"><span className="sr-only">Loading conversations</span>{[1, 2, 3].map((key) => <Skeleton key={key} className="h-18" />)}</div>
              : !chat.list.length ? <p className="px-4 py-12 text-center text-sm leading-6 text-ink-soft">{chat.search ? "Nobody with this name." : role === "recruiter" ? "No conversations yet. They start when you review an application." : "No conversations yet. They start when an employer reviews your application."}</p>
                : <ul className="space-y-1">{chat.list.map((item) => <Row key={item._id} item={item} mine={item.lastMessageSenderId === user?._id} active={item._id === chat.openId} onOpen={() => chat.choose(item._id)} />)}</ul>}
          </div>
        </aside>
        <section aria-label="Conversation" className={cn("flex min-h-0 min-w-0 flex-col", !chat.openId && "max-lg:hidden")}>
          {chat.open?.participants[0] ? <Thread key={chat.open._id} chat={chat} box={box} open={chat.open} userId={user?._id || ""} role={role} />
            : <div className="grid flex-1 place-items-center p-6"><EmptyState icon={<MessageSquare size={22} aria-hidden="true" />} title={chat.openId && chat.list ? "This conversation is not available" : "Choose a conversation"} description={chat.openId && chat.list ? "It may have been deleted." : "Your messages open here."}>
              {chat.openId && <Button variant="outline" className="lg:hidden" onClick={() => chat.choose(null)}>All conversations</Button>}</EmptyState></div>}
        </section>
      </div>
    </div>
  );
}

function Row({ item, mine, active, onOpen }: { item: Conversation; mine: boolean; active: boolean; onOpen: () => void }) {
  const person = item.participants[0], unread = active ? 0 : item.unreadCount || 0;
  return (
    <li><button type="button" onClick={onOpen} aria-current={active || undefined} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left transition-colors", active ? "bg-brand-50" : "hover:bg-gray-50")}>
      <Avatar name={person?.name} src={person?.image} className="size-11" />
      <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="truncate font-medium text-ink">{person?.name || "Former member"}</span><span className="shrink-0 text-xs text-ink-soft">{day(item.updatedAt) === "Today" ? clock(item.updatedAt) : day(item.updatedAt)}</span></span>
        <span className="block truncate text-xs text-ink-soft">{item.role}</span>
        {item.lastMessage && <span className={cn("mt-0.5 flex items-center gap-2 text-sm", unread ? "font-semibold text-ink" : "text-ink-soft")}><span className="min-w-0 flex-1 truncate">{mine && "You: "}{item.lastMessage}</span>
          {unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-xs text-white">{unread > 99 ? "99+" : unread}<span className="sr-only"> unread</span></span>}</span>}</span></button></li>
  );
}

function Thread({ chat, box, open, userId, role }: { chat: ReturnType<typeof useChat>; box: RefObject<HTMLDivElement | null>; open: Conversation; userId: string; role: "seeker" | "recruiter" }) {
  const person = open.participants[0], picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(""), [file, setFile] = useState<{ assetId: string; fileName: string } | null>(null), [editing, setEditing] = useState<string | null>(null);
  const [upload, { isLoading: uploading }] = useUploadFileMutation(), [setBlocked] = useSetBlockedMutation(), [deleteConversation] = useDeleteConversationMutation();
  const attach = async (chosen?: File) => {
    if (!chosen) return;
    try { const { data } = await upload({ file: chosen, kind: "attachment" }).unwrap(); setFile({ assetId: data.assetId, fileName: data.fileName }); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The file could not be added")); }
  };
  const send = () => { if ((!text.trim() && !file) || uploading || !chat.ready) return; chat.send(text.trim(), file?.assetId); setText(""); setFile(null); };
  const block = async () => {
    if (!await confirmAction({ title: `Block ${person.name}?`, description: "Neither of you will be able to send messages. You can undo this in account settings.", confirmLabel: "Block", danger: true })) return;
    try { await setBlocked({ userId: person._id, blocked: true }).unwrap(); toast.success(`${person.name} is blocked`); } catch (error: unknown) { toast.error(apiErrorMessage(error, "Could not block this person")); }
  };
  const drop = async () => {
    if (!await confirmAction({ title: "Delete this conversation?", description: "You will no longer see its messages.", confirmLabel: "Delete", danger: true })) return;
    try { await deleteConversation(open._id).unwrap(); chat.forget(open._id); toast.success("Conversation deleted"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The conversation could not be deleted")); }
  };
  return (<>
    <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="All conversations" onClick={() => chat.choose(null)}><ArrowLeft /></Button>
      <Avatar name={person.name} src={person.image} className="size-11" />
      <div className="min-w-0 flex-1"><h2 className="truncate font-semibold text-ink">{person.name}</h2><p className="truncate text-sm text-ink-soft">{open.role}</p></div>
      {open.status && <Badge variant="secondary" className="max-sm:hidden">{stageOf(open.status).label}</Badge>}
      {role === "recruiter" && <Button asChild variant="outline" size="sm" className="max-sm:hidden"><Link href="/recruiter/applicants">Applicants</Link></Button>}
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="More actions"><MoreVertical /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => void block()}><Ban />Block this person</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={() => void drop()}><Trash2 />Delete conversation</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    </header>
    <div ref={box} onScroll={(event) => { if (event.currentTarget.scrollTop === 0) chat.older(); }} tabIndex={0} role="log" aria-label={`Messages with ${person.name}`} className="min-h-0 flex-1 overflow-y-auto bg-canvas p-4 sm:p-5">
      {!chat.messages ? <div role="status" className="space-y-3"><span className="sr-only">Loading messages</span><Skeleton className="h-12 w-3/5" /><Skeleton className="ml-auto h-12 w-1/2" /><Skeleton className="h-12 w-2/5" /></div>
        : !chat.messages.length ? <p className="py-16 text-center text-sm text-ink-soft">No messages yet. Write the first one below.</p>
          : <>{chat.hasOlder && <div className="mb-4 text-center"><Button variant="outline" size="sm" loading={chat.loadingMore} onClick={chat.older}>Show earlier messages</Button></div>}
            <ol className="space-y-3">{chat.messages.map((message, index, all) => <li key={message._id}>
              {(!index || day(all[index - 1].createdAt) !== day(message.createdAt)) && <p className="my-4 text-center text-xs font-medium text-ink-soft">{day(message.createdAt)}</p>}
              <Bubble message={message} mine={message.senderId === userId} editing={editing === message._id} onEdit={setEditing} onSave={(value) => { if (value && value !== message.content) chat.edit(message._id, value); setEditing(null); }} onDelete={() => chat.remove(message._id)} /></li>)}</ol></>}
    </div>
    <form className="border-t border-line p-3 sm:p-4" onSubmit={(event) => { event.preventDefault(); send(); }}>
      {file && <div className="mb-3 flex items-center gap-2 rounded-xl bg-canvas px-3 py-2 text-sm text-ink"><FileText aria-hidden="true" className="size-4 shrink-0" /><span className="min-w-0 flex-1 truncate">{file.fileName}</span>
        <button type="button" aria-label="Remove the file" className="rounded-full p-1 hover:bg-gray-200" onClick={() => setFile(null)}><X aria-hidden="true" className="size-4" /></button></div>}
      <input ref={picker} type="file" className="hidden" accept=".jpg,.jpeg,.png,.webp,.pdf,.docx" aria-label="File to send" onChange={(event) => { void attach(event.target.files?.[0]); event.target.value = ""; }} />
      <div className="flex items-center gap-2"><Button type="button" variant="ghost" size="icon" aria-label="Add a file" loading={uploading} onClick={() => picker.current?.click()}>{!uploading && <Paperclip />}</Button>
        <Input aria-label="Your message" placeholder="Write a message" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} /><Button type="submit" size="icon" aria-label="Send" disabled={uploading || (!text.trim() && !file)}><Send /></Button></div>
    </form>
  </>);
}

function Bubble({ message, mine, editing, onEdit, onSave, onDelete }: { message: Message; mine: boolean; editing: boolean; onEdit: (id: string | null) => void; onSave: (value: string) => void; onDelete: () => void }) {
  if (editing) return (
    <form className="ml-auto flex max-w-md items-center gap-2" onSubmit={(event) => { event.preventDefault(); onSave(String(new FormData(event.currentTarget).get("text") || "").trim()); }}>
      <Input name="text" autoFocus aria-label="Edit message" defaultValue={message.content} onKeyDown={(event) => { if (event.key === "Escape") onEdit(null); }} /><Button type="submit" size="sm">Save</Button><Button type="button" size="sm" variant="ghost" onClick={() => onEdit(null)}>Cancel</Button></form>);
  return (
    <div className={cn("group flex items-center gap-1", mine && "justify-end")}>
      {mine && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Edit or delete this message" className="size-8 text-ink-soft opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"><MoreVertical /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => onEdit(message._id)}><Pencil />Edit</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 />Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}
      <div className={cn("max-w-[80%] rounded-2xl px-4 py-2.5", mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md border border-line bg-white text-ink")}>
        {message.content && <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{message.content}</p>}
        {message.attachments?.map((item) => <SecureAssetLink key={item.assetId} reference={`asset:${item.assetId}`} className="mt-1 flex items-center gap-2 text-sm underline underline-offset-2"><FileText aria-hidden="true" className="size-4 shrink-0" /><span className="truncate">{item.name}</span></SecureAssetLink>)}
        <p className={cn("mt-0.5 flex items-center justify-end gap-1 text-xs", mine ? "text-white/80" : "text-ink-soft")}>{clock(message.createdAt)}
          {mine && (message.isRead ? <><CheckCheck aria-hidden="true" className="size-3.5" /><span className="sr-only">Read</span></> : <><Check aria-hidden="true" className="size-3.5" /><span className="sr-only">Sent</span></>)}</p>
      </div>
    </div>
  );
}
