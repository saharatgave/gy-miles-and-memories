// ============================================================================
// Shared UI Preferences Module (Theme & Language Sync across all pages)
// - ซิงก์โหมดสี (Light/Dark) และภาษา (TH/EN) ให้ตรงกันทั้งเว็บ (index.html <-> guide.html)
// ============================================================================

import { APP_CONFIG } from "./config.js";

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(APP_CONFIG.PREF_THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch (e) {}
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applySharedTheme(mode) {
  const clean = mode === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", clean);
  updateBrowserThemeColor(clean);
  const icon = document.getElementById("themeIcon");
  if (icon) icon.textContent = clean === "dark" ? "☀️" : "🌙";
  try {
    localStorage.setItem(APP_CONFIG.PREF_THEME_KEY, clean);
  } catch (e) {}
}

export function initSharedThemeToggle() {
  applySharedTheme(getSavedTheme());
  const btn = document.getElementById("btnTheme");
  if (btn) {
    btn.onclick = () => {
      const current = document.documentElement.getAttribute("data-theme");
      applySharedTheme(current === "dark" ? "light" : "dark");
    };
  }
}

export function getSavedLang() {
  try {
    const saved = localStorage.getItem(APP_CONFIG.PREF_LANG_KEY);
    if (saved === "en" || saved === "th") return saved;
  } catch (e) {}
  return APP_CONFIG.DEFAULT_LANG || "th";
}

export function saveLangPref(lang) {
  try {
    localStorage.setItem(APP_CONFIG.PREF_LANG_KEY, lang === "en" ? "en" : "th");
  } catch (e) {}
}

const BROWSER_THEME_COLORS = {
  light: "#0ea5e9", // ฟ้าสด (--accent ของ Light Mode)
  dark: "#f472b6"   // ชมพู (--accent ของ Dark Mode)
};

function updateBrowserThemeColor(mode) {
  const isDark = mode === "dark";
  const color = isDark ? BROWSER_THEME_COLORS.dark : BROWSER_THEME_COLORS.light;

  let metaTheme = document.getElementById("metaThemeColor");
  if (!metaTheme) {
    metaTheme = document.createElement("meta");
    metaTheme.id = "metaThemeColor";
    metaTheme.name = "theme-color";
    document.head.appendChild(metaTheme);
  }
  metaTheme.setAttribute("content", color);

  // ปรับแถบสถานะสำหรับกรณีเปิดเป็น Web App บนหน้าโฮม iPhone
  const iosBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (iosBar) {
    iosBar.setAttribute("content", isDark ? "black-translucent" : "default");
  }
}
