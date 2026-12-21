// ============================================================================
// Core Configuration Module (js/core/config.js)
// - จุดศูนย์กลางตั้งค่าทั้งเว็บ: GAS_WEB_APP_URL, เมนูทั้งหมด (NAV_MENU_CONFIG),
//   และ Dropdown (DROPDOWN_CONFIG)
// - ในอนาคตหากเพิ่มระบบใหม่ แค่เพิ่มรายการใน NAV_MENU_CONFIG เมนูจะขึ้นครบทุกหน้าอัตโนมัติ
// ============================================================================

export const APP_CONFIG = {
  // [สำคัญ / REQUIRED] URL ของ Google Apps Script Web App ที่ Deploy แล้ว
  GAS_WEB_APP_URL: "https://script.google.com/macros/s/AKfycbwSB_N8R6lCGBLRl9mkFRPGSVZhFnOWzaX3NY_5Jko4yaCPq644lWvsgwfkjJ9eU1gMtA/exec",
  // GAS_WEB_APP_URL: "",-

  GOOGLE_CLIENT_ID: "615369320445-6u5gmlhr97c5bbuhj0et6mitrd6j4qij.apps.googleusercontent.com",

  // ค่าสำรองวันเริ่มคบกัน (2019-Jan-05) — ระบบจะดึง anniv_date จากชีต Config มาทับอัตโนมัติ
  FALLBACK_ANNIV_DATE: "2019-01-05",

  // ภาษาเริ่มต้นของเว็บ ("th" หรือ "en")
  DEFAULT_LANG: "th",

  // คีย์ซิงก์ Theme (Light/Dark) และ Language (TH/EN) ข้ามทุกหน้า
  PREF_THEME_KEY: "gy_ui_theme_pref",
  PREF_LANG_KEY: "gy_ui_lang_pref"
};

// ============================================================================
// Navigation Menu Config — รายการเมนูทั้งหมดใน Hamburger Drawer
// (แก้ที่นี่จุดเดียว มีผลครบทุกหน้า: index.html, feed.html, guide.html)
// ============================================================================
export const NAV_MENU_CONFIG = [
  {
    id: "atlas",
    href: "index.html",
    icon: "🗺️",
    titleKey: "navAtlasTitle",
    subKey: "navAtlasSub",
    position: "main"
  },
  {
    id: "feed",
    href: "feed.html",
    icon: "📸",
    titleKey: "navFeedTitle",
    subKey: "navFeedSub",
    position: "main"
  },
  {
    id: "plan-trip",
    icon: "📂",
    href: "https://drive.google.com/drive/folders/1VWUkG2X1vov39PTgWkQhQ_hwFiqz5isg",
    titleKey: "navPlanTitle",
    subKey: "navPlanSub",
    position: "main",
    external: true
  },
  {
    id: "guide",
    href: "guide.html",
    icon: "📖",
    titleKey: "navGuideTitle",
    subKey: "navGuideSub",
    position: "footer"
  }
];

