"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};
/** What follows the "?" in the address. Empty while the page is built on the server, so the page itself can stay static. */
export const useAddress = () => new URLSearchParams(useSyncExternalStore(never, () => window.location.search, () => ""));
