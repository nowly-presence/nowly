self.addEventListener("push", (event) => {
  const payload = (() => {
    try {
      return event.data ? event.data.json() : {};
    } catch {
      return {};
    }
  })();

  const title = typeof payload.title === "string" && payload.title ? payload.title : "Nowly";
  const body = typeof payload.body === "string" ? payload.body : "";
  const data = { url: typeof payload.url === "string" ? payload.url : "/" };

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "https://cdn.nowly.me/brand/favicons/favicon-192.png",
      badge: "https://cdn.nowly.me/brand/favicons/favicon-32.png",
      tag: typeof payload.id === "string" ? payload.id : undefined,
      data
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = typeof event.notification.data?.url === "string" ? event.notification.data.url : "/";

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

      for (const client of windows) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(url);
          return;
        }
      }

      if (self.clients.openWindow) await self.clients.openWindow(url);
    })()
  );
});
