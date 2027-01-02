# Visual Storage — Codex Handover V24.27
ศาลเจ้าปึงเถ่ากงม่าขอนแก่น | 2 มกราคม 2570

## ภารกิจ
ศึกษา source จริงทั้ง repository วิเคราะห์ UX, architecture, data integrity, security, performance และเสนอ roadmap ภาษาไทยก่อนแก้ production. ไม่สร้างระบบใหม่โดยไม่จำเป็น. ใช้ branch แยก, mock API, regression tests, rollback, เพิ่ม version ทุกครั้ง. ห้ามทดสอบเขียนข้อมูลจริงโดยไม่ได้รับอนุญาต.

## Source
Repository https://github.com/kmkknweb/assetmgmt
Production https://kmkknweb.github.io/assetmgmt/
Visual Storage https://kmkknweb.github.io/assetmgmt/store/visual-storage-v24.html?v=24.27
Baseline https://github.com/kmkknweb/assetmgmt/commit/a343e8a444f7504c206c89d797d4e4c0462224ca
ตรวจ HEAD ก่อนเริ่ม. ไฟล์สำคัญ:
- index.html — portal
- store/visual-storage-v24.html — production V24.27
- store/visual-storage.html — V11 เดิม เก็บไว้
- store/visual-storage-v17.html — prototype
- store/visual-storage-v25-preview.html — mock preview ไม่ใช่ production
- store/store.html — legacy checkout/checkin/search/stock (?mode=checkout/checkin/search/stock)
- store/admin.html — registry, categories, models, locations, users
- store/bulk-asset-checkout.html
- assets/availability.js
- maintenance/maintenance.html
- maintenance/history.html
- require/index.html
- eventasset/index.html
- report/report.html
สำรวจไฟล์อื่นและ dependencies ทั้งหมด; รายการนี้ไม่ใช่ tree ที่ตรวจครบ.

## Architecture
HTML CSS Vanilla JS SVG Noto Sans Thai GitHub Pages → Google Apps Script API proxy → Snipe-IT source of truth. ไม่สร้าง Sheets หรือ DB ซ้ำ. sessionStorage ส่งข้อมูลชั่วคราวและจำตำแหน่ง. proxyCall/visualApi ใช้ endpoint, method, body ผ่าน proxy; ตรวจ response status, pagination, timeout, partial failures. Apps Script source และ server config ยังไม่ได้ audit; ขอสิทธิ์ถ้าจำเป็น. ห้ามเผย token, proxy secrets, credentials. ตรวจ auth, authorization, endpoint/method allowlist, XSS, input validation, audit logs.

## Business rules
- ทรัพย์สิน (Asset): tag รายชิ้น, checkout/checkin, ผู้เบิก, ตรวจ assigned_to และ deployable status ก่อนเบิก, จอง footprint เดิมเมื่อเบิก, คืนเดิมหรือย้าย, ประวัติรายชิ้น.
- วัสดุสิ้นเปลือง (Consumable): ไม่มี tag รายชิ้น, เบิกตัด stock ถาวร ไม่คืน, ใช้ remaining จริง เช่น 28-20=8, ตรวจล่าสุด.
- อุปกรณ์ทั่วไป (Accessory): ไม่มี tag รายชิ้น, ไม่ checkout/checkin แม้ Snipe-IT รองรับ, หยิบใช้ได้ ตรวจนับและปรับจำนวนเป็นรอบ เช่น 3 เดือน.
- Category type API อาจเป็นภาษาไทย ทรัพย์สิน/อุปกรณ์/การใช้งาน หรืออังกฤษ; ตรวจ mapping.

## ผังจริง
S1 ชั้นแนวตั้ง 12 ชุด ซ้าย D3,D2,D1; กลางซ้าย C3,C2,C1; กลางขวา B3,B2,B1 หันหลังชน C; ขวา A3,A2,A1; ประตูขวาล่าง; A1–A3 สำหรับคณะกรรมการสมโภช.
S2 แนวนอนบน D2,D1; กลางบน C2,C1 ติดกลางล่าง B2,B1; ล่าง A2,A1; ขวาแนวตั้ง E2 เหนือ E1; พื้นที่ของใหญ่ซ้ายล่าง ประตูคู่ขวาล่าง; E2 ของชำรุด. ห้ามเปลี่ยนผังหรือรหัสเอง.
ชั้น 4 ระดับ 4 ช่อง: บน 14 24 34 44; ถัดมา 13 23 33 43; 12 22 32 42; ล่าง 11 21 31 41. หลักแรกแนวนอน หลักสองความสูงจากล่าง. S1-A1-14 ตัวอย่าง. เต็มระดับใช้ 0 แทนแนวนอน เช่น 01–04; legacy มี S1-A01 ต้องตรวจ Location จริง ไม่เดารูปแบบ. พื้นที่ทั่วไปใช้ S1/S2 เท่านั้น.
Footprint 1–4 ช่องติดกันระดับเดียว ขยายซ้ายขวา ลดจากริม ห้ามข้ามช่อง; เก็บ location ซ้ายสุด หรือ location เต็มระดับเมื่อครบ 4. Asset notes marker [VISUAL_STORAGE_WIDTH:2] ค่า 1–4 รักษา notes เดิม. ปรับพื้นที่ได้เองภายหลัง. จำนวนพัสดุไม่ใช่สูตรคำนวณ footprint. รองรับพื้นที่ร่วมกันโดยตั้งใจ ตรวจพื้นที่จริง. ไม่พบรายการไม่ได้แปลว่าว่าง. จอง footprint เดิมจนคืนหรือย้าย. ไม่ย้าย marker ไป custom field/DB โดยไม่มี migration approval.

