// ============================================================================
// Google Apps Script — Main Router (Code.gs)
// โปรเจกต์: GY | Miles & Memories (Modular Multi-System Backend)
// - รับคำสั่งจากทุกหน้าเว็บแล้วส่งต่อไปยัง Service ที่เกี่ยวข้อง:
//     * resource = "trips" (ค่าเริ่มต้น) -> TripsService.gs
//     * resource = "posts"              -> PostsService.gs
// - ตรวจสอบรหัส PIN จากชีต "Config" ที่จุดเดียว (Fail-Closed + Rate Limit Lockout)
// ============================================================================

const PIN_GUARD_PROP_KEY = "PIN_GUARD_STATE";
const PIN_MAX_FAILS = 5;              // กรอกผิดได้สูงสุด 5 ครั้ง
const PIN_WINDOW_MS = 10 * 60 * 1000; // ภายในหน้าต่างเวลาเดียวกัน 10 นาที
const PIN_LOCK_MS = 30 * 60 * 1000;   // ล็อกการเขียน/อัปโหลดชั่วคราว 30 นาที

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const resource = (e && e.parameter && e.parameter.resource)
    ? String(e.parameter.resource).trim().toLowerCase()
    : "trips";

  const publicConfig = {
    annivDate: getConfigMap_(ss)["anniv_date"] || "2019-01-05"
  };

  if (resource === "posts") {
    return jsonResponse_({
      ok: true,
      posts: readAllPosts_(ss),
      config: publicConfig
    });
  }

  // ค่าเริ่มต้น: resource === "trips" (รองรับหน้าเว็บเดิม 100%)
  return jsonResponse_({
    ok: true,
    trips: readAllTrips_(ss),
    config: publicConfig
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse_({ ok: false, error: "SERVER_BUSY" });
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const parsed = JSON.parse(rawBody);
    const payload = (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};

    const resource = String(payload.resource || "trips").trim().toLowerCase();

    // 1. ตรวจสอบรหัส PIN แบบ Fail-Closed + Rate Limit (ใช้ร่วมกันทุกระบบ)
    const auth = verifyPinWithGuard_(ss, payload.pin);
    if (!auth.ok) {
      return jsonResponse_(auth);
    }

    // 2. จ่ายงานไปยัง Service ตาม resource
    if (resource === "posts") {
      return handlePostMutation_(ss, payload);
    }

    // ค่าเริ่มต้น: trips
    return handleTripMutation_(ss, payload);
  } catch (err) {
    return jsonResponse_({ ok: false, error: "SERVER_ERROR: " + err.message });
  } finally {
    lock.releaseLock();
  }
}

/**
 * ตรวจรหัสยืนยันแบบ Fail-Closed พร้อมล็อกชั่วคราวเมื่อกรอกผิดถี่เกินกำหนด
 * * ต้องเรียกใช้ภายใต้ LockService.getScriptLock() เท่านั้น เพื่อกันยิงพร้อมกันหลายคำขอ
 */
function verifyPinWithGuard_(ss, submittedPin) {
  const now = Date.now();
  const props = PropertiesService.getScriptProperties();

  let state = { fails: 0, windowStart: 0, lockUntil: 0 };
  const raw = props.getProperty(PIN_GUARD_PROP_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state = {
          fails: Number(parsed.fails) || 0,
          windowStart: Number(parsed.windowStart) || 0,
          lockUntil: Number(parsed.lockUntil) || 0
        };
      }
    } catch (_) {
      // หากข้อมูลสถานะเสียหาย ให้เริ่มนับใหม่แทนการล็อกค้าง
    }
  }

  // 1) เช็กสถานะล็อกก่อนอ่าน Google Sheet (ช่วยลดการอ่านชีตเวลามีคนยิงรัว)
  if (state.lockUntil && now < state.lockUntil) {
    const retryAfterSec = Math.max(1, Math.ceil((state.lockUntil - now) / 1000));
    return {
      ok: false,
      error: "TOO_MANY_ATTEMPTS",
      retryAfterSec: retryAfterSec
    };
  }

  // หมดช่วงล็อกแล้ว -> ล้างตัวนับรอบเก่า
  if (state.lockUntil && now >= state.lockUntil) {
    state = { fails: 0, windowStart: 0, lockUntil: 0 };
  }

  // 2) Fail-Closed: ถ้าอ่านค่า pin จากชีต Config ไม่เจอหรือเป็นค่าว่าง ให้ปฏิเสธทันที
  const cfgMap = getConfigMap_(ss);
  const serverPin = (cfgMap["pin"] !== undefined && cfgMap["pin"] !== null)
    ? String(cfgMap["pin"]).trim()
    : "";
  if (!serverPin) {
    return { ok: false, error: "PIN_NOT_CONFIGURED" };
  }

  // 3) เทียบรหัส
  const submitted = (submittedPin !== undefined && submittedPin !== null)
    ? String(submittedPin).trim()
    : "";
  if (submitted === serverPin) {
    if (state.fails > 0 || state.lockUntil > 0 || state.windowStart > 0) {
      props.deleteProperty(PIN_GUARD_PROP_KEY);
    }
    return { ok: true };
  }

  // 4) กรอกผิด (รวมถึงกรณีส่งค่าว่าง) -> นับรอบภายในหน้าต่าง 10 นาที
  if (!state.windowStart || (now - state.windowStart) > PIN_WINDOW_MS) {
    state = { fails: 1, windowStart: now, lockUntil: 0 };
  } else {
    state.fails += 1;
  }

  // ครบกำหนด -> ล็อกชั่วคราว
  if (state.fails >= PIN_MAX_FAILS) {
    state.lockUntil = now + PIN_LOCK_MS;
    props.setProperty(PIN_GUARD_PROP_KEY, JSON.stringify(state));
    return {
      ok: false,
      error: "TOO_MANY_ATTEMPTS",
      retryAfterSec: Math.ceil(PIN_LOCK_MS / 1000)
    };
  }

  props.setProperty(PIN_GUARD_PROP_KEY, JSON.stringify(state));
  return { ok: false, error: "INVALID_PIN" };
}

