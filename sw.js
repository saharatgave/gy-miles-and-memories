// ไฟล์ใน vendor/ (D3, TopoJSON, เส้นแผนที่, ฟอนต์) → Cache-First หยิบจากเครื่องก่อน เปิดไวและแทบไม่ต้องโหลดซ้ำ

// ไฟล์หน้าเว็บหลัก (HTML, CSS, JS, manifest.json, favicon.png) → Network-First มีเน็ตโหลดของล่าสุดก่อน เน็ตหลุดค่อยหยิบสำเนาในเครื่องมาโชว์

// Tailwind Play CDN (cdn.tailwindcss.com) → Stale-While-Revalidate เก็บแคชแยกไว้ใน gy-cdn-v2 หลังเปิดตอนมีเน็ตครั้งแรก

// Google Apps Script, Google Drive และคำขอ POST → ปล่อยผ่านออกเน็ตตรงอย่างเดียว ไม่แคชข้อมูลทริป/โพสต์หรือรูป

// ============================================================================
// Service Worker — App Shell Offline + Local Vendor (Tailwind via Runtime Cache)
// - แคชโครงหน้าเว็บและไฟล์ใน vendor/ ทั้งหมดตั้งแต่จังหวะ install
// - เก็บ Runtime Cache เฉพาะ Tailwind CDN (cdn.tailwindcss.com)
// - ปล่อยผ่าน Google Apps Script, Google Drive และคำขอ POST ออกเน็ตสด
// ============================================================================

// ** เพิ่ม/ลบ/เปลี่ยนชื่อไฟล์, หรืออัปเดตใหญ่ข้ามหลายไฟล์พร้อมกัน ให้แก้ version cache ตัวพวก lib จะได้เปลี่ยน
// ** ใช้กับแค่พวก Lib พวกไฟล์หลัก มันตาม network อยู่แล้ว ไม่เกี่ยวกับ cache version
const SHELL_CACHE = "gy-shell-v2";  
const CDN_CACHE = "gy-cdn-v2";

// เช็กชื่อไฟล์และตัวพิมพ์เล็ก-ใหญ่ให้ตรงกับใน Repo ทุกตัว
// (หากไฟล์ใดติด 404 การ install รอบนั้นจะล้มเหลวทั้งชุด)
const APP_SHELL_FILES = [
  "./",
  "./login.html",
  "./index.html",
  "./feed.html",
  "./guide.html",
  "./manifest.json",
  "./favicon.png",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./css/theme.css",
  "./css/feed.css",
  "./js/core/auth.js",
  "./js/core/config.js",
  "./js/core/prefs.js",
  "./js/core/i18n.js",
  "./js/core/api.js",
  "./js/core/validation.js",
  "./js/core/layout.js",
  "./js/features/atlas/atlas-app.js",
  "./js/features/atlas/atlas-maps.js",
  "./js/features/atlas/atlas-ui.js",
  "./js/features/atlas/atlas-replay.js",
  "./js/features/feed/feed-app.js",
  "./js/features/feed/feed-ui.js",
  "./js/features/feed/feed-media.js",
  // ไลบรารีและไฟล์แผนที่ในเครื่อง
  "./vendor/d3.min.js",
  "./vendor/topojson-client.min.js",
  "./vendor/thailand.json",
  "./vendor/countries-110m.json",
  // ฟอนต์ในเครื่อง
  "./vendor/fonts.css",
  "./vendor/fonts/ibm-plex-sans-thai-300.ttf",
  "./vendor/fonts/ibm-plex-sans-thai-400.ttf",
  "./vendor/fonts/ibm-plex-sans-thai-500.ttf",
  "./vendor/fonts/ibm-plex-sans-thai-600.ttf",
  "./vendor/fonts/ibm-plex-sans-thai-700.ttf",
  "./vendor/fonts/plus-jakarta-sans-var.ttf"
];

// เหลือโดเมน CDN ที่อนุญาตให้ Runtime Cache แค่ Tailwind
const ALLOWED_CDN_HOSTS = ["cdn.tailwindcss.com"];

// 1) INSTALL: เก็บโครงหน้าเว็บและไฟล์ใน vendor/ ลงกล่องแคช
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_FILES))
  );
  self.skipWaiting();
});

// 2) ACTIVATE: ลบกล่องแคชเวอร์ชันเก่าทิ้ง (รวมถึง v1 ถ้าเคยทดสอบไว้)
self.addEventListener("activate", (event) => {
  const validCaches = [SHELL_CACHE, CDN_CACHE];
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !validCaches.includes(key))
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// 3) FETCH: แยกเลนคำขอ
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isAllowedCdn = ALLOWED_CDN_HOSTS.includes(url.hostname);

  // ปล่อยผ่าน Google Apps Script, Google Drive และลิงก์ภายนอกอื่น ๆ
  if (!isSameOrigin && !isAllowedCdn) return;

  if (isSameOrigin) {
    const vendorPrefix = new URL("./vendor/", self.registration.scope).pathname;
    if (url.pathname.startsWith(vendorPrefix)) {
      event.respondWith(cacheFirstVendor(request)); // เก็บ cache ไม่เปลี่ยนถ้าไม่ clear cache
    } else {
      event.respondWith(networkFirstShell(request)); // Network-First	ได้ของใหม่ถ้ามีเน็ต
    }
  } else {
    staleWhileRevalidateCdn(event);
  }
});

// Cache-First สำหรับไฟล์ไลบรารี เส้นแผนที่ และฟอนต์ใน vendor/
async function cacheFirstVendor(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const networkRes = await fetch(request);
    if (networkRes && networkRes.ok) {
      cache.put(request, networkRes.clone()).catch(() => {});
    }
    return networkRes;
  } catch {
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

// Network-First สำหรับหน้า HTML / CSS / JS ของแอป
async function networkFirstShell(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const networkRes = await fetch(request);
    if (networkRes && networkRes.ok) {
      cache.put(request, networkRes.clone()).catch(() => {});
    }
    return networkRes;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;

    if (request.mode === "navigate") {
      const fallback = await cache.match("./index.html");
      if (fallback) return fallback;
    }
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

// Stale-While-Revalidate สำหรับ Tailwind Play CDN
function staleWhileRevalidateCdn(event) {
  const { request } = event;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CDN_CACHE);
      const cached = await cache.match(request);

      const fetchPromise = fetch(request)
        .then((networkRes) => {
          // <script> ข้ามโดเมนที่ไม่มี crossorigin มักได้ type === "opaque"
          if (networkRes && (networkRes.ok || networkRes.type === "opaque")) {
            return cache
              .put(request, networkRes.clone())
              .then(() => networkRes, () => networkRes);
          }
          return networkRes;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(fetchPromise);
        return cached;
      }

      const fresh = await fetchPromise;
      return fresh || new Response("", { status: 504, statusText: "Offline CDN" });
    })()
  );
}