## ฟังก์ชันปัจจุบัน
ผังห้องและชั้น SVG, เลือกห้อง/ชั้น, live data, search ชื่อ/tag/location, highlight, จำตำแหน่ง, scroll, loading. เบิกหลายชิ้น checkbox เลือกทั้งหมด/ล้าง, cart นับจำนวนชิ้น, ผู้เบิก/วัตถุประสงค์, progress/result. คืนหลายชิ้น checkbox ค้นชื่อ/tag/ผู้เบิก, default คืนเดิมแต่เปลี่ยนที่เก็บรายชิ้น, general/multi-slot, progress/result, retry PATCH โดยไม่ checkin ซ้ำ. เพิ่มพัสดุจากผัง ส่ง admin draft, batch tags, duplicate checks, category creation. Asset placement edit. Admin registry, diagnostics unknown locations, test-record management, reports, maintenance. Legacy manual fallback.
มีโค้ดแล้วไม่เท่ากับผ่าน production tests ครบ.

## API
hardware, accessories, consumables, locations, categories, models, users.
Asset POST hardware/{id}/checkout {checkout_to_type:'user',assigned_user:UserID,note}; ตรวจ assigned_to และ AssetAvailability.canCheckout.
Consumable POST consumables/{id}/checkout {assigned_to,checkout_qty,note}; ตรวจ remaining.
Asset POST hardware/{id}/checkin แล้ว PATCH hardware/{id} {location_id,rtd_location_id,notes} ตามจำเป็น. Batch sequential ไม่ atomic. แยก success/failure/unknown/partial (checkin สำเร็จแต่ PATCH ล้มเหลว). ห้าม retry ธุรกรรมที่ผลไม่ชัดโดยอัตโนมัติ; ตรวจสถานะ/ประวัติก่อน. Retry PATCH เท่านั้นเมื่อทราบ checkin สำเร็จ.
ฟังก์ชันศึกษา: proxyCall, apiGet, visualApi, all, live, parseLive, render, renderShelf, showSlot, openItem, globalFind, goFound, highlightSlot, rememberView, transferCart, syncCartCount, addTransfer, addSlotTransfer, cartView, sendCheckout, showBorrowed, filterBorrowed, sendReturn, finishVisualReturn, batchSetup, batchExecute, batchSelected, batchPlans, pendingReturn, returnCells, placementEdit, savePlacement, placementLocation, transactionDialog, txProgress, txLock, txResult, rawItems, locationRows, unknown, AssetAvailability.canCheckout. ตรวจ override และ runtime call flow.

## UX requirements
เจ้าหน้าที่ไม่ต้องรู้ Snipe-IT. หนึ่งเมนูหนึ่งหน้าที่ ลดคลิก/ตัวเลือก/การกรอก, ภาษาไทยง่าย, ปุ่มเด่นแยกข้อความ, pop-up ยืนยัน/แจ้งเตือน, loading/progress ทุกงานรอ, ไม่กดแล้วเงียบ, ป้องกัน double submit, responsive มือถือ/desktop, help ?, version ชัดสีขาว, ไม่จำรหัส location.
เมนู: ดูห้องและชั้นวาง, ค้นหาพัสดุ (focus ช่องค้นหาหลัก ไม่ซ้ำ), เพิ่มของเข้าคลัง, ตะกร้าเบิก (จำนวนชิ้น realtime), รับคืนพัสดุ, เมนูเพิ่มเติม.
คืนหลายชิ้น default เดิม แสดงตำแหน่งแต่ละชิ้นและปุ่มเปลี่ยนที่เก็บ ไม่ใช้เมนูคืนร่วม/แยกซับซ้อน.
สีแดงเข้มหลัก/ยืนยัน, เขียวเพิ่ม, น้ำเงินรับคืน/ทั่วไป, ทองตะกร้า/จอง, เทารอง/ปิด, แดงอ่อนลบ. เอกลักษณ์แดงทองขาว.
V24.27 ชั้นวางเสาน้ำเงินคานส้ม ไม่จำลองรูปร่างของ; พื้นน้ำเงินเข้มสลับเฉด ตัวอักษรขาว ชื่อ+จำนวน 3–5 บรรทัดตามพื้นที่ (ปัจจุบัน 3, ถ้าจอง 2), + อีก N รายการ กดดูทั้งหมด. พื้นต่อเนื่องเมื่อ footprint ตรงกัน, เหลืองจอง, เทาไม่พบรายการ. วิเคราะห์ HTML/CSS grid ร่วม SVG เพื่ออ่านง่าย ไม่ต้อง 3D.

