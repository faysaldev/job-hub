"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { selectToken } from "@/src/redux/features/auth/authSlice";
import { initSocket, getSocket, disconnectSocket } from "@/src/lib/socket";
import type { Socket } from "socket.io-client";

/**
 * React hook that ensures the socket is initialised with the current auth
 * token and returns the live Socket instance.
 *
 * Safe to call in multiple components simultaneously — the underlying
 * singleton is only created once.
 */
export function useSocket(): Socket | null {
  const token = useSelector(selectToken);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!token) {
      // A restored/expired session must not keep a previous user's live socket.
      disconnectSocket();
      setSocket(null);
      return;
    }
    let current = true;
    // Without the live connection the page still works, and newer messages come with the next refresh.
    initSocket(token).then((live) => { if (current) setSocket(live); }).catch(() => undefined);
    return () => { current = false; };
  }, [token]);

  return socket ?? getSocket();
}
