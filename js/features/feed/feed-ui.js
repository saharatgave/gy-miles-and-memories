// ============================================================================
// Feed UI Module (js/features/feed/feed-ui.js)
// - วาดการ์ดโพสต์สไตล์ Facebook, จัดเรียง Photo Grid 1-4+ รูป และ Lightbox ดูรูปเต็ม
// ============================================================================

import { getOriginalImageUrl } from "../../core/layout.js";
import { t, getLang } from "../../core/i18n.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(dateStr) {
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

function renderPhotoGridHtml(postId, images) {
  if (!Array.isArray(images) || images.length === 0) return "";
  const count = images.length;
  const gridClass = count === 1 ? "count-1" : count === 2 ? "count-2" : count === 3 ? "count-3" : "count-4";
  const visible = images.slice(0, 4);

  const itemsHtml = visible.map((src, idx) => {
    const extraCount = idx === 3 && count > 4 ? count - 4 : 0;
    return `
      <div class="feed-photo-item" data-lightbox-post="${postId}" data-lightbox-idx="${idx}">
        <img src="${escapeHtml(src)}" alt="Memory photo ${idx + 1}" loading="lazy" referrerpolicy="no-referrer" />
        ${extraCount > 0 ? `<div class="feed-photo-more">+${extraCount}</div>` : ""}
      </div>
    `;
  }).join("");

  return `<div class="feed-photo-grid ${gridClass} mt-3">${itemsHtml}</div>`;
}

export function renderFeedList({ posts, searchQuery, onEdit, onDelete, onOpenLightbox }) {
  const container = document.getElementById("feedList");
  const countEl = document.getElementById("feedCount");
  const q = (searchQuery || "").trim().toLowerCase();

  const filtered = posts.filter(p => {
    if (!q) return true;
    const hay = `${p.caption || ""} ${p.location || ""} ${p.date || ""}`.toLowerCase();
    return hay.includes(q);
  });

  if (countEl) countEl.textContent = filtered.length;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="bg-surface border border-[var(--border)] rounded-2xl p-10 text-center space-y-2 animate-fade col-span-full">
        <div class="text-3xl">📸</div>
        <h3 class="text-sm font-bold">${escapeHtml(t("feedEmptyTitle"))}</h3>
        <p class="text-xs text-[var(--text-muted)]">${escapeHtml(t("feedEmptySub"))}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(post => {
    const locHtml = post.location
      ? `<span class="text-[var(--text-muted)]">•</span><span class="text-accent font-medium">📍 ${escapeHtml(post.location)}</span>`
      : "";
    const captionHtml = post.caption
      ? `<p class="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-line mt-3">${escapeHtml(post.caption)}</p>`
      : "";

    return `
      <article class="memory-card bg-surface border border-[var(--border)] rounded-2xl p-4 sm:p-5 animate-fade">
        <!-- Card Header -->
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-full bg-accentSoft border border-[var(--accent)]/30 text-accent font-num font-extrabold text-xs flex items-center justify-center shrink-0">
              GY
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold truncate">Gave &amp; Yo</div>
              <div class="flex items-center flex-wrap gap-1.5 text-[11px] text-[var(--text-muted)]">
                <span class="font-num">${formatDate(post.date)}</span>
                ${locHtml}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-edit-post="${post.id}"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:bg-subtle hover:text-accent">
              ${escapeHtml(t("btnEdit"))}
            </button>
            <button type="button" data-del-post="${post.id}"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[var(--text-muted)] hover:bg-subtle hover:text-rose-500">
              ${escapeHtml(t("btnDelete"))}
            </button>
          </div>
        </div>

        <!-- Caption -->
        ${captionHtml}

        <!-- Adaptive Photo Grid -->
        ${renderPhotoGridHtml(post.id, post.images || [])}
      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-edit-post]").forEach(btn => {
    btn.onclick = () => onEdit(btn.dataset.editPost);
  });
  container.querySelectorAll("[data-del-post]").forEach(btn => {
    btn.onclick = () => onDelete(btn.dataset.delPost);
  });
  container.querySelectorAll("[data-lightbox-post]").forEach(el => {
    el.onclick = () => {
      const post = filtered.find(p => String(p.id) === String(el.dataset.lightboxPost));
      if (post && Array.isArray(post.images)) {
        onOpenLightbox(post.images, Number(el.dataset.lightboxIdx) || 0);
      }
    };
  });
}

// ============================================================================
// Fullscreen Photo Lightbox
// ============================================================================
let lbImages = [];
let lbIndex = 0;

function updateLightboxView() {
  const imgEl = document.getElementById("lightboxImg");
  const counterEl = document.getElementById("lightboxCounter");
  const prevBtn = document.getElementById("btnLightboxPrev");
  const nextBtn = document.getElementById("btnLightboxNext");

  if (!lbImages.length) return;
  imgEl.src = lbImages[lbIndex];
  const rawBtn = document.getElementById("btnFeedLightboxRaw");
  if (rawBtn) rawBtn.href = getOriginalImageUrl(lbImages[lbIndex]);
  counterEl.textContent = `${lbIndex + 1} / ${lbImages.length}`;

  const showNav = lbImages.length > 1;
  prevBtn.classList.toggle("hidden", !showNav);
  nextBtn.classList.toggle("hidden", !showNav);
}

export function initLightbox() {
  const modal = document.getElementById("photoLightbox");
  const close = () => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  };

  document.getElementById("btnCloseLightbox").onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };

  document.getElementById("btnLightboxPrev").onclick = (e) => {
    e.stopPropagation();
    lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length;
    updateLightboxView();
  };
  document.getElementById("btnLightboxNext").onclick = (e) => {
    e.stopPropagation();
    lbIndex = (lbIndex + 1) % lbImages.length;
    updateLightboxView();
  };

  document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("hidden")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft" && lbImages.length > 1) {
      lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length;
      updateLightboxView();
    }
    if (e.key === "ArrowRight" && lbImages.length > 1) {
      lbIndex = (lbIndex + 1) % lbImages.length;
      updateLightboxView();
    }
  });

  return {
    open: (images, startIndex = 0) => {
      lbImages = images;
      lbIndex = startIndex;
      updateLightboxView();
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }
  };
}
