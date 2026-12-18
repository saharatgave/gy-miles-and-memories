// ============================================================================
// Core Form Validation Module (js/core/validation.js)
// - ใช้ร่วมกันได้ทุกฟอร์มในเว็บ (เช่น ฟอร์มเพิ่มทริป, ฟอร์มโพสต์รูป, Popup รหัสผ่าน)
// ============================================================================

export function setFieldError(inputEl, errEl, message) {
  if (!errEl) return;
  if (message) {
    errEl.innerHTML = `<span>⚠</span><span>${message}</span>`;
    errEl.classList.add("show");
    if (inputEl) {
      inputEl.classList.remove("field-invalid", "tag-group-invalid");
      void inputEl.offsetWidth; // trigger reflow ให้แอนิเมชันสั่นเล่นซ้ำได้
      const invalidCls = inputEl.dataset.errorGroup === "true" || inputEl.id === "tagSelector"
        ? "tag-group-invalid"
        : "field-invalid";
      inputEl.classList.add(invalidCls);
    }
  } else {
    errEl.classList.remove("show");
    errEl.textContent = "";
    if (inputEl) inputEl.classList.remove("field-invalid", "tag-group-invalid");
  }
}

export function clearFieldErrors(pairs) {
  pairs.forEach(([inputId, errId]) => {
    setFieldError(document.getElementById(inputId), document.getElementById(errId), "");
  });
}

export function bindRealTimeClear(triples) {
  triples.forEach(([inputId, errId, evt]) => {
    const el = document.getElementById(inputId);
    if (el) {
      el.addEventListener(evt, () => {
        setFieldError(el, document.getElementById(errId), "");
      });
    }
  });
}
