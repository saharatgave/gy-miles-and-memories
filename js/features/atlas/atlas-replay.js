// ============================================================================
// Travel Replay Overlay (js/features/atlas/atlas-replay.js)
// Full-Screen Minimal Luxury Replay for Thailand Map (Follow Camera + Arc Route)
// ============================================================================

import { DROPDOWN_CONFIG } from "../../core/config.js";
import { t, getLang, getProvinceLabel, getCategoryLabel } from "../../core/i18n.js";
import { openImageLightbox, showToast } from "../../core/layout.js";
import { loadThaiGeoData, matchThaiProvinceName, getHeatColor } from "./atlas-maps.js";
import { escapeHtml, formatDisplayDate } from "./atlas-ui.js";

const SPEED_OPTIONS = [1, 1.5, 2];
const BGM_TRACKS = [
  {
    id: "none",
    labelTh: "🔇 ปิดเพลง",
    labelEn: "🔇 No music",
    src: ""
  },
  {
    id: "tears-of-joy",
    labelTh: "Tears of Joy — อบอุ่น สดใส",
    labelEn: "Tears of Joy — Warm & Bright",
    src: "./assets/audio/tears-of-joy.mp3"
  },
  {
    id: "old-letter",
    labelTh: "Old Letter — โรแมนติก",
    labelEn: "Old Letter — Romantic",
    src: "./assets/audio/old-letter.mp3"
  },
  {
    id: "my-little-prince",
    labelTh: "My Little Prince — นุ่มสบาย",
    labelEn: "My Little Prince — Soft & Cozy",
    src: "./assets/audio/my-little-prince.mp3"
  },
  {
    id: "wedding-01",
    labelTh: "Wedding 01 — พิณ & เปียโน ละมุน",
    labelEn: "Wedding 01 — Harp & Piano",
    src: "./assets/audio/wedding-01.mp3"
  },
  {
    id: "skyline",
    labelTh: "Skyline — เชลโล & เปียโน",
    labelEn: "Skyline — Cello & Piano",
    src: "./assets/audio/skyline.mp3"
  }
];
const BGM_STORAGE_KEY = "gy_replay_bgm_track";
const BGM_VOLUME = 0.35;
const BGM_PREVIEW_VOLUME = 0.22;
const VIEW_MODE_STORAGE_KEY = "gy_replay_view_mode";
const VIEW_MODES = ["flat", "tilt", "drive"];

const state = {
  isOpen: false,
  mode: "setup", // "setup" | "playing" | "paused" | "finale"
  allTrips: [],
  thaiTripsAll: [],
  filteredTrips: [],
  startDate: "",
  endDate: "",
  currentIndex: -1,
  speedIdx: 0,
  viewMode: (() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === "drive") return "drive";
      if (saved === "tilt" || saved === "3d") return "tilt";
    } catch (e) {}
    return "flat";
  })(),
  worldRotDeg: 0,
  targetWorldRotDeg: 0,
  driveLeanDeg: 0,
  isCarBraking: false,

  musicEnabled: true,
  selectedTrackId: (() => {
    try {
      const saved = localStorage.getItem(BGM_STORAGE_KEY);
      if (saved && BGM_TRACKS.some(tr => tr.id === saved)) return saved;
    } catch (e) {}
    return "tears-of-joy";
  })(),
  isPreviewingBgm: false,
  isMuted: false,
  bgmAudio: null,
  bgmSrcLoaded: "",
  bgmFadeRafId: null,
  bgmFadeTimeoutId: null,
  bgmWantPlaying: false,
  bgmPlayToken: 0,

  lastHeadingDeg: 0,
  lastIdleMode: "wiggle", // "wiggle" | "orbit"
  runToken: 0,
  timerId: null,
  cardSwapTimerId: null,
  rafId: null,
  previousBodyOverflow: "",
  normalizeProvince: (s) => (s || "").trim(),

  // Map / D3 geometry cache
  geoData: null,
  width: 0,
  height: 0,
  anchorX: 0,
  anchorY: 0,
  baseAnchorY: 0,
  projection: null,
  pathGen: null,
  provFeatures: new Map(), // provKey -> feature
  provCentroids: new Map(), // provKey -> [x, y]
  provBounds: new Map(), // provKey -> [[x0, y0], [x1, y1]]
  overviewView: [0, 0, 1],
  currentView: [0, 0, 1],

  // D3 selections
  svg: null,
  mapLayer: null,
  provLayer: null,
  arcTrailLayer: null,
  arcActiveLayer: null,
  pinVisitedLayer: null,
  pinActiveLayer: null,
  labelLayer: null,

  // Elements
  overlayEl: null,
  frameEl: null,
  stageEl: null,
  setupPanelEl: null,
  cardSlotEl: null,
  controlBarEl: null,
  topDateBtnEl: null,
  speedBtnEl: null,
  tiltBtnEl: null,
  
  labelBillboardEl: null,
  world3dEl: null,
  car3dLayerEl: null,
  worldSpinEl: null,
  driveCarLayerEl: null,
  driveCarEl: null,
  driveCarModeKey: "",
  compassEl: null,
  compassNeedleEl: null,
  car3dEl: null,
  car3dModeKey: "",
  car3dVisible: false,
  car3dMapX: 0,
  car3dMapY: 0,
  car3dHeadingDeg: 0,
  car3dScale: 1,

  playPauseBtnEl: null,
  scrubberEl: null,
  counterEl: null,
  escBound: false,
  resizeBound: false
};

const ICON_FLAT = `
  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="4" y="5" width="16" height="14" rx="2"/>
    <path d="M12 5v14M4 12h16" stroke-opacity="0.45"/>
  </svg>`;

const ICON_TILT = `
  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M6.5 5h11L21 19H3L6.5 5Z"/>
    <path d="M12 5v14M5 11h14" stroke-opacity="0.45"/>
  </svg>`;

const ICON_DRIVE = `
  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3.5 19 20l-7-3.4L5 20l7-16.5Z"/>
  </svg>`;

// ============================================================================
// Helpers: i18n fallback, dates, sorting, safety
// ============================================================================
function rt(key, thText, enText, ...args) {
  try {
    const val = t(key, ...args);
    if (val && val !== key) return val;
  } catch (e) {}
  return getLang() === "en" ? enText : thText;
}

function getTodayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseTags(tagVal) {
  return String(tagVal || "").split(",").map(s => s.trim()).filter(Boolean);
}

function getPrimaryCategoryIcon(tagVal) {
  const firstTag = parseTags(tagVal)[0];
  if (!firstTag) return "🗺️";
  const found = (DROPDOWN_CONFIG.categories || []).find(
    c => c.value === firstTag || c.th === firstTag || c.en === firstTag
  );
  return found?.icon || "📍";
}

function isSafeImageUrl(url) {
  const s = String(url || "").trim();
  return /^(https?:\/\/|data:image\/)/i.test(s);
}

function toTimestamp(val) {
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isNaN(ms) ? 0 : ms;
}

function compareTripsAsc(a, b) {
  const dateCmp = String(a.date || "").localeCompare(String(b.date || ""));
  if (dateCmp !== 0) return dateCmp;

  const createdCmp = toTimestamp(a.created_at) - toTimestamp(b.created_at);
  if (createdCmp !== 0) return createdCmp;

  const updatedCmp = toTimestamp(a.updated_at) - toTimestamp(b.updated_at);
  if (updatedCmp !== 0) return updatedCmp;

  return (Number(a.id) || 0) - (Number(b.id) || 0);
}

function isThaiTrip(tr) {
  return ["ไทย", "ประเทศไทย"].includes((tr.country || "ไทย").trim());
}

function getShortYearRange(startIso, endIso) {
  const sY = startIso ? startIso.slice(0, 4) : "";
  const eY = endIso ? endIso.slice(0, 4) : "";
  if (!sY && !eY) return "";
  return sY === eY ? sY : `${sY} – ${eY}`;
}

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function getSpeed() {
  return SPEED_OPTIONS[state.speedIdx] || 1;
}

// ============================================================================
// Cancel & Cleanup Timers
// ============================================================================
function cancelPlaybackTimers() {
  state.runToken += 1;
  if (state.timerId) {
    clearTimeout(state.timerId);
    state.timerId = null;
  }
  if (state.cardSwapTimerId) {
    clearTimeout(state.cardSwapTimerId);
    state.cardSwapTimerId = null;
  }
  if (state.rafId) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
  if (state.svg) {
    state.svg.interrupt();
  }
  if (state.arcActiveLayer) {
    state.arcActiveLayer.selectAll("*").interrupt();
  }
}

// ============================================================================
// Background Music Controller (Multi-Track + Smooth Fade + Instant Pause)
// ============================================================================
function saveTrackId(trackId) {
  try { localStorage.setItem(BGM_STORAGE_KEY, trackId); } catch (e) {}
}

function getSelectedTrack() {
  return BGM_TRACKS.find(tr => tr.id === state.selectedTrackId) || BGM_TRACKS[0];
}

function ensureBgmAudio(src = "") {
  if (!state.bgmAudio) {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "metadata";
    audio.volume = 0;
    audio.addEventListener("error", () => {
      if (state.isPreviewingBgm) {
        state.isPreviewingBgm = false;
        syncPreviewButtonUI();
      }
      if (state.bgmSrcLoaded) {
        showToast(rt("replayMusicLoadError", "ไม่พบไฟล์เพลงนี้ใน assets/audio/", "Audio file not found in assets/audio/"));
      }
    });
    state.bgmAudio = audio;
  }

  if (src && state.bgmSrcLoaded !== src) {
    stopBgmFade();
    state.bgmAudio.pause();
    state.bgmAudio.src = src;
    state.bgmAudio.load();
    state.bgmSrcLoaded = src;
  }
  return state.bgmAudio;
}

function stopBgmFade() {
  if (state.bgmFadeRafId) {
    cancelAnimationFrame(state.bgmFadeRafId);
    state.bgmFadeRafId = null;
  }
  if (state.bgmFadeTimeoutId) {
    clearTimeout(state.bgmFadeTimeoutId);
    state.bgmFadeTimeoutId = null;
  }
}

function fadeBgmVolume(targetVol, durationMs = 1200, onDone = null) {
  const audio = state.bgmAudio;
  if (!audio) {
    if (typeof onDone === "function") onDone();
    return;
  }
  stopBgmFade();

  const dur = Math.max(80, durationMs);
  const startVol = audio.volume;
  const startTime = performance.now();
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    stopBgmFade();
    audio.volume = Math.max(0, Math.min(1, targetVol));
    if (typeof onDone === "function") onDone();
  };

  const tick = (now) => {
    if (finished) return;
    const t = Math.max(0, Math.min(1, (now - startTime) / dur));
    audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
    if (t < 1) {
      state.bgmFadeRafId = requestAnimationFrame(tick);
    } else {
      finish();
    }
  };

  state.bgmFadeRafId = requestAnimationFrame(tick);
  // กันกรณี rAF หน่วง ทำให้ onDone (เช่น audio.pause()) ยังทำงานได้ทัน
  state.bgmFadeTimeoutId = setTimeout(finish, dur + 80);
}

function startBgmPlayback(resetTime = false, isPreview = false) {
  const track = getSelectedTrack();
  state.musicEnabled = Boolean(track && track.src);
  if (!state.musicEnabled) {
    stopBgmPlayback();
    return;
  }

  state.isPreviewingBgm = isPreview;
  syncPreviewButtonUI();

  const audio = ensureBgmAudio(track.src);
  if (resetTime) {
    try { audio.currentTime = 0; } catch (e) {}
  }

  state.bgmWantPlaying = true;
  const playToken = ++state.bgmPlayToken;
  const targetVol = isPreview ? BGM_PREVIEW_VOLUME : BGM_VOLUME;

  audio.muted = isPreview ? false : state.isMuted;
  audio.volume = 0;
  stopBgmFade();

  const onStarted = () => {
    if (!state.bgmWantPlaying || playToken !== state.bgmPlayToken) {
      audio.pause();
      audio.volume = 0;
      return;
    }
    if (isPreview || !state.isMuted) {
      fadeBgmVolume(targetVol, isPreview ? 500 : 1500);
    }
  };

  const p = audio.play();
  if (p && typeof p.then === "function") {
    p.then(onStarted).catch(() => {
      if (playToken === state.bgmPlayToken && isPreview) {
        state.isPreviewingBgm = false;
        syncPreviewButtonUI();
      }
    });
  } else {
    onStarted();
  }
}

