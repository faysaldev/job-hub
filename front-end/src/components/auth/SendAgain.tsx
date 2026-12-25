import { authLink } from "./AuthShell";

/** For an email that did not arrive. The server also refuses a second code within a minute. */
export default function SendAgain({ left, sending, onSend }: { left: number; sending: boolean; onSend: () => void }) {
  return <p className="text-field text-ink-soft">Nothing there? Look in spam, or{" "}
    {left > 0 ? <>send a new code in {left} {left === 1 ? "second" : "seconds"}.</> : <><button type="button" className={`${authLink} disabled:opacity-60`} disabled={sending} onClick={onSend}>send a new code</button>.</>}</p>;
}