/**
 * อ่านค่า Config ทั้งหมดจากชีต "Config" (key | value)
 */
function getConfigMap_(ss) {
  const sheet = ss.getSheetByName("Config");
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  rows.forEach(([key, val]) => {
    if (key) {
      if (val instanceof Date) {
        map[String(key).trim()] = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
      } else {
        map[String(key).trim()] = String(val).trim();
      }
    }
  });
  return map;
}

/**
 * ส่งผลลัพธ์ JSON กลับไปยังหน้าเว็บ
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================================
// Google Drive Folder Manager (GYWebsite/Trip & GYWebsite/Post)
// ============================================================================
const ROOT_DRIVE_FOLDER_NAME = "GYWebsite";
const MEDIA_DRIVE_FOLDER_NAME = "Media";

/**
 * ฟังก์ชันสาธารณะสำหรับกด Run ในหน้า Apps Script เพื่อขอสิทธิ์ Drive
 * และสร้างโฟลเดอร์ GYWebsite/Media/Trip กับ GYWebsite/Media/Post ล่วงหน้า
 */
function authorizeDriveFolders() {
  const tripFolder = getOrCreateDriveSubFolder_("Trip");
  const postFolder = getOrCreateDriveSubFolder_("Post");
  Logger.log("Trip folder ready: " + tripFolder.getUrl());
  Logger.log("Post folder ready: " + postFolder.getUrl());
}

/**
 * หาหรือสร้างโฟลเดอร์ย่อยภายใน My Drive > GYWebsite/Media
 */
function getOrCreateDriveSubFolder_(subFolderName) {
  const root = DriveApp.getRootFolder();

  // 1. หาหรือสร้างโฟลเดอร์หลัก GYWebsite
  const rootFolder = getOrCreateChildFolder_(root, ROOT_DRIVE_FOLDER_NAME);

  // 2. หาหรือสร้างโฟลเดอร์ 02_Media ข้างใน GYWebsite
  const mediaFolder = getOrCreateChildFolder_(rootFolder, MEDIA_DRIVE_FOLDER_NAME);

  // 3. หาหรือสร้างโฟลเดอร์ลูก (Trip หรือ Post) ข้างใน 02_Media พร้อมเปิดสิทธิ์ดูผ่านลิงก์
  const subIter = mediaFolder.getFoldersByName(subFolderName);
  if (subIter.hasNext()) {
    return subIter.next();
  }
  const subFolder = mediaFolder.createFolder(subFolderName);
  subFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return subFolder;
}

/**
 * Helper: หาโฟลเดอร์ลูกตามชื่อ ถ้ายังไม่มีให้สร้างใหม่
 */
function getOrCreateChildFolder_(parentFolder, name) {
  const iter = parentFolder.getFoldersByName(name);
  return iter.hasNext() ? iter.next() : parentFolder.createFolder(name);
}

/**
 * แกะ File ID จากลิงก์ Google Drive แล้วส่งไฟล์ลงถังขยะ (Trash)
 * - ถ้าเป็นลิงก์เว็บภายนอก หรือไฟล์ถูกลบไปแล้ว จะข้ามไปอย่างปลอดภัยโดยไม่ Error
 */
function trashDriveFileByUrl_(url) {
  const str = String(url || "").trim();
  if (!str) return;

  // รองรับทั้งรูปแบบ ?id=FILE_ID และ /d/FILE_ID/
  const match = str.match(/[?&]id=([a-zA-Z0-9_-]+)/) || str.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!match || !match[1]) return;

  try {
    DriveApp.getFileById(match[1]).setTrashed(true);
  } catch (err) {
    // ข้ามกรณีไฟล์ถูกลบไปแล้ว หรือไม่มีสิทธิ์ลบไฟล์นั้น
    Logger.log("Skip trash file (" + match[1] + "): " + err.message);
  }
}