function pauseBgmPlayback(immediate = false) {
  state.bgmWantPlaying = false;
  state.bgmPlayToken += 1;
  state.isPreviewingBgm = false;
  syncPreviewButtonUI();
  stopBgmFade();

  const audio = state.bgmAudio;
  if (!audio) return;

  if (immediate || audio.paused) {
    audio.pause();
    audio.volume = 0;
    return;
  }

  fadeBgmVolume(0, 220, () => {
    if (!state.bgmWantPlaying) {
      audio.pause();
    }
  });
}

function stopBgmPlayback() {
  state.bgmWantPlaying = false;
  state.bgmPlayToken += 1;
  state.isPreviewingBgm = false;
  syncPreviewButtonUI();
  stopBgmFade();

  const audio = state.bgmAudio;
  if (!audio) return;
  audio.pause();
  audio.volume = 0;
  try { audio.currentTime = 0; } catch (e) {}
}

function renderMusicSelectOptions() {
  const selectEl = state.overlayEl?.querySelector("#replayMusicSelect");
  if (!selectEl) return;
  const isEn = getLang() === "en";
  selectEl.innerHTML = BGM_TRACKS.map(tr =>
    `<option value="${escapeHtml(tr.id)}">${escapeHtml(isEn ? tr.labelEn : tr.labelTh)}</option>`
  ).join("");
  selectEl.value = state.selectedTrackId;
  syncPreviewButtonUI();
}

function syncPreviewButtonUI() {
  const btn = state.overlayEl?.querySelector("#replayPreviewTrackBtn");
  if (!btn) return;
  const track = getSelectedTrack();
  const hasTrack = Boolean(track && track.src);
  btn.disabled = !hasTrack;
  btn.setAttribute("aria-pressed", String(state.isPreviewingBgm));
  btn.title = state.isPreviewingBgm
    ? rt("replayStopPreview", "หยุดฟังตัวอย่าง", "Stop preview")
    : rt("replayPlayPreview", "ฟังตัวอย่างเพลง", "Preview track");
  btn.innerHTML = state.isPreviewingBgm
    ? `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`
    : `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.9-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>`;
}

