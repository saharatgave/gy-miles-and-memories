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
    const action = String(payload.action || "").trim();

    // check google auth
    if (action === "verify_google_auth") {
      const authResult = verifyGoogleAuth_(ss, payload.idToken);
      return jsonResponse_(authResult);
    }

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

// ============================================================================
// Google Sign-In Verification + Users Whitelist Mapping
// ============================================================================
function getUsersMap_(ss) {
  const sheet = ss.getSheetByName("Users");
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;

  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
  rows.forEach(([email, username, role]) => {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanEmail) {
      map[cleanEmail] = {
        email: cleanEmail,
        username: String(username || cleanEmail.split("@")[0]).trim(),
        role: String(role || "viewer").trim()
      };
    }
  });
  return map;
}

function verifyGoogleAuth_(ss, idToken) {
  if (!idToken) {
    return { ok: false, error: "MISSING_GOOGLE_TOKEN" };
  }

  try {
    const res = UrlFetchApp.fetch(
      "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken),
      { muteHttpExceptions: true }
    );
    if (res.getResponseCode() !== 200) {
      return { ok: false, error: "INVALID_GOOGLE_TOKEN" };
    }

    const info = JSON.parse(res.getContentText() || "{}");
    const email = String(info.email || "").trim().toLowerCase();
    const emailVerified = String(info.email_verified) === "true";

    if (!email || !emailVerified) {
      return { ok: false, error: "EMAIL_NOT_VERIFIED" };
    }

    const usersMap = getUsersMap_(ss);
    const user = usersMap[email];
    if (!user) {
      return { ok: false, error: "UNAUTHORIZED_EMAIL" };
    }

    return {
      ok: true,
      user: {
        email: user.email,
        username: user.username,
        role: user.role,
        picture: info.picture || ""
      }
    };
  } catch (err) {
    return { ok: false, error: "AUTH_CHECK_FAILED" };
  }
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

function authorizeUrlFetch() {
  const res = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo", { muteHttpExceptions: true });
  Logger.log("UrlFetch ready, HTTP status: " + res.getResponseCode());
}

// ============================================================================
// Sheet Schema & Auto-Gen Manager (ศูนย์รวมการสร้างชีตทั้งหมดในไฟล์เดียว)
// - ทุกฟังก์ชันแบบ ensure..._() ปลอดภัย: จะสร้างเฉพาะเมื่อชีตยังไม่มี (ไม่ลบข้อมูลเก่า)
// - กด Run ฟังก์ชัน setupInitialSheets()
// ============================================================================

const CONFIG_HEADERS = ["key", "value"];
const USERS_HEADERS  = ["email", "username", "role"];
const TRIP_HEADERS = ["id", "country", "province", "place", "date", "tag", "note", "remark", "image", "created_at", "updated_at", "created_by", "updated_by"];
const POST_HEADERS = ["id", "date", "location", "caption", "images", "created_at", "updated_at", "created_by", "updated_by"];

// ข้อมูล 18 ทริปเริ่มต้น (ครบ 13 คอลัมน์ตรงตาม TRIP_HEADERS)
const INITIAL_TRIPS_SEED = [
  [1,  "ไทย", "ตาก",           "เดทแรก แพงดิน",                              "2019-02-01", "เดทพิเศษ",  "จุดเริ่มต้นของเราสองคน", "",             "", "", "", "", ""],
  [2,  "ไทย", "ตาก",           "อุทยานตากสินมหาราช เที่ยวครั้งแรก",            "2019-02-11", "ธรรมชาติ",  "",                    "",             "", "", "", "", ""],
  [3,  "ไทย", "ตาก",           "น้ำตกลานสาง (เที่ยวหาโยครั้งแรก)",             "2019-03-24", "ธรรมชาติ",  "",                    "",             "", "", "", "", ""],
  [4,  "ไทย", "สุโขทัย",        "อุทยานประวัติศาสตร์สุโขทัย",                   "2019-10-11", "ธรรมชาติ",  "",                    "",             "", "", "", "", ""],
  [5,  "ไทย", "เชียงใหม่",      "ฝึกงาน ป.ตรี หางดง",                         "2020-11-14", "ภูเขา",     "",                    "",             "", "", "", "", ""],
  [6,  "ไทย", "เชียงใหม่",      "ม่อนแจ่มและอื่นๆ เที่ยวจริงๆจังๆ",              "2020-10-12", "ภูเขา",     "",                    "",             "", "", "", "", ""],
  [7,  "ไทย", "กำแพงเพชร",     "ฝึกงาน ป.ตรี น้องโย",                        "2021-11-13", "เดทพิเศษ",  "",                    "",             "", "", "", "", ""],
  [8,  "ไทย", "ชลบุรี",         "เกาะล้าน เที่ยวทะเลครั้งแรก",                  "2022-04-24", "ทะเล",      "",                    "",             "", "", "", "", ""],
  [9,  "ไทย", "กรุงเทพมหานคร", "ท้องฟ้าจำลอง",                               "2022-11-19", "เดทพิเศษ",  "",                    "",             "", "", "", "", ""],
  [10, "ไทย", "กรุงเทพมหานคร", "Siam square",                                "2023-01-14", "คาเฟ่",     "",                    "",             "", "", "", "", ""],
  [11, "ไทย", "กรุงเทพมหานคร", "สวนสยาม Bangkok World สวนสนุกแรกเลย",       "2023-11-02", "เดทพิเศษ",  "",                    "",             "", "", "", "", ""],
  [12, "ไทย", "ชลบุรี",         "ทะเล ริมหาดพัทยา",                           "2023-04-29", "ทะเล",      "",                    "",             "", "", "", "", ""],
  [13, "ไทย", "กรุงเทพมหานคร", "ตึกใบหยก",                                   "2023-02-07", "เดทพิเศษ",  "",                    "",             "", "", "", "", ""],
  [14, "ไทย", "นนทบุรี",        "เกาะเกร็ด",                                   "2023-02-07", "คาเฟ่",     "",                    "",             "", "", "", "", ""],
  [15, "ไทย", "กาญจนบุรี",      "น้ำตกเอราวัณ",                               "2023-09-09", "ธรรมชาติ",  "",                    "",             "", "", "", "", ""],
  [16, "ไทย", "ระยอง",         "ปาร์ตี้มุมเดิม ถือว่าเที่ยวทะเลระยองแรก",       "2023-10-21", "ทะเล",      "",                    "",             "", "", "", "", ""],
  [17, "ไทย", "เชียงใหม่",      "เชียงใหญ่เฟส 4",                             "2023-11-18", "คอนเสิร์ต", "",                    "",             "", "", "", "", ""],
  [18, "ไทย", "ชลบุรี",         "เกาะล้าน เที่ยวพร้อมครอบครัวและน้องโย",       "2024-03-14", "ทะเล",      "",                    "ไปกับครอบครัว", "", "", "", "", ""]
];

/**
 * [PUBLIC] กด Run จาก Dropdown เพื่อสร้างชีตที่ยังขาดให้ครบทั้ง 4 ชีตในทีเดียว
 * (สร้าง: Config, Users, Trips พร้อม 18 ทริปเริ่มต้น, Posts — ปลอดภัย ไม่ทับข้อมูลเดิม)
 */
function setupInitialSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureConfigSheet_(ss);
  ensureUsersSheet_(ss);
  ensureTripsSheet_(ss);
  ensurePostsSheet_(ss);
  Logger.log("All sheets ready: Config, Users, Trips, Posts");
}

