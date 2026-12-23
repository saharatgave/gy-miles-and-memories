// ============================================================================
// Atlas Feature Controller (js/features/atlas/atlas-app.js)
// ระบบที่ 1: แผนที่ท่องเที่ยวประเทศไทย 77 จังหวัด + แผนที่โลก + Timeline
// ============================================================================

import { APP_CONFIG, DROPDOWN_CONFIG } from "../../core/config.js";
import { fetchAppState, mutateTrips } from "../../core/api.js";
import { t, getProvinceLabel, applyStaticTranslations } from "../../core/i18n.js";
import { setFieldError, clearFieldErrors, bindRealTimeClear } from "../../core/validation.js";
import {
  initSharedLayout,
  openPinModal,
  showToast,
  updateLoveDaysBadge,
  setSyncStatus
} from "../../core/layout.js";
import {
  initThailandMap,
  updateThailandMapColors,
  initWorldMap,
  updateWorldMapColors
} from "./atlas-maps.js";
import {
  renderKPIs,
  populateConfigDropdowns,
  renderTimelineList,
  renderCountryChips,
  compareTrips
} from "./atlas-ui.js";
import { openTravelReplay } from "./atlas-replay.js";

let trips = [];
let pendingTripImageData = ""; // เก็บ Base64 ชั่วคราวตอนเลือกไฟล์ (ไม่โชว์ในช่อง URL)
let publicConfig = { annivDate: APP_CONFIG.FALLBACK_ANNIV_DATE };
let selectedProvince = "";

const TRIP_ERROR_PAIRS = [
  ["inputCountry", "errCountry"],
  ["inputProvince", "errProvince"],
  ["inputAbroadRegion", "errAbroadRegion"],
  ["inputPlace", "errPlace"],
  ["inputDate", "errDate"],
  ["tagSelector", "errTag"]
];

function normalizeProvince(name) {
  if (!name) return "";
  const clean = name.trim();
  if (clean === "กรุงเทพ" || clean === "กทม" || clean === "กทม.") return "กรุงเทพมหานคร";
  return clean;
}

function getStats() {
  const thaiTrips = trips.filter(tr => ["ไทย", "ประเทศไทย"].includes((tr.country || "ไทย").trim()));
  const abroadTrips = trips.filter(tr => !["ไทย", "ประเทศไทย"].includes((tr.country || "ไทย").trim()));

  const provCounts = {};
  DROPDOWN_CONFIG.provinces.forEach(p => (provCounts[p.value] = 0));
  thaiTrips.forEach(tr => {
    const p = normalizeProvince(tr.province);
    if (p) provCounts[p] = (provCounts[p] || 0) + 1;
  });

  const visitedProvs = Object.entries(provCounts).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);

  const countryCounts = {};
  if (thaiTrips.length > 0) countryCounts["ไทย"] = thaiTrips.length;
  abroadTrips.forEach(tr => {
    const c = (tr.country || "").trim();
    if (c) countryCounts[c] = (countryCounts[c] || 0) + 1;
  });

  const sortedByDate = [...trips].sort((a, b) => compareTrips(a, b, "desc"));
  return {
    thaiTrips,
    abroadTrips,
    provCounts,
    visitedProvs,
    countryCounts,
    latest: sortedByDate[0] || null
  };
}

function updateSelectedProvinceBanner() {
  const banner = document.getElementById("selectedProvSummary");
  if (!selectedProvince) {
    banner.textContent = t("mapThaiHint");
  } else {
    const count = getStats().provCounts[selectedProvince] || 0;
    banner.textContent = t("mapThaiSelected", getProvinceLabel(selectedProvince), count);
  }
}

function renderAll() {
  const stats = getStats();
  populateConfigDropdowns(trips);
  bindTagPillClicks();
  updateLoveDaysBadge(publicConfig.annivDate);
  updateSelectedProvinceBanner();
  renderKPIs(stats);
  renderTimelineList({
    trips,
    normalizeProvince,
    onEdit: openEditModal,
    onDelete: handleDeleteTrip
  });
  updateThailandMapColors(stats.provCounts, selectedProvince);
  updateWorldMapColors(stats.countryCounts);
  renderCountryChips(stats.countryCounts);
}

