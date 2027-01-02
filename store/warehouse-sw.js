// Never cache inventory, proxy calls or transactions. Only handle app navigation.
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.mode !== "navigate" || url.origin !== self.location.origin ||
      !url.pathname.endsWith("/visual-storage-v25.html")) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Virtual Storage</title><main style="padding:2rem;font:18px system-ui"><h1>ไม่มีการเชื่อมต่อ</h1><p>กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อดูข้อมูลคลังล่าสุด</p><button style="padding:1rem" onclick="location.reload()">ลองอีกครั้ง</button></main></html>',
    {headers:{"Content-Type":"text/html; charset=utf-8"},status:503}
  )));
});
