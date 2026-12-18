// ============================================================================
// Feed Media Module (js/features/feed/feed-media.js)
// - ย่อขนาดรูปหลายใบพร้อมกันฝั่งหน้าเว็บก่อนอัปโหลดขึ้น Google Drive
// ============================================================================

export function compressImageFile(file, maxWidth = 1200, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("READ_FILE_ERROR"));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("INVALID_IMAGE"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function compressMultipleFiles(fileList) {
  const files = Array.from(fileList || []).filter(f => f.type.startsWith("image/"));
  const results = [];
  for (const file of files) {
    try {
      const dataUrl = await compressImageFile(file);
      results.push(dataUrl);
    } catch (e) {
      // ข้ามไฟล์ที่อ่านไม่ได้
    }
  }
  return results;
}
