/** Difference between the server's clock and this device's, so a wrong device clock never costs anyone time. */
export const clockOffset = (serverNow: string | undefined, now = Date.now()) => serverNow ? Date.parse(serverNow) - now : 0;
export const secondsLeft = (dueAt: string, offset: number, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(dueAt) - now - offset) / 1000));
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