## History
V11 legacy; V12–17 UX prototypes; V18–21 live/parser; V22–24 integration; V24 รุ่นย่อย multi-slot, footprint, registry; V24.15 Thai category fix; .16 test records; .17 compact checkboxes; .18–20 legacy fallback; .21 direct transactions; .22 progress/timeout; .23 AssetAvailability undefined fix; .24 batch return; .25 cart badge/search/simplify return; .26 button hierarchy; .27 shelf readability. Git history for details.

## Audit priorities / known limitations
- HTML เดียวมี override ซ้ำ, demo logic, mock data, global state, inline handlers, CSS ซ้ำ, MutationObserver, duplicated API logic. ห้ามลบก่อนตรวจ runtime.
- Consumable/Accessory footprint persistence ยังไม่ครบเท่า Asset; ตรวจ registration/edit.
- ตรวจ parser legacy/full level, unknown locations, quantity, partial API loads, reservation, overlapping/shared footprints.
- ตรวจ pagination users, revalidation of batch destination, multi-slot details/edit access, stale selections, timeout reconciliation.
- ตรวจ browser rendering V24.27 และ regression; syntax checked แต่ไม่ได้ทดสอบ live ครบ.
- ตรวจ auth/proxy security, permissions, XSS, deletion, audit.
- วัด startup/API count, search/render, cache, mobile.

## Roadmap candidates (วิเคราะห์ก่อน ไม่ต้องทำทั้งหมด)
A UX: dashboard งานที่ต้องทำ, search→checkout, ลด dialogs, context actions, readable shelf/mobile zoom, คืนคลิกน้อย, errors ชัด.
B QR/barcode: ป้ายห้อง/ชั้น/ล็อก deep link, scan asset tag checkout/checkin/count, print labels, ตรวจอุปกรณ์จริง.
C ตรวจนับทีละห้อง/ชั้น, expected vs actual, discrepancy/missing, ผู้ตรวจ/วันที่, accessory periodic count, adjustment history.
D ค้างคืน ผู้ครอบครอง ระยะเวลา วันกำหนดคืนเมื่อจำเป็น overdue แจ้งเตือน ประวัติรายคน.
E พื้นที่: occupied/reserved/unknown/unmapped, overlap, batch move, footprint ทุกประเภท, ไม่ใช้ qty คำนวณพื้นที่.
F รายงานห้อง/ชั้น/ค้างคืน/ใกล้หมด/ชำรุด/ตรวจนับ/พิมพ์ป้าย/ PDF Excel.
G refactor API client, normalization, parser, layout, inventory state, checkout/checkin/placement services, UI/dialog manager, config, fixtures. ไม่ต้อง framework ใหม่ถ้าไม่จำเป็น.
H เชื่อม maintenance/request/eventasset/report/Web Portal ลดกรอกซ้ำ; ห้ามแก้ repo อื่นโดยไม่อนุญาต.

## Test matrix
Mock/test environment ก่อน production: load all/partial types; legacy/new/unmapped locations; footprint 1–4/shared/reserved; asset single/batch checkout, reject assigned/nondeployable; consumable remaining; accessory no checkout; return original/new/general/multi/batch/partial; checkin success PATCH failure; timeout unknown; double submit; cart count; duplicate tag; Thai/English categories; preserve notes; permissions; mobile; legacy regression; search/highlight; shelf overflow; read-only real data. ห้ามสร้าง/ลบ/เบิก/คืน/แก้ production เพื่อทดสอบโดยไม่อนุญาต.

## Deliverables ระยะแรก
รายงานไทย: system overview/dependency map; source audit อ้างไฟล์และบรรทัด; UX audit workflows; data integrity/security/performance audit; roadmap P0 data/security, P1 usability, P2 performance/refactor, P3 new features. แต่ละข้อระบุปัญหา หลักฐาน วิธีแก้ ประโยชน์ effort risk files impact tests. Wireframes, recommended next version, missing info (Apps Script source, API docs, test env, real locations). เสนอแผนก่อนแก้ production. ใช้ branch, baseline, backup, version increment/cache bust, commits, regression, rollback, approval. ไม่เพิ่ม login/OTP ที่ไม่จำเป็นแต่รักษาความปลอดภัย.
หลักสำคัญ: ลดเมนู คลิก กรอกข้อมูล และข้อผิดพลาด ให้ตรงคลังจริง สำคัญกว่าจำนวนฟังก์ชัน. เริ่ม audit ก่อน.
