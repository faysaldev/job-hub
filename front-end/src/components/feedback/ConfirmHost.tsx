"use client";
import { useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { onConfirmChange, pendingConfirm } from "@/src/lib/confirm";

const button = "min-h-11 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
/** Shows the question asked by confirmAction(). Mounted once, in the root layout. */
export default function ConfirmHost() {
  const request = useSyncExternalStore(onConfirmChange, pendingConfirm, () => null);
  return <Dialog open={!!request} onOpenChange={(open) => { if (!open) request?.answer(false); }}>
    {request && <DialogContent role="alertdialog" showCloseButton={false} className="bg-white sm:max-w-md" {...(request.description ? {} : { "aria-describedby": undefined })}>
      <DialogHeader><DialogTitle className="text-lg font-semibold text-[#163B5C]">{request.title}</DialogTitle>
        {request.description && <DialogDescription className="text-sm leading-6 text-slate-600">{request.description}</DialogDescription>}</DialogHeader>
      <DialogFooter>
        <button type="button" className={`${button} border border-slate-300 bg-white text-[#163B5C] hover:bg-slate-50`} onClick={() => request.answer(false)}>Cancel</button>
        <button type="button" className={`${button} text-white ${request.danger ? "bg-red-700 hover:bg-red-800" : "bg-[#163B5C] hover:bg-[#315c7b]"}`} onClick={() => request.answer(true)}>{request.confirmLabel}</button>
      </DialogFooter>
    </DialogContent>}
  </Dialog>;
}
