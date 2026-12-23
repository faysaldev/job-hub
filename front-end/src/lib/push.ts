/** Notices on this phone or browser, shown even while JobHub is closed. */
export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** iPhones and iPads allow it only for a site added to the Home Screen. */
export const needsHomeScreen = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches;

export const keyBytes = (key: string) => {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "="));
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
};
export const currentSubscription = async () => {
  if (!pushSupported()) return null;
  const worker = await navigator.serviceWorker.getRegistration("/");
  return (await worker?.pushManager.getSubscription()) || null;
};
const sameKey = (subscription: PushSubscription, key: Uint8Array) => {
  const used = subscription.options.applicationServerKey;
  return !!used && new Uint8Array(used).every((byte, index) => byte === key[index]) && used.byteLength === key.length;
};
export const subscribe = async (publicKey: string) => {
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  const worker = await navigator.serviceWorker.ready, key = keyBytes(publicKey);
  const existing = await worker.pushManager.getSubscription();
  if (existing && sameKey(existing, key)) return existing;
  await existing?.unsubscribe(); // Made with an older key: the server could no longer use it.
  return worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
};
export const subscriptionBody = (subscription: PushSubscription) => {
  const { endpoint, keys } = subscription.toJSON();
  return { endpoint: endpoint!, keys: { p256dh: keys!.p256dh, auth: keys!.auth } };
};
