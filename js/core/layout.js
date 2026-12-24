// ============================================================================
// Core Shared Layout Module (js/core/layout.js)
// - สร้าง Header, Slide-Over Hamburger Drawer (อ่านเมนูจาก NAV_MENU_CONFIG),
//   Popup ยืนยันรหัสผ่าน (#pinModal) และ Toast (#toast) ให้ทุกหน้าอัตโนมัติ
// ============================================================================

import { APP_CONFIG, NAV_MENU_CONFIG } from "./config.js";
import { initSharedThemeToggle, getSavedLang } from "./prefs.js";
import { t, setLang, getLang } from "./i18n.js";
import { setFieldError } from "./validation.js";
import { requireAuth, logoutUser } from "./auth.js";

let activePinCallback = null;
let activePinAction = "create";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

/**
 * แปลงลิงก์ Google Drive Thumbnail เป็นลิงก์เปิดไฟล์ต้นฉบับใน Google Drive
 * (ถ้าเป็นลิงก์เว็บอื่น จะคืน URL เดิมตรงๆ)
 */
export function getOriginalImageUrl(src) {
  const str = String(src || "").trim();
  const match = str.match(/[?&]id=([a-zA-Z0-9_-]+)/) || str.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1] && (str.includes("drive.google.com") || str.includes("googleusercontent.com"))) {
    return `https://drive.google.com/file/d/${match[1]}/view`;
  }
  return str;
}

/**
 * แสดง Toast แจ้งเตือนมุมล่างของหน้าจอ
 */
export function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("opacity-0", "pointer-events-none");
  el.classList.add("opacity-100");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.classList.add("opacity-0", "pointer-events-none");
    el.classList.remove("opacity-100");
  }, 2800);
}

/**
 * อัปเดตป้ายวันครบรอบบน Header
 * - ปกติแสดงเป็น ปี เดือน วัน (TH / EN)
 * - เมื่อ Hover (หรือแตะบนมือถือ) จะสลับแสดงเป็นจำนวนวันรวม
 */
export function updateLoveDaysBadge(annivDateStr) {
  const badge = document.getElementById("loveDaysBadge");
  if (!badge) return;

  // แยก YYYY-MM-DD เพื่อป้องกันเวลาคลาดเคลื่อนจาก Timezone
  const raw = String(annivDateStr || APP_CONFIG.FALLBACK_ANNIV_DATE).trim();
  const [y, m, d] = raw.split("-").map(Number);
  const start = (y && m && d) ? new Date(y, m - 1, d) : new Date(raw);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // 1. คำนวณจำนวนวันรวม
  const totalDays = Math.max(1, Math.floor((today - start) / (1000 * 60 * 60 * 24)));
  const daysOnlyText = `${totalDays.toLocaleString()} ${t("daysUnit")}`;

  // 2. คำนวณ ปี เดือน วัน แบบปฏิทินจริง
  let years = today.getFullYear() - start.getFullYear();
  let months = today.getMonth() - start.getMonth();
  let days = today.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const isEn = getLang() === "en";
  const parts = [];
  if (years > 0) parts.push(isEn ? `${years}${t("yearUnit")}` : `${years} ${t("yearUnit")}`);
  if (months > 0) parts.push(isEn ? `${months}${t("monthUnit")}` : `${months} ${t("monthUnit")}`);
  if (days > 0 || parts.length === 0) {
    parts.push(isEn ? `${days}${t("dayShortUnit")}` : `${days} ${t("dayShortUnit")}`);
  }
  const ymdText = parts.join(" ");

  // 3. อัปเดตเฉพาะข้อความใน #loveDaysText เพื่อไม่ให้ทับไอคอนหัวใจ SVG
  const textEl = badge.querySelector("#loveDaysText");
  const setText = (str) => {
    if (textEl) textEl.textContent = str;
    else badge.textContent = `♥ ${str}`;
  };

  badge.dataset.ymd = ymdText;
  badge.dataset.days = daysOnlyText;
  badge.title = `♥ ${daysOnlyText}`;
  setText(ymdText);
  badge.classList.add("cursor-pointer", "select-none");

  badge.onmouseenter = () => {
    setText(badge.dataset.days);
  };
  badge.onmouseleave = () => {
    setText(badge.dataset.ymd);
  };
  badge.onclick = (e) => {
    e.preventDefault();   // กันเบราว์เซอร์เปิดลิงก์ href="index.html"
    e.stopPropagation();  // กันคลิกส่งต่อขึ้นไปหาแท็ก <a> ด้านนอก
    const current = textEl ? textEl.textContent : "";
    setText(current === badge.dataset.ymd ? badge.dataset.days : badge.dataset.ymd);
  };
}