function syncMuteButtonUI() {
  const btn = state.overlayEl?.querySelector("#replayMuteBtn");
  if (!btn) return;
  const showBtn = state.mode !== "setup" && state.musicEnabled;
  btn.classList.toggle("hidden", !showBtn);
  btn.classList.toggle("flex", showBtn);
  btn.setAttribute("aria-pressed", String(state.isMuted));
  btn.innerHTML = state.isMuted
    ? `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

// ============================================================================
// 2D / 3D Perspective View Controller
// ============================================================================
function getShortestAngleDelta(fromDeg, toDeg) {
  const diff = (toDeg - fromDeg) % 360;
  return ((diff + 540) % 360) - 180;
}

function getDriveProjectionParams() {
  if (!state.frameEl) {
    return { perspective: 820, tiltDeg: 56, scale: 1.24, vpYRatio: 0.2 };
  }
  const cs = getComputedStyle(state.frameEl);
  const perspective = parseFloat(cs.getPropertyValue("--replay-perspective")) || 820;
  const tiltDeg = parseFloat(cs.getPropertyValue("--replay-tilt-deg")) || 56;
  const scale = parseFloat(cs.getPropertyValue("--replay-tilt-scale")) || 1.24;
  const vpRaw = cs.getPropertyValue("--replay-vp-y").trim() || "20%";
  const vpYRatio = vpRaw.endsWith("%")
    ? parseFloat(vpRaw) / 100
    : (parseFloat(vpRaw) || state.height * 0.2) / Math.max(1, state.height);
  return { perspective, tiltDeg, scale, vpYRatio };
}

function setWorldRotation(deg, smoothCss = false) {
  state.worldRotDeg = deg;
  if (state.worldSpinEl) {
    state.worldSpinEl.classList.toggle("is-rot-smooth", Boolean(smoothCss));
    state.worldSpinEl.style.transform = `rotateZ(${deg.toFixed(2)}deg)`;
  }
  if (state.compassNeedleEl) {
    state.compassNeedleEl.classList.toggle("is-rot-smooth", Boolean(smoothCss));
    state.compassNeedleEl.style.setProperty("--compass-rot", `${deg.toFixed(2)}deg`);
  }
}

function syncWorldHeadingFromState(smoothCss = true) {
  const useDriveHeading =
    state.viewMode === "drive" &&
    (state.mode === "playing" || state.mode === "paused");

  if (!useDriveHeading) {
    const nearestZero = state.worldRotDeg + getShortestAngleDelta(state.worldRotDeg, 0);
    state.targetWorldRotDeg = nearestZero;
    state.driveLeanDeg = 0;
    setWorldRotation(nearestZero, smoothCss);
    return;
  }

  const desiredRot = -90 - (state.lastHeadingDeg || 0);
  const nextRot = state.worldRotDeg + getShortestAngleDelta(state.worldRotDeg, desiredRot);
  state.targetWorldRotDeg = nextRot;
  state.driveLeanDeg = 0;
  setWorldRotation(nextRot, smoothCss);
}

function updateAnchorForMode() {
  if (!state.width || !state.height) return;
  const topSafe = Math.min(82, Math.max(66, state.height * 0.1));
  const bottomReserve = Math.min(235, Math.max(185, state.height * 0.29));
  const usableH = state.height - topSafe - bottomReserve;
  const baseY = topSafe + usableH * 0.5;
  state.baseAnchorY = baseY;

  const isDriveActive = state.viewMode === "drive" && state.mode !== "finale";
  state.anchorX = state.width * 0.5;
  state.anchorY = isDriveActive ? (topSafe + usableH * 0.68) : baseY;

  if (state.stageEl) {
    state.stageEl.style.setProperty("--replay-origin-x", `${state.anchorX}px`);
    state.stageEl.style.setProperty("--replay-origin-y", `${state.anchorY}px`);
  }
  if (state.labelBillboardEl) {
    state.labelBillboardEl.style.left = `${state.anchorX}px`;
    state.labelBillboardEl.style.top = `${state.anchorY}px`;
  }
}

function syncTiltModeUI() {
  const isTilted = state.viewMode === "tilt" || state.viewMode === "drive";
  const isDrive = state.viewMode === "drive";

  if (state.frameEl) {
    state.frameEl.classList.toggle("is-3d", isTilted);
    state.frameEl.classList.toggle("is-drive", isDrive);
    state.frameEl.classList.toggle("is-finale", state.mode === "finale");
  }

  if (state.compassEl) {
    const showCompass = isDrive && (state.mode === "playing" || state.mode === "paused");
    state.compassEl.classList.toggle("hidden", !showCompass);
  }

  if (state.tiltBtnEl) {
    state.tiltBtnEl.classList.toggle("is-active", isTilted);
    state.tiltBtnEl.classList.toggle("is-drive", isDrive);
    state.tiltBtnEl.setAttribute("aria-pressed", String(isTilted));
    state.tiltBtnEl.innerHTML = isDrive
      ? ICON_DRIVE
      : (isTilted ? ICON_TILT : ICON_FLAT);

    const tooltip = state.viewMode === "flat"
      ? rt("replaySwitchToTilt", "สลับเป็นมุมมองเอียง", "Switch to tilted view")
      : (state.viewMode === "tilt"
        ? rt("replaySwitchToDrive", "สลับเป็นมุมมองขับรถ (GPS)", "Switch to drive view (GPS)")
        : rt("replaySwitchToFlat", "สลับเป็นมุมมองแบน", "Switch to flat view"));
    state.tiltBtnEl.title = tooltip;
    state.tiltBtnEl.setAttribute("aria-label", tooltip);
  }

  updateAnchorForMode();
  syncWorldHeadingFromState(true);
  if (state.mapLayer && state.currentView) {
    applyCameraTransform(state.currentView);
  }
  syncDriveCarVisibility();
}

function setBillboardLabel(text = "", idleMode = "wiggle") {
  const el = state.labelBillboardEl;
  if (!el) return;
  if (!text) {
    el.classList.add("hidden");
    el.textContent = "";
    el.classList.remove("is-orbit");
    return;
  }
  el.textContent = text;
  el.classList.toggle("is-orbit", idleMode === "orbit");
  el.classList.remove("hidden");
}

// ============================================================================
// Overlay DOM Injection
// ============================================================================
function ensureOverlayDom() {
  if (state.overlayEl) return;

  const el = document.createElement("div");
  el.id = "travelReplayOverlay";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Travel Replay");
  el.className = "replay-overlay hidden";

  el.innerHTML = `
    <div id="replayFrame" class="replay-frame">
      <!-- Map Stage (Edge-to-edge background canvas + Shared 3D World Plane) -->
      <div id="replayStage" class="absolute inset-0 z-[1] overflow-hidden select-none touch-none">
        <div id="replayWorld3D" class="replay-world-3d">
          <div id="replayWorldSpin" class="replay-world-spin">
            <svg id="replayMapSvg" class="w-full h-full block"></svg>
            <div id="replayCar3DLayer" class="replay-car-3d-layer" aria-hidden="true"></div>
          </div>
        </div>
      </div>

      <!-- Subtle Top / Bottom Vignettes for Contrast -->
      <div class="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--bg-page)]/85 via-[var(--bg-page)]/35 to-transparent z-[2]"></div>
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[var(--bg-page)]/92 via-[var(--bg-page)]/50 to-transparent z-[2]"></div>

      <!-- 3D Horizon Fog, Rear 3/4 Drive Car & Upright Billboard Label -->
      <div class="replay-horizon-fog pointer-events-none absolute inset-x-0 top-0 h-48 z-[2]"></div>
      <div id="replayDriveCarLayer" class="pointer-events-none absolute inset-0 z-[3]" aria-hidden="true"></div>
      <div id="replayBillboardLayer" class="pointer-events-none absolute inset-0 z-[4]">
        <div id="replayLabelBillboard" class="replay-label-billboard hidden"></div>
      </div>

      <!-- Mini North Compass (Drive Mode Only) -->
      <div id="replayCompass" class="replay-compass replay-glass hidden pointer-events-none" aria-label="Compass North">
        <div id="replayCompassNeedle" class="replay-compass-needle">
          <svg class="w-8 h-8 block" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <!-- ปลายทิศเหนือ (สีแดง 2 เฉดให้ดูมีมิติ) -->
            <path d="M12 1.5 L12 12 H7.5 Z" fill="#ef4444" />
            <path d="M12 1.5 L16.5 12 H12 Z" fill="#dc2626" />
            <!-- ปลายทิศใต้ (ปรับสีตามธีมอัตโนมัติ) -->
            <path d="M12 22.5 L7.5 12 H12 Z" fill="currentColor" opacity="0.58" />
            <path d="M12 22.5 L12 12 H16.5 Z" fill="currentColor" opacity="0.36" />
            <!-- หมุดกลางเข็ม -->
            <circle cx="12" cy="12" r="1.7" fill="var(--bg-surface)" />
          </svg>
        </div>
      </div>

      <!-- Top Floating Bar -->
      <div class="relative z-10 px-4 replay-safe-top flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <button id="replayTopDateBtn" type="button"
            class="replay-glass hidden items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer truncate max-w-[190px]">
            <span class="w-1.5 h-1.5 rounded-full bg-accent shrink-0"></span>
            <span id="replayTopDateLabel" class="font-num truncate"></span>
            <span class="text-[10px] text-[var(--text-muted)] shrink-0">✎</span>
          </button>
          <span id="replayTopBrand" class="text-[11px] font-bold tracking-[0.16em] uppercase text-[var(--text-secondary)]">
            GY • Replay
          </span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button id="replayMuteBtn" type="button" aria-label="Toggle Music"
            class="replay-glass hidden w-8 h-8 rounded-full items-center justify-center text-[var(--text-primary)] hover:text-accent cursor-pointer">
          </button>
          <button id="replayTiltBtn" type="button" aria-label="Toggle tilted view" aria-pressed="false"
            class="replay-glass replay-tilt-btn w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0">
          </button>
          <button id="replaySpeedBtn" type="button"
            class="replay-glass hidden h-8 px-2.5 rounded-full text-[11px] font-num font-bold text-[var(--text-primary)] hover:text-accent cursor-pointer">
            1x
          </button>
          <button id="replayCloseBtn" type="button" aria-label="Close Replay"
            class="replay-glass w-8 h-8 rounded-full flex items-center justify-center text-sm text-[var(--text-primary)] hover:text-accent cursor-pointer">
            ✕
          </button>
        </div>
      </div>

      <!-- Center Setup Panel (Date Range Picker Before Playback) -->
      <div id="replaySetupWrap" class="relative z-20 flex-1 flex items-center justify-center px-5">
        <div class="replay-glass w-full rounded-3xl p-5 space-y-4">
          <div class="text-center space-y-1">
            <p class="text-[10px] font-bold tracking-[0.22em] uppercase text-accent">
              ${escapeHtml(rt("replayEyebrow", "TRAVEL REPLAY", "TRAVEL REPLAY"))}
            </p>
            <h2 id="replaySetupTitle" class="text-lg font-bold tracking-tight text-[var(--text-primary)]"></h2>
            <p id="replaySetupSub" class="text-xs text-[var(--text-muted)]"></p>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label id="replayStartLabel" for="replayStartDate"
                class="block text-xs font-semibold text-[var(--text-secondary)] mb-1"></label>
              <input id="replayStartDate" type="date"
                class="replay-field w-full h-10 px-2.5 rounded-xl bg-white dark:bg-[#231926] border border-[var(--border)] text-[var(--text-primary)] text-xs font-num [color-scheme:light] dark:[color-scheme:dark] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]" />
            </div>
            <div>
              <label id="replayEndLabel" for="replayEndDate"
                class="block text-xs font-semibold text-[var(--text-secondary)] mb-1"></label>
              <input id="replayEndDate" type="date"
                class="replay-field w-full h-10 px-2.5 rounded-xl bg-white dark:bg-[#231926] border border-[var(--border)] text-[var(--text-primary)] text-xs font-num [color-scheme:light] dark:[color-scheme:dark] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]" />
            </div>
          </div>

          <div id="replayPresets" class="flex flex-wrap justify-center gap-1.5"></div>

          <div class="text-center py-2 px-3 rounded-xl bg-accentSoft/70 border border-[var(--accent)]/15">
            <p id="replayMatchSummary" class="text-xs font-semibold text-accent"></p>
            <p id="replayValidationMsg" class="hidden text-[11px] font-medium text-rose-500 mt-0.5"></p>
          </div>

          <div>
            <label id="replayMusicSelectLabel" for="replayMusicSelect"
              class="block text-xs font-semibold text-[var(--text-secondary)] mb-1"></label>
            <div class="flex items-center gap-2">
              <select id="replayMusicSelect"
                class="replay-field flex-1 min-w-0 h-10 px-3 rounded-xl bg-white dark:bg-[#231926] border border-[var(--border)] text-[var(--text-primary)] text-xs sm:text-sm [color-scheme:light] dark:[color-scheme:dark] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]">
              </select>
              <button id="replayPreviewTrackBtn" type="button" aria-label="Preview track"
                class="replay-field w-10 h-10 rounded-xl border border-[var(--border)] bg-white dark:bg-[#231926] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-accent disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center shrink-0 transition cursor-pointer">
              </button>
            </div>
          </div>

          <button id="replayStartBtn" type="button"
            class="btn-lift w-full h-11 rounded-full bg-accent text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-45 disabled:pointer-events-none cursor-pointer">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.9-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
            </svg>
            <span id="replayStartBtnText"></span>
          </button>
        </div>
      </div>

      <!-- Bottom Playback Area (Memory Card + Controls) -->
      <div class="relative z-10 mt-auto px-4 replay-safe-bottom space-y-3 pointer-events-none">
        <div id="replayCardSlot" class="pointer-events-auto"></div>

        <div id="replayControlBar" class="hidden pointer-events-auto replay-glass rounded-full px-3 py-2 flex items-center gap-3">
          <button id="replayPlayPauseBtn" type="button" aria-label="Play / Pause"
            class="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center shrink-0 hover:opacity-90 active:scale-95 transition cursor-pointer">
          </button>
          <input id="replayScrubber" type="range" min="0" max="0" value="0" aria-label="Trip timeline scrubber"
            class="replay-scrubber flex-1 min-w-0" />
          <span id="replayCounter" class="text-[11px] font-num font-semibold text-[var(--text-secondary)] shrink-0 min-w-[44px] text-right">
            0 / 0
          </span>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(el);

  state.overlayEl = el;
  state.frameEl = el.querySelector("#replayFrame");
  state.stageEl = el.querySelector("#replayStage");
  state.setupPanelEl = el.querySelector("#replaySetupWrap");
  state.cardSlotEl = el.querySelector("#replayCardSlot");
  state.controlBarEl = el.querySelector("#replayControlBar");
  state.topDateBtnEl = el.querySelector("#replayTopDateBtn");
  state.speedBtnEl = el.querySelector("#replaySpeedBtn");
  state.tiltBtnEl = el.querySelector("#replayTiltBtn");
  state.labelBillboardEl = el.querySelector("#replayLabelBillboard");
  state.world3dEl = el.querySelector("#replayWorld3D");
  state.car3dLayerEl = el.querySelector("#replayCar3DLayer");
  state.worldSpinEl = el.querySelector("#replayWorldSpin");
  state.driveCarLayerEl = el.querySelector("#replayDriveCarLayer");
  state.compassEl = el.querySelector("#replayCompass");
  state.compassNeedleEl = el.querySelector("#replayCompassNeedle");
  state.playPauseBtnEl = el.querySelector("#replayPlayPauseBtn");
  state.scrubberEl = el.querySelector("#replayScrubber");
  state.counterEl = el.querySelector("#replayCounter");

  // Bind UI controls
  el.querySelector("#replayCloseBtn").onclick = closeTravelReplay;

  // Click black backdrop on PC:
  // - Setup mode: close
  // - Playing/Paused mode: toggle Play/Pause (avoid accidental exit!)
  el.onclick = (e) => {
    if (e.target !== el) return;
    if (state.mode === "setup") {
      closeTravelReplay();
    } else if (state.mode === "playing" || state.mode === "paused") {
      togglePlayPause();
    }
  };

  state.topDateBtnEl.onclick = () => showSetupPanel();

  state.speedBtnEl.onclick = () => {
    state.speedIdx = (state.speedIdx + 1) % SPEED_OPTIONS.length;
    state.speedBtnEl.textContent = `${getSpeed()}x`;
  };

  state.tiltBtnEl.onclick = () => {
    const nextIdx = (VIEW_MODES.indexOf(state.viewMode) + 1) % VIEW_MODES.length;
    state.viewMode = VIEW_MODES[nextIdx];
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, state.viewMode);
    } catch (e) {}
    syncTiltModeUI();
  };
  syncTiltModeUI();

  el.querySelector("#replayMuteBtn").onclick = () => {
    state.isMuted = !state.isMuted;
    if (state.bgmAudio) {
      state.bgmAudio.muted = state.isMuted;
      if (!state.isMuted && (state.mode === "playing" || state.mode === "finale")) {
        fadeBgmVolume(BGM_VOLUME, 400);
      }
    }
    syncMuteButtonUI();
  };

  el.querySelector("#replayMusicSelect").addEventListener("change", (e) => {
    const nextId = e.target.value;
    state.selectedTrackId = nextId;
    saveTrackId(nextId);
    const track = getSelectedTrack();
    state.musicEnabled = Boolean(track && track.src);
    syncMuteButtonUI();

    if (!state.musicEnabled) {
      stopBgmPlayback();
    } else if (state.isPreviewingBgm) {
      startBgmPlayback(true, true);
    } else {
      syncPreviewButtonUI();
    }
  });

  el.querySelector("#replayPreviewTrackBtn").onclick = () => {
    if (state.isPreviewingBgm) {
      stopBgmPlayback();
    } else {
      startBgmPlayback(true, true);
    }
  };

  state.playPauseBtnEl.onclick = togglePlayPause;

  el.querySelector("#replayStartDate").addEventListener("change", (e) => {
    state.startDate = e.target.value;
    updateSetupPreview();
  });

  el.querySelector("#replayEndDate").addEventListener("change", (e) => {
    state.endDate = e.target.value;
    updateSetupPreview();
  });

  el.querySelector("#replayStartBtn").onclick = startReplayPlayback;

  state.scrubberEl.addEventListener("input", (e) => {
    const idx = parseInt(e.target.value, 10);
    if (Number.isNaN(idx) || !state.filteredTrips.length) return;
    jumpToStep(idx, true);
  });

  if (!state.escBound) {
    state.escBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !state.isOpen) return;
      const lb = document.getElementById("globalImageLightbox");
      if (lb && !lb.classList.contains("hidden")) return;
      closeTravelReplay();
    });
  }

  if (!state.resizeBound) {
    state.resizeBound = true;
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      if (!state.isOpen) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!state.isOpen || !state.geoData) return;
        buildMapGeometry();
        if (state.mode === "setup") {
          setCameraInstant(state.overviewView);
        } else if (state.mode === "finale") {
          drawSnapshotUpTo(state.filteredTrips.length - 1);
          setCameraInstant(state.overviewView);
        } else if (state.currentIndex >= 0) {
          const counts = computeProvCountsUpTo(state.currentIndex);
          const prov = getTripProv(state.filteredTrips[state.currentIndex]);
          state.lastHeadingDeg = getHeadingForTripIndex(state.currentIndex);
          drawSnapshotUpTo(state.currentIndex);
          setCameraInstant(getProvinceCameraView(prov, prov ? counts[prov] : 1));
        }
      }, 160);
    });
  }
}

// ============================================================================
// Setup Panel & Localized Text
// ============================================================================
function syncStaticCopy() {
  const el = state.overlayEl;
  if (!el) return;
  el.querySelector("#replaySetupTitle").textContent = rt("replayTitle", "เลือกช่วงความทรงจำ", "Choose Your Journey");
  el.querySelector("#replaySetupSub").textContent = rt(
    "replaySubtitle",
    "แผนที่ประเทศไทย • กล้องจะค่อยๆ ซูมตามเส้นทาง",
    "Thailand map • Smooth follow camera along the route"
  );
  el.querySelector("#replayStartLabel").textContent = rt("replayStartDate", "ตั้งแต่วันที่", "From");
  el.querySelector("#replayEndLabel").textContent = rt("replayEndDate", "ถึงวันที่", "To");
  el.querySelector("#replayStartBtnText").textContent = rt("replayStartBtn", "เริ่มเล่นความทรงจำ", "Play Replay");
  state.speedBtnEl.textContent = `${getSpeed()}x`;

  const musicLabel = el.querySelector("#replayMusicSelectLabel");
  if (musicLabel) {
    musicLabel.textContent = rt("replayMusicSelectLabel", "เพลงประกอบ", "Background music");
  }
  renderMusicSelectOptions();
}

