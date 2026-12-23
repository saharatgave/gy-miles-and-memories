// ============================================================================
// Bilingual Dictionary & Helpers (TH / EN) — Shared across index.html & guide.html
// - ไม่มีข้อความเปิดเผยความหมายของรหัส PIN (ใช้คำกลางๆ เช่น "รหัสยืนยัน / Passcode")
// ============================================================================

import { DROPDOWN_CONFIG } from "./config.js";
import { getSavedLang, saveLangPref } from "./prefs.js";

let currentLang = getSavedLang();

export const I18N = {
  th: {
    // Top Header & Drawer
    brandSub: "Gave & Yo บันทึกการเดินทางและความทรงจำ",
    guideSub: "คู่มือการใช้งานและจุดแก้ไข Config",
    menuHeading: "เมนูหลัก",
    navAtlasTitle: "GY | Miles & Memories",
    navAtlasSub: "บันทึกแผนที่การเดินทาง (หน้าหลัก)",
    navFeedTitle: "ฟีดความทรงจำ (Photo Feed)",
    navFeedSub: "โพสต์รูปภาพและเรื่องราวสไตล์โซเชียล",
    navPlanTitle: "เปิดดู Plan Trip",
    navPlanSub: "โฟลเดอร์ Google Drive",
    navNextTitle: "ระบบถัดไป",
    navNextSub: "พื้นที่สำหรับโปรเจกต์ถัดไปของ Gave & Yo",
    navGuideTitle: "คู่มือการใช้งาน & Config",
    navGuideSub: "วิธีใช้งานและจุดแก้ไข Config",
    syncCloud: "เชื่อมต่อ Google Sheet แล้ว",
    syncMissing: "ยังไม่ตั้งค่า Apps Script URL",
    btnAddTrip: "เพิ่มทริป",
    btnBackMap: "← กลับหน้าหลัก",

    navAddTripShort: "เพิ่มทริป",
    navAddPostShort: "เพิ่มโพสต์",
    navBackAtlasShort: "ทริป",
    drawerSettings: "การตั้งค่า",
    drawerLang: "ภาษา",
    drawerTheme: "ธีมสี",
    themeLightLabel: "โหมดสว่าง",
    themeDarkLabel: "โหมดมืด",

    loginPageTitle: "เข้าสู่ระบบ — GY | Miles & Memories",
    loginSubtitle: "เข้าสู่ระบบด้วยบัญชี Google ที่ได้รับอนุญาต",
    loginChecking: "กำลังตรวจสอบสิทธิ์...",
    loginErrUnauthorized: "อีเมลนี้ไม่มีสิทธิ์เข้าใช้งานระบบ",
    loginErrFailed: "เข้าสู่ระบบไม่สำเร็จ ({code})",
    loginErrNetwork: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่",
    btnLogout: "ออกจากระบบ",

    // Tabs & KPIs
    tabThailand: "🇹🇭 ประเทศไทย",
    tabWorld: "🌍 แผนที่โลก",
    kpiProvincesLabel: "จังหวัดที่ไป",
    kpiThaiLabel: "ทริปในไทย",
    kpiAbroadLabel: "ต่างประเทศ",
    kpiLatestLabel: "ล่าสุด",
    unitTimes: "ครั้ง",
    daysUnit: "วัน",
    yearUnit: "ปี",
    monthUnit: "เดือน",
    dayShortUnit: "วัน",

    // Maps & Timeline
    mapThaiTitle: "แผนที่ประเทศไทย",
    mapThaiHint: "แตะจังหวัดบนแผนที่เพื่อกรองประวัติ",
    mapThaiSelected: (prov, count) => `จังหวัด ${prov} (ไปมาแล้ว ${count} ครั้ง)`,
    btnResetFilter: "ล้างตัวกรอง",
    btnQuickAdd: "+ เพิ่มทริปจุดนี้",
    legendTimes: "ครั้ง:",
    memoriesTitle: "ความทรงจำ",
    sortNewest: "ล่าสุดก่อน",
    sortOldest: "เก่าสุดก่อน",
    searchPlaceholder: "ค้นหาสถานที่, เขต/เมือง, โน้ต, remark...",
    filterAllLocations: "ทุกจังหวัด / ประเทศ",
    filterGroupAbroad: "ต่างประเทศ",
    filterGroupThai: "จังหวัดในไทย",
    filterAllCategories: "ทุกหมวดหมู่",
    emptyTimeline: "ไม่พบทริปตามเงื่อนไขที่เลือก",
    btnEdit: "แก้",
    btnDelete: "ลบ",
    mapWorldTitle: "แผนที่โลก (สเกลระดับประเทศ)",
    mapWorldSubtitlePrefix: "ประเทศไทย",
    mapWorldSubtitleSuffix: "ครั้ง และประเทศอื่นๆ ที่เคยไปด้วยกัน",
    btnAddAbroad: "+ เพิ่มทริปต่างประเทศ",
    tooltipVisited: (n) => `ไปมาแล้ว ${n} ครั้ง`,
    tooltipAbroadVisited: (n) => `เคยไปเที่ยวแล้ว ${n} ครั้ง`,
    tooltipUnvisited: "ยังไม่เคยไป",
    tooltipMorePlaces: (n) => `+ อีก ${n} แห่ง`,

    // Travel Replay
    btnReplay: "Replay",
    replayEyebrow: "TRAVEL REPLAY",
    replayTitle: "เลือกช่วงความทรงจำ",
    replaySubtitle: "แผนที่ประเทศไทย • กล้องจะค่อยๆ ซูมตามเส้นทาง",
    replayStartDate: "ตั้งแต่วันที่",
    replayEndDate: "ถึงวันที่",
    replayStartBtn: "เริ่มเล่นความทรงจำ",
    replayPresetAll: "ทั้งหมด",
    replayPresetThisYear: "ปีนี้",
    replayPresetLastYear: "ปีที่แล้ว",
    replayInvalidRange: "กรุณาเลือกช่วงวันที่ให้ถูกต้อง",
    replayEmptyRange: "ไม่พบทริปในช่วงวันที่เลือก",
    replayEmptyHint: "ลองขยายช่วงเวลาหรือเลือก 'ทั้งหมด'",
    replayFinaleTag: "JOURNEY COMPLETE",
    replayStatTrips: "ทริป",
    replayStatProvs: "จังหวัด",
    replayStatTop: "ที่โปรด",
    replayEditRange: "แก้ช่วงวันที่",
    replayWatchAgain: "เล่นซ้ำ",
    replayNoThaiTrips: "ยังไม่มีทริปในประเทศไทยให้เล่นย้อนเวลา",
    replayMapError: "ไม่สามารถโหลดแผนที่ประเทศไทยได้",

    // Modal & Security Prompts (ไม่เปิดเผยคำใบ้รหัสผ่าน)
    modalTitleAdd: "บันทึกทริปใหม่",
    modalTitleEdit: "แก้ไขบันทึกทริป",
    labelCountry: "ประเทศ",
    labelProvince: "จังหวัด",
    labelRegion: "เขต / เมือง / ภูมิภาค (ต่างประเทศ)",
    placeholderRegion: "เช่น Tokyo, Shibuya, Seoul, Taipei...",
    labelPlace: "สถานที่ / ชื่อทริป",
    placeholderPlace: "ที่แห่งความทรงจำ...",
    labelDate: "วันที่ไป",
    labelCategory: "หมวดหมู่",
    labelNote: "Note (โน้ตความประทับใจ)",
    placeholderNote: "บันทึกความทรงจำสั้นๆ...",
    labelRemark: "Remark (หมายเหตุเพิ่มเติม)",
    placeholderRemark: "เช่น ทริปพิเศษ, ไปกับครอบครัว, งบประมาณ...",
    labelImage: "รูปภาพ (ลิงก์ URL หรือเลือกไฟล์)",
    labelPin: "รหัสยืนยันการบันทึก *",
    placeholderPin: "กรอกรหัสยืนยัน",
    btnCancel: "ยกเลิก",
    btnSave: "บันทึก",
    btnSaving: "กำลังบันทึก...",
    toastSaved: "บันทึกข้อมูลเรียบร้อย ♥",
    toastDeleted: "ลบรายการเรียบร้อย",
    promptDeletePin: "กรอกรหัสยืนยันเพื่อลบรายการนี้:",
    errorInvalidPin: "รหัสยืนยันไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง",
    errorTooManyAttempts: "กรอกรหัสผิดเกินกำหนด ระบบล็อกชั่วคราว กรุณารอประมาณ {min} นาที",
    errorPinNotConfigured: "ยังไม่พบการตั้งค่ารหัสยืนยันฝั่งเซิร์ฟเวอร์",
    errorServerBusy: "ระบบกำลังประมวลผลคำขอก่อนหน้า กรุณาลองใหม่อีกครั้ง",
    placeholderImageUrl: "หรือวางลิงก์รูปภาพ https://...",
    placeholderImageFileSelected: "ใช้ไฟล์รูปที่เลือกอยู่ — กด ✕ เพื่อเปลี่ยนเป็นลิงก์",

    errRequiredCountry: "กรุณาเลือกประเทศ",
    errRequiredProvince: "กรุณาเลือกจังหวัด",
    errRequiredRegion: "กรุณากรอกเขตหรือเมือง",
    errRequiredPlace: "กรุณากรอกชื่อสถานที่หรือทริป",
    errRequiredDate: "กรุณาเลือกวันที่ไป",
    errRequiredTag: "กรุณาเลือกหมวดหมู่อย่างน้อย 1 หมวด",
    errRequiredPin: "กรุณากรอกรหัสยืนยัน",
    pinModalTitle: "ยืนยันรหัสผ่าน",
    pinModalDesc: "กรอกรหัสยืนยันเพื่อบันทึกข้อมูลลง Google Sheet",
    btnConfirmSave: "ยืนยันและบันทึก",

    // Loading & Config Error
    loadingTitle: "กำลังโหลดข้อมูลจาก Google Sheet...",
    loadingSub: "กรุณารอสักครู่ ระบบกำลังดึงความทรงจำของ Gave & Yo",
    errorConfigTitle: "ยังไม่ได้ตั้งค่า Google Apps Script URL",
    errorConfigDesc: "ระบบนี้ทำงานแบบ Cloud-Only (ตัด localStorage เก็บข้อมูลทริปออกแล้ว) กรุณาเปิดไฟล์ js/core/config.js และใส่ URL ของ Google Apps Script Web App ในช่อง GAS_WEB_APP_URL ก่อนใช้งาน",
    btnOpenGuide: "เปิดดูคู่มือวิธีตั้งค่า & แก้ไข Config →",
    btnRetry: "ลองเชื่อมต่อใหม่",

    // Photo Feed (feed.html)
    feedSub: "ฟีดรูปภาพและความทรงจำของ Gave & Yo",
    btnNewPost: "โพสต์ใหม่",
    feedTitle: "ฟีดความทรงจำ",
    feedSearchPlaceholder: "ค้นหาแคปชัน หรือสถานที่...",
    feedEmptyTitle: "ยังไม่มีโพสต์รูปภาพ",
    feedEmptySub: "กดปุ่ม + โพสต์ใหม่ ด้านบนเพื่อเริ่มบันทึกความทรงจำแรกได้เลย",
    postModalAdd: "สร้างโพสต์ความทรงจำใหม่",
    postModalEdit: "แก้ไขโพสต์",
    labelPostDate: "วันที่",
    labelPostLocation: "สถานที่ (ไม่บังคับ)",
    placeholderPostLocation: "สถานที่แห่งความทรงจำ...",
    labelPostCaption: "แคปชัน / เรื่องราว",
    placeholderPostCaption: "เล่าเรื่องราวความทรงจำของวันนี้...",
    labelPostPhotos: "รูปภาพ (เลือกได้หลายรูป)",
    placeholderPostPhotoUrl: "วางลิงก์รูป URL แล้วกดเพิ่ม (ไม่บังคับ)",
    btnAddPhotoUrl: "+ เพิ่มลิงก์",
    errRequiredCaptionOrPhoto: "กรุณาพิมพ์แคปชัน หรือเลือกรูปภาพอย่างน้อย 1 รูป",
    toastPostSaved: "โพสต์ความทรงจำเรียบร้อย ♥",
    toastPostDeleted: "ลบโพสต์เรียบร้อย",
    btnConfirmDelete: "ยืนยันการลบ",
    btnDeleting: "กำลังลบ...",
    btnOpenOriginal: "เปิดรูปขนาดจริง (Drive)",
    pinModalDeleteDesc: "กรอกรหัสยืนยันเพื่อลบข้อมูลออกจาก Google Sheet",
    feedPostedBy: "โพสต์โดย",
    feedEditedBy: "แก้ไขโดย",

    // Guide Page (guide.html)
    guideBadge: "📖 Guide Book",
    guidePageTitle: "คู่มือการใช้งานเว็บ",
    guidePageDesc: "ด้านบนเป็นวิธีใช้งานแบบง่ายๆ อ่านแป๊บเดียวใช้เป็นเลย ส่วนด้านล่างแยกไว้เฉพาะสำหรับ Dev ไม่ต้องอ่าน",
    guideJumpUser: "✨ วิธีใช้เว็บ (ง่ายๆ)",
    guideJumpDev: "🛠️ สำหรับ Dev (กันลืม)",

    guideSec1Title: "วิธีใช้เว็บแบบง่ายๆ",
    guideSec1Sub: "สรุปเฉพาะปุ่มที่ใช้บ่อย แตะไม่กี่ทีก็บันทึกความทรงจำได้แล้ว",
    guideQuickTitle: "🚀 เริ่มใช้งานใน 3 ขั้นตอน",
    guideStep1Title: "เปิดเว็บแล้วดูได้เลย",
    guideStep1Desc: "ข้อมูลทั้งหมดอยู่บนออนไลน์ เปิดจากมือถือหรือคอมก็เห็นตรงกันหมด",
    guideStep2Title: "กดปุ่ม + เพื่อบันทึก",
    guideStep2Desc: "เพิ่มทริปใหม่ในหน้าแผนที่ หรือโพสต์รูปใหม่ในหน้าฟีดได้ทันที",
    guideStep3Title: "ใส่รหัสยืนยันตอนกดเซฟ",
    guideStep3Desc: "หน้าต่างใส่รหัสจะเด้งขึ้นมาตอนกดบันทึกหรือลบ กันคนอื่นเผลอกดเล่นครับ",

    guideCardNavTitle: "📱 การกดเมนู (มือถือ & คอม)",
    guideCardNavMobile: "บนมือถือ: ดูแถบด้านล่างจอ — กด \"หน้าหลัก\" เพื่อกลับแผนที่, กดปุ่ม + ตรงกลางเพื่อเพิ่มรายการ (เปลี่ยนให้เองตามหน้าที่เปิด), และกด \"อื่นๆ\" เพื่อเปิดเมนูสลับหน้าหรือตั้งค่าภาษาและสีธีม",
    guideCardNavDesktop: "บนคอม / แท็บเล็ต: ปุ่มทั้งหมดอยู่แถบบนจอครบ กดสลับหน้าจากปุ่มเมนู 3 ขีดข้างชื่อเว็บได้เลย",
    guideCard1Title: "🗺️ ดูแผนที่ & กรองทริป",
    guideCard1Desc: "เลือกดูได้ทั้งแผนที่ประเทศไทย (77 จังหวัด) และแผนที่โลก ที่ไหนไปบ่อยสีจะยิ่งเข้มขึ้น แตะที่จังหวัดบนแผนที่เพื่อดูเฉพาะทริปของจังหวัดนั้น หรือใช้ช่องค้นหาและตัวกรองหมวดหมู่ด้านล่างได้เลย",
    guideCard2Title: "➕ เพิ่มทริปในไทย / ต่างประเทศ",
    guideCard2Desc: "ถ้าเลือก \"ไทย\" จะมีรายการ 77 จังหวัดให้เลือกทันที ถ้าเปลี่ยนเป็นประเทศอื่น ช่องจะเปลี่ยนให้พิมพ์ชื่อเมืองหรือเขตเองได้อย่างอิสระ และต้องเลือกหมวดหมู่อย่างน้อย 1 หมวดก่อนกดบันทึก",
    guideCard3Title: "📝 ความต่างของ Note และ Remark",
    guideCard3Desc: "ช่อง Note ใช้จดความประทับใจหรือเรื่องราวของทริปนั้น ส่วนช่อง Remark แยกไว้สำหรับหมายเหตุเสริม เช่น ทริปครอบครัว หรือโน้ตสั้นๆ ที่อยากแยกไว้อีกบรรทัด",
    guideCardFeedTitle: "📸 ฟีดรูปภาพ & ดูรูปขนาดจริง",
    guideCardFeedDesc: "เข้าหน้า Feed เพื่อโพสต์รูปภาพหลายใบพร้อมแคปชันและสถานที่เก็บเป็นความทรงจำได้ กดที่รูปเพื่อดูภาพใหญ่ และกดปุ่มเปิดรูปขนาดจริงหากต้องการดูไฟล์ชัดเต็มขนาด",
    guideCard4Title: "🌐 สลับภาษา TH/EN & โหมดสี",
    guideCard4Desc: "เปลี่ยนได้ 2 ภาษา (ไทย / อังกฤษ) และ 2 โหมดสี: โหมดสว่าง (โทนฟ้า) กับโหมดมืด (โทนชมพู) — บนคอมกดจากแถบบน ส่วนบนมือถืออยู่ในเมนู \"อื่นๆ\" ด้านล่างครับ ค่าที่เลือกจะจำข้ามทุกหน้าให้อัตโนมัติ",
    guideUserTip: "เคล็ดลับ: แนะนำให้กด \"เพิ่มไปยังหน้าจอโฮม\" (Add to Home Screen) บนมือถือ จะเปิดใช้งานง่ายและหน้าตาเหมือนแอปจริงๆ เลยครับ ถ้ากดบันทึกแล้วข้อมูลหรือรูปยังไม่อัปเดต ลองรีเฟรชหน้าเว็บ 1 ครั้ง",

    guideSec2Title: "สำหรับ Dev",
    guideDevBadge: "Dev Only · กันลืม",
    guideSec2Sub: "จุดแก้ Config, โครงสร้างไฟล์, Google Drive, Google Sheet, Apps Script และเช็กลิสต์แก้บั๊ก (ผู้ใช้งานทั่วไปข้ามส่วนนี้ได้เลย)",
    guideExpandAll: "ขยายทั้งหมด",
    guideCollapseAll: "พับเก็บทั้งหมด",
    guideCopyBtn: "Copy",
    guideCopiedBtn: "คัดลอกแล้ว ✓",
    guideCopyFailBtn: "คัดลอกไม่สำเร็จ",

    guideDev1Title: "1. จุดแก้ไข Config ทั้งหมด (เปิดดูกันลืม)",
    guideDev1Sub: "รวมไฟล์หลักที่ต้องแก้บ่อยในโครงสร้าง Modular ปัจจุบัน",
    guideThItem: "สิ่งที่ต้องการแก้",
    guideThFile: "ไฟล์ / ตำแหน่ง",
    guideThHow: "วิธีแก้ไข",
    guideCfg1Item: "Google Apps Script URL",
    guideCfg1How: "แก้ค่า APP_CONFIG.GAS_WEB_APP_URL ให้ตรงกับ Web App URL ของ Deployment ที่ใช้งานจริง",
    guideCfg2Item: "เพิ่มเมนูระบบใหม่ใน Drawer",
    guideCfg2How: "เพิ่มรายการใน NAV_MENU_CONFIG — จะแสดงครบทุกหน้าอัตโนมัติผ่าน js/core/layout.js",
    guideCfg3Item: "ประเทศ / จังหวัด / หมวดหมู่",
    guideCfg3How: "แก้รายการและชื่อ TH/EN ใน DROPDOWN_CONFIG (countries, provinces, categories)",
    guideCfg4Item: "รหัสยืนยัน (PIN) & วันครบรอบ",
    guideCfg4File: "Google Sheet (Config)",
    guideCfg4How: "แก้แถว pin และ anniv_date ใช้ร่วมกันทั้งหน้าแผนที่และหน้าฟีด (ดู/แก้ในชีตโดยตรง ห้ามใส่รหัสจริงหรือคำใบ้ไว้ในโค้ดหน้าเว็บ)",
    guideCfg5Item: "ข้อความ 2 ภาษา (TH / EN)",
    guideCfg5How: "เพิ่ม/แก้คีย์ให้ตรงกันทั้งในหมวด th และ en (ระวังอย่าให้มีคีย์ซ้ำในหมวดเดียวกัน)",
    guideCfg6Item: "โฟลเดอร์เก็บรูปหน้าฟีด",
    guideCfg6How: "ปัจจุบันรูปจาก feed.html เซฟลงโฟลเดอร์ GY_Feed_Photos อัตโนมัติ (ดูแผนจัดระเบียบ GYWebsite/ ในหัวข้อ 3)",

    guideDev2Title: "2. โครงสร้างไฟล์โปรเจกต์ (Frontend & gas/)",
    guideDev2Sub: "แยกของส่วนกลาง (core) ออกจากแต่ละระบบ (features)",
    guideDev2Note: "วิธีเพิ่มระบบใหม่ในอนาคต: สร้างไฟล์ HTML หน้าใหม่ (วาง sharedLayoutSlot และเรียก initSharedLayout จาก js/core/layout.js), สร้างโฟลเดอร์ย่อยใน js/features/, แล้วเพิ่มรายการเมนู 1 รายการใน NAV_MENU_CONFIG ของ js/core/config.js",

    guideDev3Title: "3. โครงสร้าง Google Drive (GYWebsite/) & สิทธิ์การแชร์",
    guideDev3Sub: "แยกโฟลเดอร์ Private ออกจากโฟลเดอร์รูปภาพที่แชร์ลิงก์",
    guideDev3Point1: "เปิดแชร์ \"ทุกคนที่มีลิงก์สามารถดูได้ (Anyone with link: View)\" เฉพาะไฟล์รูปในโซน Media เท่านั้น ส่วน Database และ SourceCode ต้องเป็น Restricted เสมอ",
    guideDev3Point2: "หมายเหตุโค้ดปัจจุบัน: PostsService.gs เดิมชี้ไปที่โฟลเดอร์ GY_Feed_Photos หากย้ายมาใช้ GYWebsite/02_Media/Trip และ Post ให้แก้ฟังก์ชัน getOrCreateDriveSubFolder_ ให้เข้าไปที่ 02_Media ก่อนสร้างโฟลเดอร์ย่อย",

    guideDev4Title: "4. โครงสร้างแท็บ Google Sheets (Config / Trips / Posts)",
    guideDev4Sub: "หัวคอลัมน์อ้างอิงและข้อจำกัดของชีต",
    guideSheetConfigLabel: "แท็บ Config (คอลัมน์ A–B)",
    guideSheetTripsLabel: "แท็บ Trips (คอลัมน์หลัก)",
    guideSheetTripsNote: "ทริปในประเทศใช้ค่า country เป็น \"ไทย\" และรูปแบบวันที่ YYYY-MM-DD (หากเพิ่มคอลัมน์เสริม เช่น timestamp ต้องอัปเดตให้ตรงกับ gas/TripsService.gs ด้วย)",
    guideSheetPostsNote: "แท็บ Posts: เก็บลิงก์รูปภาพจาก Google Drive แทนการเก็บ Base64 ลงเซลล์ตรงๆ เพื่อเลี่ยงขีดจำกัด 50,000 ตัวอักษรต่อเซลล์ของ Google Sheet และช่วยให้หน้าฟีดโหลดไวขึ้น",

    guideDev5Title: "5. วิธีอัปเดต Google Apps Script (รองรับแผนที่ + ฟีดรูปภาพ)",
    guideDev5Sub: "Code.gs, TripsService.gs, PostsService.gs และการ Deploy เวอร์ชันใหม่",
    guideGasStep1: "เปิดโปรเจกต์ Apps Script เดิมที่ผูกกับ Google Sheet ของคุณ (ระวังอย่าแก้ผิดตัวระหว่าง Deployment ชื่อคล้ายกันอย่าง GY Trip script กับ GY Trip Script base)",
    guideGasStep2: "นำโค้ดจาก gas/Code.gs ไปวางทับไฟล์ Code.gs เดิม",
    guideGasStep3: "กดปุ่ม + ข้างเมนู Files เพื่อสร้างไฟล์สคริปต์เพิ่ม 2 ไฟล์ชื่อ TripsService และ PostsService แล้ววางโค้ดจาก gas/TripsService.gs และ gas/PostsService.gs ตามลำดับ",
    guideGasStep4: "กด Save (Ctrl + S) แล้วไปที่ Deploy > Manage deployments > แก้ไข (รูปดินสอ) > เลือก New version > กด Deploy (ครั้งแรกที่อัปโหลดรูปเข้า Drive ระบบจะขอสิทธิ์ Drive ให้กด Allow)",
    guideGasStep5: "ห้ามกด Run ฟังก์ชัน setupInitialSheets ทับ Google Sheet ที่มีข้อมูลจริงแล้ว ใช้เฉพาะตอนสร้างชีตใหม่เอี่ยมเท่านั้น",

    guideDev6Title: "6. โน้ตเทคนิคสำคัญฝั่งหน้าเว็บ (กันลืมเวลาแก้โค้ด)",
    guideDev6Sub: "Cloud-Only, Responsive Nav, Validation, Lightbox & Security",
    guideNote1: "Strict Cloud-Only: ไม่มี localStorage สำหรับเก็บข้อมูลทริป (js/core/prefs.js ซิงก์เฉพาะค่า Theme กับภาษา TH/EN ข้ามหน้า) ถ้าไม่มี URL ใน config.js เว็บจะแจ้งเตือนให้ตั้งค่าแทน",
    guideNote2: "Responsive Nav & Safe Area: จอเล็ก (< md) ใช้ App-Style Bottom Bar 3 ปุ่ม + padding-bottom แบบ env(safe-area-inset-bottom) ใน css/theme.css และย้ายปุ่ม TH/EN กับธีมไปอยู่ล่าง Drawer เหนือลิงก์ Guide ส่วนจอ PC/Tablet (md+) ซ่อน Bottom Bar แล้วใช้ Top Bar เต็ม",
    guideNote3: "Custom Validation & PIN Modal: ฟอร์มใช้ novalidate + คลาส .req-star, .field-invalid, .tag-group-invalid, .field-error และแยก Popup รหัสยืนยัน (#pinModal) ออกมาตอนกดบันทึก/ลบ พร้อมใช้ตัวแปร activePinAction สลับข้อความเป็น btnDeleting ตอนลบ",
    guideNote4: "Lightbox & รูปต้นฉบับใน Drive: js/core/layout.js มีฟังก์ชัน getOriginalImageUrl(src) แปลงลิงก์ Drive Thumbnail (?id=...) เป็นลิงก์เปิดไฟล์ต้นฉบับ drive.google.com/file/d/{FILE_ID}/view สำหรับปุ่ม btnOpenOriginal",
    guideNote5: "กฎข้อความด้านความปลอดภัย: ห้ามเขียนคำใบ้ที่มาของรหัสยืนยันไว้ในช่องกรอกรหัส, Popup ยืนยันการลบ หรือข้อความ Error ทั้งฝั่ง TH และ EN",
    guideNote6: "การผูกหน้านี้เข้ากับ layout.js: guide.html เรียก initSharedLayout({ activePage: \"guide\", subtitleKey: \"guideSub\", showLoveBadge: false, maxWidthClass: \"max-w-5xl\", rightActionHtml: ... }) และใช้ data-i18n ข้อความล้วนเท่านั้นเพื่อให้ปลอดภัยกับทั้ง textContent และ innerHTML",

    guideDev7Title: "7. เช็กลิสต์แก้ปัญหาที่เคยเจอ",
    guideDev7Sub: "อย่าลืมกด Ctrl + Shift + R ล้างแคชทุกครั้งหลังแก้ไฟล์",
    guideErrThIssue: "อาการที่เจอ",
    guideErrThFix: "จุดตรวจสอบ / วิธีแก้",
    guideErr1Issue: "ขึ้นแจ้งเตือนยังไม่เชื่อม Apps Script",
    guideErr1Fix: "ตรวจค่า APP_CONFIG.GAS_WEB_APP_URL ใน js/core/config.js ว่าตรงและไม่ว่างเปล่า รวมถึงสิทธิ์การ Deploy เป็น Anyone",
    guideErr2Issue: "กดบันทึกแล้วไม่เข้าชีต / ได้ข้อมูลเดิมกลับมา",
    guideErr2Fix: "ตรวจว่ากด Deploy > Manage deployments > Edit > New version แล้วหรือยัง และเทียบ Web App URL ให้ตรงกับ Deployment ตัวที่แก้ (ระวัง GY Trip script กับ GY Trip Script base)",
    guideErr3Issue: "ขึ้น INVALID_PIN ทั้งที่คิดว่ารหัสถูก",
    guideErr3Fix: "เปิดแท็บ Config ใน Google Sheet ตรวจแถว pin ว่าตรงกันและไม่มีช่องว่างติดหัว/ท้าย",
    guideErr4Issue: "รูปที่อัปโหลดไม่แสดงบนการ์ด",
    guideErr4Fix: "ตรวจสิทธิ์แชร์ไฟล์รูปใน Google Drive ว่าเป็น Anyone with link (View) และดูลิงก์ในชีตว่าไม่ขาดหรือติดสิทธิ์ส่วนตัว",
    guideErr5Issue: "แก้โค้ดหรือคำแปลแล้วหน้าเว็บไม่เปลี่ยน",
    guideErr5Fix: "กด Ctrl + Shift + R เพื่อล้างแคชเบราว์เซอร์ และเช็กคีย์ซ้ำใน js/core/i18n.js (เช่น บล็อกคำแปลภาษาอังกฤษที่เผลอไปอยู่ในหมวด th)",
  },
  en: {
    // Top Header & Drawer
    brandSub: "Gave & Yo — Travel & Love Archive",
    guideSub: "User Guide & Config Reference",
    menuHeading: "Navigation",
    navAtlasTitle: "GY | Miles & Memories",
    navAtlasSub: "Interactive Travel Atlas (Home)",
    navFeedTitle: "Photo Feed",
    navFeedSub: "Social-style photo posts & gallery",
    navPlanTitle: "View Plan Trip",
    navPlanSub: "Google Drive folder",
    navNextTitle: "Next System",
    navNextSub: "Reserved for Gave & Yo's upcoming app",
    navGuideTitle: "User Guide & Config",
    navGuideSub: "How to use & customize dropdowns",
    syncCloud: "Connected to Google Sheet",
    syncMissing: "Apps Script URL missing",
    btnAddTrip: "Add Trip",
    btnBackMap: "← Back to Home",

    navAddTripShort: "Add Trip",
    navAddPostShort: "New Post",
    navBackAtlasShort: "Trip",
    drawerSettings: "Settings",
    drawerLang: "Language",
    drawerTheme: "Theme",
    themeLightLabel: "Light",
    themeDarkLabel: "Dark",

    loginPageTitle: "Sign In — GY | Miles & Memories",
    loginSubtitle: "Sign in with an authorized Google account",
    loginChecking: "Verifying access...",
    loginErrUnauthorized: "This email is not authorized to access this site",
    loginErrFailed: "Sign in failed ({code})",
    loginErrNetwork: "Unable to connect to the server. Please try again",
    btnLogout: "Sign out",

    // Tabs & KPIs
    tabThailand: "🇹🇭 Thailand",
    tabWorld: "🌍 World Map",
    kpiProvincesLabel: "Provinces",
    kpiThaiLabel: "Domestic Trips",
    kpiAbroadLabel: "International",
    kpiLatestLabel: "Latest",
    unitTimes: "trips",
    daysUnit: "days",
    yearUnit: "y",
    monthUnit: "m",
    dayShortUnit: "d",

    // Maps & Timeline
    mapThaiTitle: "Thailand Map",
    mapThaiHint: "Tap any province to filter memories",
    mapThaiSelected: (prov, count) => `${prov} (${count} ${count === 1 ? "visit" : "visits"})`,
    btnResetFilter: "Clear filter",
    btnQuickAdd: "+ Add here",
    legendTimes: "Visits:",
    memoriesTitle: "Memories",
    sortNewest: "Newest first",
    sortOldest: "Oldest first",
    searchPlaceholder: "Search place, district, note, remark...",
    filterAllLocations: "All Provinces / Countries",
    filterGroupAbroad: "International",
    filterGroupThai: "Thai Provinces",
    filterAllCategories: "All Categories",
    emptyTimeline: "No trips match your current filter.",
    btnEdit: "Edit",
    btnDelete: "Delete",
    mapWorldTitle: "World Map (Country Scale)",
    mapWorldSubtitlePrefix: "Thailand:",
    mapWorldSubtitleSuffix: "visits, plus international destinations together",
    btnAddAbroad: "+ Add International Trip",
    tooltipVisited: (n) => `Visited ${n} ${n === 1 ? "time" : "times"}`,
    tooltipAbroadVisited: (n) => `Visited ${n} ${n === 1 ? "time" : "times"}`,
    tooltipUnvisited: "Not visited yet",
    tooltipMorePlaces: (n) => `+ ${n} more`,

    // Travel Replay
    btnReplay: "Replay",
    replayEyebrow: "TRAVEL REPLAY",
    replayTitle: "Choose Your Journey",
    replaySubtitle: "Thailand map • Smooth follow camera along the route",
    replayStartDate: "From",
    replayEndDate: "To",
    replayStartBtn: "Play Replay",
    replayPresetAll: "All Time",
    replayPresetThisYear: "This Year",
    replayPresetLastYear: "Last Year",
    replayInvalidRange: "Please select a valid date range",
    replayEmptyRange: "No trips found in this date range",
    replayEmptyHint: "Try expanding the range or selecting 'All Time'",
    replayFinaleTag: "JOURNEY COMPLETE",
    replayStatTrips: "Trips",
    replayStatProvs: "Provinces",
    replayStatTop: "Top Spot",
    replayEditRange: "Edit Range",
    replayWatchAgain: "Replay",
    replayNoThaiTrips: "No Thailand trips to replay yet",
    replayMapError: "Unable to load Thailand map",

    // Modal & Security Prompts (Generic wording without hints)
    modalTitleAdd: "Log New Trip",
    modalTitleEdit: "Edit Trip Memory",
    labelCountry: "Country",
    labelProvince: "Province",
    labelRegion: "District / City / Region",
    placeholderRegion: "e.g. Tokyo, Shibuya, Seoul, Taipei...",
    labelPlace: "Place / Trip Title *",
    placeholderPlace: "Memory Place...",
    labelDate: "Date",
    labelCategory: "Category",
    labelNote: "Note (Memory & Story)",
    placeholderNote: "Write a short memory...",
    labelRemark: "Remark (Extra Details)",
    placeholderRemark: "e.g. Special trip, with family, flight info...",
    labelImage: "Photo (Image URL or Upload File)",
    labelPin: "Security Passcode *",
    placeholderPin: "Enter passcode",
    btnCancel: "Cancel",
    btnSave: "Save",
    btnSaving: "Saving...",
    toastSaved: "Saved to Google Sheet ♥",
    toastDeleted: "Deleted from Google Sheet",
    promptDeletePin: "Enter security passcode to confirm deletion:",
    errorInvalidPin: "Invalid passcode. Please try again.",
    errorTooManyAttempts: "Too many failed attempts. Please wait about {min} min before trying again.",
    errorPinNotConfigured: "Server passcode is not configured.",
    errorServerBusy: "Server is busy. Please try again in a moment.",
    placeholderImageUrl: "Or paste an image URL https://...",
    placeholderImageFileSelected: "Using selected image file — click ✕ to use a URL",
    
    errRequiredCountry: "Please select a country",
    errRequiredProvince: "Please select a province",
    errRequiredRegion: "Please enter a city or region",
    errRequiredPlace: "Please enter a place or trip name",
    errRequiredDate: "Please select a date",
    errRequiredTag: "Please select a category",
    errRequiredPin: "Please enter the confirmation PIN",
    pinModalTitle: "Confirm PIN",
    pinModalDesc: "Enter your PIN to save changes to Google Sheet",
    btnConfirmSave: "Confirm & Save",

    // Loading & Config Error
    loadingTitle: "Loading memories from Google Sheet...",
    loadingSub: "Please wait while syncing Gave & Yo's travel archive",
    errorConfigTitle: "Google Apps Script URL Not Configured",
    errorConfigDesc: "This app runs in strict Cloud-Only mode (no localStorage for trip data). Please open js/core/config.js and set GAS_WEB_APP_URL to your deployed Google Apps Script Web App URL.",
    btnOpenGuide: "Open Setup & Config Guide →",
    btnRetry: "Retry Connection",

    // Photo Feed (feed.html)
    feedSub: "Gave & Yo — Photo Feed & Gallery",
    btnNewPost: "New Post",
    feedTitle: "Memory Feed",
    feedSearchPlaceholder: "Search captions or locations...",
    feedEmptyTitle: "No photo posts yet",
    feedEmptySub: "Tap + New Post above to share your first photo memory.",
    postModalAdd: "Create New Post",
    postModalEdit: "Edit Post",
    labelPostDate: "Date",
    labelPostLocation: "Location (Optional)",
    placeholderPostLocation: "Memory Place...",
    labelPostCaption: "Caption / Story",
    placeholderPostCaption: "Write about this memory...",
    labelPostPhotos: "Photos (Multiple allowed)",
    placeholderPostPhotoUrl: "Paste image URL and tap add (optional)",
    btnAddPhotoUrl: "+ Add URL",
    errRequiredCaptionOrPhoto: "Please write a caption or add at least 1 photo",
    toastPostSaved: "Post published ♥",
    toastPostDeleted: "Post deleted",
    btnConfirmDelete: "Confirm Delete",
    btnDeleting: "Deleting...",
    btnOpenOriginal: "Open Original (Drive)",
    pinModalDeleteDesc: "Enter your PIN to permanently delete this record",
    feedPostedBy: "Posted by",
    feedEditedBy: "Edited by",

    // Guide Page (guide.html)
    guideBadge: "📖 Guide Book",
    guidePageTitle: "Website Guide Book",
    guidePageDesc: "Simple step-by-step usage on top for everyday browsing, plus a separate Dev section below as a maintenance reference.",
    guideJumpUser: "✨ How to Use (Simple)",
    guideJumpDev: "🛠️ For Dev (Notes)",

    guideSec1Title: "How to Use (Simple)",
    guideSec1Sub: "Everything you need to browse and save memories in just a few taps",
    guideQuickTitle: "🚀 Get Started in 3 Steps",
    guideStep1Title: "Open and browse right away",
    guideStep1Desc: "All data lives online, so phone and desktop stay completely in sync.",
    guideStep2Title: "Tap + to save memories",
    guideStep2Desc: "Add a new trip on the Map page or a photo post on the Feed page anytime.",
    guideStep3Title: "Enter passcode when saving",
    guideStep3Desc: "A passcode prompt appears when saving or deleting to prevent accidental changes.",

    guideCardNavTitle: "📱 Navigation (Mobile & Desktop)",
    guideCardNavMobile: "On mobile: Use the bottom bar — tap \"Home\" to return to the map, the center + button to add (adapts to the current page), and \"More\" to switch pages or adjust language and theme.",
    guideCardNavDesktop: "On PC / Tablet: All buttons stay in the top bar; tap the 3-line menu button next to the site name to switch pages.",
    guideCard1Title: "🗺️ Maps & Filtering Trips",
    guideCard1Desc: "Switch between Thailand (77 provinces) and the World map. Darker shades mean more visits. Tap any province to filter its trips, or use the search box and category filters below.",
    guideCard2Title: "➕ Adding Trips (Thailand / Abroad)",
    guideCard2Desc: "Selecting \"Thailand\" shows a 77-province dropdown. Choosing another country switches to free text for any city or region. Pick at least one category before saving.",
    guideCard3Title: "📝 Note vs. Remark",
    guideCard3Desc: "Use Note for your main memory or story from the trip. Use Remark for extra details like a family trip or short side note on a separate line.",
    guideCardFeedTitle: "📸 Photo Feed & Original Size",
    guideCardFeedDesc: "Open the Feed page to post multiple photos with captions and locations. Tap any photo to enlarge it, or open the original full-resolution file when needed.",
    guideCard4Title: "🌐 Language (TH/EN) & Theme",
    guideCard4Desc: "Switch between Thai / English and two color themes: Light (Sky Blue) and Dark (Pink/Rose) — from the top bar on PC, or inside the \"More\" menu on mobile. Your preference syncs across every page.",
    guideUserTip: "Tip: Add this site to your phone's Home Screen for an app-like experience. If something looks out of date after saving, simply refresh the page once.",

    guideSec2Title: "For Dev",
    guideDevBadge: "Dev Only · Notes",
    guideSec2Sub: "Config locations, project layout, Google Drive, Google Sheets, Apps Script, and troubleshooting (regular users can skip this section)",
    guideExpandAll: "Expand All",
    guideCollapseAll: "Collapse All",
    guideCopyBtn: "Copy",
    guideCopiedBtn: "Copied ✓",
    guideCopyFailBtn: "Copy failed",

    guideDev1Title: "1. All Config Locations (Quick Reference)",
    guideDev1Sub: "Key files to edit in the current modular structure",
    guideThItem: "What to edit",
    guideThFile: "File / Location",
    guideThHow: "How to edit",
    guideCfg1Item: "Google Apps Script URL",
    guideCfg1How: "Update APP_CONFIG.GAS_WEB_APP_URL to match the live deployment Web App URL",
    guideCfg2Item: "Add a new module to Drawer",
    guideCfg2How: "Add an entry to NAV_MENU_CONFIG — it renders on every page automatically via js/core/layout.js",
    guideCfg3Item: "Countries / Provinces / Categories",
    guideCfg3How: "Edit items and TH/EN labels in DROPDOWN_CONFIG (countries, provinces, categories)",
    guideCfg4Item: "Passcode (PIN) & Anniversary Date",
    guideCfg4File: "Google Sheet (Config)",
    guideCfg4How: "Edit the pin and anniv_date rows shared by Map and Feed (keep PIN only in the Sheet — never put real PINs or hints in frontend code)",
    guideCfg5Item: "Bilingual UI Text (TH / EN)",
    guideCfg5How: "Add or update matching keys in both th and en blocks (watch out for duplicate keys within the same block)",
    guideCfg6Item: "Feed photo storage folder",
    guideCfg6How: "Feed uploads from feed.html currently save to GY_Feed_Photos automatically (see section 3 for the GYWebsite/ structure)",

    guideDev2Title: "2. Project File Structure (Frontend & gas/)",
    guideDev2Sub: "Shared core modules separated from individual features",
    guideDev2Note: "To add a new feature later: create a new HTML page (with sharedLayoutSlot and initSharedLayout from js/core/layout.js), add a folder under js/features/, and register one entry in NAV_MENU_CONFIG inside js/core/config.js.",

    guideDev3Title: "3. Google Drive Structure (GYWebsite/) & Permissions",
    guideDev3Sub: "Keep private files separate from publicly shared media",
    guideDev3Point1: "Enable \"Anyone with link: View\" ONLY on media files inside the Media zone. Keep Database and SourceCode Restricted at all times.",
    guideDev3Point2: "Current code note: PostsService.gs currently points to GY_Feed_Photos. If you migrate to GYWebsite/02_Media/Trip and Post, update getOrCreateDriveSubFolder_ to enter 02_Media before creating subfolders.",

    guideDev4Title: "4. Google Sheets Schema (Config / Trips / Posts)",
    guideDev4Sub: "Reference column headers and sheet limits",
    guideSheetConfigLabel: "Config Tab (Columns A–B)",
    guideSheetTripsLabel: "Trips Tab (Core Columns)",
    guideSheetTripsNote: "Domestic trips use country = \"ไทย\" and YYYY-MM-DD dates (if adding extra columns such as timestamps, keep gas/TripsService.gs in sync).",
    guideSheetPostsNote: "Posts Tab: Stores Google Drive photo links instead of raw Base64 strings to avoid the 50,000-character-per-cell limit and keep the feed fast.",

    guideDev5Title: "5. Updating Google Apps Script (Map + Photo Feed)",
    guideDev5Sub: "Code.gs, TripsService.gs, PostsService.gs, and New Version deployment",
    guideGasStep1: "Open the existing Apps Script project bound to your Google Sheet (double-check you edit the right deployment between similarly named entries like GY Trip script and GY Trip Script base).",
    guideGasStep2: "Paste gas/Code.gs over the existing Code.gs file.",
    guideGasStep3: "Click + next to Files to create 2 script files named TripsService and PostsService, then paste gas/TripsService.gs and gas/PostsService.gs respectively.",
    guideGasStep4: "Save (Ctrl + S), then go to Deploy > Manage deployments > Edit (pencil icon) > New version > Deploy (approve the one-time Google Drive permission prompt).",
    guideGasStep5: "Do NOT run setupInitialSheets on a Google Sheet that already contains live data — use it only for brand-new sheets.",

    guideDev6Title: "6. Frontend Technical Notes (Maintenance Reminders)",
    guideDev6Sub: "Cloud-Only, Responsive Nav, Validation, Lightbox & Security",
    guideNote1: "Strict Cloud-Only: No localStorage for trip data (js/core/prefs.js only syncs Theme and TH/EN language across pages). Missing URL in config.js shows a setup error screen.",
    guideNote2: "Responsive Nav & Safe Area: Mobile (< md) uses the 3-button App-Style Bottom Bar with env(safe-area-inset-bottom) in css/theme.css and moves TH/EN + Theme to the bottom of the Drawer above Guide. Desktop/Tablet (md+) hides the Bottom Bar and keeps the full Top Bar.",
    guideNote3: "Custom Validation & PIN Modal: Forms use novalidate with .req-star, .field-invalid, .tag-group-invalid, and .field-error. #pinModal opens on Save/Delete, using activePinAction to switch the label to btnDeleting when deleting.",
    guideNote4: "Lightbox & Original Drive URL: js/core/layout.js exposes getOriginalImageUrl(src) to convert Drive thumbnail URLs (?id=...) into drive.google.com/file/d/{FILE_ID}/view for btnOpenOriginal.",
    guideNote5: "Security Copy Rule: Never mention hints about the passcode origin inside passcode inputs, delete confirmation modals, or error messages in TH or EN.",
    guideNote6: "Shared Layout Binding: guide.html calls initSharedLayout({ activePage: \"guide\", subtitleKey: \"guideSub\", showLoveBadge: false, maxWidthClass: \"max-w-5xl\", rightActionHtml: ... }) and uses plain-text data-i18n values so both textContent and innerHTML stay safe.",

    guideDev7Title: "7. Troubleshooting Checklist",
    guideDev7Sub: "Always hard-refresh with Ctrl + Shift + R after updating files",
    guideErrThIssue: "Symptom",
    guideErrThFix: "Where to check / Fix",
    guideErr1Issue: "Shows missing Apps Script warning",
    guideErr1Fix: "Check APP_CONFIG.GAS_WEB_APP_URL in js/core/config.js (non-empty and exact match) and ensure deployment access is set to Anyone.",
    guideErr2Issue: "Save doesn't update the Sheet / returns old data",
    guideErr2Fix: "Verify you deployed via Manage deployments > Edit > New version and matched the Web App URL to the edited deployment (GY Trip script vs. GY Trip Script base).",
    guideErr3Issue: "Returns INVALID_PIN even when PIN seems right",
    guideErr3Fix: "Check the pin row in the Config tab of Google Sheets for exact value and no leading/trailing spaces.",
    guideErr4Issue: "Uploaded photo doesn't render on card",
    guideErr4Fix: "Confirm the Google Drive file permission is Anyone with link (View) and the stored link in the Sheet is intact.",
    guideErr5Issue: "Code or translation edits don't show up",
    guideErr5Fix: "Press Ctrl + Shift + R to clear browser cache, and check for duplicate keys inside js/core/i18n.js (such as EN entries pasted inside the th block).",
  }
};

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === "en" ? "en" : "th";
  saveLangPref(currentLang);
  document.documentElement.lang = currentLang;
  applyStaticTranslations();
}

