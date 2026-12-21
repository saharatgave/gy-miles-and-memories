// ============================================================================
// PostsService.gs — จัดการชีต "Posts" และอัปโหลดรูปลง Google Drive (ระบบฟีดรูปภาพ)
// คอลัมน์: id | date | location | caption | images | created_at | updated_at | created_by | updated_by
// - รูปที่อัปโหลดแบบ Data URL (Base64) จะถูกเซฟลงโฟลเดอร์ "GY_Feed_Photos" ใน Google Drive
//   แล้วเก็บเฉพาะ URL สั้นๆ ลงในชีต Posts เพื่อไม่ให้เกินลิมิต 50,000 ตัวอักษรของ Google Sheet
// ============================================================================

function readAllPosts_(ss) {
  const sheet = ensurePostsSheet_(ss);
  if (sheet.getLastRow() <= 1) return [];

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  return data.slice(1)
    .filter(row => row[0] !== "")
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => {
        let val = row[i];
        if (h === "date" && val instanceof Date) {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
        } else if ((h === "created_at" || h === "updated_at") && val instanceof Date) {
          val = val.toISOString();
        }
        obj[h] = val !== undefined && val !== null ? val : "";
      });

      // แปลงคอลัมน์ images (JSON string array) กลับเป็น Array
      try {
        obj.images = obj.images ? JSON.parse(obj.images) : [];
        if (!Array.isArray(obj.images)) obj.images = [];
      } catch (e) {
        obj.images = obj.images ? [String(obj.images)] : [];
      }
      return obj;
    })
    .sort((a, b) => {
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return Date.parse(b.updated_at) - Date.parse(a.updated_at);
    });
}

function handlePostMutation_(ss, payload) {
  const action = String(payload.action || "").trim();
  const post = payload.post;
  const sheet = ensurePostsSheet_(ss);

  if (action === "create" && post) {
    const savedUrls = savePostImagesToDrive_(post.images || []);
    const now = new Date().toISOString();
    const actor = String(post.actor || "").trim();
    const row = [
      post.id || Date.now(),
      post.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"),
      post.location || "",
      post.caption || "",
      JSON.stringify(savedUrls),
      now,
      now,
      actor, // created_by
      actor  // updated_by
    ];
    sheet.appendRow(row);
  } else if (action === "update" && post && post.id) {
    const savedUrls = savePostImagesToDrive_(post.images || []);
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(post.id)) {
        // หารูปเก่าที่ถูกกด ✕ ลบออก แล้วสั่งลบออกจาก Drive
        let oldUrls = [];
        try { oldUrls = data[i][4] ? JSON.parse(data[i][4]) : []; } catch (e) {}
        if (Array.isArray(oldUrls)) {
          oldUrls.forEach(u => {
            if (u && !savedUrls.includes(u)) trashDriveFileByUrl_(u);
          });
        }

        const oldCreatedAt = data[i][5] instanceof Date
          ? data[i][5].toISOString()
          : String(data[i][5] || "").trim();
        const oldCreatedBy = String(data[i][7] || "").trim();
        const actor = String(post.actor || "").trim();

        const updatedRow = [
          post.id,
          post.date || "",
          post.location || "",
          post.caption || "",
          JSON.stringify(savedUrls),
          oldCreatedAt,
          new Date().toISOString(),
          oldCreatedBy || actor, // คง created_by เดิมไว้
          actor                  // อัปเดต updated_by เป็นคนแก้ไขล่าสุด
        ];
        sheet.getRange(i + 1, 1, 1, POST_HEADERS.length).setValues([updatedRow]);
        break;
      }
    }
  } else if (action === "delete" && post && post.id) {
    const data = sheet.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]) === String(post.id)) {
        // ลบรูปทั้งหมดในโพสต์นี้ออกจาก Drive
        let oldUrls = [];
        try { oldUrls = data[i][4] ? JSON.parse(data[i][4]) : []; } catch (e) {}
        if (Array.isArray(oldUrls)) {
          oldUrls.forEach(u => trashDriveFileByUrl_(u));
        }

        sheet.deleteRow(i + 1);
        break;
      }
    }
  } else {
    return jsonResponse_({ ok: false, error: "INVALID_ACTION" });
  }

  SpreadsheetApp.flush();
  return jsonResponse_({ ok: true, posts: readAllPosts_(ss) });
}

/**
 * ตรวจสอบรายการรูปในโพสต์:
 * - ถ้ารูปเป็น URL ปกติ (http/https) จะเก็บไว้ตามเดิม
 * - ถ้ารูปเป็น Base64 Data URL จะเซฟไฟล์ลง Google Drive โฟลเดอร์ GY_Feed_Photos แล้วคืน URL รูปภาพ
 */
function savePostImagesToDrive_(imagesList) {
  if (!Array.isArray(imagesList) || imagesList.length === 0) return [];
  let folder = null;

  return imagesList.map((img, idx) => {
    const str = String(img || "").trim();
    if (!str) return "";
    if (!str.startsWith("data:image/")) return str;

    if (!folder) folder = getOrCreateDriveSubFolder_("Post");

    const match = str.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return "";

    const mimeType = match[1];
    const ext = mimeType.split("/")[1] || "jpg";
    const bytes = Utilities.base64Decode(match[2]);
    const fileName = `gy_post_${Date.now()}_${idx}.${ext}`;
    const blob = Utilities.newBlob(bytes, mimeType, fileName);

    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    // ใช้ลิงก์ thumbnail ความละเอียดสูงของ Google Drive เพื่อให้แสดงในแท็ก <img> ได้เสถียร
    return `https://lh3.googleusercontent.com/d/${file.getId()}=w1600`;
  }).filter(Boolean);
}
