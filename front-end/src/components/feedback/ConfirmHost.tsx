"use client";
import { useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { onConfirmChange, pendingConfirm } from "@/src/lib/confirm";

/** Shows the question asked by confirmAction() or askForText(). Mounted once, in the root layout. */
export default function ConfirmHost() {
  const request = useSyncExternalStore(onConfirmChange, pendingConfirm, () => null);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    request?.answer(true, String(new FormData(event.currentTarget).get("answer") || ""));
  };
  return <Dialog open={!!request} onOpenChange={(open) => { if (!open) request?.answer(false); }}>
    {request && <DialogContent role={request.input ? "dialog" : "alertdialog"} showCloseButton={false} className="sm:max-w-md" {...(request.description ? {} : { "aria-describedby": undefined })}>
      <form onSubmit={submit} className="grid gap-5">
        <DialogHeader><DialogTitle className="break-words">{request.title}</DialogTitle>
          {request.description && <DialogDescription className="leading-6">{request.description}</DialogDescription>}</DialogHeader>
        {request.input && <Field id="confirm-answer" label={request.input.label}>
          <Input id="confirm-answer" name="answer" required autoFocus defaultValue={request.input.value} maxLength={request.input.maxLength} /></Field>}
        <DialogFooter>
          <Button type="button" variant="outline" autoFocus={!request.input} onClick={() => request.answer(false)}>Cancel</Button>
          <Button type="submit" variant={request.danger ? "destructive" : "default"}>{request.confirmLabel}</Button>
        </DialogFooter>
      </form>
    </DialogContent>}
  </Dialog>;
}
