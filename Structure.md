gy-miles-and-memories/
├── index.html                  # ระบบที่ 1: แผนที่ท่องเที่ยว (Travel Atlas)
├── feed.html                   # ระบบที่ 2: ฟีดรูปภาพสไตล์ Facebook (พร้อมใช้งานจริง)
├── guide.html                  # หน้าคู่มือ & Config (อัปเดต path ใหม่ทั้งหมด)
│
├── gas/                        # ไฟล์ฝั่ง Google Apps Script (แยกตาม Service)
│   ├── Code.gs                 # Router หลัก (doGet / doPost + เช็ก PIN ที่เดียว)
│   ├── TripsService.gs         # จัดการชีต Trips
│   └── PostsService.gs         # จัดการชีต Posts + เซฟรูปลง Google Drive อัตโนมัติ
│
├── css/
│   ├── theme.css               # สี Light/Dark, Font, Validation, Animation (ใช้ร่วมทุกหน้า)
│   └── feed.css                # สไตล์ Photo Grid (1, 2, 3, 4+ รูป) และ Lightbox ซูมรูป
│
└── js/
    ├── core/                   # ⭐ ของส่วนกลาง (ทุกหน้าเรียกใช้ร่วมกัน)
    │   ├── config.js           # เก็บ GAS_WEB_APP_URL เดิมของคุณไว้ครบ + NAV_MENU_CONFIG + DROPDOWN_CONFIG
    │   ├── prefs.js            # ซิงก์ Theme (Light/Dark) และภาษา (TH/EN) ข้ามทุกหน้า
    │   ├── i18n.js             # พจนานุกรม TH/EN (รวมหน้า Atlas + Feed + Guide + Validation และลบ * ซ้ำออกแล้ว)
    │   ├── api.js              # ตัวกลางยิง API ไป GAS (รองรับทั้ง resource: trips และ posts)
    │   ├── validation.js       # Helper แจ้งเตือนสีแดง + สั่น (ใช้ร่วมกันทุกฟอร์ม)
    │   └── layout.js           # สร้าง Header, Hamburger Drawer, Popup รหัสผ่าน (#pinModal), Toast อัตโนมัติ
    │
    └── features/               # ⭐ แยกตามระบบ
        ├── atlas/              # ระบบแผนที่ท่องเที่ยว
        │   ├── atlas-app.js
        │   ├── atlas-maps.js
        │   └── atlas-ui.js
        │
        └── feed/               # ระบบฟีดรูปภาพสไตล์ Facebook
            ├── feed-app.js     # โหลดโพสต์, เพิ่ม/แก้/ลบผ่าน #pinModal, ค้นหา
            ├── feed-ui.js      # การ์ดโพสต์, Grid รูป 1-4+ ใบ (+N overlay), Lightbox ซูมรูป
            └── feed-media.js   # ย่อขนาดหลายรูปพร้อมกันก่อนอัปโหลด