// ============================================================================
// Form Validation & Modal Control
// ============================================================================
function validateTripForm() {
  clearFieldErrors(TRIP_ERROR_PAIRS);
  let firstInvalidEl = null;

  const country = document.getElementById("inputCountry");
  const province = document.getElementById("inputProvince");
  const region = document.getElementById("inputAbroadRegion");
  const place = document.getElementById("inputPlace");
  const date = document.getElementById("inputDate");
  const tagVal = document.getElementById("inputTag").value.trim();
  const tagSelector = document.getElementById("tagSelector");

  const markInvalid = (el, errId, msgKey) => {
    setFieldError(el, document.getElementById(errId), t(msgKey));
    if (!firstInvalidEl) firstInvalidEl = el;
  };

  const countryVal = country.value.trim();
  const isThai = countryVal === "ไทย" || countryVal === "ประเทศไทย";

  if (!countryVal) markInvalid(country, "errCountry", "errRequiredCountry");
  if (isThai) {
    if (!province.value.trim()) markInvalid(province, "errProvince", "errRequiredProvince");
  } else {
    if (!region.value.trim()) markInvalid(region, "errAbroadRegion", "errRequiredRegion");
  }

  if (!place.value.trim()) markInvalid(place, "errPlace", "errRequiredPlace");
  if (!date.value.trim()) markInvalid(date, "errDate", "errRequiredDate");
  if (!tagVal) markInvalid(tagSelector, "errTag", "errRequiredTag");

  if (firstInvalidEl) {
    firstInvalidEl.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof firstInvalidEl.focus === "function") firstInvalidEl.focus();
    return false;
  }
  return true;
}

function toggleLocationMode(countryVal) {
  const c = (countryVal || "").trim();
  const isThai = c === "ไทย" || c === "ประเทศไทย" || c === "";

  const thaiGroup = document.getElementById("thaiProvinceGroup");
  const abroadGroup = document.getElementById("abroadRegionGroup");

  setFieldError(document.getElementById("inputProvince"), document.getElementById("errProvince"), "");
  setFieldError(document.getElementById("inputAbroadRegion"), document.getElementById("errAbroadRegion"), "");

  if (isThai) {
    thaiGroup.classList.remove("hidden");
    abroadGroup.classList.add("hidden");
  } else {
    thaiGroup.classList.add("hidden");
    abroadGroup.classList.remove("hidden");
  }
}

function parseTags(tagVal) {
  if (Array.isArray(tagVal)) return tagVal.map(s => String(s).trim()).filter(Boolean);
  return String(tagVal || "").split(",").map(s => s.trim()).filter(Boolean);
}

function setActiveTag(tagVal) {
  const tags = [...new Set(parseTags(tagVal))];
  document.getElementById("inputTag").value = tags.join(",");
  document.querySelectorAll(".tag-pill").forEach(btn => {
    btn.classList.toggle("active", tags.includes(btn.dataset.tag));
  });
  if (tags.length > 0) {
    setFieldError(document.getElementById("tagSelector"), document.getElementById("errTag"), "");
  }
}

function bindTagPillClicks() {
  document.querySelectorAll(".tag-pill").forEach(btn => {
    btn.onclick = () => {
      const current = parseTags(document.getElementById("inputTag").value);
      const val = btn.dataset.tag;
      const next = current.includes(val)
        ? current.filter(item => item !== val)
        : [...current, val];
      setActiveTag(next);
    };
  });
}

function setTripImageInputLocked(isFileMode) {
  const urlInput = document.getElementById("inputImage");
  if (!urlInput) return;

  urlInput.disabled = isFileMode;
  if (isFileMode) {
    urlInput.value = "";
    urlInput.placeholder = t("placeholderImageFileSelected");
  } else {
    urlInput.placeholder = t("placeholderImageUrl");
  }
}

function setTripImagePreview(src) {
  const wrap = document.getElementById("imagePreviewWrap");
  const prev = document.getElementById("imagePreview");
  const val = (src || "").trim();
  if (val) {
    prev.src = val;
    wrap.classList.remove("hidden");
  } else {
    prev.src = "";
    wrap.classList.add("hidden");
  }
}

