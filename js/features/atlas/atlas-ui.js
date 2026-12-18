// ============================================================================
// UI Rendering & Helper Module
// ============================================================================

import { openImageLightbox } from "../../core/layout.js";
import { APP_CONFIG, DROPDOWN_CONFIG } from "../../core/config.js";
import { t, getLang, getProvinceLabel, getCountryLabel, getCategoryLabel } from "../../core/i18n.js";

export function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseTags(tagVal) {
  return String(tagVal || "").split(",").map(s => s.trim()).filter(Boolean);
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return "-";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return dateStr;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);

  if (getLang() === "en") {
    const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d} ${monthsEn[m] || parts[1]} ${y}`;
  }
  const monthsTh = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  return `${d} ${monthsTh[m] || parts[1]} ${y}`;
}

export function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("opacity-0", "pointer-events-none");
  el.classList.add("opacity-100");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.classList.add("opacity-0", "pointer-events-none");
    el.classList.remove("opacity-100");
  }, 2800);
}

export function updateLoveDaysBadge(annivDateStr) {
  const start = new Date(annivDateStr || APP_CONFIG.FALLBACK_ANNIV_DATE);
  const now = new Date();
  const diff = Math.max(1, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
  document.getElementById("loveDaysBadge").textContent = `♥ ${diff.toLocaleString()} ${t("daysUnit")}`;
}

export function renderKPIs(stats) {
  document.getElementById("kpiProvinces").textContent = `${stats.visitedProvs.length} / 77`;
  document.getElementById("kpiThaiTrips").textContent = `${stats.thaiTrips.length} ${t("unitTimes")}`;
  document.getElementById("kpiAbroadTrips").textContent = `${stats.abroadTrips.length} ${t("unitTimes")}`;
  document.getElementById("worldThaiCount").textContent = stats.thaiTrips.length;

  if (stats.latest) {
    document.getElementById("kpiLatestPlace").textContent = stats.latest.place;
  }
}

export function populateConfigDropdowns(trips) {
  const lang = getLang();

  const countrySelect = document.getElementById("inputCountry");
  const currentCountryVal = countrySelect.value || "ไทย";
  countrySelect.innerHTML = DROPDOWN_CONFIG.countries
    .map(c => `<option value="${escapeHtml(c.value)}">${escapeHtml(lang === "en" ? c.en : c.th)}</option>`)
    .join("");
  countrySelect.value = currentCountryVal;

  const provSelect = document.getElementById("inputProvince");
  const currentProvVal = provSelect.value || "กรุงเทพมหานคร";
  provSelect.innerHTML = DROPDOWN_CONFIG.provinces
    .map(p => `<option value="${escapeHtml(p.value)}">${escapeHtml(lang === "en" ? p.en : p.th)}</option>`)
    .join("");
  provSelect.value = currentProvVal;

  const tagSelector = document.getElementById("tagSelector");
  const currentTags = parseTags(document.getElementById("inputTag").value);
  tagSelector.innerHTML = DROPDOWN_CONFIG.categories
    .map(cat => {
      const label = `${cat.icon} ${lang === "en" ? cat.en : cat.th}`;
      const activeCls = currentTags.includes(cat.value) ? "active" : "";
      return `<button type="button" class="tag-pill ${activeCls}" data-tag="${escapeHtml(cat.value)}">${escapeHtml(label)}</button>`;
    })
    .join("");

  const filterTag = document.getElementById("filterTag");
  const prevFilterTag = filterTag.value;
  filterTag.innerHTML =
    `<option value="">${escapeHtml(t("filterAllCategories"))}</option>` +
    DROPDOWN_CONFIG.categories
      .map(cat => `<option value="${escapeHtml(cat.value)}">${escapeHtml(cat.icon + " " + (lang === "en" ? cat.en : cat.th))}</option>`)
      .join("");
  filterTag.value = prevFilterTag;

  const filterProv = document.getElementById("filterProvince");
  const prevFilterProv = filterProv.value;
  const abroadCountries = [...new Set(trips.map(tr => (tr.country || "ไทย").trim()).filter(c => c !== "ไทย"))];

  let locHtml = `<option value="">${escapeHtml(t("filterAllLocations"))}</option>`;
  if (abroadCountries.length > 0) {
    locHtml += `<optgroup label="${escapeHtml(t("filterGroupAbroad"))}">`;
    abroadCountries.forEach(c => {
      locHtml += `<option value="COUNTRY:${escapeHtml(c)}">🌍 ${escapeHtml(getCountryLabel(c))}</option>`;
    });
    locHtml += `</optgroup>`;
  }
  locHtml += `<optgroup label="${escapeHtml(t("filterGroupThai"))}">`;
  DROPDOWN_CONFIG.provinces.forEach(p => {
    locHtml += `<option value="${escapeHtml(p.value)}">${escapeHtml(lang === "en" ? p.en : p.th)}</option>`;
  });
  locHtml += `</optgroup>`;

  filterProv.innerHTML = locHtml;
  filterProv.value = prevFilterProv;
}

export function compareTrips(a, b, sortOrder = "desc") {
  const dateCmp = a.date.localeCompare(b.date);
  if (dateCmp !== 0) {
    return sortOrder === "desc" ? -dateCmp : dateCmp;
  }

  const updatedCmp = Date.parse(a.updated_at) - Date.parse(b.updated_at);
  return sortOrder === "desc" ? -updatedCmp : updatedCmp;
}

export function renderTimelineList({ trips, normalizeProvince, onEdit, onDelete }) {
  const listEl = document.getElementById("timelineList");
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const provFilter = document.getElementById("filterProvince").value;
  const tagFilter = document.getElementById("filterTag").value;
  const sortOrder = document.getElementById("sortOrder").value;

  let filtered = trips.filter(tr => {
    const isThai = (tr.country || "ไทย").trim() === "ไทย";
    if (provFilter) {
      if (provFilter.startsWith("COUNTRY:")) {
        if ((tr.country || "").trim() !== provFilter.replace("COUNTRY:", "")) return false;
      } else if (!isThai || normalizeProvince(tr.province) !== provFilter) {
        return false;
      }
    }
    if (tagFilter && !parseTags(tr.tag).includes(tagFilter)) return false;
    if (query) {
      const hay = `${tr.place} ${tr.province} ${tr.country} ${tr.note} ${tr.remark || ""} ${tr.tag}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => compareTrips(a, b, sortOrder));

  document.getElementById("timelineCount").textContent = filtered.length;
  document.getElementById("btnResetFilter").classList.toggle("hidden", !provFilter);

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-10 text-xs text-[var(--text-muted)]">
        ${escapeHtml(t("emptyTimeline"))}
      </div>`;
    return;
  }

  listEl.innerHTML = filtered.map(tr => {
    const isThai = (tr.country || "ไทย").trim() === "ไทย";
    const locLabel = isThai
      ? getProvinceLabel(tr.province)
      : `🌍 ${getCountryLabel(tr.country)}${tr.province ? ` • ${tr.province}` : ""}`;

    const tagBadge = parseTags(tr.tag)
      .map(tg => `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-accentSoft text-accent">${escapeHtml(getCategoryLabel(tg))}</span>`)
      .join("");

    const noteHtml = tr.note
      ? `<p class="text-xs text-[var(--text-secondary)] mt-2 pl-2.5 border-l-2 border-[var(--accent)]">${escapeHtml(tr.note)}</p>`
      : "";

    const remarkHtml = tr.remark
      ? `<div class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-subtle text-[11px] text-[var(--text-secondary)]">
           <span class="font-semibold text-[var(--text-muted)]">Remark:</span>
           <span>${escapeHtml(tr.remark)}</span>
         </div>`
      : "";

    const imgHtml = tr.image
      ? `<div class="mt-2.5 relative group overflow-hidden rounded-xl border border-[var(--border)] cursor-zoom-in"
             data-view-img="${escapeHtml(tr.image)}" data-view-title="${escapeHtml(tr.place)}">
           <img src="${escapeHtml(tr.image)}" alt="${escapeHtml(tr.place)}" loading="lazy" referrerpolicy="no-referrer"
             onerror="this.parentElement.style.display='none'"
             class="w-full max-h-44 object-cover block transition-transform duration-300 group-hover:scale-[1.03]" />
           <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
             🔍 view
           </span>
         </div>`
      : "";

    return `
      <article class="memory-card p-3.5 rounded-xl border border-[var(--border)] bg-page/50 hover:border-[var(--accent)]">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center flex-wrap gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span class="font-num">${formatDisplayDate(tr.date)}</span>
              <span>•</span>
              <span class="font-semibold text-[var(--text-secondary)]">${escapeHtml(locLabel)}</span>
              ${tagBadge}
            </div>
            <h3 class="text-sm font-bold mt-1 leading-snug">${escapeHtml(tr.place)}</h3>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-edit="${tr.id}" class="px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:bg-subtle hover:text-accent">${escapeHtml(t("btnEdit"))}</button>
            <button type="button" data-del="${tr.id}" class="px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-muted)] hover:bg-subtle hover:text-rose-500">${escapeHtml(t("btnDelete"))}</button>
          </div>
        </div>
        ${noteHtml}
        ${remarkHtml}
        ${imgHtml}
      </article>
    `;
  }).join("");

  listEl.querySelectorAll("[data-edit]").forEach(btn => {
    btn.onclick = () => onEdit(Number(btn.dataset.edit));
  });
  listEl.querySelectorAll("[data-del]").forEach(btn => {
    btn.onclick = () => onDelete(Number(btn.dataset.del));
  });
  listEl.querySelectorAll("[data-view-img]").forEach(el => {
    el.onclick = () => openImageLightbox(el.dataset.viewImg, el.dataset.viewTitle);
  });
}

export function renderCountryChips(countryCounts) {
  const container = document.getElementById("countrySummaryChips");
  const entries = Object.entries(countryCounts).sort((a, b) => b[1] - a[1]);
  container.innerHTML = entries.map(([country, count]) => `
    <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-subtle border border-[var(--border)] text-xs font-semibold">
      <span>${country === "ไทย" ? "🇹🇭" : "✈️"} ${escapeHtml(getCountryLabel(country))}</span>
      <span class="font-num text-accent">${count} ${escapeHtml(t("unitTimes"))}</span>
    </span>
  `).join("");
}