function renderPresetChips() {
  const container = state.overlayEl.querySelector("#replayPresets");
  const todayIso = getTodayLocalISO();
  const currentYear = new Date().getFullYear();
  const earliestDate = state.thaiTripsAll[0]?.date || todayIso;

  const yearSet = [...new Set(state.thaiTripsAll.map(tr => String(tr.date || "").slice(0, 4)).filter(y => /^\d{4}$/.test(y)))];
  const presets = [
    { label: rt("replayPresetAll", "ทั้งหมด", "All Time"), start: earliestDate, end: todayIso },
    { label: rt("replayPresetThisYear", "ปีนี้", "This Year"), start: `${currentYear}-01-01`, end: todayIso }
  ];

  const lastYearStr = String(currentYear - 1);
  if (yearSet.includes(lastYearStr)) {
    presets.push({
      label: rt("replayPresetLastYear", "ปีที่แล้ว", "Last Year"),
      start: `${lastYearStr}-01-01`,
      end: `${lastYearStr}-12-31`
    });
  }

  // Add up to 2 extra notable years with trips (newest first, excluding current & last year)
  yearSet
    .filter(y => y !== String(currentYear) && y !== lastYearStr)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 2)
    .forEach(y => {
      presets.push({ label: y, start: `${y}-01-01`, end: `${y}-12-31` });
    });

  container.innerHTML = presets.map(p => {
    const active = state.startDate === p.start && state.endDate === p.end;
    const cls = active
      ? "bg-accent text-white border-accent"
      : "bg-surface/70 text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent)] hover:text-accent";
    return `<button type="button" data-pstart="${p.start}" data-pend="${p.end}"
      class="px-3 py-1 rounded-full border text-[11px] font-semibold transition cursor-pointer ${cls}">
      ${escapeHtml(p.label)}
    </button>`;
  }).join("");

  container.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      state.startDate = btn.dataset.pstart;
      state.endDate = btn.dataset.pend;
      state.overlayEl.querySelector("#replayStartDate").value = state.startDate;
      state.overlayEl.querySelector("#replayEndDate").value = state.endDate;
      updateSetupPreview();
    };
  });
}

function getTripsInRange(startIso, endIso) {
  return state.thaiTripsAll.filter(tr => {
    if (!tr.date) return false;
    if (startIso && tr.date < startIso) return false;
    if (endIso && tr.date > endIso) return false;
    return true;
  });
}

function getTripProv(tr) {
  return state.normalizeProvince(tr?.province || "");
}

function updateSetupPreview() {
  renderPresetChips();
  const summaryEl = state.overlayEl.querySelector("#replayMatchSummary");
  const errEl = state.overlayEl.querySelector("#replayValidationMsg");
  const startBtn = state.overlayEl.querySelector("#replayStartBtn");

  if (!state.startDate || !state.endDate || state.startDate > state.endDate) {
    summaryEl.textContent = rt("replayInvalidRange", "กรุณาเลือกช่วงวันที่ให้ถูกต้อง", "Please select a valid date range");
    errEl.classList.add("hidden");
    startBtn.disabled = true;
    return;
  }

  const matched = getTripsInRange(state.startDate, state.endDate);
  const uniqueProvs = new Set(matched.map(getTripProv).filter(Boolean));

  if (matched.length === 0) {
    summaryEl.textContent = rt("replayEmptyRange", "ไม่พบทริปในช่วงวันที่เลือก", "No trips found in this date range");
    errEl.textContent = rt("replayEmptyHint", "ลองขยายช่วงเวลาหรือเลือก 'ทั้งหมด'", "Try expanding the range or selecting 'All Time'");
    errEl.classList.remove("hidden");
    startBtn.disabled = true;
    return;
  }

  errEl.classList.add("hidden");
  startBtn.disabled = false;
  summaryEl.textContent = getLang() === "en"
    ? `${matched.length} trips • ${uniqueProvs.size} provinces`
    : `พบ ${matched.length} ทริป • ${uniqueProvs.size} จังหวัด`;
}

function showSetupPanel() {
  cancelPlaybackTimers();
  stopBgmPlayback();
  syncMuteButtonUI();
  state.mode = "setup";
  syncTiltModeUI();
  state.currentIndex = -1;

  state.setupPanelEl.classList.remove("hidden");
  state.cardSlotEl.innerHTML = "";
  state.controlBarEl.classList.add("hidden");
  state.topDateBtnEl.classList.add("hidden");
  state.topDateBtnEl.classList.remove("inline-flex");
  state.speedBtnEl.classList.add("hidden");
  state.overlayEl.querySelector("#replayTopBrand").classList.remove("hidden");

  syncStaticCopy();
  state.overlayEl.querySelector("#replayStartDate").value = state.startDate;
  state.overlayEl.querySelector("#replayEndDate").value = state.endDate;
  updateSetupPreview();

  clearMapVisuals();
  if (state.geoData) {
    setCameraInstant(state.overviewView);
  }
}

// ============================================================================
// D3 Map Building & Follow Camera Math
// ============================================================================
function buildMapGeometry() {
  const width = state.stageEl.clientWidth || 430;
  const height = state.stageEl.clientHeight || 820;

  state.width = width;
  state.height = height;

  const topSafe = Math.min(82, Math.max(66, height * 0.1));
  const bottomReserve = Math.min(235, Math.max(185, height * 0.29));
  const padX = Math.max(24, Math.min(40, width * 0.08));

  updateAnchorForMode();

  state.projection = d3.geoMercator().fitExtent(
    [[padX, topSafe], [width - padX, height - bottomReserve]],
    state.geoData
  );
  state.pathGen = d3.geoPath().projection(state.projection);

  state.provFeatures.clear();
  state.provCentroids.clear();
  state.provBounds.clear();

  for (const f of state.geoData.features) {
    const key = matchThaiProvinceName(f.properties);
    if (!key) continue;
    state.provFeatures.set(key, f);
    const c = state.pathGen.centroid(f);
    if (Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
      state.provCentroids.set(key, c);
    }
    const b = state.pathGen.bounds(f);
    if (b && Number.isFinite(b[0][0])) {
      state.provBounds.set(key, b);
    }
  }

  state.overviewView = [width * 0.5, state.baseAnchorY, width];

  const svg = d3.select("#replayMapSvg");
  svg.selectAll("*").remove();
  svg.attr("viewBox", `0 0 ${width} ${height}`);

  const mapLayer = svg.append("g").attr("class", "replay-map-layer");
  state.svg = svg;
  state.mapLayer = mapLayer;
  state.provLayer = mapLayer.append("g").attr("class", "replay-provs");
  state.arcTrailLayer = mapLayer.append("g").attr("class", "replay-arcs-trail");
  state.arcActiveLayer = mapLayer.append("g").attr("class", "replay-arcs-active");
  state.pinVisitedLayer = mapLayer.append("g").attr("class", "replay-pins-visited");
  state.pinActiveLayer = mapLayer.append("g").attr("class", "replay-pins-active");
  state.labelLayer = mapLayer.append("g").attr("class", "replay-labels");

  state.provLayer.selectAll("path")
    .data(state.geoData.features)
    .enter()
    .append("path")
    .attr("class", "replay-prov")
    .attr("d", state.pathGen)
    .attr("data-prov", d => matchThaiProvinceName(d.properties));

  setCameraInstant(state.overviewView);
}

function getScaleFromView(view) {
  return state.width / Math.max(1, view[2]);
}

function applyCameraTransform(view) {
  if (!state.mapLayer) return;
  state.currentView = view;
  const k = getScaleFromView(view);
  const tx = state.anchorX - view[0] * k;
  const ty = state.anchorY - view[1] * k;
  state.mapLayer.attr("transform", `translate(${tx},${ty}) scale(${k})`);

  // Inverse scale markers & labels so pins remain crisp luxury dots when zoomed in
  const inv = 1 / k;
  state.mapLayer.selectAll(".replay-inv-scale").each(function () {
    const x = this.getAttribute("data-x");
    const y = this.getAttribute("data-y");
    this.setAttribute("transform", `translate(${x},${y}) scale(${inv})`);
  });

  syncCar3DTransform();
  syncDriveCarTransform();
}

function setCameraInstant(view) {
  applyCameraTransform(view);
}

function getProvinceCameraView(provKey, visitCount = 1) {
  const c = state.provCentroids.get(provKey);
  const b = state.provBounds.get(provKey);
  if (!c || !b) return [...state.overviewView];

  const availableH = Math.max(220, state.height - 270);
  const bw = Math.max(10, b[1][0] - b[0][0]);
  const bh = Math.max(10, b[1][1] - b[0][1]);

  // ซูมตั้งต้นสำหรับครั้งที่ 1 (บาลานซ์ให้เห็นจังหวัดข้างเคียง)
  const rawK = Math.min(state.width / (bw * 3.1), availableH / (bh * 3.1));
  const baseK = Math.max(1.85, Math.min(3.35, rawK));

  // ยิ่งไปซ้ำยิ่งซูมใกล้ขึ้นครั้งละ 26% (จำกัดเพดานที่ 7.5x เพื่อไม่ให้หลุดขอบจังหวัด)
  const extraVisits = Math.max(0, (visitCount || 1) - 1);
  const zoomBoost = Math.pow(1.26, Math.min(extraVisits, 5));
  const targetK = Math.min(7.5, baseK * zoomBoost);

  return [c[0], c[1], state.width / targetK];
}

function getArcControlPoint(p0, p1) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dist = Math.hypot(dx, dy);
  const mx = (p0[0] + p1[0]) * 0.5;
  const my = (p0[1] + p1[1]) * 0.5;
  if (dist < 0.5) return [mx, my];
  const nx = -dy / dist;
  const ny = dx / dist;
  const curve = Math.min(46, dist * 0.22);
  return [mx + nx * curve, my + ny * curve];
}

function buildArcPathD(p0, p1) {
  if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 0.5) return "";
  const c = getArcControlPoint(p0, p1);
  return `M${p0[0].toFixed(2)},${p0[1].toFixed(2)} Q${c[0].toFixed(2)},${c[1].toFixed(2)} ${p1[0].toFixed(2)},${p1[1].toFixed(2)}`;
}

function getAngleDeg(p0, p1) {
  if (!p0 || !p1) return 0;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  if (Math.hypot(dx, dy) < 0.1) return 0;
  return Math.atan2(dy, dx) * (180 / Math.PI);
}

function getHeadingForTripIndex(targetIdx) {
  const trips = state.filteredTrips;
  if (!trips.length || targetIdx < 0) return 0;
  const currProv = getTripProv(trips[targetIdx]);
  const pCurr = state.provCentroids.get(currProv);
  if (!pCurr) return 0;

  // กรณีมีจังหวัดก่อนหน้า -> หันตามมุมขาเข้าของเส้นโค้ง (P1 - C)
  for (let i = targetIdx - 1; i >= 0; i--) {
    const prevProv = getTripProv(trips[i]);
    if (prevProv && prevProv !== currProv) {
      const pPrev = state.provCentroids.get(prevProv);
      if (pPrev) {
        const ctrl = getArcControlPoint(pPrev, pCurr);
        return getAngleDeg(ctrl, pCurr);
      }
    }
  }

  // กรณีเป็นจังหวัดแรกสุด -> หันไปรอตามทิศที่จะขับออกไป (C - P0)
  for (let i = targetIdx + 1; i < trips.length; i++) {
    const nextProv = getTripProv(trips[i]);
    if (nextProv && nextProv !== currProv) {
      const pNext = state.provCentroids.get(nextProv);
      if (pNext) {
        const ctrl = getArcControlPoint(pCurr, pNext);
        return getAngleDeg(pCurr, ctrl);
      }
    }
  }

  return 0;
}

