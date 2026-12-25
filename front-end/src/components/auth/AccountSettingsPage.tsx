"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, Trash2 } from "lucide-react";
import { Columns, Panel, Rows, textLink } from "@/src/components/public/blocks";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Toggle } from "@/src/components/ui/toggle";
import PushToggle from "@/src/components/notifications/PushToggle";
import { saveFile } from "@/src/lib/download";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { useAuth } from "@/src/hooks/useAuth";
import { useAppDispatch } from "@/src/redux/hooks";
import { setUser } from "@/src/redux/features/auth/authSlice";
import { useGetMeQuery, useUpdateProfileMutation, useChangePasswordMutation, useDeleteProfileMutation, useExportDataMutation, useGetBlockedQuery, useSetBlockedMutation } from "@/src/redux/features/user/userApi";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { PasswordInput } from "@/src/components/ui/password-input";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";

type WorkspaceRole = "seeker" | "recruiter";
type EmailPreferences = { activity?: boolean; jobAlerts?: boolean };
type Profile = { name?: string; phoneNumber?: string; email?: string; emailPreferences?: EmailPreferences };

export default function AccountSettingsPage({ role }: { role: WorkspaceRole }) {
  const { user, token, isAuthenticated, logout } = useAuth();
  const dispatch = useAppDispatch();
  const { data, isFetching, isError, refetch } = useGetMeQuery(undefined, { skip: !isAuthenticated });
  const profile = (data as { data?: Profile } | undefined)?.data;
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [closing, setClosing] = useState(false), [deleteError, setDeleteError] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [update, { isLoading: savingProfile }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: savingPassword }] = useChangePasswordMutation();
  const [deleteProfile, { isLoading: deleting }] = useDeleteProfileMutation();

  const [exportData, { isLoading: exporting }] = useExportDataMutation();
  const { data: blocked = [] } = useGetBlockedQuery(undefined, { skip: !isAuthenticated });
  const [setBlocked, { isLoading: unblocking }] = useSetBlockedMutation();

  const saveEmailPreference = async (key: keyof EmailPreferences, enabled: boolean) => {
    setError("");
    try {
      await update({ emailPreferences: { [key]: enabled } }).unwrap();
      toast.success("Email preferences saved");
    } catch (failure: unknown) { setError(apiErrorMessage(failure, "Unable to save email preferences.")); }
  };
  const downloadData = async () => {
    setError("");
    try {
      saveFile(await exportData().unwrap(), `jobhub-data-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
    } catch (failure: unknown) { setError(apiErrorMessage(failure, "Unable to download your data.")); }
  };
  const unblock = async (userId: string) => {
    setError("");
    try { await setBlocked({ userId, blocked: false }).unwrap(); toast.success("Unblocked"); }
    catch (failure: unknown) { setError(apiErrorMessage(failure, "Unable to unblock this person.")); }
  };

  useEffect(() => {
    setName(profile?.name ?? user?.name ?? "");
    setPhoneNumber(profile?.phoneNumber ?? user?.phoneNumber ?? "");
  }, [profile?.name, profile?.phoneNumber, user?.name, user?.phoneNumber]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({}); setError("");
    try {
      const result = await update({ name: name.trim(), ...(phoneNumber.trim() ? { phoneNumber: phoneNumber.trim() } : {}) }).unwrap();
      const updated = (result as { data?: Profile }).data;
      if (user && token && updated) dispatch(setUser({ user: { ...user, ...updated }, token }));
      toast.success("Account details updated");
    } catch (failure: unknown) {
      setErrors(apiFieldErrors(failure));
      setError(apiErrorMessage(failure, "Unable to save account details."));
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({}); setError("");
    if (!currentPassword) { setError("Enter your current password."); return; }
    if (!/^(?=.{8,128}$)(?=.*[a-zA-Z])(?=.*\d).+$/.test(newPassword)) {
      setError("New password must be 8 to 128 characters and contain a letter and a number."); return;
    }
    if (newPassword !== confirmPassword) { setError("New passwords do not match."); return; }
    try {
      await changePassword({ currentPassword, newPassword }).unwrap();
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      toast.success("Password changed. Please sign in again on this and other devices.");
      logout();
    } catch (failure: unknown) {
      setErrors(apiFieldErrors(failure));
      setError(apiErrorMessage(failure, "Unable to change your password."));
    }
  };

  const removeAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    setDeleteError("");
    if (deleteConfirmation !== "DELETE") { setDeleteError("Type DELETE to confirm."); return; }
    try {
      await deleteProfile({ password: deletePassword }).unwrap();
      toast.success("Your account is closed. Your personal data will be erased in 30 days.");
      logout();
    } catch (failure: unknown) {
      setDeleteError(apiErrorMessage(failure, "Your account was not deleted. Please try again."));
    }
  };

  const waiting = savingProfile || isFetching, switches = ([["activity", role === "seeker" ? "Applications, interviews and offers" : "New applicants and interviews"], ...(role === "seeker" ? [["jobAlerts", "New jobs from saved searches"]] : [])] as Array<[keyof EmailPreferences, string]>);
  return <WorkspaceShell role={role}><div className="flex flex-col gap-6">
    <PageHeader title="Settings">Your details, password, emails and data.</PageHeader>
    {error && <Notice tone="error">{error}</Notice>}
    {isError && <Notice tone="warning">Your details could not be refreshed. <button type="button" className="cursor-pointer font-bold underline" onClick={() => refetch()}>Try again</button></Notice>}
    <Columns main={<>
      <Panel title="Your details"><form onSubmit={saveProfile} className="flex flex-col gap-4"><div className="grid gap-4 sm:grid-cols-2">
        <Field id="settings-name" label="Full name" error={errors.name}><Input id="settings-name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} minLength={3} maxLength={100} required aria-invalid={!!errors.name}/></Field>
        <Field id="settings-phone" label="Phone number" error={errors.phoneNumber}><Input id="settings-phone" type="tel" autoComplete="tel" value={phoneNumber} onChange={event => setPhoneNumber(event.target.value)} minLength={10} maxLength={24} aria-invalid={!!errors.phoneNumber}/></Field></div>
        <Field id="settings-email" label="Email" hint={<>The email cannot be changed here yet. <Link href="/contact" className={textLink}>Write to us</Link> if you need another one.</>}><Input id="settings-email" type="email" value={profile?.email ?? user?.email ?? ""} readOnly disabled/></Field>
        <Button type="submit" className="self-start" disabled={isFetching} loading={savingProfile}>Save details</Button></form></Panel>
      <Panel title="Password" note="A new password signs you out on every device."><form onSubmit={savePassword} className="flex flex-col gap-4">
        <Field id="settings-current" label="Password now"><PasswordInput id="settings-current" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required/></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field id="settings-new" label="New password" hint="At least 8 characters, with a letter and a number" error={errors.newPassword}><PasswordInput id="settings-new" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} minLength={8} maxLength={128} required/></Field>
          <Field id="settings-confirm" label="New password again"><PasswordInput id="settings-confirm" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required/></Field></div>
        <Button type="submit" className="self-start" loading={savingPassword}>Change password</Button></form></Panel>
      {blocked.length > 0 && <Panel title="Blocked people" note="They cannot write to you."><Rows className="*:py-3 *:first:pt-1 *:last:pb-0">{blocked.map(person => <li key={person._id} className="flex items-center justify-between gap-3 text-field font-medium text-ink">{person.name}
        <Button type="button" variant="outline" disabled={unblocking} aria-label={`Unblock ${person.name}`} onClick={() => void unblock(person._id)}>Unblock</Button></li>)}</Rows></Panel>}
    </>} side={<>
      <Panel title="Emails and notices">{switches.map(([key, label]) => <Toggle key={key} label={label} checked={profile?.emailPreferences?.[key] !== false} disabled={waiting} onChange={on => void saveEmailPreference(key, on)} />)}<PushToggle /></Panel>
      <Panel title="Your data"><p className="text-sm leading-relaxed text-ink-soft">A file with your account, profile, applications and messages.</p><Button type="button" variant="outline" className="w-full" loading={exporting} onClick={() => void downloadData()}>{!exporting && <Download />}Download my data</Button></Panel>
      <Panel title="Delete account" className="border-danger/30"><p className="text-sm leading-relaxed text-ink-soft">You are signed out everywhere at once. After 30 days your data is erased. Employers keep the result of past applications.</p><Button type="button" variant="danger" className="w-full" onClick={() => setClosing(true)}><Trash2 />Delete my account</Button></Panel>
    </>} />
    <Dialog open={closing} onOpenChange={(open) => { setClosing(open); setDeletePassword(""); setDeleteConfirmation(""); setDeleteError(""); }}><DialogContent className="sm:max-w-md"><form onSubmit={removeAccount} className="grid gap-5">
      <DialogHeader><DialogTitle>Delete your account?</DialogTitle><DialogDescription className="leading-6">You are signed out everywhere at once. After 30 days your personal data, files and messages are erased for good. Payment records stay where the law asks for it.</DialogDescription></DialogHeader>
      {deleteError && <Notice tone="error">{deleteError}</Notice>}
      <Field id="settings-delete-password" label="Your password"><PasswordInput id="settings-delete-password" autoComplete="current-password" value={deletePassword} onChange={event => setDeletePassword(event.target.value)} required/></Field>
      <Field id="settings-delete-confirm" label="Type DELETE"><Input id="settings-delete-confirm" autoComplete="off" value={deleteConfirmation} onChange={event => setDeleteConfirmation(event.target.value)} required/></Field>
      <DialogFooter className="gap-2.5"><Button type="button" variant="outline" onClick={() => setClosing(false)}>Keep my account</Button><Button type="submit" variant="destructive" loading={deleting} disabled={deleteConfirmation !== "DELETE"}>Delete my account</Button></DialogFooter></form></DialogContent></Dialog>
  </div></WorkspaceShell>;
}
