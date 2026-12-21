import { APP_CONFIG } from "./config.js";
import { t, getLang, setLang } from "./i18n.js";

const AUTH_STORAGE_KEY = "gy_auth_user_v1";
const THEME_STORAGE_KEY = APP_CONFIG.STORAGE_THEME_KEY || "yo_minimal_atlas_theme_v2";

export function getSavedUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function logoutUser() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.location.replace("login.html");
}

/**
 * เรียกใช้ในทุกหน้าที่ต้องการบังคับ Login (index.html, feed.html, guide.html)
 * ถ้ายังไม่ล็อกอิน จะเด้งไป login.html พร้อมจำหน้าเดิมไว้ใน ?next=
 */
export function requireAuth() {
  const user = getSavedUser();
  if (user && user.username && user.email) {
    return user;
  }

  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const target = `${currentPage}${window.location.search}${window.location.hash}`;
  window.location.replace(`login.html?next=${encodeURIComponent(target)}`);
  return null;
}

/**
 * เรียกใช้ในหน้า login.html
 */
export function initLoginPage() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const params = new URLSearchParams(window.location.search);
  const nextRaw = params.get("next") || "index.html";
  const nextUrl = /^[a-zA-Z0-9._-]+(\?.*)?(#.*)?$/.test(nextRaw) ? nextRaw : "index.html";

  if (getSavedUser()?.username) {
    window.location.replace(nextUrl);
    return;
  }

  const statusEl = document.getElementById("loginStatusMsg");
  const errEl = document.getElementById("loginErrorMsg");
  const btnLang = document.getElementById("btnLoginLang");

  // ฟังก์ชันอัปเดตข้อความ TH/EN บนหน้า login
  const applyLoginTexts = () => {
    const lang = getLang();
    document.documentElement.lang = lang;
    document.title = t("loginPageTitle");
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    if (btnLang) {
      btnLang.textContent = lang === "en" ? "EN | TH" : "TH | EN";
    }
  };

  // เรนเดอร์ปุ่ม Google ตามภาษาและธีม
  const renderGoogleBtn = () => {
    const container = document.getElementById("googleSignInBtn");
    if (!container || !window.google?.accounts?.id) return;
    container.innerHTML = "";
    const isDark = savedTheme === "dark";
    google.accounts.id.renderButton(container, {
      theme: isDark ? "filled_black" : "outline",
      size: "large",
      shape: "pill",
      text: "signin_with",
      locale: getLang() === "en" ? "en" : "th",
      width: 260
    });
  };

  applyLoginTexts();

  if (btnLang) {
    btnLang.onclick = () => {
      setLang(getLang() === "th" ? "en" : "th");
      applyLoginTexts();
      renderGoogleBtn();
    };
  }

  const showError = (msg) => {
    if (statusEl) statusEl.classList.add("hidden");
    if (errEl) {
      errEl.textContent = msg;
      errEl.classList.remove("hidden");
    }
  };

  const initGsi = () => {
    if (!window.google || !google.accounts || !google.accounts.id) {
      setTimeout(initGsi, 150);
      return;
    }

    google.accounts.id.initialize({
      client_id: APP_CONFIG.GOOGLE_CLIENT_ID,
      callback: async (response) => {
        const waveBar = document.getElementById("loginWaveBar");
        if (errEl) errEl.classList.add("hidden");

        // 1. เปิดแถบคลื่นแสงวิ่งด้านบน
        if (waveBar) waveBar.classList.add("active");

        // 2. แสดงข้อความสถานะ + จุดคลื่นเด้งๆ (wave-dots)
        if (statusEl) {
          const loadingText = t("loginChecking").replace(/\.+$/, "");
          statusEl.innerHTML = `
            <span class="inline-flex items-center justify-center">
              <span>${loadingText}</span>
              <span class="wave-dots"><i></i><i></i><i></i></span>
            </span>
          `;
          statusEl.classList.remove("hidden");
        }

        try {
          const res = await fetch(APP_CONFIG.GAS_WEB_APP_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              action: "verify_google_auth",
              idToken: response.credential
            })
          });
          const data = await res.json();

          if (!data.ok) {
            if (waveBar) waveBar.classList.remove("active");
            showError(
              data.error === "UNAUTHORIZED_EMAIL"
                ? t("loginErrUnauthorized")
                : t("loginErrFailed").replace("{code}", data.error || "UNKNOWN")
            );
            return;
          }

          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data.user));
          window.location.replace(nextUrl);
        } catch {
          if (waveBar) waveBar.classList.remove("active");
          showError(t("loginErrNetwork"));
        }
      }
    });

    renderGoogleBtn();
  };

  initGsi();
}