"use client";
import { useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { ArrowLeft, Ban, Check, CheckCheck, FileText, Flag, MessageSquare, MoreVertical, Paperclip, Pencil, Search, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import Avatar from "@/src/components/common/Avatar";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import StageLine from "@/src/components/common/StageLine";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import ReportDialog from "@/src/components/jobs/ReportDialog";
import { Tags, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import ApplicantWindow from "@/src/components/hiring/ApplicantWindow";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { storyStep } from "@/src/lib/applicationStory";
import { waitingTime } from "@/src/lib/companyInsights";
import { confirmAction } from "@/src/lib/confirm";
import { clockTime, pastDay, shortPast } from "@/src/lib/dates";
import { jobPay } from "@/src/lib/jobPresentation";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { useDeleteConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { useGetHeaderStatsQuery } from "@/src/redux/features/generals/generalsApi";
import { useGetApplicantQuery, useGetTemplatesQuery } from "@/src/redux/features/hiring/hiringApi";
import { useGetInterviewInvitesQuery } from "@/src/redux/features/interviews/invitesApi";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";
import { useSetBlockedMutation } from "@/src/redux/features/user/userApi";
import { useChat, type Conversation, type Message } from "./useChat";

/** "09:14", "Yesterday 11:02", "Wednesday 11:02" */
const stamp = (iso: string) => { const day = shortPast(iso); return day.startsWith("Today") ? clockTime(iso) : `${day} ${clockTime(iso)}`; };
/** The same in little room: "09:14", "Wed", "14 Dec". */
const brief = (iso: string) => { const day = shortPast(iso); return day.startsWith("Today") ? clockTime(iso) : day === "Yesterday" ? "Yest." : /\d/.test(day) ? day.replace(/^(\d+ \w{3})\w*.*$/, "$1") : day.slice(0, 3); };
const firstName = (name?: string) => name?.split(" ")[0] || "They";

/** The same screen for people looking for work and for employers. */
export default function MessagesPage({ role }: { role: "seeker" | "recruiter" }) {
  const { user } = useAuth(), box = useRef<HTMLDivElement>(null), chat = useChat(user?._id || "", box), about = role === "seeker" ? chat.open?.about : undefined, applicant = role === "recruiter" ? chat.open?.about?.application?._id : undefined;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Messages" />
      <div className={cn("grid grid-cols-[minmax(0,1fr)] h-[calc(100dvh-14.5rem)] min-h-120 overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:min-h-160 lg:grid-cols-[300px_minmax(0,1fr)]", (about || applicant) && "xl:grid-cols-[300px_minmax(0,1fr)_270px]")}>
        <aside aria-label="Conversations" className={cn("flex min-h-0 flex-col lg:border-r lg:border-line", chat.openId && "max-lg:hidden")}>
          <div className="relative p-4"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-7.5 size-4.5 -translate-y-1/2 text-gray-400" />
            <Input type="search" className="pl-11" placeholder="Search by name" aria-label="Search conversations by name" value={chat.search} onChange={(event) => chat.setSearch(event.target.value)} /></div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {!chat.list ? <div role="status" className="space-y-2 px-4"><span className="sr-only">Loading conversations</span>{[1, 2, 3].map((key) => <Skeleton key={key} className="h-18" />)}</div>
              : !chat.list.length ? <p className="px-4 py-12 text-center text-sm leading-6 text-ink-soft">{chat.search ? "Nobody with this name." : role === "recruiter" ? "No conversations yet. They start when you review an application." : "No conversations yet. They start when an employer reviews your application."}</p>
                : <ul>{chat.list.map((item) => <Row key={item._id} item={item} mine={item.lastMessageSenderId === user?._id} active={item._id === chat.openId} onOpen={() => chat.choose(item._id)} />)}</ul>}
          </div>
        </aside>
        <section aria-label="Conversation" className={cn("flex min-h-0 min-w-0 flex-col", !chat.openId && "max-lg:hidden")}>
          {chat.open?.participants[0] ? <Thread key={chat.open._id} chat={chat} box={box} open={chat.open} userId={user?._id || ""} role={role} />
            : <div className="grid flex-1 place-items-center p-6"><EmptyState icon={<MessageSquare size={22} aria-hidden="true" />} title={chat.openId && chat.list ? "This conversation is not available" : "Choose a conversation"} description={chat.openId && chat.list ? "It may have been deleted." : "Your messages open here."}>
              {chat.openId && <Button variant="outline" className="lg:hidden" onClick={() => chat.choose(null)}>All conversations</Button>}</EmptyState></div>}
        </section>
        {about && <About about={about} />}{applicant && <Applicant key={applicant} id={applicant} />}
      </div>
    </div>
  );
}

/** The person behind the chat, for the hiring team. */
function Applicant({ id }: { id: string }) {
  const { data: person } = useGetApplicantQuery(id), [planning, setPlanning] = useState(false), skills = person?.profile?.skills || person?.match?.matchedSkills;
  if (!person) return <aside aria-label="Applicant" className="border-l border-line max-xl:hidden" />;
  const steps = storyStep(person);
  return <aside aria-label="Applicant" className="flex min-h-0 flex-col gap-4.5 overflow-y-auto border-l border-line p-5 max-xl:hidden"><h2 className="text-base font-bold text-ink">Applicant</h2>
    <Who picture={<Avatar name={person.applicant?.name} src={person.applicant?.image} className="size-12" />} name={person.match ? `${person.match.score}% fit` : person.job_id?.title} note={`Applied ${pastDay(person.createdAt)}`} /><StageLine bare at={steps.at} stopped={steps.stopped} /><Tags items={skills} max={6} label="Skills" />
    <Button asChild variant="outline" className="w-full"><Link href={`/recruiter/applicants/${id}`}>Open application</Link></Button>
    {["applied", "under_review", "shortlisted", "interview"].includes(person.status) && <Button className="w-full" onClick={() => setPlanning(true)}>Plan an interview</Button>}{planning && <ApplicantWindow step="plan" id={id} onClose={() => setPlanning(false)} />}</aside>;
}
/** Message templates, with the names filled in. */
function UseTemplate({ person, job, onPick }: { person: string; job?: string; onPick: (text: string) => void }) {
  const { data: templates = [] } = useGetTemplatesQuery("message"), { data: stats } = useGetHeaderStatsQuery();
  const fill = (text = "") => text.replaceAll("{{candidate_name}}", person).replace(/\{\{job_title\}\}/g, (sign) => job || sign).replace(/\{\{company_name\}\}/g, (sign) => stats?.menu?.company?.name || sign);
  if (!templates.length) return null;
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" aria-label="Use a template" className="max-sm:size-11 max-sm:px-0"><FileText /><span className="max-sm:hidden">Use a template</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">{templates.map((row) => <DropdownMenuItem key={row._id} onSelect={() => onPick(fill(row.body))}>{row.name}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
}
/** The job behind the chat, for the candidate. */
function About({ about: { company, job, application } }: { about: NonNullable<Conversation["about"]> }) {
  const { data: invites } = useGetInterviewInvitesQuery(), name = company?.companyName || "Company", steps = application && storyStep(application);
  const choose = application && invites?.some((invite) => invite.application_id === application._id && invite.status === "open" && invite.slots.length);
  return <aside aria-label="About this chat" className="flex min-h-0 flex-col gap-4.5 overflow-y-auto border-l border-line p-5 max-xl:hidden"><h2 className="text-base font-bold text-ink">About this chat</h2>
    <Who small picture={<CompanyLogo name={name} src={company?.companyLogo} className="size-10.5" />} name={<span className="block whitespace-normal">{job?.title || name}</span>} note={job ? jobPay(job) || name : undefined} />
    {steps && <><StageLine bare at={steps.at} stopped={steps.stopped} />{choose && <Button asChild className="w-full"><Link href={`/job-seeker/interviews?choose=${application._id}`}>Choose a time</Link></Button>}
      <Button asChild variant="outline" className="w-full"><Link href={`/job-seeker/applications/${application._id}`}>See application</Link></Button></>}
    {!steps && company && <Button asChild variant="outline" className="w-full"><Link href={`/company/${company._id}`}>See the company</Link></Button>}</aside>;
}

function Row({ item, mine, active, onOpen }: { item: Conversation; mine: boolean; active: boolean; onOpen: () => void }) {
  const person = item.participants[0], unread = active ? 0 : item.unreadCount || 0;
  return <li><button type="button" onClick={onOpen} aria-current={active || undefined} className={cn("flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition-colors", active ? "bg-brand-100" : "hover:bg-gray-50")}>
    <Avatar name={person?.name} src={person?.image} className="size-10.5" />
    <span className="min-w-0 flex-1"><span className="block truncate text-field font-bold text-ink">{person?.name || "Former member"}</span><span className={cn("block truncate text-note", unread ? "font-bold text-ink" : "text-ink-soft")}>{item.lastMessage ? `${mine ? "You: " : ""}${item.lastMessage}` : item.role}</span></span>
    <span className="flex shrink-0 flex-col items-end gap-1.5"><span className="text-note text-ink-soft">{brief(item.updatedAt)}</span>{unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs font-bold text-white">{unread > 99 ? "99+" : unread}<span className="sr-only"> unread</span></span>}</span></button></li>;
}

function Thread({ chat, box, open, userId, role }: { chat: ReturnType<typeof useChat>; box: RefObject<HTMLDivElement | null>; open: Conversation; userId: string; role: "seeker" | "recruiter" }) {
  const person = open.participants[0], picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(""), [file, setFile] = useState<{ assetId: string; fileName: string } | null>(null), [editing, setEditing] = useState<string | null>(null);
  const [upload, { isLoading: uploading }] = useUploadFileMutation(), [setBlocked] = useSetBlockedMutation(), [deleteConversation] = useDeleteConversationMutation();
  const { data: replies } = useGetReplyTimeQuery(open.about?.company?._id || "", { skip: !open.about?.company }), [reporting, setReporting] = useState(false);
  const place = open.about?.company?.companyName, under = place ? replies ? `${place}, usually answers in ${waitingTime(replies.medianHours)}` : place : open.role;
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
    <header className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-5">
      <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="All conversations" onClick={() => chat.choose(null)}><ArrowLeft /></Button>
      <Avatar name={person.name} src={person.image} className="size-10.5" />
      <div className="min-w-0 flex-1"><h2 className="truncate text-field font-bold text-ink">{person.name}</h2><p className="line-clamp-2 text-note text-ink-soft">{under}</p></div>
      {role === "recruiter" && <UseTemplate person={person.name} job={open.about?.job?.title || open.role} onPick={setText} />}
      {role !== "recruiter" && <Button variant="outline" size="icon" aria-label="Report this chat" onClick={() => setReporting(true)}><Flag /></Button>}
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="More actions"><MoreVertical /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">{open.about?.application && <DropdownMenuItem asChild className="xl:hidden"><Link href={`/${role === "seeker" ? "job-seeker/applications" : "recruiter/applicants"}/${open.about.application._id}`}><FileText />See application</Link></DropdownMenuItem>}
          {role === "recruiter" && <DropdownMenuItem onSelect={() => setReporting(true)}><Flag />Report this chat</DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => void block()}><Ban />Block this person</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={() => void drop()}><Trash2 />Delete conversation</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    </header>
    {reporting && <ReportDialog title="Report this chat" note={`We read the report and look into it. ${firstName(person.name)} is not told who sent it.`} targetKind="user" targetId={person._id} onClose={() => setReporting(false)} />}
    <div ref={box} onScroll={(event) => { if (event.currentTarget.scrollTop === 0) chat.older(); }} tabIndex={0} role="log" aria-label={`Messages with ${person.name}`} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-6 pb-4 sm:px-5 *:mt-auto">
      {!chat.messages ? <div role="status" className="space-y-3"><span className="sr-only">Loading messages</span><Skeleton className="h-12 w-3/5" /><Skeleton className="ml-auto h-12 w-1/2" /><Skeleton className="h-12 w-2/5" /></div>
        : !chat.messages.length ? <p className="py-16 text-center text-sm text-ink-soft">No messages yet. Write the first one below.</p>
          : <>{chat.hasOlder && <div className="mb-4 text-center"><Button variant="outline" size="sm" loading={chat.loadingMore} onClick={chat.older}>Show earlier messages</Button></div>}
            <ol className="flex flex-col gap-4">{chat.messages.map((message) => <li key={message._id}>
              <Bubble message={message} name={firstName(person.name)} mine={message.senderId === userId} editing={editing === message._id} onEdit={setEditing} onSave={(value) => { if (value && value !== message.content) chat.edit(message._id, value); setEditing(null); }} onDelete={() => chat.remove(message._id)} /></li>)}</ol></>}
    </div>
    <form className="px-4 pb-4 sm:px-5 sm:pb-6" onSubmit={(event) => { event.preventDefault(); send(); }}>
      {file && <div className="mb-3 flex items-center gap-2 rounded-xl bg-canvas px-3 py-2 text-sm text-ink"><FileText aria-hidden="true" className="size-4 shrink-0" /><span className="min-w-0 flex-1 truncate">{file.fileName}</span>
        <button type="button" aria-label="Remove the file" className="rounded-full p-1 hover:bg-gray-200" onClick={() => setFile(null)}><X aria-hidden="true" className="size-4" /></button></div>}
      <input ref={picker} type="file" className="hidden" accept=".jpg,.jpeg,.png,.webp,.pdf,.docx" aria-label="File to send" onChange={(event) => { void attach(event.target.files?.[0]); event.target.value = ""; }} />
      <div className="flex items-end gap-2.5"><Button type="button" variant="outline" size="icon" aria-label="Add a file" loading={uploading} onClick={() => picker.current?.click()}>{!uploading && <Paperclip />}</Button>
        <Textarea aria-label="Your message" placeholder="Write a message" rows={1} maxLength={4000} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} className="field-sizing-content max-h-40 min-h-11.5 resize-none py-2.5" /><Button type="submit" size="icon" aria-label="Send" disabled={uploading || (!text.trim() && !file)}><Send /></Button></div>
    </form>
  </>);
}

function Bubble({ message, name, mine, editing, onEdit, onSave, onDelete }: { message: Message; name: string; mine: boolean; editing: boolean; onEdit: (id: string | null) => void; onSave: (value: string) => void; onDelete: () => void }) {
  if (editing) return (
    <form className="ml-auto flex max-w-md items-center gap-2" onSubmit={(event) => { event.preventDefault(); onSave(String(new FormData(event.currentTarget).get("text") || "").trim()); }}>
      <Input name="text" autoFocus aria-label="Edit message" defaultValue={message.content} onKeyDown={(event) => { if (event.key === "Escape") onEdit(null); }} /><Button type="submit" size="sm">Save</Button><Button type="button" size="sm" variant="ghost" onClick={() => onEdit(null)}>Cancel</Button></form>);
  return (
    <div className={cn("group flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      <div className="flex max-w-[88%] items-center gap-1 sm:max-w-[78%]">
        {mine && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Edit or delete this message" className="size-8 text-ink-soft opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"><MoreVertical /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => onEdit(message._id)}><Pencil />Edit</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 />Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}
        <div className={cn("min-w-0 rounded-2xl px-4 py-2.75", mine ? "rounded-br-sm bg-brand text-white" : "rounded-bl-sm bg-gray-100 text-ink")}>
          {message.content && <p className="text-field leading-normal whitespace-pre-wrap wrap-anywhere">{message.content}</p>}
          {message.attachments?.map((item) => <SecureAssetLink key={item.assetId} reference={`asset:${item.assetId}`} className="mt-1 flex items-center gap-2 text-sm underline underline-offset-2"><FileText aria-hidden="true" className="size-4 shrink-0" /><span className="truncate">{item.name}</span></SecureAssetLink>)}</div></div>
      <p className="flex items-center gap-1.5 text-note text-ink-soft">{mine ? "You" : name}, {stamp(message.createdAt)}
        {mine && (message.isRead ? <><CheckCheck aria-hidden="true" className="size-3.5" /><span className="sr-only">Read</span></> : <><Check aria-hidden="true" className="size-3.5" /><span className="sr-only">Sent</span></>)}</p>
    </div>
  );
}
