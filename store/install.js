(() => {
  const button = document.getElementById("installApp");
  const standalone = matchMedia("(display-mode: standalone)");
  let request;
  button.hidden = standalone.matches || !!navigator.standalone;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    request = event;
  });
  window.addEventListener("appinstalled", () => button.hidden = true);
  button.onclick = async () => {
    if (request) {
      const prompt = request;
      request = null;
      await prompt.prompt();
      return;
    }
    alert("iPhone / iPad เปิดใน Safari แล้วแตะ แชร์ → เพิ่มไปยังหน้าจอโฮม → เพิ่ม\n\nAndroid เปิดใน Chrome แล้วแตะ ⋮ → เพิ่มลงในหน้าจอหลัก → ติดตั้ง\n\nคอมพิวเตอร์ เลือกติดตั้งแอปจากเมนู Chrome หรือ Edge");
  };
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("./warehouse-sw.js").catch(console.warn);
})();
