// ============================================================================
// Feed Feature Controller (js/features/feed/feed-app.js)
// ระบบที่ 2: ฟีดรูปภาพสไตล์ Facebook (แสดง / เพิ่ม / แก้ไข / ลบโพสต์ + Google Drive)
// ============================================================================

import { APP_CONFIG } from "../../core/config.js";
import { fetchPostsState, mutatePosts } from "../../core/api.js";
import { t, applyStaticTranslations } from "../../core/i18n.js";
import { setFieldError, clearFieldErrors, bindRealTimeClear } from "../../core/validation.js";
import {
  initSharedLayout,
  openPinModal,
  showToast,
  updateLoveDaysBadge,
  setSyncStatus
} from "../../core/layout.js";
import { compressMultipleFiles } from "./feed-media.js";
import { renderFeedList, initLightbox } from "./feed-ui.js";

let posts = [];
let publicConfig = { annivDate: APP_CONFIG.FALLBACK_ANNIV_DATE };
let draftImages = [];
let lightbox = null;

const POST_ERROR_PAIRS = [
  ["postDate", "errPostDate"],
  ["postCaption", "errPostCaption"]
];

function renderFeed() {
  updateLoveDaysBadge(publicConfig.annivDate);
  renderFeedList({
    posts,
    searchQuery: document.getElementById("feedSearchInput").value,
    onEdit: openEditPostModal,
    onDelete: handleDeletePost,
    onOpenLightbox: (imgs, idx) => lightbox.open(imgs, idx)
  });
}

function renderDraftThumbnails() {
  const grid = document.getElementById("postPhotoPreviewGrid");
  if (draftImages.length === 0) {
    grid.innerHTML = "";
    grid.classList.add("hidden");
    return;
  }
  grid.classList.remove("hidden");
  grid.innerHTML = draftImages.map((src, idx) => `
    <div class="upload-thumb">
      <img src="${src}" alt="Preview ${idx + 1}" />
      <button type="button" data-remove-img="${idx}" class="upload-thumb-remove" aria-label="Remove">✕</button>
    </div>
  `).join("");

  grid.querySelectorAll("[data-remove-img]").forEach(btn => {
    btn.onclick = () => {
      draftImages.splice(Number(btn.dataset.removeImg), 1);
      renderDraftThumbnails();
    };
  });
}

