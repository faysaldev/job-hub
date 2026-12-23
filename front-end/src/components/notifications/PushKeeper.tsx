"use client";
import { useEffect } from "react";
import { useAuth } from "@/src/hooks/useAuth";
import { currentSubscription, pushSupported, subscribe, subscriptionBody } from "@/src/lib/push";
import { useLazyGetPushKeyQuery, useSavePushMutation } from "@/src/redux/features/notifications/pushApi";

/** The server ties this device to a sign-in. After signing in again, a device that had notices on keeps them. */
export default function PushKeeper() {
  const { user, isAuthenticated } = useAuth();
  const [getKey] = useLazyGetPushKeyQuery();
  const [save] = useSavePushMutation();
  const userId = isAuthenticated ? user?._id : undefined;
  useEffect(() => {
    if (!userId || !pushSupported() || Notification.permission !== "granted") return;
    void (async () => {
      if (await currentSubscription()) await save(subscriptionBody(await subscribe(await getKey().unwrap()))).unwrap();
    })().catch(() => undefined); // The switch in account settings shows the real state.
  }, [userId, getKey, save]);
  return null;
}
