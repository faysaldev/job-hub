/** Links a field to its message, for screen readers. Spread it on the input. */
export const errorProps = (id: string, message?: string) =>
  message ? { "aria-invalid": true, "aria-describedby": `${id}-error` } as const : {};

export default function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={`${id}-error`} role="alert" className="text-sm font-medium text-red-700">{message}</p> : null;
}
