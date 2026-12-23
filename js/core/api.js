// ============================================================================
// Core API Module (js/core/api.js) — Strict Cloud-Only (Google Apps Script)
// - รองรับหลายระบบผ่านพารามิเตอร์ resource ("trips", "posts", ...)
// - ใช้ Simple Request (text/plain) เพื่อเลี่ยง CORS Preflight กับ Google Apps Script
// ============================================================================

import { setGlobalLoading } from "./layout.js";
import { APP_CONFIG } from "./config.js";
import { t } from "./i18n.js";
import { getSavedUser } from "./auth.js";

function getGasUrl() {
  const url = (APP_CONFIG.GAS_WEB_APP_URL || "").trim();
  if (!url) throw new Error("MISSING_CONFIG_URL");
  return url;
}

async function withLoading(fn) {
  setGlobalLoading(true);
  try {
    return await fn();  // รอ function ที่เรียกทำงานเสร็จ
  } finally {
    setGlobalLoading(false);
  }
}

// ----------------------------------------------------------------------------
// 1. Travel Atlas API (Trips)
// ----------------------------------------------------------------------------
export function fetchAppState() {
  return withLoading(async () => {
    const url = getGasUrl();
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP_ERROR_${res.status}`);

    const data = await res.json();
    if (!data || !data.ok || !Array.isArray(data.trips)) {
      throw new Error(data?.error || "INVALID_SHEET_RESPONSE");
    }

    return {
      trips: data.trips,
      publicConfig: {
        annivDate: data.config?.annivDate || APP_CONFIG.FALLBACK_ANNIV_DATE
      }
    };
  });
}

export function mutateTrips({ action, pin, trip }) {
  const actor = getSavedUser()?.username || "";
  const payload = {
    resource: "trips",
    action,
    pin,
    trip: trip ? { ...trip, actor } : { actor }
  };

  return withLoading(async () => {
    const url = getGasUrl();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      // body: JSON.stringify({ resource: "trips", action, pin, trip })
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error(`HTTP_ERROR_${res.status}`);
    const result = await res.json();
    if (!result.ok) {
      throwMutationError(result);
    }

    return Array.isArray(result.trips) ? result.trips : [];
  });
}

// ----------------------------------------------------------------------------
// 2. Photo Feed API (Posts)
// ----------------------------------------------------------------------------
export function fetchPostsState() {
  return withLoading(async () => {
    const url = getGasUrl();
    const sep = url.includes("?") ? "&" : "?";
    const res = await fetch(`${url}${sep}resource=posts`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP_ERROR_${res.status}`);

    const data = await res.json();
    if (!data || !data.ok || !Array.isArray(data.posts)) {
      throw new Error(data?.error || "POSTS_ENDPOINT_NOT_DEPLOYED");
    }

    return {
      posts: data.posts,
      publicConfig: {
        annivDate: data.config?.annivDate || APP_CONFIG.FALLBACK_ANNIV_DATE
      }
    };
  });
}

export function mutatePosts({ action, pin, post }) {
  const actor = getSavedUser()?.username || "";
  const payload = {
    resource: "posts",
    action,
    pin,
    post: post ? { ...post, actor } : { actor }
  };

  return withLoading(async () => {
    const url = getGasUrl();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      // body: JSON.stringify({ resource: "posts", action, pin, post })
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error(`HTTP_ERROR_${res.status}`);
    const result = await res.json();
    if (!result.ok) {
      throwMutationError(result);
    }

    return Array.isArray(result.posts) ? result.posts : [];
  });
}

function throwMutationError(result) {
  if (result.error === "INVALID_PIN") {
    throw new Error(t("errorInvalidPin"));
  }
  if (result.error === "TOO_MANY_ATTEMPTS") {
    const mins = Math.max(1, Math.ceil((Number(result.retryAfterSec) || 60) / 60));
    throw new Error(t("errorTooManyAttempts").replace("{min}", String(mins)));
  }
  if (result.error === "PIN_NOT_CONFIGURED") {
    throw new Error(t("errorPinNotConfigured"));
  }
  if (result.error === "SERVER_BUSY") {
    throw new Error(t("errorServerBusy"));
  }
  throw new Error(result.error || t("errorInvalidPin"));
}