/**
 * อัปเดตจุดสถานะการเชื่อมต่อ Google Sheet ใน Hamburger Drawer
 */
export function setSyncStatus(isConnected) {
  const dot = document.getElementById("syncDot");
  const text = document.getElementById("syncText");
  if (!dot || !text) return;
  dot.className = `w-2 h-2 rounded-full ${isConnected ? "bg-emerald-500" : "bg-rose-500"}`;
  text.setAttribute("data-i18n", isConnected ? "syncCloud" : "syncMissing");
  text.textContent = t(isConnected ? "syncCloud" : "syncMissing");
}

let pendingRequests = 0;
/**
 * เปิด/ปิดแถบคลื่นแสงด้านบนสุดของจอ (รองรับการยิง API ซ้อนกันหลายตัว)
 */
export function setGlobalLoading(isLoading) {
  // isLoading true = +1, false -1
  pendingRequests = Math.max(0, pendingRequests + (isLoading ? 1 : -1));
  const bar = document.getElementById("globalWaveBar");
  if (bar) {
    bar.classList.toggle("active", pendingRequests > 0);  // เป็น 0 ไม่ active
  }
}

/**
 * เปิด Popup ยืนยันรหัสผ่าน (#pinModal) ใช้ได้ทั้งตอนบันทึกและตอนลบ
 * @param {object} opts
 * @param {"create"|"update"|"delete"} opts.action
 * @param {(pin: string) => Promise<void>} opts.onConfirm
 */
