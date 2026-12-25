export interface ConfirmRequest { title: string; description?: string; confirmLabel: string; danger?: boolean }
export interface TextRequest extends ConfirmRequest { input: { label: string; value?: string; maxLength?: number } }
type Pending = ConfirmRequest & Partial<Pick<TextRequest, "input">> & { answer: (yes: boolean, text?: string) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const show = (next: Pending | null) => { pending = next; listeners.forEach((listener) => listener()); };
const ask = <T>(request: Omit<Pending, "answer">, read: (yes: boolean, text?: string) => T) => new Promise<T>((resolve) => {
  pending?.answer(false); // Only one question at a time.
  show({ ...request, answer: (yes, text) => { show(null); resolve(read(yes, text)); } });
});

/** Asks in the page, not with the browser's own box, which browsers may block without telling the person. */
export const confirmAction = (request: ConfirmRequest) => ask(request, (yes) => yes);
/** Asks for a short text. The answer is null when the person cancels or leaves it empty. */
export const askForText = (request: TextRequest) => ask(request, (yes, text) => (yes && text?.trim()) || null);
export const pendingConfirm = () => pending;
export const onConfirmChange = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