function openAddModal(defaultCountry = "ไทย", defaultProv = "") {
  clearFieldErrors(TRIP_ERROR_PAIRS);
  document.getElementById("modalTitle").textContent = t("modalTitleAdd");
  document.getElementById("editId").value = "";
  document.getElementById("inputCountry").value = defaultCountry;
  toggleLocationMode(defaultCountry);

  if (defaultCountry === "ไทย") {
    if (defaultProv) document.getElementById("inputProvince").value = defaultProv;
    document.getElementById("inputAbroadRegion").value = "";
  } else {
    document.getElementById("inputAbroadRegion").value = defaultProv || "";
  }

  document.getElementById("inputPlace").value = "";
  document.getElementById("inputDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("inputNote").value = "";
  document.getElementById("inputRemark").value = "";
  document.getElementById("inputImage").value = "";
  document.getElementById("inputImageFile").value = "";
  setTripImageInputLocked(false);
  setTripImagePreview("");
  setActiveTag(defaultCountry !== "ไทย" ? "ต่างประเทศ" : "");

  const modal = document.getElementById("tripModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function openEditModal(id) {
  const item = trips.find(tr => String(tr.id) === String(id));
  if (!item) return;

  clearFieldErrors(TRIP_ERROR_PAIRS);
  const country = (item.country || "ไทย").trim();
  const isThai = country === "ไทย" || country === "ประเทศไทย";

  document.getElementById("modalTitle").textContent = t("modalTitleEdit");
  document.getElementById("editId").value = item.id;
  document.getElementById("inputCountry").value = country;
  toggleLocationMode(country);

  if (isThai) {
    if (item.province) document.getElementById("inputProvince").value = item.province;
    document.getElementById("inputAbroadRegion").value = "";
  } else {
    document.getElementById("inputAbroadRegion").value = item.province || "";
  }

  document.getElementById("inputPlace").value = item.place || "";
  document.getElementById("inputDate").value = item.date || "";
  document.getElementById("inputNote").value = item.note || "";
  document.getElementById("inputRemark").value = item.remark || "";
  document.getElementById("inputImageFile").value = "";

  const rawImg = (item.image || "").trim();
  if (rawImg.startsWith("data:image/")) {
    pendingTripImageData = rawImg;
    setTripImageInputLocked(true);
  } else {
    pendingTripImageData = "";
    setTripImageInputLocked(false);
    document.getElementById("inputImage").value = rawImg;
  }

  setTripImagePreview(rawImg);
  setActiveTag(item.tag || "");

  const modal = document.getElementById("tripModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeTripModal() {
  const modal = document.getElementById("tripModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function handleDeleteTrip(id) {
  const target = trips.find(tr => String(tr.id) === String(id));
  if (!target) return;

  openPinModal({
    action: "delete",
    onConfirm: async (pin) => {
      trips = await mutateTrips({ action: "delete", pin, trip: target });
      renderAll();
      showToast(t("toastDeleted"));
    }
  });
}

function handleImageUpload(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const maxW = 1200;
      const scale = Math.min(1, maxW / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.78);

      pendingTripImageData = dataUrl;
      setTripImageInputLocked(true);
      setTripImagePreview(dataUrl);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ============================================================================
// Bootstrap & Strict Cloud Gatekeeper
// ============================================================================
async function bootApp() {
  const stateLoading = document.getElementById("stateLoading");
  const stateError = document.getElementById("stateConfigError");
  const mainContent = document.getElementById("mainContent");

  stateLoading.classList.remove("hidden");
  stateError.classList.add("hidden");
  mainContent.classList.add("hidden");

  try {
    const state = await fetchAppState();
    trips = state.trips;
    publicConfig = state.publicConfig;

    setSyncStatus(true);
    applyStaticTranslations();

    stateLoading.classList.add("hidden");
    mainContent.classList.remove("hidden");

    renderAll();

    if (!document.getElementById("thaiMapSvg").hasChildNodes()) {
      await initThailandMap({
        getStats,
        normalizeProvince,
        onSelectProvince: (provKey) => {
          if (selectedProvince === provKey) {
            selectedProvince = "";
            document.getElementById("filterProvince").value = "";
          } else {
            selectedProvince = provKey;
            document.getElementById("filterProvince").value = provKey;
          }
          renderAll();
        }
      });
    }
    updateThailandMapColors(getStats().provCounts, selectedProvince);

    if (!document.getElementById("worldMapSvg").hasChildNodes()) {
      await initWorldMap({ getStats });
    }
    updateWorldMapColors(getStats().countryCounts);
  } catch (err) {
    stateLoading.classList.add("hidden");
    stateError.classList.remove("hidden");
    setSyncStatus(false);
    document.getElementById("errorDetailCode").textContent = err.message;
    applyStaticTranslations();
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  initSharedLayout({
    activePage: "atlas",
    subtitleKey: "brandSub",
    rightActionHtml: `
      <button id="btnOpenAdd" type="button"
        class="btn-lift btn-add-cta h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-accent text-white text-xs sm:text-sm font-semibold hover:opacity-95 flex items-center gap-1.5 shadow-sm">
        <svg class="plus-icon w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
        </svg>
        <span data-i18n="btnAddTrip">เพิ่มทริป</span>
      </button>
    `,
    onLangChange: () => {
      if (!document.getElementById("mainContent").classList.contains("hidden")) {
        renderAll();
      }
    }
  });

  document.getElementById("btnRetryConnect").onclick = bootApp;

  // Tab Switching
  const tabTh = document.getElementById("tabThailand");
  const tabWd = document.getElementById("tabWorld");
  tabTh.onclick = () => {
    tabTh.classList.add("bg-accent", "text-white");
    tabTh.classList.remove("text-[var(--text-secondary)]");
    tabWd.classList.remove("bg-accent", "text-white");
    tabWd.classList.add("text-[var(--text-secondary)]");
    document.getElementById("viewThailand").classList.remove("hidden");
    document.getElementById("viewWorld").classList.add("hidden");
  };
  tabWd.onclick = () => {
    tabWd.classList.add("bg-accent", "text-white");
    tabWd.classList.remove("text-[var(--text-secondary)]");
    tabTh.classList.remove("bg-accent", "text-white");
    tabTh.classList.add("text-[var(--text-secondary)]");
    document.getElementById("viewWorld").classList.remove("hidden");
    document.getElementById("viewThailand").classList.add("hidden");
  };

  // Modal Triggers
  document.getElementById("btnOpenAdd").onclick = () => openAddModal("ไทย", selectedProvince);
  document.getElementById("btnQuickAddProv").onclick = () => openAddModal("ไทย", selectedProvince || "กรุงเทพมหานคร");
  document.getElementById("btnAddAbroad").onclick = () => openAddModal("ญี่ปุ่น", "");
  document.getElementById("btnCloseModal").onclick = closeTripModal;
  document.getElementById("btnCancelModal").onclick = closeTripModal;
  const tripModal = document.getElementById("tripModal");
  tripModal.onclick = (e) => {
    if (e.target === tripModal) closeTripModal();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !tripModal.classList.contains("hidden")) {
      // ถ้า #pinModal เปิดซ้อนอยู่ ให้ปิด #pinModal ก่อน ไม่ปิด #tripModal
      const pinModal = document.getElementById("pinModal");
      if (pinModal && !pinModal.classList.contains("hidden")) return;
      // ถ้า #travelReplayOverlay เปิดซ้อนอยู่ ให้ปิด ก่อน ไม่ปิด #tripModal
      const replayOverlay = document.getElementById("travelReplayOverlay");
      if (replayOverlay && !replayOverlay.classList.contains("hidden")) return;
      closeTripModal();
    }
  });
  const btnOpenReplay = document.getElementById("btnOpenReplay");
  if (btnOpenReplay) {
    btnOpenReplay.onclick = () => openTravelReplay({ trips, normalizeProvince });
  }

  bindRealTimeClear([
    ["inputCountry", "errCountry", "change"],
    ["inputProvince", "errProvince", "change"],
    ["inputAbroadRegion", "errAbroadRegion", "input"],
    ["inputPlace", "errPlace", "input"],
    ["inputDate", "errDate", "change"]
  ]);

  document.getElementById("inputCountry").addEventListener("change", e => toggleLocationMode(e.target.value));
  document.getElementById("inputImageFile").addEventListener("change", e => handleImageUpload(e.target.files[0]));
  document.getElementById("inputImage").addEventListener("input", e => {
    const url = e.target.value.trim();
    pendingTripImageData = "";
    setTripImagePreview(url);
  });

  document.getElementById("btnRemoveTripImage").onclick = () => {
    pendingTripImageData = "";
    document.getElementById("inputImage").value = "";
    document.getElementById("inputImageFile").value = "";
    setTripImageInputLocked(false);
    setTripImagePreview("");
  };

  // Submit Trip Form -> Validate -> Open Shared PIN Modal
  document.getElementById("tripForm").onsubmit = (e) => {
    e.preventDefault();
    if (!validateTripForm()) return;

    const editId = document.getElementById("editId").value;
    const country = document.getElementById("inputCountry").value.trim() || "ไทย";
    const isThai = ["ไทย", "ประเทศไทย"].includes(country);
    const provinceOrRegion = isThai
      ? document.getElementById("inputProvince").value
      : document.getElementById("inputAbroadRegion").value.trim();

    const tripObj = {
      id: editId ? Number(editId) : Date.now(),
      country: isThai ? "ไทย" : country,
      province: provinceOrRegion,
      place: document.getElementById("inputPlace").value.trim(),
      date: document.getElementById("inputDate").value,
      tag: document.getElementById("inputTag").value.trim(),
      note: document.getElementById("inputNote").value.trim(),
      remark: document.getElementById("inputRemark").value.trim(),
      image: pendingTripImageData || document.getElementById("inputImage").value.trim()
    };

    const action = editId ? "update" : "create";
    openPinModal({
      action,
      onConfirm: async (pin) => {
        trips = await mutateTrips({ action, pin, trip: tripObj });
        renderAll();
        closeTripModal();
        showToast(t("toastSaved"));
      }
    });
  };

  // Timeline Filters
  document.getElementById("searchInput").addEventListener("input", renderAll);
  document.getElementById("filterProvince").addEventListener("change", e => {
    selectedProvince = e.target.value.startsWith("COUNTRY:") ? "" : e.target.value;
    renderAll();
  });
  document.getElementById("filterTag").addEventListener("change", renderAll);
  document.getElementById("sortOrder").addEventListener("change", renderAll);
  document.getElementById("btnResetFilter").onclick = () => {
    selectedProvince = "";
    document.getElementById("filterProvince").value = "";
    renderAll();
  };

  await bootApp();
});