function getIdleModeForIndex(idx) {
  const trips = state.filteredTrips;
  if (!trips.length || idx <= 0) return "wiggle";
  const currProv = getTripProv(trips[idx]);
  const prevProv = getTripProv(trips[idx - 1]);
  return (currProv && prevProv && currProv === prevProv) ? "orbit" : "wiggle";
}

// ============================================================================
// Yaris Ativ — HTML preserve-3d Z-Stack Car (12 Slices: Ground -> Shark-Fin)
// ============================================================================
function wrapCarSlice(zIdx, innerSvg) {
  return `<div class="replay-car-slice" style="--z-idx:${zIdx}">
    <svg viewBox="-28 -16 64 32" width="64" height="32" class="block overflow-visible" aria-hidden="true">${innerSvg}</svg>
  </div>`;
}

function createYarisAtiv3DMarkup(withBeam = false, idleMode = "") {
  const idleCls = idleMode === "orbit"
    ? "replay-car-orbit"
    : (idleMode === "wiggle" ? "replay-car-wiggle" : "");

  const beam = withBeam
    ? `<path d="M13,-4.2 L30,-11 L30,11 L13,4.2 Z" fill="#fef08a" opacity="0.22" />`
    : (idleMode
      ? `<path class="replay-car-beam" d="M13,-4.2 L26,-9.5 L26,9.5 L13,4.2 Z" fill="#fef08a" />`
      : "");

  const exhaust = idleMode
    ? `<g transform="translate(-15.5, 3.2)">
         <circle class="replay-car-exhaust" cx="0" cy="0" r="2.1" />
         <circle class="replay-car-exhaust is-delay" cx="0" cy="0" r="2.1" />
       </g>`
    : "";

  const headlightCls = idleMode ? `class="replay-car-headlights"` : "";

  // โครงตัวถัง Yaris Ativ (หัวรถชี้ +X = 0 องศา)
  const bodyD = "M-12.6,-6.2 L8.6,-6.2 C12.4,-6.2 14.2,-3.7 14.2,0 C14.2,3.7 12.4,6.2 8.6,6.2 L-12.6,6.2 C-13.9,6.2 -14.4,4.8 -14.4,0 C-14.4,-4.8 -13.9,-6.2 -12.6,-6.2 Z";
  const bodyInsetD = "M-12.1,-5.95 L8.3,-5.95 C11.9,-5.95 13.7,-3.55 13.7,0 C13.7,3.55 11.9,5.95 8.3,5.95 L-12.1,5.95 C-13.35,5.95 -13.85,4.6 -13.85,0 C-13.85,-4.6 -13.35,-5.95 -12.1,-5.95 Z";

  const tires = `
    <rect x="5.4" y="-6.9" width="5.0" height="1.8" rx="0.7" fill="#111315" />
    <rect x="5.4" y="5.1" width="5.0" height="1.8" rx="0.7" fill="#111315" />
    <rect x="-10.2" y="-6.9" width="5.0" height="1.8" rx="0.7" fill="#111315" />
    <rect x="-10.2" y="5.1" width="5.0" height="1.8" rx="0.7" fill="#111315" />
  `;

  const lights = `
    <path ${headlightCls} d="M12.1,-4.7 Q13.3,-3.8 13.6,-2.1 M12.1,4.7 Q13.3,3.8 13.6,2.1"
      fill="none" stroke="#fef9c3" stroke-width="1.35" stroke-linecap="round" />
    <path d="M-13.4,-4.4 L-13.4,-1.8 M-13.4,1.8 L-13.4,4.4"
      stroke="#fb7185" stroke-width="1.3" stroke-linecap="round" />
  `;

  const slices = [
    // Layer 0: เงาพื้น + ลำแสงไฟหน้า + ควันท่อไอเสีย (วางติดถนน)
    wrapCarSlice(0, `
      ${exhaust}
      ${beam}
      <ellipse cx="-0.4" cy="1.8" rx="16.2" ry="8.8" fill="var(--car-shadow-soft)" />
      <ellipse cx="-0.2" cy="1.2" rx="14.2" ry="6.9" fill="var(--car-shadow-core)" stroke="var(--car-ground-rim)" stroke-width="0.9" />
    `),
    // Layer 1: ล้อ + แชสซีใต้ท้องรถ
    wrapCarSlice(1, `${tires}<path d="${bodyInsetD}" fill="var(--car-undercarriage)" />`),
    // Layer 2: ขอบล้อบน + สเกิร์ตล่าง
    wrapCarSlice(2, `${tires}<path d="${bodyD}" fill="var(--car-skirt)" />`),
    // Layer 3: ตัวถังช่วงล่าง
    wrapCarSlice(3, `<path d="${bodyD}" fill="var(--car-body-dark)" />`),
    // Layer 4: ตัวถังช่วงกลาง + ไฟหน้า/ไฟท้ายชั้นล่าง
    wrapCarSlice(4, `<path d="${bodyD}" fill="var(--car-body)" />${lights}`),
    // Layer 5: ไหล่ตัวถัง + กระจกมองข้าง + สันฝากระโปรง + ไฟชั้นบน
    wrapCarSlice(5, `
      <rect x="2.2" y="-8.3" width="2.8" height="2" rx="0.9" fill="var(--car-mirror)" stroke="rgba(255,255,255,0.38)" stroke-width="0.35" />
      <rect x="2.2" y="6.3" width="2.8" height="2" rx="0.9" fill="var(--car-mirror)" stroke="rgba(255,255,255,0.38)" stroke-width="0.35" />
      <path d="${bodyInsetD}" fill="var(--car-body)" />
      <path d="M8.6,-3.3 L12.5,-2.3 M8.6,3.3 L12.5,2.3" stroke="rgba(255,255,255,0.28)" stroke-width="0.65" stroke-linecap="round" />
      ${lights}
    `),
    // Layer 6: ฐานห้องโดยสาร/กระจก (กว้างสุด)
    wrapCarSlice(6, `<path d="M6.5,-4.7 C7.9,-3.1 7.9,3.1 6.5,4.7 L-9.8,4.5 C-11.2,3 -11.2,-3 -9.8,-4.5 Z" fill="var(--car-cabin)" />`),
    // Layer 7: กระจกลาดชั้นกลาง
    wrapCarSlice(7, `<path d="M4.9,-4.3 C6.1,-2.9 6.1,2.9 4.9,4.3 L-8.1,4.15 C-9.2,2.8 -9.2,-2.8 -8.1,-4.15 Z" fill="var(--car-cabin-mid)" />`),
    // Layer 8: กระจกลาดชั้นบน
    wrapCarSlice(8, `<path d="M3.4,-3.95 C4.4,-2.7 4.4,2.7 3.4,3.95 L-6.7,3.85 C-7.6,2.6 -7.6,-2.6 -6.7,-3.85 Z" fill="var(--car-cabin-top)" />`),
    // Layer 9: ฐานหลังคา
    wrapCarSlice(9, `<rect x="-6.0" y="-3.9" width="8.6" height="7.8" rx="1.8" fill="var(--car-roof)" />`),
    // Layer 10: หลังคาด้านบน + แสงสะท้อน
    wrapCarSlice(10, `
      <rect x="-5.4" y="-3.5" width="7.4" height="7.0" rx="1.6" fill="var(--car-roof-top)" />
      <rect x="-4.4" y="-2.7" width="5.2" height="1.35" rx="0.65" fill="rgba(255,255,255,0.34)" />
    `),
    // Layer 11: เสาอากาศครีบฉลามด้านท้ายหลังคา
    wrapCarSlice(11, `<path d="M-4.7,0 L-2.6,-0.75 L-2.6,0.75 Z" fill="var(--car-roof-top)" />`)
  ];

  return `<div class="replay-car-3d-inner ${idleCls}">${slices.join("")}</div>`;
}

function ensureCar3DElement() {
  if (!state.car3dLayerEl) return null;
  if (!state.car3dEl) {
    const car = document.createElement("div");
    car.className = "replay-car-3d hidden";
    state.car3dLayerEl.appendChild(car);
    state.car3dEl = car;
  }
  return state.car3dEl;
}

function syncCar3DTransform() {
  if (!state.car3dEl || !state.car3dVisible) return;
  const k = getScaleFromView(state.currentView);
  const tx = state.anchorX - state.currentView[0] * k;
  const ty = state.anchorY - state.currentView[1] * k;
  const sx = state.car3dMapX * k + tx;
  const sy = state.car3dMapY * k + ty;
  const car3dBaseScale = 1.2; // 1 = เท่าเดิม, 0.8 = เล็กลง 20%, 1.2 = ใหญ่ขึ้น 20%
  state.car3dEl.style.transform =
    `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0px) rotateZ(${(state.car3dHeadingDeg || 0).toFixed(2)}deg) scale(${((state.car3dScale || 1) * car3dBaseScale).toFixed(3)})`;
}

function showCar3D({ mapX, mapY, headingDeg = 0, scale = 1, withBeam = false, idleMode = "" }) {
  const car = ensureCar3DElement();
  if (!car) return;

  const modeKey = `${withBeam ? 1 : 0}|${idleMode || ""}`;
  if (state.car3dModeKey !== modeKey) {
    car.innerHTML = createYarisAtiv3DMarkup(withBeam, idleMode);
    state.car3dModeKey = modeKey;
  }

  state.car3dMapX = mapX;
  state.car3dMapY = mapY;
  state.car3dHeadingDeg = headingDeg || 0;
  state.car3dScale = scale;
  state.car3dVisible = true;
  const driveCar = ensureDriveCarElement();
  if (driveCar) {
    const driveKey = `${withBeam ? 1 : 0}|${idleMode || ""}`;
    if (state.driveCarModeKey !== driveKey) {
      driveCar.innerHTML = createYarisAtivDriveMarkup(withBeam, idleMode);
      state.driveCarModeKey = driveKey;
    }
    driveCar.classList.toggle("is-idle-wiggle", idleMode === "wiggle");
    driveCar.classList.toggle("is-idle-orbit", idleMode === "orbit");
  }
  state.isCarBraking = Boolean(idleMode);
  syncDriveCarVisibility();
  syncCar3DTransform();
}

function hideCar3D() {
  state.car3dVisible = false;
  if (state.car3dEl) {
    state.car3dEl.classList.add("hidden");
  }
  state.isCarBraking = false;
  if (state.driveCarEl) {
    state.driveCarEl.classList.add("hidden");
  }
}

