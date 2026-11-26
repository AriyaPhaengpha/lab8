
## 10. เช็กลิสต์ตามเอกสาร Lab8

| ข้อกำหนด | สถานะ | ที่อยู่ในโปรเจกต์ |
| --- | --- | --- |
| ใช้ Vue Router, Route Guards | ทำแล้ว | `src/router/index.js` (`beforeEach`, `requiresAuth`, `guestOnly`) |
| ใช้ Pinia | ทำแล้ว | `src/stores/*.js` |
| อย่างน้อย 3 หน้า (เพิ่ม ลบ แก้ไข ข้อมูลได้) | ทำแล้ว | Dashboard, Transactions (CRUD), Profile (+ Login, 404) |
| ใช้ REST API หรือ Mock API | ทำแล้ว | `mock-api/server.mjs` (local) / MockAPI.io ผ่าน `VITE_API_BASE_URL` |
| มี Authentication | ทำแล้ว (แบบจำลองฝั่ง Front-end) | `src/stores/auth.js`, `LoginView.vue` |
| Deploy ขึ้น Cloud | **ผู้ส่งงานต้องทำเอง** | ดูหัวข้อ 5 (Vercel) |
| URL GitHub Repository | **ผู้ส่งงานต้องแนบเอง** | |
| URL โปรเจกต์ที่ Deploy แล้ว | **ผู้ส่งงานต้องแนบเอง** | |
| Screenshot | **ผู้ส่งงานต้องถ่ายเอง** | Login / Dashboard / Transactions / Profile |
| วิดีโอ 2–3 นาที | **ผู้ส่งงานต้องอัดเอง** | ดูหัวข้อ 8 |

> หมายเหตุ: Vite อ่านค่าจากไฟล์ `.env` ไม่ใช่ `.env.example` ถ้าต้องการให้รันในเครื่องเรียก MockAPI.io ให้คัดลอก `.env.example` เป็น `.env` (ถ้าไม่สร้าง จะใช้ API จำลองในเครื่อง)
