/* Shows JobHub notices. It stores nothing and never touches page requests. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let notice = {};
  try { notice = event.data ? event.data.json() : {}; } catch { /* Unreadable: show the general text. */ }
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (open.some((client) => client.focused)) return; // The page itself is already showing it.
    await self.registration.showNotification("JobHub", {
      body: typeof notice.title === "string" ? notice.title : "You have a new notification",
      icon: "/web-app-manifest-192x192.png", badge: "/favicon-96x96.png", tag: notice.id, data: { link: notice.link },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let target = new URL("/notifications", self.location.origin);
  try {
    const link = new URL(event.notification.data?.link || "/notifications", self.location.origin);
    if (link.origin === self.location.origin) target = link; // Never leave JobHub.
  } catch { /* keep the notifications page */ }
  event.waitUntil((async () => {
    const [client] = await self.clients.matchAll({ type: "window" });
    if (client) { await client.focus(); if ("navigate" in client) return client.navigate(target.href); }
    return self.clients.openWindow(target.href);
  })());
});
