"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { currentSubscription, needsHomeScreen, pushSupported, subscribe, subscriptionBody } from "@/src/lib/push";
import { useLazyGetPushKeyQuery, useRemovePushMutation, useSavePushMutation } from "@/src/redux/features/notifications/pushApi";

export default function PushToggle() {
  const [state, setState] = useState<"checking" | "unsupported" | "blocked" | "on" | "off">("checking");
  const [busy, setBusy] = useState(false);
  const [getKey] = useLazyGetPushKeyQuery();
  const [save] = useSavePushMutation();
  const [remove] = useRemovePushMutation();
  useEffect(() => {
    let active = true;
    void (async () => {
      const next = !pushSupported() ? "unsupported" : Notification.permission === "denied" ? "blocked" : (await currentSubscription()) ? "on" : "off";
      if (active) setState(next);
    })().catch(() => active && setState("unsupported"));
    return () => { active = false; };
  }, []);
  const change = async (on: boolean) => {
    setBusy(true);
    try {
      if (on) {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") { setState(permission === "denied" ? "blocked" : "off"); return; }
        const subscription = await subscribe(await getKey().unwrap());
        await save(subscriptionBody(subscription)).unwrap();
        setState("on"); toast.success("Notifications are on for this device");
      } else {
        const subscription = await currentSubscription();
        if (subscription) { await remove(subscription.endpoint).unwrap(); await subscription.unsubscribe(); }
        setState("off"); toast.success("Notifications are off for this device");
      }
    } catch { toast.error("This device's notifications could not be changed. Please try again."); }
    finally { setBusy(false); }
  };
  const help = state === "unsupported" ? (needsHomeScreen() ? "On iPhone and iPad, add JobHub to your Home Screen first, then open it from there." : "This browser cannot show notifications.") :
    state === "blocked" ? "Notifications are blocked. Allow them for JobHub in your browser's site settings, then reload this page." : "Shown even when JobHub is closed. Applies to this device only.";
  return <div className="text-sm text-slate-700"><label className="flex items-center gap-3"><input type="checkbox" className="h-4 w-4 accent-[#163b5c]" checked={state === "on"} aria-describedby="push-help"
    disabled={busy || !["on", "off"].includes(state)} onChange={(event) => void change(event.target.checked)} />Notify me on this device</label>
    <p id="push-help" className="ml-7 mt-1 text-xs text-slate-500">{help}</p></div>;
}
