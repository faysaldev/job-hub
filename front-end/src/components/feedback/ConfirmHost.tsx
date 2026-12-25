"use client";
import { useSyncExternalStore, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { onConfirmChange, pendingConfirm } from "@/src/lib/confirm";

const button = "min-h-11 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
/** Shows the question asked by confirmAction() or askForText(). Mounted once, in the root layout. */
export default function ConfirmHost() {
  const request = useSyncExternalStore(onConfirmChange, pendingConfirm, () => null);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    request?.answer(true, String(new FormData(event.currentTarget).get("answer") || ""));
  };
  return <Dialog open={!!request} onOpenChange={(open) => { if (!open) request?.answer(false); }}>
    {request && <DialogContent role={request.input ? "dialog" : "alertdialog"} showCloseButton={false} className="bg-white sm:max-w-md" {...(request.description ? {} : { "aria-describedby": undefined })}>
      <form onSubmit={submit} className="grid gap-4">
        <DialogHeader><DialogTitle className="break-words text-lg font-semibold text-[#163B5C]">{request.title}</DialogTitle>
          {request.description && <DialogDescription className="text-sm leading-6 text-slate-600">{request.description}</DialogDescription>}</DialogHeader>
        {request.input && <label className="text-sm font-medium text-slate-700">{request.input.label}
          <input name="answer" required autoFocus defaultValue={request.input.value} maxLength={request.input.maxLength} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm focus-visible:outline-2 focus-visible:outline-blue-700" /></label>}
        <DialogFooter>
          <button type="button" autoFocus={!request.input} className={`${button} border border-slate-300 bg-white text-[#163B5C] hover:bg-slate-50`} onClick={() => request.answer(false)}>Cancel</button>
          <button type="submit" className={`${button} text-white ${request.danger ? "bg-red-700 hover:bg-red-800" : "bg-[#163B5C] hover:bg-[#315c7b]"}`}>{request.confirmLabel}</button>
        </DialogFooter>
      </form>
    </DialogContent>}
  </Dialog>;
}
