"use client";

import { useEffect, useState, useCallback } from "react";
import { Bell, BriefcaseBusiness, CalendarDays, CheckCheck, ChevronLeft, ChevronRight, MailOpen, MessageSquare, Trash2 } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { useSocket } from "@/src/hooks/useSocket";
import Link from "next/link";
import { safeNotificationHref } from "@/src/lib/notificationLinks";
import { toast } from "sonner";
import { useAppDispatch } from "@/src/redux/hooks";
import { generalsApi } from "@/src/redux/features/generals/generalsApi";

interface NotifSender {
  _id: string;
  name: string;
  email: string;
  image?: string;
}
interface Notif {
  _id: string;
  title: string;
  link: string;
  sender?: NotifSender;
  isRead: boolean;
  createdAt: string;
}
interface Meta {
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

const NotificationsPage = () => {
  const socket = useSocket();
  const dispatch = useAppDispatch();
  // Keeps the bell in the page header in step with this list.
  const changeUnread = useCallback((change: (count: number) => number) => {
    dispatch(generalsApi.util.updateQueryData("getHeaderStats", undefined, (stats) => {
      stats.unreadNotificationsCount = Math.max(0, change(stats.unreadNotificationsCount));
    }));
  }, [dispatch]);

  const [notifications, setNotifications] = useState<Notif[]>([]);
  const [meta, setMeta] = useState<Meta>({
    total: 0,
    totalPages: 1,
    page: 1,
    limit: 10,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const limit = 10;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // ── Socket ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const fetchNotifs = () => {
      setIsLoading(true);
      socket.emit("notifications:get", { page: currentPage, limit });
    };

    fetchNotifs();

    // Re-fetch on connect/reconnect in case the socket was not ready initially
    socket.on("connect", fetchNotifs);

    socket.on(
      "notifications:loaded",
      ({
        notifications: notifs,
        meta: m,
      }: {
        notifications: Notif[];
        meta: Meta;
      }) => {
        setNotifications(notifs);
        setMeta(m);
        setIsLoading(false);
      },
    );

    // Real-time: new notification pushed from server
    socket.on(
      "notification:new",
      ({ notification }: { notification: Notif }) => {
        setNotifications((prev) => [notification, ...prev]);
        setMeta((m) => ({ ...m, total: m.total + 1 }));
        changeUnread((count) => count + 1);
        toast.info(notification.title);
      },
    );

    // After mark-read
    socket.on(
      "notification:updated",
      ({ notification }: { notification: Notif }) => {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notification._id ? notification : n)),
        );
      },
    );

    // After delete
    socket.on(
      "notification:deleted",
      ({ notificationId }: { notificationId: string }) => {
        setNotifications((prev) =>
          prev.filter((n) => n._id !== notificationId),
        );
        setMeta((m) => ({ ...m, total: Math.max(0, m.total - 1) }));
      },
    );

    // After mark-all-read
    socket.on("notifications:allRead", () => {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    });

    socket.on("socket:error", ({ message }: { message: string }) => {
      toast.error(message);
      setIsLoading(false);
    });

    socket.on("connect_error", (err) => {
      console.warn("[Socket] connection error:", err.message);
      setIsLoading(false);
    });

    return () => {
      socket.off("connect", fetchNotifs);
      socket.off("notifications:loaded");
      socket.off("notification:new");
      socket.off("notification:updated");
      socket.off("notification:deleted");
      socket.off("notifications:allRead");
      socket.off("socket:error");
      socket.off("connect_error");
    };
  }, [socket, currentPage, changeUnread]);

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleMarkRead = useCallback(
    (item: Notif) => {
      if (!socket || item.isRead) return;
      socket.emit("notification:read", { notificationId: item._id });
      // Opening a notification leaves this page before the server answers, so show it as read now.
      setNotifications((prev) => prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n)));
      changeUnread((count) => count - 1);
    },
    [socket, changeUnread],
  );

  const handleMarkAllRead = useCallback(() => {
    socket?.emit("notification:readAll");
    changeUnread(() => 0);
  }, [socket, changeUnread]);

  const handleDelete = useCallback(
    (item: Notif) => {
      if (!socket) return;
      socket.emit("notification:delete", { notificationId: item._id });
      if (!item.isRead) changeUnread((count) => count - 1);
    },
    [socket, changeUnread],
  );

  const pages = Math.max(1, meta.totalPages);
  return (
    <div className="space-y-6">
      <PageHeader kicker="Account" title="Notifications" action={<Button variant="outline" onClick={handleMarkAllRead} disabled={!unreadCount}><CheckCheck />Mark all as read</Button>}>Changes to applications, interviews, messages and your account.</PageHeader>
      {isLoading ? <TableLoading rows={5} /> : !notifications.length ? <EmptyState icon={<Bell size={22} aria-hidden="true" />} title="No notifications" description="We tell you here when something changes." /> :
        <ul className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">{notifications.map((n) => { const Icon = iconFor(n.title); return (
          <li key={n._id} className={`flex items-center gap-4 border-b border-line px-4 py-4 last:border-0 sm:px-5 ${n.isRead ? "" : "bg-brand-50"}`}>
            {n.sender?.image ? <Avatar name={n.sender.name} src={n.sender.image} className="size-10" /> : <span className={`grid size-10 shrink-0 place-items-center rounded-full ${n.isRead ? "bg-canvas text-ink-soft" : "bg-brand text-white"}`}><Icon aria-hidden="true" className="size-4.5" /></span>}
            <div className="min-w-0 flex-1"><p className={n.isRead ? "text-ink-soft" : "font-semibold text-ink"}>{n.link ? <Link href={safeNotificationHref(n.link)} onClick={() => handleMarkRead(n)} className="hover:underline">{n.title}</Link> : n.title}{!n.isRead && <span className="sr-only"> (new)</span>}</p>
              <p className="mt-0.5 text-xs text-ink-soft">{timeAgo(n.createdAt)}</p></div>
            <div className="flex shrink-0">{!n.isRead && <Button variant="ghost" size="icon" onClick={() => handleMarkRead(n)} aria-label={`Mark as read: ${n.title}`} title="Mark as read"><MailOpen /></Button>}
              <Button variant="ghost" size="icon" onClick={() => handleDelete(n)} aria-label={`Delete: ${n.title}`} title="Delete"><Trash2 /></Button></div>
          </li>); })}</ul>}
      {pages > 1 && <nav aria-label="Pages" className="flex items-center justify-center gap-4 text-sm text-ink-soft"><Button variant="outline" size="icon" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
        Page {currentPage} of {pages}<Button variant="outline" size="icon" disabled={currentPage >= pages} onClick={() => setCurrentPage((page) => page + 1)} aria-label="Next page"><ChevronRight /></Button></nav>}
    </div>
  );
};

const timeAgo = (iso: string) => {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000), format = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  return minutes < 1 ? "Just now" : minutes < 60 ? format.format(-minutes, "minute") : minutes < 1440 ? format.format(-Math.floor(minutes / 60), "hour") : format.format(-Math.floor(minutes / 1440), "day");
};
const iconFor = (title: string) => /message/i.test(title) ? MessageSquare : /interview/i.test(title) ? CalendarDays : /job|application|offer/i.test(title) ? BriefcaseBusiness : Bell;

export default NotificationsPage;
