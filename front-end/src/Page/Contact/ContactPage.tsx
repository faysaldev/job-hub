"use client";
import { Button } from "@/src/components/ui/button";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useState } from "react";
import Link from "next/link";
import { Panel, Rows } from "@/src/components/public/blocks";
import PublicPage from "@/src/components/public/PublicPage";
import { useSubmitContactFormMutation } from "@/src/redux/features/generals/generalsApi";
import { toast } from "sonner";
import { Building2, CircleHelp, Flag, Send, type LucideIcon } from "lucide-react";

// The department is where our staff look for it; the label becomes its subject.
const TOPICS = [["An application", "support"], ["A job post", "sales"], ["My account", "support"], ["Plans and payment", "sales"], ["Something else", "general"]];
const LINKS: Array<[LucideIcon, string, string]> = [[CircleHelp, "Read the common questions", "/faq"], [Flag, "Report a job or a company", "/faq#trust"], [Building2, "Questions about plans", "/pricing"]];
const EMPTY = { fullName: "", email: "", topic: "", message: "" };
export default function ContactPage() {
  const [submitContact, { isLoading }] = useSubmitContactFormMutation();
  const [values, setValues] = useState(EMPTY);
  const [badEmail, setBadEmail] = useState("");
  const checkEmail = () => {
    const email = values.email.trim(), problem = !email || /^\S+@[^\s@]+\.[^\s@.]{2,}$/.test(email) ? "" : /^\S+@[^\s@.]+$/.test(email) ? "Add the part after the dot, such as .com" : "Write the full address, such as name@example.com";
    setBadEmail(problem); return !problem;
  };
  const update = (field: keyof typeof values, value: string) => setValues(prev => ({ ...prev, [field]: value }));
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading || !checkEmail()) return;
    try {
      await submitContact({ fullName: values.fullName.trim(), email: values.email.trim(), subject: values.topic, department: TOPICS.find(([label]) => label === values.topic)?.[1] || "general", message: values.message.trim() }).unwrap();
      toast.success("Your message is sent. We answer by email.");
      setValues(EMPTY);
    } catch (error: unknown) {
      toast.error((error as { data?: { message?: string } })?.data?.message || "We couldn't submit your message. Please try again.");
    }
  };
  return <PublicPage className="bg-canvas"><div className="jh-container grid items-start gap-x-18 gap-y-10 pt-12 pb-24 sm:pt-18 lg:grid-cols-[3fr_4fr]">
    <div className="flex flex-col gap-6"><h1 className="text-headline leading-[1.1] font-bold tracking-[-.04em] text-ink sm:text-intro">Write to us</h1>
      <p className="max-w-110 text-lg leading-relaxed text-ink-soft">A person reads every message. Tell us which page or job it is about and we can help sooner.</p>
      <Rows label="Quick answers" className="*:py-3.5">{LINKS.map(([Icon, label, href]) => <li key={href}><Link href={href} className="flex min-h-8 items-center gap-3 font-bold text-ink hover:text-brand"><Icon aria-hidden="true" className="size-5.5 shrink-0 text-brand" strokeWidth={1.8} />{label}</Link></li>)}</Rows></div>
    <Panel as="div"><form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="contact-name" label="Your name"><Input id="contact-name" name="fullName" autoComplete="name" maxLength={100} required value={values.fullName} onChange={(event) => update("fullName", event.target.value)} /></Field>
        <Field id="contact-email" label="Email" error={badEmail}><Input id="contact-email" type="email" name="email" autoComplete="email" maxLength={254} required value={values.email} onChange={(event) => { update("email", event.target.value); setBadEmail(""); }} onBlur={checkEmail} {...errorProps("contact-email", badEmail)} /></Field></div>
      <Field id="contact-topic" label="What is it about?"><NativeSelect id="contact-topic" name="topic" required value={values.topic} onChange={(event) => update("topic", event.target.value)}><option value="" disabled>Choose one</option>{TOPICS.map(([label]) => <option key={label}>{label}</option>)}</NativeSelect></Field>
      <Field id="contact-message" label="Message"><Textarea id="contact-message" rows={6} name="message" minLength={10} maxLength={5000} required value={values.message} onChange={(event) => update("message", event.target.value)} placeholder="What happened, and what did you expect?" /></Field>
      <Button type="submit" className="w-full" loading={isLoading}>{!isLoading && <Send />}Send message</Button></form></Panel>
  </div></PublicPage>;
}
