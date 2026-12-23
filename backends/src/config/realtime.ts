import type { Server } from "socket.io";

/** Holds the running Socket.IO server so services can reach it without importing the socket
 * handlers (which import those same services). Unset in one-off scripts and workers. */
let io: Server | undefined;
export const setIO = (server: Server) => { io = server; };
export const getIO = () => io;

export const emitToUser = (userId: string, event: string, payload: object) => {
  io?.to(`user:${userId}`).emit(event, payload);
};
/** Close open tabs whose sign-in has ended; otherwise they keep receiving broadcasts. */
export const disconnectSessions = (sessionIds: string[]) => {
  if (io && sessionIds.length) io.in(sessionIds.map((id) => `session:${id}`)).disconnectSockets(true);
};
export const disconnectUser = (userId: string) => { io?.in(`user:${userId}`).disconnectSockets(true); };