export function t(key, ...args) {
  const dict = I18N[currentLang] || I18N.th;
  const val = dict[key];
  return typeof val === "function" ? val(...args) : (val || key);
}

export function getProvinceLabel(thValue) {
  const found = DROPDOWN_CONFIG.provinces.find(p => p.value === thValue || p.th === thValue);
  if (!found) return thValue;
  return currentLang === "en" ? found.en : found.th;
}

export function getCountryLabel(thValue) {
  const found = DROPDOWN_CONFIG.countries.find(c => c.value === thValue || c.th === thValue);
  if (!found) return thValue;
  return currentLang === "en" ? found.en : found.th;
}

export function getCategoryLabel(thValue) {
  const found = DROPDOWN_CONFIG.categories.find(c => c.value === thValue || c.th === thValue);
  if (!found) return thValue;
  return `${found.icon} ${currentLang === "en" ? found.en : found.th}`;
}

export function applyStaticTranslations() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    el.setAttribute("placeholder", t(key));
  });

  const btnTh = document.getElementById("btnLangTh");
  const btnEn = document.getElementById("btnLangEn");
  if (btnTh && btnEn) {
    btnTh.classList.toggle("bg-accent", currentLang === "th");
    btnTh.classList.toggle("text-white", currentLang === "th");
    btnTh.classList.toggle("text-[var(--text-secondary)]", currentLang !== "th");

    btnEn.classList.toggle("bg-accent", currentLang === "en");
    btnEn.classList.toggle("text-white", currentLang === "en");
    btnEn.classList.toggle("text-[var(--text-secondary)]", currentLang !== "en");
  }
}
