const sendStatus = async (message) => {
  const clientsList = await self.clients.matchAll({ includeUncontrolled: true });
  clientsList.forEach((client) => client.postMessage(message));
};

// Let API calls bypass cache but report connectivity to the page.
self.addEventListener("fetch", (event) => {
  if (!event.request.url.includes("/api/")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        sendStatus("online");
        return response;
      })
      .catch(() => {
        sendStatus("offline");
        return new Response(JSON.stringify({ error: "offline" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        });
      })
  );
});

self.addEventListener("install", (event) => {
  // Activate immediately so the status channel works on first load.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Take control of existing clients to deliver status messages.
  event.waitUntil(self.clients.claim());
});
