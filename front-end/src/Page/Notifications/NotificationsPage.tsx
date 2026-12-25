"use client";

import { useEffect, useState, useCallback } from "react";
import { BadgeCheck, Bell, BellRing, BriefcaseBusiness, Building2, CalendarClock, CheckCheck, ChevronLeft, ChevronRight, CircleX, Eye, FileCheck, Flag, Gift, HandCoins, LifeBuoy, MessageSquare, Radio, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { clockTime, shortPast } from "@/src/lib/dates";
import { useSocket } from "@/src/hooks/useSocket";
import Link from "next/link";
import { safeNotificationHref } from "@/src/lib/notificationLinks";
import { toast } from "sonner";
import { useAppDispatch } from "@/src/redux/hooks";
import { generalsApi, useGetHeaderStatsQuery } from "@/src/redux/features/generals/generalsApi";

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
  const { data: stats } = useGetHeaderStatsQuery(), unreadCount = stats?.unreadNotificationsCount ?? 0;
  const [currentPage, setCurrentPage] = useState(1), [onlyUnread, setOnlyUnread] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const limit = 10;


  // ── Socket ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const fetchNotifs = () => {
      setIsLoading(true);
      socket.emit("notifications:get", { page: currentPage, limit, ...(onlyUnread ? { unread: true } : {}) });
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
  }, [socket, currentPage, onlyUnread, changeUnread]);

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
    <div className="flex flex-col gap-6">
      <PageHeader title="Notifications" action={<Button variant="outline" onClick={handleMarkAllRead} disabled={!unreadCount}><CheckCheck />Mark all as read</Button>} />
      <Tabs value={onlyUnread ? "unread" : "all"} onValueChange={(value) => { setOnlyUnread(value === "unread"); setCurrentPage(1); }}><TabsList aria-label="Which notifications to show"><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="unread">Not read {unreadCount}</TabsTrigger></TabsList></Tabs>
      {isLoading ? <TableLoading rows={5} /> : !notifications.length ? <EmptyState icon={<Bell size={22} aria-hidden="true" />} title={onlyUnread ? "You have read everything" : "No notifications"} description="We tell you here when something changes." /> :
        <ul className="flex flex-col rounded-2xl border border-line bg-white p-2 shadow-sm">{notifications.map((n) => { const Icon = iconFor(n), act = actionFor(n), day = shortPast(n.createdAt), when = day.startsWith("Today") ? day : `${day}, ${clockTime(n.createdAt)}`, [title, about] = /^\/admin/.test(n.link) ? n.title.split(/: (.*)/) : [n.title]; return (
          <li key={n._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl p-3.5 sm:p-4", !n.isRead && "bg-brand-50")}>
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", n.isRead ? "bg-gray-100 text-ink-soft" : "bg-brand text-white")}><Icon aria-hidden="true" strokeWidth={1.8} className="size-5" /></span>
            <div className="min-w-0 flex-[1_1_200px] sm:flex-[1_1_300px]"><p className="text-field leading-snug font-bold wrap-break-word text-ink">{title}{!n.isRead && <span className="sr-only"> (new)</span>}</p><p className="text-note text-ink-soft">{about ? `${about}. ${when}` : when}</p></div>
            <div className="flex shrink-0 gap-2">{act ? <Button asChild variant="outline"><Link href={safeNotificationHref(n.link)} onClick={() => handleMarkRead(n)} aria-label={`${act}: ${n.title}`}>{act}</Link></Button> : !n.isRead && <Button variant="outline" onClick={() => handleMarkRead(n)} aria-label={`Mark as read: ${n.title}`}>Got it</Button>}
              <Button variant="outline" size="icon" onClick={() => handleDelete(n)} aria-label={`Delete: ${n.title}`}><Trash2 /></Button></div>
          </li>); })}</ul>}
      {pages > 1 && <nav aria-label="Pages" className="flex items-center justify-center gap-4 text-sm text-ink-soft"><Button variant="outline" size="icon" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
        Page {currentPage} of {pages}<Button variant="outline" size="icon" disabled={currentPage >= pages} onClick={() => setCurrentPage((page) => page + 1)} aria-label="Next page"><ChevronRight /></Button></nav>}
    </div>
  );
};

/* What a notice is about shows in its page, and for some only in its words. */
const iconFor = ({ title, link }: Notif) => /^\/admin/.test(link) ? (/reports/.test(link) ? Flag : /stripe/.test(link) ? CircleX : /companies/.test(link) ? Building2 : /support/.test(link) ? LifeBuoy : Star) : /\/messages/.test(link) ? MessageSquare : /\/interviews/.test(link) ? CalendarClock : /\/offers|\/talent/.test(link) ? HandCoins : /offer/i.test(title) ? FileCheck : /\/tests/.test(link) ? BadgeCheck : /\/referrals/.test(link) ? Gift : /\/events/.test(link) ? Radio
  : /reviews/.test(link) ? Star : / read your application|read by/i.test(title) ? Eye : /new job|published/i.test(title) ? BellRing : /job|application|applicants/i.test(`${title} ${link}`) ? BriefcaseBusiness : Bell;
const actionFor = ({ title, link }: Notif) => !link || safeNotificationHref(link) === "/notifications" ? "" : /^\/admin\/companies/.test(link) ? "Check" : /^\/admin\/(reviews|support)/.test(link) ? "Read" : /choose=/.test(link) || /choose a time/i.test(title) ? "Choose" : /\/messages|\/offer/.test(link) ? "Read" : /new job|published \d/i.test(title) ? "See jobs" : "Open";

export default NotificationsPage;