// ============================================================================
// Mode 3: Rear 3/4 Yaris Ativ SVG (Hand-Crafted + Braking + Curve Lean)
// ============================================================================
function createYarisAtivDriveMarkup(withBeam = false, idleMode = "") {
  const beamHtml = withBeam
    ? `<polygon points="34,5 98,5 112,56 18,56" fill="url(#replayDriveBeam)" opacity="0.48" />`
    : (idleMode ? `<polygon points="38,14 82,14 96,54 24,54" fill="url(#replayDriveBeam)" opacity="0.24" />` : "");

  return `
    <div class="replay-drive-car-inner">
      <svg class="replay-drive-car-svg block overflow-visible" viewBox="0 0 120 104" width="68" height="58" aria-hidden="true">
        <defs>
          <linearGradient id="replayDriveBeam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.58" />
            <stop offset="100%" stop-color="#fef08a" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="replayDriveBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#616468" />
            <stop offset="48%" stop-color="#4e4f50" />
            <stop offset="100%" stop-color="#35383c" />
          </linearGradient>
          <linearGradient id="replayDriveGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3b2c1d" />
            <stop offset="50%" stop-color="#2a1d0f" />
            <stop offset="100%" stop-color="#17110a" />
          </linearGradient>
          <linearGradient id="replayDriveRoof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6d7075" />
            <stop offset="100%" stop-color="#4e4f50" />
          </linearGradient>
          <radialGradient id="replayDriveTailGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ff2d55" stop-opacity="0.85" />
            <stop offset="100%" stop-color="#ff2d55" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Headlight pool forward onto road -->
        ${beamHtml}

        <!-- Ground Contact Shadow -->
        <ellipse cx="60" cy="84" rx="40" ry="11.5" fill="rgba(15, 23, 42, 0.34)" />
        <ellipse cx="60" cy="81" rx="34" ry="8.5" fill="rgba(15, 23, 42, 0.42)" />

        <g class="replay-drive-car-body">
          <!-- Rear Tires -->
          <rect x="26" y="64" width="14" height="22" rx="4.5" fill="#111315" />
          <rect x="80" y="64" width="14" height="22" rx="4.5" fill="#111315" />
          <rect x="28" y="66" width="10" height="10" rx="2.5" fill="#23262b" opacity="0.55" />
          <rect x="82" y="66" width="10" height="10" rx="2.5" fill="#23262b" opacity="0.55" />

          <!-- Side Mirrors -->
          <path d="M24,41 L14,42.5 C12.2,43 12,47 14.5,47.5 L25,47 Z" fill="#3d4044" stroke="rgba(255,255,255,0.28)" stroke-width="0.9" />
          <path d="M96,41 L106,42.5 C107.8,43 108,47 105.5,47.5 L95,47 Z" fill="#3d4044" stroke="rgba(255,255,255,0.28)" stroke-width="0.9" />

          <!-- Rear Body / Bumper Shell -->
          <path d="M26,43 C27,32 32,20 40,17 L80,17 C88,20 93,32 94,43 L97,60 C98,70 94,79 84,81 L36,81 C26,79 22,70 23,60 Z"
            fill="url(#replayDriveBody)" stroke="rgba(255,255,255,0.34)" stroke-width="1.3" stroke-linejoin="round" />

          <!-- Lower Diffuser / Apron -->
          <path d="M30,71 L90,71 C91,75 88,80 82,81 L38,81 C32,80 29,75 30,71 Z" fill="#1e2024" />
          <line x1="41" y1="75.5" x2="79" y2="75.5" stroke="rgba(255,255,255,0.14)" stroke-width="1" stroke-linecap="round" />
          <rect x="31.5" y="73.5" width="7.5" height="2.6" rx="1.2" fill="#e11d48" opacity="0.72" />
          <rect x="81" y="73.5" width="7.5" height="2.6" rx="1.2" fill="#e11d48" opacity="0.72" />

          <!-- Fastback Roof Panel -->
          <path d="M39,18 C43,15.5 77,15.5 81,18 L84,29 L36,29 Z" fill="url(#replayDriveRoof)" />
          <rect x="46" y="18.2" width="28" height="3.2" rx="1.6" fill="rgba(255,255,255,0.34)" />

          <!-- Shark-Fin Antenna -->
          <path d="M60,11 L63.5,19.5 L56.5,19.5 Z" fill="#5e6166" stroke="rgba(255,255,255,0.28)" stroke-width="0.7" />

          <!-- Sloped Rear Windshield -->
          <path d="M35.5,28.5 L84.5,28.5 L90.5,45.5 C76,47.5 44,47.5 29.5,45.5 Z" fill="url(#replayDriveGlass)" />
          <path d="M40,30 L55,30 L47,45 L33.5,45 Z" fill="rgba(255,255,255,0.12)" />

          <!-- Fastback Trunk Lip Highlight -->
          <path d="M29,48.5 Q60,51.5 91,48.5" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.2" stroke-linecap="round" />

          <!-- Taillight Glow Halos (intensify when braking/parked) -->
          <ellipse class="drive-tail-glow" cx="35.5" cy="54.5" rx="14" ry="7.5" fill="url(#replayDriveTailGlow)" />
          <ellipse class="drive-tail-glow" cx="84.5" cy="54.5" rx="14" ry="7.5" fill="url(#replayDriveTailGlow)" />

          <!-- Yaris Ativ Horizontal LED Taillight Bar + Smoked Clusters -->
          <rect x="26" y="51.5" width="68" height="6.2" rx="3" fill="#1b1416" />
          <path class="drive-tail-bar" d="M28,53 L47,53 L47,56.2 L29.5,56.2 C27.8,56.2 27,54.8 28,53 Z" />
          <path class="drive-tail-bar" d="M92,53 L73,53 L73,56.2 L90.5,56.2 C92.2,56.2 93,54.8 92,53 Z" />
          <rect class="drive-tail-bar" x="48.5" y="53.6" width="23" height="2" rx="1" opacity="0.88" />

          <!-- Center Brake Lamp -->
          <rect class="drive-tail-bar" x="53" y="29.4" width="14" height="2.1" rx="1" opacity="0.92" />

          <!-- Minimal License Plate -->
          <rect x="50" y="61" width="20" height="8.2" rx="1.6" fill="#f8fafc" stroke="rgba(15,23,42,0.28)" stroke-width="0.8" />
          <line x1="53.5" y1="65.1" x2="66.5" y2="65.1" stroke="#94a3b8" stroke-width="1.3" stroke-linecap="round" opacity="0.7" />
        </g>
      </svg>
    </div>
  `;
}

function ensureDriveCarElement() {
  if (!state.driveCarLayerEl) return null;
  if (!state.driveCarEl) {
    const car = document.createElement("div");
    car.className = "replay-drive-car hidden";
    state.driveCarLayerEl.appendChild(car);
    state.driveCarEl = car;
  }
  return state.driveCarEl;
}

function syncDriveCarVisibility() {
  const showDrive = state.viewMode === "drive" && state.car3dVisible && state.mode !== "finale";
  if (state.driveCarEl) {
    state.driveCarEl.classList.toggle("hidden", !showDrive);
  }
  if (state.car3dEl) {
    state.car3dEl.classList.toggle("hidden", !state.car3dVisible || state.viewMode === "drive");
  }
  if (showDrive) syncDriveCarTransform();
}

function syncDriveCarTransform() {
  if (!state.driveCarEl || !state.car3dVisible || state.viewMode !== "drive" || state.mode === "finale") return;
  const k = getScaleFromView(state.currentView);
  const dx = (state.car3dMapX - state.currentView[0]) * k;
  const dy = (state.car3dMapY - state.currentView[1]) * k;

  // คำนวณพิกัดบนจอหลัง rotateZ -> scale -> rotateX -> perspective
  const r = (state.worldRotDeg * Math.PI) / 180;
  const rx = dx * Math.cos(r) - dy * Math.sin(r);
  const ry = dx * Math.sin(r) + dy * Math.cos(r);

  const { perspective, tiltDeg, scale, vpYRatio } = getDriveProjectionParams();
  const sx = rx * scale;
  const sy = ry * scale;

  const a = (tiltDeg * Math.PI) / 180;
  const y3 = sy * Math.cos(a);
  const z3 = sy * Math.sin(a);

  const ox = state.anchorX;
  const oy = state.anchorY;
  const vpy = state.height * vpYRatio;

  const f = perspective / Math.max(80, perspective - z3);
  const screenX = ox + sx * f;
  const screenY = vpy + (oy + y3 - vpy) * f;
  const driveSize = 1; // 1 = เท่าเดิม, 0.8 = เล็กลง 20%, 1.2 = ใหญ่ขึ้น 20%
  const carScale = Math.max(0.72, Math.min(1.22, f)) * driveSize;

  state.driveCarEl.style.transform =
    `translate3d(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px, 0px) scale(${carScale.toFixed(3)})`;
  state.driveCarEl.style.setProperty("--drive-lean", `${(state.driveLeanDeg || 0).toFixed(2)}deg`);
  state.driveCarEl.classList.toggle("is-braking", Boolean(state.isCarBraking));
}

// ============================================================================
// Drawing Helpers (Visited Heat Colors, Pins, Arcs, Labels)
// ============================================================================
function clearMapVisuals() {
  if (!state.provLayer) return;
  state.provLayer.selectAll(".replay-prov")
    .style("fill", "var(--map-empty)")
    .classed("is-visited", false)
    .classed("is-active", false);
  state.arcTrailLayer.selectAll("*").remove();
  state.arcActiveLayer.selectAll("*").remove();
  state.pinVisitedLayer.selectAll("*").remove();
  state.pinActiveLayer.selectAll("*").remove();
  state.labelLayer.selectAll("*").remove();
  setBillboardLabel("");
  hideCar3D();
}

function computeProvCountsUpTo(lastIdx) {
  const counts = {};
  for (let i = 0; i <= lastIdx; i++) {
    const prov = getTripProv(state.filteredTrips[i]);
    if (prov) counts[prov] = (counts[prov] || 0) + 1;
  }
  return counts;
}

function applyProvinceColors(counts, activeProv = "") {
  state.provLayer.selectAll(".replay-prov")
    .style("fill", function () {
      const prov = this.getAttribute("data-prov");
      return getHeatColor(counts[prov] || 0);
    })
    .classed("is-visited", function () {
      const prov = this.getAttribute("data-prov");
      return (counts[prov] || 0) > 0;
    })
    .classed("is-active", function () {
      if (!activeProv) return false;
      return this.getAttribute("data-prov") === activeProv;
    });
}

function renderVisitedPins(visitedSet, activeProv = "") {
  const k = getScaleFromView(state.currentView);
  const inv = 1 / k;
  state.pinVisitedLayer.selectAll("*").remove();

  visitedSet.forEach(prov => {
    if (prov === activeProv) return;
    const c = state.provCentroids.get(prov);
    if (!c) return;
    state.pinVisitedLayer.append("circle")
      .attr("class", "replay-pin-visited replay-inv-scale")
      .attr("data-x", c[0])
      .attr("data-y", c[1])
      .attr("r", 3.5)
      .attr("transform", `translate(${c[0]},${c[1]}) scale(${inv})`);
  });
}

function renderActivePinAndLabel(provKey, headingDeg = state.lastHeadingDeg, idleMode = state.lastIdleMode) {
  state.pinActiveLayer.selectAll("*").remove();
  state.labelLayer.selectAll("*").remove();
  setBillboardLabel("");
  hideCar3D();
  if (!provKey) return;

  const c = state.provCentroids.get(provKey);
  if (!c) return;

  state.lastIdleMode = idleMode || "wiggle";

  const k = getScaleFromView(state.currentView);
  const inv = 1 / k;

  const gPin = state.pinActiveLayer.append("g")
    .attr("class", "replay-inv-scale")
    .attr("data-x", c[0])
    .attr("data-y", c[1])
    .attr("transform", `translate(${c[0]},${c[1]}) scale(${inv})`);

  gPin.append("circle").attr("class", "replay-pin-halo").attr("r", 11);
  gPin.append("circle").attr("class", "replay-pulse-ring").attr("r", 9);

  showCar3D({
    mapX: c[0],
    mapY: c[1],
    headingDeg,
    scale: 0.95,
    withBeam: false,
    idleMode: state.lastIdleMode
  });

  const label = getProvinceLabel(provKey);
  const gLabel = state.labelLayer.append("g")
    .attr("class", "replay-inv-scale pointer-events-none")
    .attr("data-x", c[0])
    .attr("data-y", c[1])
    .attr("transform", `translate(${c[0]},${c[1]}) scale(${inv})`);

  gLabel.append("text")
    .attr("y", state.lastIdleMode === "orbit" ? -31 : -26)
    .attr("text-anchor", "middle")
    .attr("font-size", "11px")
    .attr("font-weight", "700")
    .attr("fill", "var(--text-primary)")
    .attr("stroke", "var(--bg-surface)")
    .attr("stroke-width", "3.5px")
    .attr("paint-order", "stroke fill")
    .text(label);
  setBillboardLabel(label, state.lastIdleMode);
}

