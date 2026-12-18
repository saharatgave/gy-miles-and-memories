// ============================================================================
// TripsService.gs — จัดการข้อมูลชีต "Trips" (ระบบแผนที่ท่องเที่ยว)
// คอลัมน์: id | country | province | place | date | tag | note | remark | image | created_at | updated_at
// ============================================================================

const TRIP_HEADERS = ["id", "country", "province", "place", "date", "tag", "note", "remark", "image", "created_at", "updated_at"];
function readAllTrips_(ss) {
  const tripSheet = ss.getSheetByName("Trips");
  if (!tripSheet || tripSheet.getLastRow() <= 1) return [];

  const data = tripSheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  return data.slice(1)
    .filter(row => row[0] !== "" && row[3] !== "")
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
      return obj;
    });
}

function handleTripMutation_(ss, payload) {
  const action = String(payload.action || "").trim();
  const trip = payload.trip;

  let tripSheet = ss.getSheetByName("Trips");
  if (!tripSheet) {
    tripSheet = ss.insertSheet("Trips");
    tripSheet.appendRow(TRIP_HEADERS);
  }

  const toRow = (t, createdAt, updatedAt) => [
    t.id || Date.now(),
    t.country || "ไทย",
    t.province || "",
    t.place || "",
    t.date || "",
    t.tag || "",
    t.note || "",
    t.remark || "",
    saveTripImageToDrive_(t.image || ""), // <-- แปลง Base64 เซฟลง Drive แล้วเก็บเป็น URL สั้นๆ
    createdAt,
    updatedAt
  ];

  if (action === "create" && trip && trip.place) {
    const allVals = tripSheet.getDataRange().getValues();
    let targetRow = 2;
    for (let i = allVals.length - 1; i >= 1; i--) {
      if (String(allVals[i][3] || "").trim() !== "") {
        targetRow = i + 2;
        break;
      }
    }
    const now = new Date().toISOString();
    tripSheet.getRange(targetRow, 1, 1, TRIP_HEADERS.length).setValues([toRow(trip, now, now)]);
  } else if (action === "update" && trip && trip.id) {
    const data = tripSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(trip.id)) {
        const oldImg = String(data[i][8] || "").trim();
        const oldCreatedAt = data[i][9] instanceof Date
          ? data[i][9].toISOString()
          : String(data[i][9] || "").trim();
        const now = new Date().toISOString();
        const newRow = toRow(trip, oldCreatedAt, now);
        const newImg = String(newRow[8] || "").trim();

        // ถ้ามีการลบรูปออก หรือเปลี่ยนเป็นรูปใหม่ -> ลบรูปเก่าใน Drive
        if (oldImg && oldImg !== newImg) {
          trashDriveFileByUrl_(oldImg);
        }

        tripSheet.getRange(i + 1, 1, 1, TRIP_HEADERS.length).setValues([newRow]);
        break;
      }
    }
  } else if (action === "delete" && trip && trip.id) {
    const data = tripSheet.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]) === String(trip.id)) {
        const oldImg = String(data[i][8] || "").trim();
        if (oldImg) {
          trashDriveFileByUrl_(oldImg);
        }
        tripSheet.deleteRow(i + 1);
        break;
      }
    }
  } else {
    return jsonResponse_({ ok: false, error: "INVALID_ACTION" });
  }

  SpreadsheetApp.flush();
  return jsonResponse_({ ok: true, trips: readAllTrips_(ss) });
}

/**
 * กด Run ฟังก์ชันนี้ 1 ครั้งเฉพาะตอนสร้างไฟล์ Google Sheet ใหม่
 * (ถ้ามีข้อมูลอยู่แล้วไม่ต้องกดรัน เพราะจะล้างชีต Config/Trips เดิม)
 */
function setupInitialSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let cfgSheet = ss.getSheetByName("Config");
  if (!cfgSheet) cfgSheet = ss.insertSheet("Config");
  cfgSheet.clearContents();
  cfgSheet.getRange(1, 1, 3, 2).setValues([
    ["key", "value"],
    ["pin", "xxxx"],
    ["anniv_date", "2019-01-05"]
  ]);

  let tripSheet = ss.getSheetByName("Trips");
  if (!tripSheet) tripSheet = ss.insertSheet("Trips");
  tripSheet.clearContents();

  const baseTime = Date.now();
  const rawRows = [
    [1, "ไทย", "ตาก", "เดทแรก แพงดิน", "2019-02-01", "เดทพิเศษ", "จุดเริ่มต้นของเราสองคน", "", ""],
    [2, "ไทย", "ตาก", "อุทยานตากสินมหาราช เที่ยวครั้งแรก", "2019-02-11", "ธรรมชาติ", "", "", ""],
    [3, "ไทย", "ตาก", "น้ำตกลานสาง (เที่ยวหาโยครั้งแรก)", "2019-03-24", "ธรรมชาติ", "", "", ""],
    [4, "ไทย", "สุโขทัย", "อุทยานประวัติศาสตร์สุโขทัย", "2019-10-11", "ธรรมชาติ", "", "", ""],
    [5, "ไทย", "เชียงใหม่", "ฝึกงาน ป.ตรี หางดง", "2020-11-14", "ภูเขา", "", "", ""],
    [6, "ไทย", "เชียงใหม่", "ม่อนแจ่มและอื่นๆ เที่ยวจริงๆจังๆ", "2020-10-12", "ภูเขา", "", "", ""],
    [7, "ไทย", "กำแพงเพชร", "ฝึกงาน ป.ตรี น้องโย", "2021-11-13", "เดทพิเศษ", "", "", ""],
    [8, "ไทย", "ชลบุรี", "เกาะล้าน เที่ยวทะเลครั้งแรก", "2022-04-24", "ทะเล", "", "", ""],
    [9, "ไทย", "กรุงเทพมหานคร", "ท้องฟ้าจำลอง", "2022-11-19", "เดทพิเศษ", "", "", ""],
    [10, "ไทย", "กรุงเทพมหานคร", "Siam square", "2023-01-14", "คาเฟ่", "", "", ""],
    [11, "ไทย", "กรุงเทพมหานคร", "สวนสยาม Bangkok World สวนสนุกแรกเลย", "2023-11-02", "เดทพิเศษ", "", "", ""],
    [12, "ไทย", "ชลบุรี", "ทะเล ริมหาดพัทยา", "2023-04-29", "ทะเล", "", "", ""],
    [13, "ไทย", "กรุงเทพมหานคร", "ตึกใบหยก", "2023-02-07", "เดทพิเศษ", "", "", ""],
    [14, "ไทย", "นนทบุรี", "เกาะเกร็ด", "2023-02-07", "คาเฟ่", "", "", ""],
    [15, "ไทย", "กาญจนบุรี", "น้ำตกเอราวัณ", "2023-09-09", "ธรรมชาติ", "", "", ""],
    [16, "ไทย", "ระยอง", "ปาร์ตี้มุมเดิม ถือว่าเที่ยวทะเลระยองแรก", "2023-10-21", "ทะเล", "", "", ""],
    [17, "ไทย", "เชียงใหม่", "เชียงใหญ่เฟส 4", "2023-11-18", "คอนเสิร์ต", "", "", ""],
    [18, "ไทย", "ชลบุรี", "เกาะล้าน เที่ยวพร้อมครอบครัวและน้องโย", "2024-03-14", "ทะเล", "", "ไปกับครอบครัว", ""]
  ];

  const initialRows = [
    TRIP_HEADERS,
    ...rawRows.map((row, idx) => {
      const ts = new Date(baseTime + idx * 1000).toISOString();
      return [...row, ts, ts];
    })
  ];

  tripSheet.getRange(1, 1, initialRows.length, TRIP_HEADERS.length).setValues(initialRows);

  // สร้างชีต Posts เตรียมไว้สำหรับหน้าฟีดรูปภาพด้วย
  ensurePostsSheet_(ss);
}

/**
 * ถ้ารูปเป็น Base64 Data URL จะเซฟลงโฟลเดอร์ "GY_Trip_Photos" ใน Google Drive
 * แล้วคืนค่าเป็น URL สั้นๆ เพื่อเก็บในชีต Trips (ถ้าเป็น URL ปกติอยู่แล้วจะคืนค่าเดิม)
 */
function saveTripImageToDrive_(imageStr) {
  const str = String(imageStr || "").trim();
  if (!str) return "";
  if (!str.startsWith("data:image/")) return str;

  const match = str.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return "";

  const mimeType = match[1];
  const ext = mimeType.split("/")[1] || "jpg";
  const bytes = Utilities.base64Decode(match[2]);
  const fileName = `gy_trip_${Date.now()}.${ext}`;
  const blob = Utilities.newBlob(bytes, mimeType, fileName);

  const folder = getOrCreateDriveSubFolder_("Trip");
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return `https://lh3.googleusercontent.com/d/${file.getId()}=w1600`;
}
