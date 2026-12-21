// ============================================================================
// TripsService.gs — จัดการข้อมูลชีต "Trips" (ระบบแผนที่ท่องเที่ยว)
// คอลัมน์: id | country | province | place | date | tag | note | remark | image | created_at | updated_at | created_by | updated_by
// ============================================================================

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

  const tripSheet = ensureTripsSheet_(ss);

  const toRow = (t, createdAt, updatedAt, createdBy, updatedBy) => [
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
    updatedAt,
    createdBy, // คอลัมน์ L (11)
    updatedBy  // คอลัมน์ M (12)
  ];

  const actor = String((trip && trip.actor) || "").trim();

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
    // ตอนสร้างใหม่: created_by และ updated_by เป็นคนเดียวกัน (actor)
    tripSheet
      .getRange(targetRow, 1, 1, TRIP_HEADERS.length)
      .setValues([toRow(trip, now, now, actor, actor)]);
  } else if (action === "update" && trip && trip.id) {
    const data = tripSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(trip.id)) {
        const oldImg = String(data[i][8] || "").trim();
        const oldCreatedAt = data[i][9] instanceof Date
          ? data[i][9].toISOString()
          : String(data[i][9] || "").trim();
        // อ่านชื่อคนสร้างเดิมจากคอลัมน์ L (index 11)
        const oldCreatedBy = String(data[i][11] || "").trim();

        const now = new Date().toISOString();
        // คง oldCreatedBy ไว้ (ถ้าแถวเก่าเคยว่างไว้ค่อยใช้ actor แทน) ส่วน updated_by อัปเดตเป็น actor ล่าสุด
        const newRow = toRow(trip, oldCreatedAt, now, oldCreatedBy || actor, actor);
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