function drawSnapshotUpTo(targetIdx) {
  clearMapVisuals();
  if (targetIdx < 0 || !state.filteredTrips.length) return;

  const counts = computeProvCountsUpTo(targetIdx);
  const activeProv = state.mode === "finale" ? "" : getTripProv(state.filteredTrips[targetIdx]);
  applyProvinceColors(counts, activeProv);

  const visitedSet = new Set(Object.keys(counts));
  let prevProv = "";
  for (let i = 0; i <= targetIdx; i++) {
    const prov = getTripProv(state.filteredTrips[i]);
    if (prevProv && prov && prevProv !== prov) {
      const p0 = state.provCentroids.get(prevProv);
      const p1 = state.provCentroids.get(prov);
      if (p0 && p1) {
        const d = buildArcPathD(p0, p1);
        if (d) {
          state.arcTrailLayer.append("path")
            .attr("class", "replay-arc-trail")
            .attr("d", d);
        }
      }
    }
    if (prov) prevProv = prov;
  }

  renderVisitedPins(visitedSet, activeProv);
  if (activeProv) {
    renderActivePinAndLabel(activeProv, getHeadingForTripIndex(targetIdx), getIdleModeForIndex(targetIdx));
  }
}

// ============================================================================
// Card Rendering (Glassmorphism Memory Card & Finale Summary Card)
// ============================================================================
function renderMemoryCard(trip, visitNumInProv) {
  const provKey = getTripProv(trip);
  const provLabel = getProvinceLabel(provKey || trip.province || "");
  const dateLabel = formatDisplayDate(trip.date);
  const tags = parseTags(trip.tag).slice(0, 2);
  const hasImage = isSafeImageUrl(trip.image);
  const iconFallback = getPrimaryCategoryIcon(trip.tag);

  const thumbHtml = hasImage
    ? `<button type="button" id="replayCardImgBtn" aria-label="View photo"
         class="relative w-20 h-20 sm:w-22 sm:h-22 rounded-2xl overflow-hidden border border-[var(--border)] bg-subtle shrink-0 cursor-zoom-in group">
         <img src="${escapeHtml(trip.image)}" alt="${escapeHtml(trip.place)}" referrerpolicy="no-referrer"
           onerror="this.parentElement.innerHTML='<div class=&quot;w-full h-full flex items-center justify-center text-2xl bg-accentSoft&quot;>${escapeHtml(iconFallback)}</div>'"
           class="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105" />
       </button>`
    : `<div class="w-20 h-20 rounded-2xl bg-accentSoft border border-[var(--accent)]/15 flex items-center justify-center text-3xl shrink-0">
         ${escapeHtml(iconFallback)}
       </div>`;

  const tagsHtml = tags
    .map(tg => `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accentSoft text-accent">${escapeHtml(getCategoryLabel(tg))}</span>`)
    .join("");

  const noteHtml = trip.note
    ? `<p class="text-[11px] text-[var(--text-secondary)] line-clamp-2 mt-1 leading-relaxed">${escapeHtml(trip.note)}</p>`
    : "";

  const visitBadge = visitNumInProv > 1
    ? `<span class="px-1.5 py-0.5 rounded-md bg-subtle text-[10px] font-num font-semibold text-[var(--text-muted)]">#${visitNumInProv}</span>`
    : "";

  state.cardSlotEl.innerHTML = `
    <article class="replay-glass replay-card-enter rounded-3xl p-3.5 flex items-start gap-3.5">
      ${thumbHtml}
      <div class="min-w-0 flex-1 py-0.5">
        <div class="flex items-center flex-wrap gap-1.5 text-[10px] text-[var(--text-muted)]">
          <span class="font-num font-semibold text-accent">${escapeHtml(dateLabel)}</span>
          <span>•</span>
          <span class="font-semibold text-[var(--text-secondary)] truncate">${escapeHtml(provLabel)}</span>
          ${visitBadge}
        </div>
        <h3 class="text-sm font-bold text-[var(--text-primary)] leading-snug mt-0.5 line-clamp-2">
          ${escapeHtml(trip.place)}
        </h3>
        ${noteHtml}
        ${tagsHtml ? `<div class="flex flex-wrap gap-1 mt-2">${tagsHtml}</div>` : ""}
      </div>
    </article>
  `;

  const imgBtn = state.cardSlotEl.querySelector("#replayCardImgBtn");
  if (imgBtn && hasImage) {
    imgBtn.onclick = (e) => {
      e.stopPropagation();
      if (state.mode === "playing") pauseReplay(true);
      openImageLightbox(trip.image, trip.place);
    };
  }
}

function renderFinaleCard() {
  const trips = state.filteredTrips;
  const counts = computeProvCountsUpTo(trips.length - 1);
  const provEntries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const topProv = provEntries[0]?.[0] || "";
  const topCount = provEntries[0]?.[1] || 0;

  const rangeText = `${formatDisplayDate(state.startDate)} – ${formatDisplayDate(state.endDate)}`;
  const topLabel = topProv ? `${getProvinceLabel(topProv)} (${topCount})` : "-";

  state.cardSlotEl.innerHTML = `
    <div class="replay-glass replay-card-enter rounded-3xl p-5 text-center space-y-4">
      <div class="space-y-1">
        <p class="text-[10px] font-bold tracking-[0.22em] uppercase text-accent">
          ${escapeHtml(rt("replayFinaleTag", "JOURNEY COMPLETE", "JOURNEY COMPLETE"))}
        </p>
        <p class="text-xs font-num font-semibold text-[var(--text-secondary)]">${escapeHtml(rangeText)}</p>
      </div>

      <div class="grid grid-cols-3 gap-2 py-2.5 border-y border-[var(--border)]">
        <div>
          <span class="block text-[10px] text-[var(--text-muted)]">${escapeHtml(rt("replayStatTrips", "ทริป", "Trips"))}</span>
          <span class="font-num text-base font-bold text-[var(--text-primary)]">${trips.length}</span>
        </div>
        <div>
          <span class="block text-[10px] text-[var(--text-muted)]">${escapeHtml(rt("replayStatProvs", "จังหวัด", "Provinces"))}</span>
          <span class="font-num text-base font-bold text-accent">${provEntries.length}</span>
        </div>
        <div class="min-w-0">
          <span class="block text-[10px] text-[var(--text-muted)]">${escapeHtml(rt("replayStatTop", "ที่โปรด", "Top Spot"))}</span>
          <span class="block text-xs font-bold text-[var(--text-primary)] truncate mt-0.5">${escapeHtml(topLabel)}</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button id="replayBtnEditRange" type="button"
          class="h-10 rounded-full border border-[var(--border)] bg-surface/70 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-accent cursor-pointer">
          ${escapeHtml(rt("replayEditRange", "แก้ช่วงวันที่", "Edit Range"))}
        </button>
        <button id="replayBtnWatchAgain" type="button"
          class="btn-lift h-10 rounded-full bg-accent text-white text-xs font-semibold hover:opacity-90 cursor-pointer">
          ↻ ${escapeHtml(rt("replayWatchAgain", "เล่นซ้ำ", "Replay"))}
        </button>
      </div>
    </div>
  `;

  state.cardSlotEl.querySelector("#replayBtnEditRange").onclick = showSetupPanel;
  state.cardSlotEl.querySelector("#replayBtnWatchAgain").onclick = startReplayPlayback;
}

// ============================================================================
// Controls Sync
// ============================================================================
function updateControlsUI() {
  const total = state.filteredTrips.length;
  const shown = Math.max(0, state.currentIndex + 1);
  state.counterEl.textContent = `${shown} / ${total}`;
  state.scrubberEl.max = String(Math.max(0, total - 1));
  state.scrubberEl.value = String(Math.max(0, state.currentIndex));
  const pct = total <= 1 ? 100 : (Math.max(0, state.currentIndex) / (total - 1)) * 100;
  state.scrubberEl.style.setProperty("--replay-pct", `${pct}%`);

  const isPlaying = state.mode === "playing";
  state.playPauseBtnEl.innerHTML = isPlaying
    ? `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>`
    : `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 5.14v13.72a1 1 0 0 0 1.52.85l10.9-6.86a1 1 0 0 0 0-1.7L8.02 4.29A1 1 0 0 0 6.5 5.14Z"/></svg>`;
}

// ============================================================================
// Core Cinematic Playback Engine (Follow Camera + Luminous Arc)
// ============================================================================
function animateCameraAndArc({ fromView, toView, arcD, duration, token, onDone }) {
  const useReduced = prefersReducedMotion();
  const actualDuration = useReduced ? 120 : Math.max(220, duration);

  const zoomInterp = d3.interpolateZoom(fromView, toView);

  let activePathNode = null;
  let pathLen = 0;
  let glowPathSel = null;
  let mainPathSel = null;

  state.arcActiveLayer.selectAll("*").remove();

  if (arcD) {
    glowPathSel = state.arcActiveLayer.append("path")
      .attr("class", "replay-arc-glow")
      .attr("d", arcD);
    mainPathSel = state.arcActiveLayer.append("path")
      .attr("class", "replay-arc-active")
      .attr("d", arcD);
    activePathNode = mainPathSel.node();
    pathLen = activePathNode.getTotalLength();

    if (!useReduced) {
      glowPathSel
        .attr("stroke-dasharray", `${pathLen} ${pathLen}`)
        .attr("stroke-dashoffset", pathLen);
      mainPathSel
        .attr("stroke-dasharray", `${pathLen} ${pathLen}`)
        .attr("stroke-dashoffset", pathLen);

      // วางรถไว้จุดเริ่มต้นตั้งแต่เฟรมแรก กันกระพริบที่มุม (0,0)
      const startPt = activePathNode.getPointAtLength(0);
      const nextPt = activePathNode.getPointAtLength(Math.min(pathLen, 2));
      const initDeg = getAngleDeg([startPt.x, startPt.y], [nextPt.x, nextPt.y]);
      const initInv = 1 / getScaleFromView(fromView);
      glowPathSel.style("stroke-width", `${5.5 * initInv}px`);
      mainPathSel.style("stroke-width", `${2.25 * initInv}px`);
      state.lastHeadingDeg = initDeg;

      showCar3D({
        mapX: startPt.x,
        mapY: startPt.y,
        headingDeg: initDeg,
        scale: 1,
        withBeam: true,
        idleMode: ""
      });
    }
  }

  const startTime = performance.now();
  let lastFrameNow = startTime;

  const frame = (now) => {
    if (token !== state.runToken || !state.isOpen) return;
    const rawT = Math.min(1, (now - startTime) / actualDuration);

    // ขยับกล้อง
    applyCameraTransform(zoomInterp(rawT));

    // ลากเส้นโค้ง + ขับรถ Yaris Ativ หมุนตามความโค้ง
    if (activePathNode && !useReduced) {
      const arcT = d3.easeCubicInOut(rawT);
      const offset = pathLen * (1 - arcT);
      glowPathSel.attr("stroke-dashoffset", offset);
      mainPathSel.attr("stroke-dashoffset", offset);

      const currLen = pathLen * arcT;
      const pt = activePathNode.getPointAtLength(currLen);
      const delta = Math.max(0.8, Math.min(2.5, pathLen * 0.02));
      const ptA = activePathNode.getPointAtLength(Math.max(0, currLen - delta * 0.5));
      const ptB = activePathNode.getPointAtLength(Math.min(pathLen, currLen + delta * 0.5));
      const headingDeg = Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y) > 0.05
        ? Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x) * (180 / Math.PI)
        : state.lastHeadingDeg;
      state.lastHeadingDeg = headingDeg;
      
      const dt = Math.min(0.08, Math.max(0.001, (now - lastFrameNow) / 1000));
      lastFrameNow = now;
      if (state.viewMode === "drive") {
        state.isCarBraking = rawT > 0.78;
        const desiredRot = -90 - headingDeg;
        const rotDelta = getShortestAngleDelta(state.worldRotDeg, desiredRot);
        state.worldRotDeg += rotDelta * (1 - Math.exp(-dt * 5.2));
        state.targetWorldRotDeg = desiredRot;
        const leanRaw = getShortestAngleDelta(0, headingDeg + state.worldRotDeg + 90);
        state.driveLeanDeg = Math.max(-14, Math.min(14, leanRaw * 0.45));
        setWorldRotation(state.worldRotDeg, false);
      }

      const inv = 1 / getScaleFromView(state.currentView);
      glowPathSel.style("stroke-width", `${5.5 * inv}px`);
      mainPathSel.style("stroke-width", `${2.25 * inv}px`);
      state.car3dMapX = pt.x;
      state.car3dMapY = pt.y;
      state.car3dHeadingDeg = headingDeg;
      state.car3dScale = 1;
      syncCar3DTransform();
    }

    if (rawT < 1) {
      state.rafId = requestAnimationFrame(frame);
    } else {
      state.rafId = null;
      if (activePathNode) {
        state.arcTrailLayer.append("path")
          .attr("class", "replay-arc-trail")
          .attr("d", arcD);
        state.arcActiveLayer.selectAll("*").remove();
        if (state.viewMode === "drive") {
          state.isCarBraking = true;
          state.driveLeanDeg = 0;
          const finalRot = state.worldRotDeg + getShortestAngleDelta(state.worldRotDeg, -90 - state.lastHeadingDeg);
          state.targetWorldRotDeg = finalRot;
          setWorldRotation(finalRot, true);
        }
      }
      if (typeof onDone === "function") onDone();
    }
  };

  state.rafId = requestAnimationFrame(frame);
}

