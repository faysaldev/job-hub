"use client";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { useState } from "react";
import Link from "next/link";
import PublicPage, { Mark, PageHero } from "@/src/components/public/PublicPage";
import { useSubmitContactFormMutation } from "@/src/redux/features/generals/generalsApi";
import { toast } from "sonner";
import { Send } from "lucide-react";

const departments = [
  { value: "general", label: "General question" },
  { value: "support", label: "Technical support" },
  { value: "sales", label: "Recruiter or company inquiry" },
  { value: "careers", label: "Career question" },
];
export default function ContactPage() {
  const [submitContact, { isLoading }] = useSubmitContactFormMutation();
  const [values, setValues] = useState({ fullName: "", email: "", department: "general", subject: "", message: "" });
  const update = (field: keyof typeof values, value: string) => setValues(prev => ({ ...prev, [field]: value }));
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    try {
      await submitContact({ ...values, fullName: values.fullName.trim(), email: values.email.trim(), subject: values.subject.trim(), message: values.message.trim() }).unwrap();
      toast.success("Your message has been submitted.");
      setValues({ fullName: "", email: "", department: "general", subject: "", message: "" });
    } catch (error: unknown) {
      toast.error((error as { data?: { message?: string } })?.data?.message || "We couldn't submit your message. Please try again.");
    }
  };
  return <PublicPage className="bg-canvas">
    <PageHero title={<>How can we <Mark>help</Mark>?</>}>Ask about your account, your job search or hiring. Many answers are already on the <Link href="/faq" className="font-semibold text-brand hover:underline">questions page</Link>.</PageHero>
    <section className="bg-canvas pb-20"><div className="jh-container max-w-3xl!"><div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-10"><h2 className="text-xl font-semibold text-ink">Send a message</h2><p className="mt-2 text-sm text-ink-soft">Fields marked * are required. We answer by email.</p>
      <form onSubmit={submit} className="mt-7 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="contact-name" label="Full name" required><Input id="contact-name" name="fullName" autoComplete="name" maxLength={100} required value={values.fullName} onChange={(event) => update("fullName", event.target.value)} /></Field>
          <Field id="contact-email" label="Email" required><Input id="contact-email" type="email" name="email" autoComplete="email" maxLength={254} required value={values.email} onChange={(event) => update("email", event.target.value)} /></Field>
        </div>
        <Field id="contact-topic" label="Topic" required><NativeSelect id="contact-topic" name="department" required value={values.department} onChange={(event) => update("department", event.target.value)}>{departments.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</NativeSelect></Field>
        <Field id="contact-subject" label="Subject" required><Input id="contact-subject" name="subject" maxLength={160} required value={values.subject} onChange={(event) => update("subject", event.target.value)} /></Field>
        <Field id="contact-message" label="Message" required><Textarea id="contact-message" className="min-h-40" name="message" minLength={10} maxLength={5000} required value={values.message} onChange={(event) => update("message", event.target.value)} placeholder="Tell us what happened or what you need" /></Field>
        <Button type="submit" loading={isLoading}>{!isLoading && <Send />}Send message</Button></form>
    </div></div></section></PublicPage>;
}
