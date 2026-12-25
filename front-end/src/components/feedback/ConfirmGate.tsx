"use client";
import { useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { onConfirmChange, pendingConfirm } from "@/src/lib/confirm";

const ConfirmHost = dynamic(() => import("@/src/components/feedback/ConfirmHost"), { ssr: false });
/** Loads the question box with the first question. Mounted once, in the root layout. */
export default function ConfirmGate() {
  const asked = !!useSyncExternalStore(onConfirmChange, pendingConfirm, () => null), [used, setUsed] = useState(false);
  if (asked && !used) setUsed(true);
  return used ? <ConfirmHost /> : null;
}