function playStep(idx) {
  if (!state.isOpen || state.mode !== "playing") return;
  const trips = state.filteredTrips;
  if (idx >= trips.length) {
    enterFinale();
    return;
  }

  cancelPlaybackTimers();
  const token = state.runToken;
  const prevIdx = state.currentIndex;
  state.currentIndex = idx;
  updateControlsUI();

  const trip = trips[idx];
  const prov = getTripProv(trip);
  const prevProv = prevIdx >= 0 ? getTripProv(trips[prevIdx]) : "";
  const sameProv = prevIdx >= 0 && prov && prov === prevProv;

  const countsNow = computeProvCountsUpTo(idx);
  const visitCount = prov ? countsNow[prov] : 1;
  const speed = getSpeed();

  const showCardNow = () => {
    const existingCard = state.cardSlotEl.firstElementChild;
    if (existingCard && sameProv) {
      existingCard.classList.remove("replay-card-enter");
      existingCard.classList.add("replay-card-exit");
      state.cardSwapTimerId = setTimeout(() => {
        if (token !== state.runToken) return;
        renderMemoryCard(trip, visitCount);
      }, 170);
    } else {
      renderMemoryCard(trip, visitCount);
    }
  };

  const scheduleNext = (dwellMs) => {
    state.timerId = setTimeout(() => {
      if (token !== state.runToken || state.mode !== "playing") return;
      playStep(idx + 1);
    }, dwellMs / speed);
  };

  // ทริปถัดไปอยู่จังหวัดเดิม: ซูมเข้าไปใกล้ขึ้นอีก + เข้มสีขึ้น + คงรถไว้ที่เดิม
  if (sameProv) {
    const fromView = [...state.currentView];
    const toView = prov ? getProvinceCameraView(prov, visitCount) : [...state.overviewView];
    applyProvinceColors(countsNow, prov);
    renderActivePinAndLabel(prov, state.lastHeadingDeg, "orbit");
    showCardNow();

    animateCameraAndArc({
      fromView,
      toView,
      arcD: "",
      duration: 780 / speed,
      token,
      onDone: () => {
        if (token !== state.runToken || state.mode !== "playing") return;
        scheduleNext(1450);
      }
    });
    return;
  }

  // Moving to a new province
  const fromView = [...state.currentView];
  const toView = prov ? getProvinceCameraView(prov, visitCount) : [...state.overviewView];

  const p0 = prevProv ? state.provCentroids.get(prevProv) : null;
  const p1 = prov ? state.provCentroids.get(prov) : null;
  const arcD = (p0 && p1 && prevProv !== prov) ? buildArcPathD(p0, p1) : "";
  const dist = (p0 && p1) ? Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) : 0;

  const topSafe = Math.min(82, Math.max(66, state.height * 0.1));
  const bottomReserve = Math.min(235, Math.max(185, state.height * 0.29));
  const mapSpan = Math.max(260, state.height - topSafe - bottomReserve);
  const normDist = dist / mapSpan;

  // คำนวณความเร็วรถขยับตามความสูง (ระยะทาง)
  const travelMs = idx === 0
    ? 1150 / speed
    : Math.min(3400, Math.max(950, 900 + normDist * 3300)) / speed;

  // Hide active pin briefly while traveling to next province
  if (prevIdx >= 0) {
    const prevCounts = computeProvCountsUpTo(prevIdx);
    renderVisitedPins(new Set(Object.keys(prevCounts)), "");
    state.pinActiveLayer.selectAll("*").remove();
    state.labelLayer.selectAll("*").remove();
    setBillboardLabel("");
  }

  if (idx === 0) {
    state.lastHeadingDeg = getHeadingForTripIndex(0);
    if (state.viewMode === "drive") syncWorldHeadingFromState(true);
    state.lastIdleMode = "wiggle";
    applyProvinceColors(countsNow, prov);
    showCardNow();
  }

  animateCameraAndArc({
    fromView,
    toView,
    arcD,
    duration: travelMs,
    token,
    onDone: () => {
      if (token !== state.runToken) return;
      applyProvinceColors(countsNow, prov);
      renderVisitedPins(new Set(Object.keys(countsNow)), prov);
      renderActivePinAndLabel(prov, state.lastHeadingDeg, "wiggle");
      if (idx !== 0) showCardNow();
      scheduleNext(idx === 0 ? 2200 : 2150);
    }
  });
}

function enterFinale() {
  cancelPlaybackTimers();
  state.mode = "finale";
  state.currentIndex = state.filteredTrips.length - 1;
  updateControlsUI();

  const token = state.runToken;
  const counts = computeProvCountsUpTo(state.filteredTrips.length - 1);
  applyProvinceColors(counts, "");
  renderVisitedPins(new Set(Object.keys(counts)), "");
  state.pinActiveLayer.selectAll("*").remove();
  state.labelLayer.selectAll("*").remove();
  setBillboardLabel("");
  hideCar3D();
  syncTiltModeUI();

  animateCameraAndArc({
    fromView: [...state.currentView],
    toView: [...state.overviewView],
    arcD: "",
    duration: 1400 / getSpeed(),
    token,
    onDone: () => {
      if (token !== state.runToken) return;
      renderFinaleCard();
    }
  });
}

function startReplayPlayback() {
  if (!state.startDate || !state.endDate || state.startDate > state.endDate) return;
  const matched = getTripsInRange(state.startDate, state.endDate);
  if (!matched.length) return;

  cancelPlaybackTimers();
  state.filteredTrips = matched;
  state.mode = "playing";
  syncTiltModeUI();
  state.currentIndex = -1;

  state.setupPanelEl.classList.add("hidden");
  state.controlBarEl.classList.remove("hidden");
  state.topDateBtnEl.classList.remove("hidden");
  state.topDateBtnEl.classList.add("inline-flex");
  state.overlayEl.querySelector("#replayTopDateLabel").textContent = getShortYearRange(state.startDate, state.endDate);
  state.speedBtnEl.classList.remove("hidden");
  state.overlayEl.querySelector("#replayTopBrand").classList.add("hidden");

  clearMapVisuals();
  setCameraInstant(state.overviewView);
  updateControlsUI();
  startBgmPlayback(true, false);
  syncMuteButtonUI();
  playStep(0);
}

function pauseReplay(immediateAudio = false) {
  if (state.mode !== "playing") return;
  cancelPlaybackTimers();
  pauseBgmPlayback(immediateAudio);
  state.mode = "paused";
  if (state.currentIndex >= 0 && state.filteredTrips[state.currentIndex]) {
    const counts = computeProvCountsUpTo(state.currentIndex);
    const prov = getTripProv(state.filteredTrips[state.currentIndex]);
    const visitCount = prov ? counts[prov] : 1;
    drawSnapshotUpTo(state.currentIndex);
    setCameraInstant(getProvinceCameraView(prov, visitCount));
    renderMemoryCard(state.filteredTrips[state.currentIndex], visitCount);
  }
  updateControlsUI();
}

function togglePlayPause() {
  if (state.mode === "playing") {
    pauseReplay();
  } else if (state.mode === "paused") {
    state.mode = "playing";
    startBgmPlayback(false, false);
    updateControlsUI();
    playStep(Math.min(state.currentIndex + 1, state.filteredTrips.length));
  } else if (state.mode === "finale") {
    startReplayPlayback();
  }
}

function jumpToStep(idx, shouldPause = true) {
  cancelPlaybackTimers();
  const clamped = Math.max(0, Math.min(idx, state.filteredTrips.length - 1));
  state.currentIndex = clamped;
  state.mode = shouldPause ? "paused" : "playing";
  syncTiltModeUI();
  if (shouldPause) pauseBgmPlayback(true);
  else startBgmPlayback(false, false);

  const trip = state.filteredTrips[clamped];
  const prov = getTripProv(trip);
  const counts = computeProvCountsUpTo(clamped);
  const visitCount = prov ? counts[prov] : 1;
  state.lastHeadingDeg = getHeadingForTripIndex(clamped);
  if (state.viewMode === "drive") syncWorldHeadingFromState(true);
  state.lastIdleMode = getIdleModeForIndex(clamped);

  drawSnapshotUpTo(clamped);
  renderMemoryCard(trip, visitCount);
  updateControlsUI();

  const token = state.runToken;
  animateCameraAndArc({
    fromView: [...state.currentView],
    toView: prov ? getProvinceCameraView(prov, visitCount) : [...state.overviewView],
    arcD: "",
    duration: 360,
    token,
    onDone: () => {
      if (token === state.runToken && state.mode === "playing") {
        playStep(clamped + 1);
      }
    }
  });
}

// ============================================================================
// Public API
// ============================================================================
export async function openTravelReplay({ trips = [], normalizeProvince } = {}) {
  const thaiTrips = (trips || [])
    .filter(isThaiTrip)
    .filter(tr => Boolean(tr.date))
    .sort(compareTripsAsc);

  if (thaiTrips.length === 0) {
    showToast(rt("replayNoThaiTrips", "ยังไม่มีทริปในประเทศไทยให้เล่นย้อนเวลา", "No Thailand trips to replay yet"));
    return;
  }

  const geoData = await loadThaiGeoData();
  if (!geoData) {
    showToast(rt("replayMapError", "ไม่สามารถโหลดแผนที่ประเทศไทยได้", "Unable to load Thailand map"));
    return;
  }

  ensureOverlayDom();

  state.allTrips = trips;
  state.thaiTripsAll = thaiTrips;
  if (typeof normalizeProvince === "function") {
    state.normalizeProvince = normalizeProvince;
  }
  state.geoData = geoData;

  // Default range: earliest trip date -> today
  state.startDate = thaiTrips[0].date;
  state.endDate = getTodayLocalISO();

  state.previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  state.isOpen = true;
  state.overlayEl.classList.remove("hidden");

  // Wait one frame so clientWidth/clientHeight reflect visible overlay frame
  requestAnimationFrame(() => {
    if (!state.isOpen) return;
    buildMapGeometry();
    showSetupPanel();
  });
}

export function closeTravelReplay() {
  if (!state.isOpen) return;
  cancelPlaybackTimers();
  stopBgmPlayback();
  state.isOpen = false;
  state.mode = "setup";
  syncTiltModeUI();
  state.frameEl?.classList.remove("is-finale");
  hideCar3D();
  if (state.overlayEl) {
    state.overlayEl.classList.add("hidden");
  }
  document.body.style.overflow = state.previousBodyOverflow || "";
}