/**
 * [AUTO-GEN] ใช้สร้างชีต "Config" (เก็บ pin และ anniv_date)
 */
function ensureConfigSheet_(ss) {
  let sheet = ss.getSheetByName("Config");
  if (!sheet) {
    sheet = ss.insertSheet("Config");
    sheet.getRange(1, 1, 3, CONFIG_HEADERS.length).setValues([
      CONFIG_HEADERS,
      ["pin", "xxxxx"],
      ["anniv_date", "2019-01-05"]
    ]);
  }
  return sheet;
}

/**
 * [AUTO-GEN] ใช้สร้างชีต "Users" (เก็บ Whitelist อีเมลและชื่อแสดงผลสำหรับ Google Sign-In)
 */
function ensureUsersSheet_(ss) {
  let sheet = ss.getSheetByName("Users");
  if (!sheet) {
    sheet = ss.insertSheet("Users");
    sheet.getRange(1, 1, 3, USERS_HEADERS.length).setValues([
      USERS_HEADERS,
      ["saharat1913@gmail.com", "Gave", "admin"],
      ["yogurt@gmail.com", "Yo", "admin"]
    ]);
  }
  return sheet;
}

/**
 * [AUTO-GEN] ใช้สร้างชีต "Trips" (เก็บประวัติการเที่ยว 13 คอลัมน์ + ใส่ข้อมูล 18 ทริปเริ่มต้นอัตโนมัติถ้าเพิ่งสร้างชีตใหม่)
 */
function ensureTripsSheet_(ss) {
  let sheet = ss.getSheetByName("Trips");
  if (!sheet) {
    sheet = ss.insertSheet("Trips");
    const rows = [TRIP_HEADERS, ...INITIAL_TRIPS_SEED];
    sheet.getRange(1, 1, rows.length, TRIP_HEADERS.length).setValues(rows);
  }
  return sheet;
}

/**
 * [AUTO-GEN] ใช้สร้างชีต "Posts" (เก็บโพสต์รูปหน้า Feed 9 คอลัมน์)
 */
function ensurePostsSheet_(ss) {
  let sheet = ss.getSheetByName("Posts");
  if (!sheet) {
    sheet = ss.insertSheet("Posts");
    sheet.appendRow(POST_HEADERS);
  }
  return sheet;
}