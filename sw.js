// Service Worker เพื่อให้รองรับการติดตั้งแอป (ไม่แคชข้อมูล Google Sheet)
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // ปล่อยผ่านคำขอแบบ POST และลิงก์ภายนอก (เช่น Google Apps Script / Drive)
  if (event.request.method !== "GET") return;
  if (!event.request.url.startsWith(self.location.origin)) return;
  event.respondWith(fetch(event.request));
});