function openCreatePostModal() {
  clearFieldErrors(POST_ERROR_PAIRS);
  document.getElementById("postModalTitle").textContent = t("postModalAdd");
  document.getElementById("postEditId").value = "";
  document.getElementById("postDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("postLocation").value = "";
  document.getElementById("postCaption").value = "";
  document.getElementById("postPhotoUrlInput").value = "";
  document.getElementById("postPhotoFileInput").value = "";
  draftImages = [];
  renderDraftThumbnails();

  const modal = document.getElementById("postModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function openEditPostModal(id) {
  const item = posts.find(p => String(p.id) === String(id));
  if (!item) return;

  clearFieldErrors(POST_ERROR_PAIRS);
  document.getElementById("postModalTitle").textContent = t("postModalEdit");
  document.getElementById("postEditId").value = item.id;
  document.getElementById("postDate").value = item.date || "";
  document.getElementById("postLocation").value = item.location || "";
  document.getElementById("postCaption").value = item.caption || "";
  document.getElementById("postPhotoUrlInput").value = "";
  document.getElementById("postPhotoFileInput").value = "";
  draftImages = Array.isArray(item.images) ? [...item.images] : [];
  renderDraftThumbnails();

  const modal = document.getElementById("postModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closePostModal() {
  const modal = document.getElementById("postModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function validatePostForm() {
  clearFieldErrors(POST_ERROR_PAIRS);
  let valid = true;

  const dateEl = document.getElementById("postDate");
  const captionEl = document.getElementById("postCaption");

  if (!dateEl.value.trim()) {
    setFieldError(dateEl, document.getElementById("errPostDate"), t("errRequiredDate"));
    valid = false;
  }

  if (!captionEl.value.trim() && draftImages.length === 0) {
    setFieldError(captionEl, document.getElementById("errPostCaption"), t("errRequiredCaptionOrPhoto"));
    valid = false;
  }

  return valid;
}

function handleDeletePost(id) {
  const target = posts.find(p => String(p.id) === String(id));
  if (!target) return;

  openPinModal({
    action: "delete",
    onConfirm: async (pin) => {
      posts = await mutatePosts({ action: "delete", pin, post: target });
      renderFeed();
      showToast(t("toastPostDeleted"));
    }
  });
}

async function bootFeed() {
  const stateLoading = document.getElementById("stateLoading");
  const stateError = document.getElementById("stateConfigError");
  const mainContent = document.getElementById("mainContent");

  stateLoading.classList.remove("hidden");
  stateError.classList.add("hidden");
  mainContent.classList.add("hidden");

  try {
    const state = await fetchPostsState();
    posts = state.posts;
    publicConfig = state.publicConfig;

    setSyncStatus(true);
    applyStaticTranslations();

    stateLoading.classList.add("hidden");
    mainContent.classList.remove("hidden");
    renderFeed();
  } catch (err) {
    stateLoading.classList.add("hidden");
    stateError.classList.remove("hidden");
    setSyncStatus(false);
    document.getElementById("errorDetailCode").textContent = err.message;
    applyStaticTranslations();
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // disabled btn post ไว้ก่อน
  initSharedLayout({
    activePage: "feed",
    subtitleKey: "feedSub",
    maxWidthClass: "max-w-3xl",
    rightActionHtml: `
      <button id="btnOpenNewPost" type="button"
        class="btn-lift btn-add-cta h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-accent text-white text-xs sm:text-sm font-semibold hover:opacity-95 flex items-center gap-1.5 shadow-sm">
        <svg class="plus-icon w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
        </svg>
        <span data-i18n="btnNewPost">โพสต์ใหม่</span>
      </button>
    `,
    onLangChange: () => {
      if (!document.getElementById("mainContent").classList.contains("hidden")) {
        renderFeed();
      }
    }
  });

  lightbox = initLightbox();

  document.getElementById("btnRetryConnect").onclick = bootFeed;
  document.getElementById("btnOpenNewPost").onclick = openCreatePostModal;
  document.getElementById("btnClosePostModal").onclick = closePostModal;
  document.getElementById("btnCancelPostModal").onclick = closePostModal;
  const postModal = document.getElementById("postModal");
  postModal.onclick = (e) => {
    if (e.target === postModal) closePostModal();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !postModal.classList.contains("hidden")) {
      const pinModal = document.getElementById("pinModal");
      if (pinModal && !pinModal.classList.contains("hidden")) return;
      closePostModal();
    }
  });
  document.getElementById("feedSearchInput").addEventListener("input", renderFeed);

  bindRealTimeClear([
    ["postDate", "errPostDate", "change"],
    ["postCaption", "errPostCaption", "input"]
  ]);

  // Multi-file photo upload
  document.getElementById("postPhotoFileInput").addEventListener("change", async (e) => {
    const compressed = await compressMultipleFiles(e.target.files);
    if (compressed.length > 0) {
      draftImages.push(...compressed);
      renderDraftThumbnails();
      setFieldError(document.getElementById("postCaption"), document.getElementById("errPostCaption"), "");
    }
    e.target.value = "";
  });

  // Add photo by URL
  document.getElementById("btnAddPhotoUrl").onclick = () => {
    const urlInput = document.getElementById("postPhotoUrlInput");
    const val = urlInput.value.trim();
    if (!val) return;
    draftImages.push(val);
    urlInput.value = "";
    renderDraftThumbnails();
    setFieldError(document.getElementById("postCaption"), document.getElementById("errPostCaption"), "");
  };

  // Submit Post -> Validate -> Open Shared PIN Modal
  document.getElementById("postForm").onsubmit = (e) => {
    e.preventDefault();
    if (!validatePostForm()) return;

    const editId = document.getElementById("postEditId").value;
    const postObj = {
      id: editId ? Number(editId) : Date.now(),
      date: document.getElementById("postDate").value,
      location: document.getElementById("postLocation").value.trim(),
      caption: document.getElementById("postCaption").value.trim(),
      images: [...draftImages]
    };

    const action = editId ? "update" : "create";
    openPinModal({
      action,
      onConfirm: async (pin) => {
        posts = await mutatePosts({ action, pin, post: postObj });
        renderFeed();
        closePostModal();
        showToast(t("toastPostSaved"));
      }
    });
  };

  await bootFeed();
});