export const DROPDOWN_CONFIG = {
  // 1. หมวดหมู่ทริป (Categories) — เพิ่ม/ลด/แก้ไอคอนและชื่อ TH/EN ได้ที่นี่
  categories: [
    { value: "ทะเล",       icon: "🌊", th: "ทะเล",       en: "Sea" },
    { value: "ภูเขา",      icon: "⛰️", th: "ภูเขา",      en: "Mountain" },
    { value: "คาเฟ่",      icon: "☕", th: "คาเฟ่",      en: "Cafe" },
    { value: "ธรรมชาติ",   icon: "🌿", th: "ธรรมชาติ",   en: "Nature" },
    { value: "ประสบการณ์ใหม่ๆ", th: "ประสบการณ์ใหม่ๆ", en: "First Time", icon: "✨" },
    { value: "วันสำคัญ", th: "วันสำคัญ", en: "Anniversary", icon: "🎂" },
    { value: "กิจกรรมความรัก",   icon: "💌", th: "กิจกรรมความรัก",   en: "Love" },
    { value: "เดทพิเศษ",   icon: "💖", th: "เดทพิเศษ",   en: "Special Date" },
    { value: "คอนเสิร์ต",  icon: "🎵", th: "คอนเสิร์ต",  en: "Concert" },
    { value: "อีเวนท์",  icon: "🎵", th: "อีเวนท์",  en: "Event" },
    { value: "ต่างประเทศ", icon: "✈️", th: "ต่างประเทศ", en: "International" },

    { value: "อาหาร & ดินเนอร์", th: "อาหาร & ดินเนอร์", en: "Food & Dining", icon: "🍽️" },
    { value: "เที่ยวในเมือง", th: "เที่ยวในเมือง", en: "City Trip", icon: "🏙️" },
    { value: "กิจกรรม & สวนสนุก", th: "กิจกรรม & สวนสนุก", en: "Activity & Fun", icon: "🎡" },
    { value: "พักผ่อน / รีสอร์ต", th: "พักผ่อน / รีสอร์ต", en: "Staycation", icon: "🏨" },
    { value: "ครอบครัว & เพื่อน", th: "ครอบครัว & เพื่อน", en: "Family & Friends", icon: "👨‍👩‍👧‍👦" },
    { value: "โรดทริป", th: "โรดทริป", en: "Road Trip", icon: "🚗" },
    { value: "แคมป์ปิ้ง", th: "แคมป์ปิ้ง", en: "Camping", icon: "⛺" },
    { value: "วัด & ประวัติศาสตร์", th: "วัด & ประวัติศาสตร์", en: "Culture & Temple", icon: "⛩️" },
    
    { value: "อื่นๆ", th: "อื่นๆ", en: "Others", icon: "🏷️" },
  ],

  // 2. รายชื่อประเทศ (Countries)
  countries: [
    { value: "ไทย",           th: "ไทย",           en: "Thailand",       mapNames: ["Thailand"] },
    { value: "ญี่ปุ่น",       th: "ญี่ปุ่น",       en: "Japan",          mapNames: ["Japan"] },
    { value: "เกาหลีใต้",     th: "เกาหลีใต้",     en: "South Korea",    mapNames: ["South Korea", "Korea"] },
    { value: "ไต้หวัน",       th: "ไต้หวัน",       en: "Taiwan",         mapNames: ["Taiwan"] },
    { value: "เวียดนาม",      th: "เวียดนาม",      en: "Vietnam",        mapNames: ["Vietnam"] },
    { value: "สิงคโปร์",      th: "สิงคโปร์",      en: "Singapore",      mapNames: ["Singapore"] },
    { value: "ลาว",           th: "ลาว",           en: "Laos",           mapNames: ["Laos"] },
    { value: "มาเลเซีย",      th: "มาเลเซีย",      en: "Malaysia",       mapNames: ["Malaysia"] },
    { value: "ฮ่องกง",        th: "ฮ่องกง",        en: "Hong Kong",      mapNames: ["Hong Kong", "China"] },
    { value: "จีน",           th: "จีน",           en: "China",          mapNames: ["China"] },
    { value: "กัมพูชา",       th: "กัมพูชา",       en: "Cambodia",       mapNames: ["Cambodia"] },
    { value: "เมียนมา",       th: "เมียนมา",       en: "Myanmar",        mapNames: ["Myanmar"] },
    { value: "อินโดนีเซีย",   th: "อินโดนีเซีย",   en: "Indonesia",      mapNames: ["Indonesia"] },
    { value: "ฟิลิปปินส์",    th: "ฟิลิปปินส์",    en: "Philippines",    mapNames: ["Philippines"] },
    { value: "มัลดีฟส์",      th: "มัลดีฟส์",      en: "Maldives",       mapNames: ["Maldives"] },
    { value: "สวิตเซอร์แลนด์", th: "สวิตเซอร์แลนด์", en: "Switzerland",    mapNames: ["Switzerland"] },
    { value: "ฝรั่งเศส",      th: "ฝรั่งเศส",      en: "France",         mapNames: ["France"] },
    { value: "อังกฤษ",        th: "อังกฤษ",        en: "United Kingdom", mapNames: ["United Kingdom"] },
    { value: "อิตาลี",        th: "อิตาลี",        en: "Italy",          mapNames: ["Italy"] },
    { value: "เยอรมนี",       th: "เยอรมนี",       en: "Germany",        mapNames: ["Germany"] },
    { value: "ออสเตรเลีย",    th: "ออสเตรเลีย",    en: "Australia",      mapNames: ["Australia"] },
    { value: "อเมริกา",       th: "อเมริกา",       en: "United States",  mapNames: ["United States of America", "United States"] }
  ],

  // 3. รายชื่อจังหวัดในประเทศไทย (77 Provinces)
  provinces: [
    { value: "กรุงเทพมหานคร", th: "กรุงเทพมหานคร", en: "Bangkok" },
    { value: "กระบี่", th: "กระบี่", en: "Krabi" },
    { value: "กาญจนบุรี", th: "กาญจนบุรี", en: "Kanchanaburi" },
    { value: "กาฬสินธุ์", th: "กาฬสินธุ์", en: "Kalasin" },
    { value: "กำแพงเพชร", th: "กำแพงเพชร", en: "Kamphaeng Phet" },
    { value: "ขอนแก่น", th: "ขอนแก่น", en: "Khon Kaen" },
    { value: "จันทบุรี", th: "จันทบุรี", en: "Chanthaburi" },
    { value: "ฉะเชิงเทรา", th: "ฉะเชิงเทรา", en: "Chachoengsao" },
    { value: "ชลบุรี", th: "ชลบุรี", en: "Chon Buri" },
    { value: "ชัยนาท", th: "ชัยนาท", en: "Chai Nat" },
    { value: "ชัยภูมิ", th: "ชัยภูมิ", en: "Chaiyaphum" },
    { value: "ชุมพร", th: "ชุมพร", en: "Chumphon" },
    { value: "เชียงราย", th: "เชียงราย", en: "Chiang Rai" },
    { value: "เชียงใหม่", th: "เชียงใหม่", en: "Chiang Mai" },
    { value: "ตรัง", th: "ตรัง", en: "Trang" },
    { value: "ตราด", th: "ตราด", en: "Trat" },
    { value: "ตาก", th: "ตาก", en: "Tak" },
    { value: "นครนายก", th: "นครนายก", en: "Nakhon Nayok" },
    { value: "นครปฐม", th: "นครปฐม", en: "Nakhon Pathom" },
    { value: "นครพนม", th: "นครพนม", en: "Nakhon Phanom" },
    { value: "นครราชสีมา", th: "นครราชสีมา", en: "Nakhon Ratchasima" },
    { value: "นครศรีธรรมราช", th: "นครศรีธรรมราช", en: "Nakhon Si Thammarat" },
    { value: "นครสวรรค์", th: "นครสวรรค์", en: "Nakhon Sawan" },
    { value: "นนทบุรี", th: "นนทบุรี", en: "Nonthaburi" },
    { value: "นราธิวาส", th: "นราธิวาส", en: "Narathiwat" },
    { value: "น่าน", th: "น่าน", en: "Nan" },
    { value: "บึงกาฬ", th: "บึงกาฬ", en: "Bueng Kan" },
    { value: "บุรีรัมย์", th: "บุรีรัมย์", en: "Buri Ram" },
    { value: "ปทุมธานี", th: "ปทุมธานี", en: "Pathum Thani" },
    { value: "ประจวบคีรีขันธ์", th: "ประจวบคีรีขันธ์", en: "Prachuap Khiri Khan" },
    { value: "ปราจีนบุรี", th: "ปราจีนบุรี", en: "Prachin Buri" },
    { value: "ปัตตานี", th: "ปัตตานี", en: "Pattani" },
    { value: "พระนครศรีอยุธยา", th: "พระนครศรีอยุธยา", en: "Phra Nakhon Si Ayutthaya" },
    { value: "พะเยา", th: "พะเยา", en: "Phayao" },
    { value: "พังงา", th: "พังงา", en: "Phangnga" },
    { value: "พัทลุง", th: "พัทลุง", en: "Phatthalung" },
    { value: "พิจิตร", th: "พิจิตร", en: "Phichit" },
    { value: "พิษณุโลก", th: "พิษณุโลก", en: "Phitsanulok" },
    { value: "เพชรบุรี", th: "เพชรบุรี", en: "Phetchaburi" },
    { value: "เพชรบูรณ์", th: "เพชรบูรณ์", en: "Phetchabun" },
    { value: "แพร่", th: "แพร่", en: "Phrae" },
    { value: "ภูเก็ต", th: "ภูเก็ต", en: "Phuket" },
    { value: "มหาสารคาม", th: "มหาสารคาม", en: "Maha Sarakham" },
    { value: "มุกดาหาร", th: "มุกดาหาร", en: "Mukdahan" },
    { value: "แม่ฮ่องสอน", th: "แม่ฮ่องสอน", en: "Mae Hong Son" },
    { value: "ยโสธร", th: "ยโสธร", en: "Yasothon" },
    { value: "ยะลา", th: "ยะลา", en: "Yala" },
    { value: "ร้อยเอ็ด", th: "ร้อยเอ็ด", en: "Roi Et" },
    { value: "ระนอง", th: "ระนอง", en: "Ranong" },
    { value: "ระยอง", th: "ระยอง", en: "Rayong" },
    { value: "ราชบุรี", th: "ราชบุรี", en: "Ratchaburi" },
    { value: "ลพบุรี", th: "ลพบุรี", en: "Lop Buri" },
    { value: "ลำปาง", th: "ลำปาง", en: "Lampang" },
    { value: "ลำพูน", th: "ลำพูน", en: "Lamphun" },
    { value: "เลย", th: "เลย", en: "Loei" },
    { value: "ศรีสะเกษ", th: "ศรีสะเกษ", en: "Si Sa Ket" },
    { value: "สกลนคร", th: "สกลนคร", en: "Sakon Nakhon" },
    { value: "สงขลา", th: "สงขลา", en: "Songkhla" },
    { value: "สตูล", th: "สตูล", en: "Satun" },
    { value: "สมุทรปราการ", th: "สมุทรปราการ", en: "Samut Prakan" },
    { value: "สมุทรสงคราม", th: "สมุทรสงคราม", en: "Samut Songkhram" },
    { value: "สมุทรสาคร", th: "สมุทรสาคร", en: "Samut Sakhon" },
    { value: "สระแก้ว", th: "สระแก้ว", en: "Sa Kaeo" },
    { value: "สระบุรี", th: "สระบุรี", en: "Saraburi" },
    { value: "สิงห์บุรี", th: "สิงห์บุรี", en: "Sing Buri" },
    { value: "สุโขทัย", th: "สุโขทัย", en: "Sukhothai" },
    { value: "สุพรรณบุรี", th: "สุพรรณบุรี", en: "Suphan Buri" },
    { value: "สุราษฎร์ธานี", th: "สุราษฎร์ธานี", en: "Surat Thani" },
    { value: "สุรินทร์", th: "สุรินทร์", en: "Surin" },
    { value: "หนองคาย", th: "หนองคาย", en: "Nong Khai" },
    { value: "หนองบัวลำภู", th: "หนองบัวลำภู", en: "Nong Bua Lam Phu" },
    { value: "อ่างทอง", th: "อ่างทอง", en: "Ang Thong" },
    { value: "อำนาจเจริญ", th: "อำนาจเจริญ", en: "Amnat Charoen" },
    { value: "อุดรธานี", th: "อุดรธานี", en: "Udon Thani" },
    { value: "อุตรดิตถ์", th: "อุตรดิตถ์", en: "Uttaradit" },
    { value: "อุทัยธานี", th: "อุทัยธานี", en: "Uthai Thani" },
    { value: "อุบลราชธานี", th: "อุบลราชธานี", en: "Ubon Ratchathani" }
  ]
};