export function openPinModal({ action = "create", onConfirm }) {
  activePinAction = action;
  activePinCallback = onConfirm;

  const pinInput = document.getElementById("pinModalInput");
  const errPin = document.getElementById("errPinModal");
  const descEl = document.getElementById("pinModalDesc");
  const confirmBtn = document.getElementById("btnConfirmPin");

  if (descEl) {
    const descKey = action === "delete" ? "pinModalDeleteDesc" : "pinModalDesc";
    descEl.setAttribute("data-i18n", descKey);
    descEl.textContent = t(descKey);
  }
  if (confirmBtn) {
    const btnKey = action === "delete" ? "btnConfirmDelete" : "btnConfirmSave";
    confirmBtn.setAttribute("data-i18n", btnKey);
    confirmBtn.textContent = t(btnKey);
    confirmBtn.classList.toggle("bg-rose-500", action === "delete");
    confirmBtn.classList.toggle("bg-accent", action !== "delete");
  }

  pinInput.value = "";
  setFieldError(pinInput, errPin, "");

  const modal = document.getElementById("pinModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  setTimeout(() => pinInput.focus(), 60);
}

export function closePinModal() {
  activePinCallback = null;
  const modal = document.getElementById("pinModal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

/**
 * เปิดดูรูปภาพแบบเต็มจอ (Lightbox) ใช้ได้จากทุกหน้า
 */
export function openImageLightbox(src, caption = "") {
  const modal = document.getElementById("globalImageLightbox");
  const img = document.getElementById("globalLightboxImg");
  const cap = document.getElementById("globalLightboxCaption");
  if (!modal || !img || !src) return;

  const rawBtn = document.getElementById("btnGlobalLightboxRaw");
  if (rawBtn) {
    rawBtn.href = getOriginalImageUrl(src);
  }

  img.src = src;
  img.alt = caption || "Trip Photo";
  if (cap) {
    cap.textContent = caption || "";
    cap.classList.toggle("hidden", !caption);
  }

  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

export function closeImageLightbox() {
  const modal = document.getElementById("globalImageLightbox");
  const img = document.getElementById("globalLightboxImg");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  if (img) img.src = "";
}

/**
 * สร้างและผูก Event ให้ Header, Hamburger Drawer, PIN Modal และ Toast
 */
export function initSharedLayout({
  activePage = "atlas",
  subtitleKey = "brandSub",
  showLoveBadge = true,
  rightActionHtml = "",
  maxWidthClass = "max-w-6xl",
  onLangChange = null
} = {}) {

  const currentUser = requireAuth();
  if (!currentUser) return; // กำลังเด้งไป login.html

  const slot = document.getElementById("sharedLayoutSlot");
  if (!slot) return;
  slot.classList.add("contents");

  const mainNavHtml = NAV_MENU_CONFIG
    .filter(item => item.position === "main")
    .map(item => {
      const isActive = item.id === activePage;
      const cls = isActive
        ? "bg-accentSoft text-accent font-semibold"
        : "hover:bg-subtle text-[var(--text-primary)] font-medium";
      return `
        <a href="${item.href}" data-nav-id="${item.id}" ${item.external ? 'target="_blank" rel="noopener noreferrer"' : ""}
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${cls}">
          <span class="text-base">${item.icon}</span>
          <div class="flex-1 min-w-0">
            <div data-i18n="${item.titleKey}" class="text-xs sm:text-sm truncate">${t(item.titleKey)}</div>
            <div data-i18n="${item.subKey}" class="text-[11px] font-normal opacity-80 truncate">${t(item.subKey)}</div>
          </div>
          ${item.external ? '<span class="text-xs text-[var(--text-muted)] shrink-0" aria-hidden="true">↗</span>' : ""}
        </a>`;
    }).join("");

  const footerNavHtml = NAV_MENU_CONFIG
    .filter(item => item.position === "footer")
    .map(item => {
      const isActive = item.id === activePage;
      const cls = isActive
        ? "border-[var(--accent)] bg-accentSoft text-accent"
        : "border-[var(--border)] hover:border-[var(--accent)] hover:bg-subtle text-[var(--text-primary)]";
      return `
        <a href="${item.href}" data-nav-id="${item.id}" ${item.external ? 'target="_blank" rel="noopener noreferrer"' : ""}
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl border font-semibold text-sm ${cls}">
          <span class="text-base">${item.icon}</span>
          <div class="flex-1 min-w-0">
            <div data-i18n="${item.titleKey}" class="text-xs sm:text-sm truncate">${t(item.titleKey)}</div>
            <div data-i18n="${item.subKey}" class="text-[11px] font-normal opacity-80 truncate">${t(item.subKey)}</div>
          </div>
          ${item.external ? '<span class="text-xs text-[var(--text-muted)] shrink-0" aria-hidden="true">↗</span>' : ""}
        </a>`;
    }).join("");

  // กำหนดหน้าตาและหน้าที่ของปุ่มกลางบน Bottom Bar ตามหน้าปัจจุบัน
  const isAtlas = activePage === "atlas";
  const isFeed = activePage === "feed";
  const centerActionHtml = (isAtlas || isFeed)
    ? `
      <button id="btnMobilePrimary" type="button"
        class="btn-lift btn-add-cta h-9 px-4 rounded-full bg-accent text-white text-xs font-bold shadow-sm active:scale-95 transition-transform inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        <svg class="w-4 h-4 shrink-0 transition-transform duration-200" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
        </svg>
        <span data-i18n="${isFeed ? "navAddPostShort" : "navAddTripShort"}">${isFeed ? "เพิ่มโพสต์" : "เพิ่มทริป"}</span>
      </button>
    `
    : `
      <a href="index.html"
        class="btn-lift h-9 px-4 rounded-full bg-accent text-white text-xs font-bold shadow-sm active:scale-95 transition-transform inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        <span>🗺️</span>
        <span data-i18n="navBackAtlasShort">ทริป</span>
      </a>
    `;

  slot.innerHTML = `
    <!-- Global Top Wave Bar -->
    <div id="globalWaveBar" class="top-wave-bar" aria-hidden="true"></div>

    <!-- Top Header Bar -->
    <header class="sticky top-0 z-40 bg-[var(--bg-page)]/85 backdrop-blur-md border-b border-[var(--border)]">
      <div class="${maxWidthClass} mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-3">

        <!-- Left: Logo + Brand + Anniversary Badge + (Desktop) Hamburger -->
        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          <!-- Brand Logo -->
          <a href="index.html" class="flex items-center gap-2.5 min-w-0 group">
            <span class="w-9 h-9 md:w-10 md:h-10 rounded-full bg-accentSoft text-accent border border-[var(--accent)]/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <svg class="w-[18px] h-[18px] md:w-5 md:h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </span>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 sm:gap-2">
                <span class="text-base md:text-lg font-bold tracking-tight truncate group-hover:text-accent transition-colors">
                  <span>GY | Miles &amp; Memories</span>
                </span>
                ${showLoveBadge ? `
                  <span id="loveDaysBadge"
                    class="font-num text-[11px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 rounded-full bg-accentSoft text-accent inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <svg class="w-[11px] h-[11px] sm:w-3 sm:h-3 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    </svg>
                    <span id="loveDaysText">...</span>
                  </span>
                ` : ""}
              </div>
              <p data-i18n="${subtitleKey}" class="text-xs text-[var(--text-muted)] truncate">
                Our Minimal Travel &amp; Memory Atlas
              </p>
            </div>
          </a>

          <!-- Desktop / Tablet Hamburger Button (ซ่อนบนมือถือเพราะย้ายไป Bottom Bar แล้ว) -->
          <button id="btnMenuOpen" type="button" aria-label="Open menu"
            class="hidden md:flex w-10 h-10 ml-1 rounded-full border border-[var(--border)] bg-surface hover:border-[var(--accent)] text-[var(--text-primary)] items-center justify-center transition-colors shrink-0 cursor-pointer">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M4 12h16M4 17h10" />
            </svg>
          </button>
        </div>

        <!-- Right: Desktop / Tablet Controls Only (ซ่อนบนมือถือ) -->
        <div class="hidden md:flex items-center gap-2 shrink-0">
          <!-- Language Toggle -->
          <div class="inline-flex p-0.5 rounded-full border border-[var(--border)] bg-surface text-xs font-semibold">
            <button id="btnLangTh" type="button" class="px-2.5 py-1 rounded-full transition-colors cursor-pointer">TH</button>
            <button id="btnLangEn" type="button" class="px-2.5 py-1 rounded-full transition-colors cursor-pointer">EN</button>
          </div>

          <!-- Theme Toggle -->
          <button id="btnTheme" type="button" aria-label="Toggle theme"
            class="w-10 h-10 rounded-full border border-[var(--border)] bg-surface hover:border-[var(--accent)] flex items-center justify-center text-base transition-colors cursor-pointer">
            <span id="themeIcon">🌙</span>
          </button>

          <!-- Page Primary Action (+ เพิ่มทริป / + โพสต์ / กลับหน้าแผนที่) -->
          <div id="desktopRightAction" class="flex items-center">
            ${rightActionHtml}
          </div>
        </div>

      </div>
    </header>

    <!-- Slide-Over Hamburger Drawer -->
    <div id="menuBackdrop" class="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs hidden opacity-0 transition-opacity duration-200">
      <aside id="menuDrawer" class="w-64 sm:w-72 max-w-[82vw] h-full bg-surface border-r border-[var(--border)] p-4 sm:p-5 flex flex-col justify-between -translate-x-full transition-transform duration-200">
        <div>
          <div class="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
            <span data-i18n="menuHeading" class="text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">เมนูหลัก</span>
            <button id="btnMenuClose" type="button" aria-label="Close Menu"
              class="w-8 h-8 rounded-full hover:bg-subtle flex items-center justify-center text-[var(--text-secondary)]">✕</button>
          </div>
          <nav class="mt-4 space-y-1.5" aria-label="Main Menu">
            ${mainNavHtml}
          </nav>
        </div>

        <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
          <!-- Mobile Settings inside Drawer (TH/EN + Light/Dark) -->
          <div class="md:hidden space-y-2.5">
            <p data-i18n="drawerSettings" class="px-1 text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
              การตั้งค่า
            </p>

            <!-- Language Row -->
            <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-subtle/60 border border-[var(--border)]">
              <span data-i18n="drawerLang" class="text-xs font-medium text-[var(--text-secondary)]">ภาษา</span>
              <div class="inline-flex p-0.5 rounded-full border border-[var(--border)] bg-surface text-xs font-semibold">
                <button id="btnLangThMobile" type="button" class="px-2.5 py-1 rounded-full transition-colors">TH</button>
                <button id="btnLangEnMobile" type="button" class="px-2.5 py-1 rounded-full transition-colors">EN</button>
              </div>
            </div>

            <!-- Theme Row -->
            <button id="btnThemeMobile" type="button"
              class="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-subtle/60 border border-[var(--border)] hover:border-[var(--accent)] transition-colors">
              <span data-i18n="drawerTheme" class="text-xs font-medium text-[var(--text-secondary)]">ธีมสี</span>
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <span id="themeIconMobile">🌙</span>
                <span id="themeLabelMobile" data-i18n="themeLightLabel">โหมดสว่าง</span>
              </span>
            </button>
          </div>
          
          ${footerNavHtml}

          <!-- Logged-in User Card & Logout (Light: White Minimal / Dark: Rose Plum) -->
          <div class="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-white dark:bg-[#1f1722] border border-[var(--border)] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none">
            <div class="flex items-center gap-2.5 min-w-0">
              <!-- Avatar วงกลมตัวอักษรย่อตามสีธีม -->
              <div id="drawerUserAvatar"
                class="w-9 h-9 rounded-full bg-accentSoft text-accent border border-[var(--accent)]/20 flex items-center justify-center font-num font-bold text-sm shrink-0 select-none">
                U
              </div>
              <div class="min-w-0 leading-tight">
                <div id="drawerUserName" class="text-xs font-bold text-[var(--text-primary)] truncate"></div>
                <div class="flex items-center gap-1 mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <span id="drawerUserEmail" class="truncate"></span>
                </div>
              </div>
            </div>

            <!-- ปุ่มออกจากระบบแบบ Pill -->
            <button id="btnLogout" type="button" data-i18n="btnLogout"
              class="px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-500/20 active:scale-95 transition-all shrink-0">
              ออกจากระบบ
            </button>
          </div>

          <div class="flex items-center gap-2 text-xs text-[var(--text-muted)] px-1 pt-1">
            <span id="syncDot" class="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>GY v1.0 | </span>
            <span id="syncText" data-i18n="syncCloud">เชื่อมต่อ Google Sheet แล้ว</span>
          </div>
        </div>
      </aside>
    </div>

    <!-- Mobile App-Style Bottom Bar (แสดงเฉพาะจอเล็ก < md) -->
    <nav aria-label="Mobile navigation"
      class="mobile-bottom-bar fixed bottom-0 inset-x-0 z-40 md:hidden bg-[var(--bg-page)]/92 backdrop-blur-md border-t border-[var(--border)]">
      <div class="grid grid-cols-3 items-center h-[52px] px-2 max-w-md mx-auto">

        <!-- Left: Home (Filled Icon, No Text) -->
        <a href="index.html" aria-label="Home"
          class="flex items-center justify-center h-10 rounded-xl transition-colors ${isAtlas ? "text-accent" : "text-[var(--text-secondary)] hover:text-accent"}">
          <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
            <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
          </svg>
        </a>

        <!-- Center: Primary Action (+ ทริป / + โพสต์) -->
        <div class="flex items-center justify-center">
          ${centerActionHtml}
        </div>

        <!-- Right: More / Open Drawer (Icon Only, No Text) -->
        <button id="btnMenuOpenMobile" type="button" aria-label="Open menu"
          class="flex items-center justify-center h-10 rounded-xl text-[var(--text-secondary)] hover:text-accent transition-colors">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M4 12h16M4 17h12" />
          </svg>
        </button>

      </div>
    </nav>

    <!-- Shared PIN Confirmation Modal -->
    <div id="pinModal" role="dialog" aria-modal="true" aria-labelledby="pinModalTitle"
      class="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs hidden items-center justify-center p-4">
      <div class="w-full max-w-xs bg-surface border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden animate-fade">
        <div class="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="text-base">🔐</span>
            <h3 id="pinModalTitle" data-i18n="pinModalTitle" class="text-sm font-bold">ยืนยันรหัสผ่าน</h3>
          </div>
          <button id="btnClosePinModal" type="button" aria-label="Close"
            class="w-7 h-7 rounded-full hover:bg-subtle text-[var(--text-secondary)] text-xs">✕</button>
        </div>

        <form id="pinModalForm" novalidate>
          <div class="p-5 space-y-3">
            <p id="pinModalDesc" data-i18n="pinModalDesc" class="text-xs text-[var(--text-muted)]">
              กรอกรหัสยืนยันเพื่อบันทึกข้อมูลลง Google Sheet
            </p>
            <div>
              <input id="pinModalInput" type="password" inputmode="numeric" autocomplete="off"
                data-i18n-placeholder="placeholderPin" placeholder="กรอกรหัสยืนยัน..."
                class="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#231926] border border-[var(--border)] text-[var(--text-primary)] placeholder:text-slate-400 dark:placeholder:text-[#b896a8] text-center tracking-widest text-base font-semibold focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]" />
              <p id="errPinModal" class="field-error justify-center mt-1.5"></p>
            </div>
          </div>

          <div class="px-5 py-3 border-t border-[var(--border)] bg-subtle/40 flex justify-end gap-2">
            <button id="btnCancelPinModal" type="button" data-i18n="btnCancel"
              class="h-9 px-4 rounded-full border border-[var(--border)] text-xs font-semibold hover:bg-subtle">ยกเลิก</button>
            <button id="btnConfirmPin" type="submit" data-i18n="btnConfirmSave"
              class="btn-lift h-9 px-5 rounded-full bg-accent text-white text-xs font-semibold hover:opacity-90">ยืนยันและบันทึก</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Shared Toast -->
    <div id="toast" class="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-full bg-[var(--text-primary)] text-[var(--bg-page)] text-xs font-semibold shadow-lg opacity-0 pointer-events-none"></div>

    <!-- Shared Image Lightbox -->
    <div id="globalImageLightbox" role="dialog" aria-modal="true"
      class="fixed inset-0 z-[80] bg-black/90 backdrop-blur-sm hidden flex-col items-center justify-center p-4">
      <button id="btnCloseGlobalLightbox" type="button" aria-label="Close"
        class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white text-lg flex items-center justify-center cursor-pointer">✕</button>
      <img id="globalLightboxImg" src="" alt="Full preview" referrerpolicy="no-referrer"
        class="max-w-full max-h-[78vh] object-contain rounded-xl shadow-2xl animate-fade" />
      <div class="mt-3 flex flex-wrap items-center justify-center gap-2 max-w-xl">
        <p id="globalLightboxCaption"
          class="px-4 py-1.5 rounded-full bg-black/60 text-white text-xs sm:text-sm font-medium truncate hidden"></p>
        <a id="btnGlobalLightboxRaw" href="#" target="_blank" rel="noopener noreferrer"
          class="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors">
          <span>↗</span>
          <span data-i18n="btnOpenOriginal">เปิดรูปขนาดจริง (Drive)</span>
        </a>
      </div>
    </div>
  `;

  // Init Theme & Language
  initSharedThemeToggle();
  setLang(getSavedLang());

  document.getElementById("btnLangTh").onclick = () => {
    setLang("th");
    if (typeof onLangChange === "function") onLangChange("th");
  };
  document.getElementById("btnLangEn").onclick = () => {
    setLang("en");
    if (typeof onLangChange === "function") onLangChange("en");
  };

  // Hamburger Drawer Events
  const backdrop = document.getElementById("menuBackdrop");
  const drawer = document.getElementById("menuDrawer");
  const openDrawer = () => {
    backdrop.classList.remove("hidden");
    requestAnimationFrame(() => {
      backdrop.classList.remove("opacity-0");
      drawer.classList.remove("-translate-x-full");
    });
  };
  const closeDrawer = () => {
    backdrop.classList.add("opacity-0");
    drawer.classList.add("-translate-x-full");
    setTimeout(() => backdrop.classList.add("hidden"), 200);
  };

  document.getElementById("btnMenuOpen").onclick = openDrawer;
  document.getElementById("btnMenuClose").onclick = closeDrawer;
  backdrop.onclick = (e) => { if (e.target === backdrop) closeDrawer(); };

  // ถ้าคลิกเมนูของหน้าปัจจุบัน ให้ปิด Drawer เฉยๆ ไม่ต้องรีโหลด
  const activeNav = slot.querySelector(`[data-nav-id="${activePage}"]`);
  if (activeNav) {
    activeNav.onclick = (e) => {
      e.preventDefault();
      closeDrawer();
    };
  }

  // PIN Modal Events
  document.getElementById("btnClosePinModal").onclick = closePinModal;
  document.getElementById("btnCancelPinModal").onclick = closePinModal;
  const pinModalEl = document.getElementById("pinModal");
  pinModalEl.onclick = (e) => {
    if (e.target === pinModalEl) closePinModal();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !pinModalEl.classList.contains("hidden")) {
      closePinModal();
    }
  });

  const pinInput = document.getElementById("pinModalInput");
  const errPin = document.getElementById("errPinModal");
  pinInput.addEventListener("input", () => setFieldError(pinInput, errPin, ""));

  document.getElementById("pinModalForm").onsubmit = async (e) => {
    e.preventDefault();
    const pin = pinInput.value.trim();
    if (!pin) {
      setFieldError(pinInput, errPin, t("errRequiredPin"));
      pinInput.focus();
      return;
    }
    if (typeof activePinCallback !== "function") return;

    const confirmBtn = document.getElementById("btnConfirmPin");
    const originalText = confirmBtn.textContent;
    confirmBtn.disabled = true;
    confirmBtn.classList.add("opacity-60");

    // ใส่คลื่นจุดเด้งตอนกำลังบันทึก / กำลังลบ
    const loadingLabel = activePinAction === "delete" ? t("btnDeleting") : t("btnSaving");
    confirmBtn.innerHTML = `
      <span class="inline-flex items-center">
        <span>${loadingLabel.replace(/\.+$/, "")}</span>
        <span class="wave-dots"><i></i><i></i><i></i></span>
      </span>
    `;

    try {
      await activePinCallback(pin);
      closePinModal();
    } catch (err) {
      setFieldError(pinInput, errPin, err.message || t("errorInvalidPin"));
      pinInput.select();
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.classList.remove("opacity-60");
      confirmBtn.textContent = originalText;
    }
  };

  // ==========================================================================
  // Mobile Bottom Bar & Drawer Settings Events
  // ==========================================================================
  // 1. ปุ่ม "☰ อื่นๆ" บน Bottom Bar -> สั่งเปิด Drawer เดียวกับปุ่มบน PC
  const btnMenuOpenMobile = document.getElementById("btnMenuOpenMobile");
  if (btnMenuOpenMobile) {
    btnMenuOpenMobile.onclick = () => {
      document.getElementById("btnMenuOpen")?.click();
    };
  }

  // 2. ปุ่มกลาง "+ ทริป / + โพสต์" บน Bottom Bar -> สั่งคลิกปุ่มหลักของหน้านั้น
  const btnMobilePrimary = document.getElementById("btnMobilePrimary");
  if (btnMobilePrimary) {
    btnMobilePrimary.onclick = () => {
      document.querySelector("#desktopRightAction button")?.click();
    };
  }

  // 3. ซิงก์ปุ่มภาษา TH / EN ใน Drawer
  const syncMobileLangUI = () => {
    const isEn = getLang() === "en";
    const thMob = document.getElementById("btnLangThMobile");
    const enMob = document.getElementById("btnLangEnMobile");
    if (thMob && enMob) {
      thMob.classList.toggle("bg-accent", !isEn);
      thMob.classList.toggle("text-white", !isEn);
      enMob.classList.toggle("bg-accent", isEn);
      enMob.classList.toggle("text-white", isEn);
    }
  };

  const btnLangThMobile = document.getElementById("btnLangThMobile");
  const btnLangEnMobile = document.getElementById("btnLangEnMobile");
  if (btnLangThMobile) {
    btnLangThMobile.onclick = () => {
      document.getElementById("btnLangTh")?.click();
      syncMobileLangUI();
    };
  }
  if (btnLangEnMobile) {
    btnLangEnMobile.onclick = () => {
      document.getElementById("btnLangEn")?.click();
      syncMobileLangUI();
    };
  }
  syncMobileLangUI();

  // 4. ซิงก์ปุ่มธีม 🌙/☀️ ใน Drawer
  const syncMobileThemeUI = () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const iconMob = document.getElementById("themeIconMobile");
    const labelMob = document.getElementById("themeLabelMobile");
    if (iconMob) iconMob.textContent = isDark ? "☀️" : "🌙";
    if (labelMob) {
      const key = isDark ? "themeDarkLabel" : "themeLightLabel";
      labelMob.setAttribute("data-i18n", key);
      labelMob.textContent = t(key);
    }
  };

  const btnThemeMobile = document.getElementById("btnThemeMobile");
  if (btnThemeMobile) {
    btnThemeMobile.onclick = () => {
      document.getElementById("btnTheme")?.click();
      syncMobileThemeUI();
    };
  }
  syncMobileThemeUI();

  // Global Image Lightbox Events
  const globalLb = document.getElementById("globalImageLightbox");
  document.getElementById("btnCloseGlobalLightbox").onclick = closeImageLightbox;
  globalLb.onclick = (e) => { if (e.target === globalLb) closeImageLightbox(); };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !globalLb.classList.contains("hidden")) {
      closeImageLightbox();
    }
  });

  const nameEl = document.getElementById("drawerUserName");
  const avatarEl = document.getElementById("drawerUserAvatar");
  const emailEl = document.getElementById("drawerUserEmail");

  if (nameEl) nameEl.textContent = currentUser.username;
  if (avatarEl) avatarEl.textContent = (currentUser.username || "U").charAt(0).toUpperCase();
  if (emailEl) emailEl.textContent = currentUser.email || "";

  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) btnLogout.onclick = logoutUser;
}
