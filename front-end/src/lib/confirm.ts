export interface ConfirmRequest { title: string; description?: string; confirmLabel: string; danger?: boolean }
type Pending = ConfirmRequest & { answer: (yes: boolean) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const show = (next: Pending | null) => { pending = next; listeners.forEach((listener) => listener()); };

/** Asks in the page, not with the browser's own box, which browsers may block without telling the person. */
export const confirmAction = (request: ConfirmRequest) => new Promise<boolean>((resolve) => {
  pending?.answer(false); // Only one question at a time.
  show({ ...request, answer: (yes) => { show(null); resolve(yes); } });
});
export const pendingConfirm = () => pending;
export const onConfirmChange = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
