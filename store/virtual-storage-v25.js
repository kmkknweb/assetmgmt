const $ = (id) => document.getElementById(id),
  wholeRooms = {
    S3: "ห้องตู้เสื้อผ้ากระจก ติดกับ S2",
    S4: "ห้องเก็บของหลังศาลเจ้า",
    S5: "ห้องเก็บของหลังศาลาอเนกประสงค์",
  },
  rooms = ["S1", "S2", ...Object.keys(wholeRooms)],
  racks = (r) => wholeRooms[r] ? [] :
    Array.from({ length: r === "S1" ? 4 : 5 }, (_, i) =>
      String.fromCharCode(65 + i),
    ).flatMap((k) =>
      Array.from({ length: r === "S1" ? 3 : 2 }, (_, i) => k + (i + 1)),
    );

let data = [],
  room = "S1",
  rack = "A1";
const code = (x) =>
  x.k === "GENERAL"
    ? x.floor?.length ? x.floor.map(n=>floorCode(x.r,n)).join(", ") : x.r
    : x.r +
      "-" +
      x.k +
      "-" +
      (x.w === 4
        ? "0" + x.n
        : "" + x.c + x.n + (x.w > 1 ? " ถึง " + (x.c + x.w - 1) + x.n : ""));
const rect = (x, y, w, h, f, e = "") =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" fill="' +
  f +
  '" ' +
  e +
  "/>";
const txt = (x, y, t, s = 13, f = "#222") =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  s +
  '" fill="' +
  f +
  '" text-anchor="middle" font-weight="bold">' +
  esc(t) +
  "</text>";
const group = (a, b) =>
  '<g role="button" tabindex="0" onclick="' +
  a +
  "\" onkeydown=\"if(event.key==='Enter')this.dispatchEvent(new MouseEvent('click'))\">" +
  b +
  "</g>";
const defs =
  '<defs><linearGradient id="wood"><stop stop-color="#ffbd67"/><stop offset=".45" stop-color="#ed8b22"/><stop offset="1" stop-color="#ad4b0c"/></linearGradient><linearGradient id="beam" x2="0" y2="1"><stop stop-color="#ffb14c"/><stop offset="1" stop-color="#bc570c"/></linearGradient><linearGradient id="steel"><stop stop-color="#12334f"/><stop offset=".45" stop-color="#397eaf"/><stop offset=".75" stop-color="#205a88"/><stop offset="1" stop-color="#112e49"/></linearGradient><linearGradient id="deck" x2="0" y2="1"><stop stop-color="#d3c5ae"/><stop offset="1" stop-color="#8e8170"/></linearGradient></defs>';
for (const id of rooms) {
  const button = document.createElement("button");
  button.id = id.toLowerCase();
  button.textContent = id;
  button.title = wholeRooms[id] || "ห้อง " + id;
  button.onclick = () => change(id);
  $("roomButtons").append(button);
}

function change(r) {
  room = r;
  choose(wholeRooms[r] ? "GENERAL" : "A1");
}
function choose(k, fromPlan = false) {
  rack = k;
  if (pendingReturn?.picking) pendingReturn.floor=null;
  if (placementEdit && (placementEdit.r !== room || placementEdit.k !== rack)) {
    Object.assign(placementEdit, {floor:null,r:room, k:rack, n:0, cells:[]});
    placementNotice();
  }
  if (pendingReturn?.picking) {
    returnCells = [];
    pickReturnPlace();
  }
  rememberView();
  render();
  if (fromPlan) {
    $("shelfSection").scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }
}

function menuTop() {
  window.scrollTo({top: 0, behavior: "instant"});
}

function rackBox(x, y, w, h, k) {
  return group(
    "choose('" + k + "',true)",
    rect(x + 4, y + 4, w, h, "#000", 'opacity=".2"') +
      rect(
        x,
        y,
        w,
        h,
        "url(#wood)",
        'stroke="' +
          (rack === k ? "#e00052" : "#75543b") +
          '" stroke-width="' +
          (rack === k ? 7 : 1) +
          '"',
      ) +
      rect(x, y, Math.min(5, w / 5), h, "url(#steel)") +
      rect(
        x + w - Math.min(5, w / 5),
        y,
        Math.min(5, w / 5),
        h,
        "url(#steel)",
      ) +
      rect(x, y, w, 5, "url(#steel)") +
      rect(x, y + h - 5, w, 5, "url(#steel)") +
      rect(x + w / 2 - 17, y + h / 2 - 12, 34, 24, "white", 'rx="4"') +
      txt(x + w / 2, y + h / 2 + 5, k),
  );
}
function render() {
  for (const id of rooms) {
    const button = $(id.toLowerCase());
    button.classList.toggle("active",room===id);
    button.setAttribute("aria-pressed",String(room===id));
  }
  const whole = Boolean(wholeRooms[room]);
  $("warehouse").classList.toggle("wholeRoom",whole);
  $("roomMap").hidden = whole;
  $("roomDetails").hidden = !whole;
  if (whole) {
    rack = "GENERAL";
    $("roomDescription").textContent = room + " · " + wholeRooms[room];
    $("useRoom").hidden = !pendingReturn?.picking;
    $("useRoom").textContent = "เลือกคืนที่ห้อง " + room;
    $("title").textContent = "พัสดุในห้อง " + room;
    $("rackCells").hidden = true;
    $("rackCells").replaceChildren();
    $("shelf").setAttribute("hidden","");
    $("shelf").replaceChildren();
    $("wideShelf").hidden = true;
    if (pendingReturn?.picking) {
      $("returnNotice").innerHTML = '<p>เลือกช่องติดกันได้หลายช่อง หรือคืนในห้องโดยไม่ระบุล็อก <button onclick="cancelVisualReturn()">ยกเลิก</button></p>';
    }
    renderFloor();
    syncCartCount();
    return;
  }
  $("roomTitle").textContent = "ห้อง " + room;
  let p = defs + rect(10, 8, 400, 480, "#b8bcb9", 'rx="8"');
  if (room === "S1") {
    for (const [k, x] of [
      ["D", 29],
      ["C", 164],
      ["B", 207],
      ["A", 345],
    ])
      for (let i = 0; i < 3; i++)
        p += rackBox(x, 25 + i * 123, 39, 119, k + (3 - i));
    p +=
      '<path d="M295 488 A70 70 0 0 1 365 418 V488" fill="none" stroke="white"/>';
  } else {
    for (const [k, y] of [
      ["D", 20],
      ["C", 139],
      ["B", 181],
      ["A", 303],
    ])
      for (let i = 0; i < 2; i++)
        p += rackBox(25 + i * 125, y, 121, 40, k + (2 - i));
    for (let i = 0; i < 2; i++)
      p += rackBox(367, 24 + i * 132, 39, 128, "E" + (2 - i));
    p += group(
      "choose('GENERAL')",
      rect(25, 382, 185, 83, "#b79b74") + txt(117, 427, "Large Item Area", 12),
    );
    p +=
      '<path d="M270 488 V430 Q310 430 310 480 Q310 430 350 430 V488" fill="none" stroke="#555"/>';
  }
  $("plan").innerHTML = p;
  renderShelf();
  syncCartCount();
}

function renderShelf() {
  let a = data.filter((x) => !x.out && x.r === room && x.k === rack);
  $("title").textContent =
    rack === "GENERAL"
      ? "พื้นที่ทั่วไป " + room
      : "ชั้นวาง " + room + "-" + rack;
  $("items").innerHTML = a.map(itemButton).join("") || "ไม่พบรายการ";
  let p = defs + rect(0, 0, 480, 340, "#d8dcdf", 'rx="8"');
  if (rack === "GENERAL") {
    a.forEach((x, i) => {
      p += group(
        "openItem(" + x.id + ")",
        rect(
          20 + (i % 4) * 110,
          40 + Math.floor(i / 4) * 80,
          100,
          65,
          "#b69b78",
          'rx="5"',
        ) + txt(70 + (i % 4) * 110, 76 + Math.floor(i / 4) * 80, x.name, 12),
      );
    });
    $("shelf").innerHTML = p;
    return;
  }
  for (const x of [20, 450]) {
    p +=
      rect(x + 5, 5, 10, 320, "#17354e") + rect(x, 10, 10, 320, "url(#steel)");
    for (let j = 0; j < 31; j++) p += rect(x + 3, 15 + j * 10, 3, 4, "#102c43");
  }
  for (let n = 4; n >= 1; n--) {
    let y = 15 + (4 - n) * 80;
    for (let c = 1; c <= 4; c++) {
      let x = 32 + (c - 1) * 104,
        occupied = a.some((o) => o.n === n && o.c <= c && c < o.c + o.w);
      p +=
        rect(
          x,
          y,
          103,
          60,
          occupied ? "#c4c9cd" : "#e0e8df",
          'stroke="#a4a9ad" stroke-dasharray="3 3"',
        ) +
        '<path d="M' +
        x +
        " " +
        (y + 60) +
        ' l8 -8 h96 l-8 8 Z" fill="url(#deck)" stroke="#817565"/>' +
        rect(x, y + 60, 104, 12, "url(#beam)") +
        rect(x + 37, y + 61, 30, 10, "white") +
        txt(x + 52, y + 70, "" + c + n, 10);
    }
    for (let c = 1; c <= 4; c++)
      if (!a.some((o) => o.n === n && o.c <= c && c < o.c + o.w))
        p += txt(84 + (c - 1) * 104, y + 34, "ไม่พบรายการ", 12, "#166534");
    for (const o of a.filter((x) => x.n === n)) {
      let x = 34 + (o.c - 1) * 104,
        w = o.w * 104 - 5;
      let b =
        objectArt(o, x, y, w) +
        txt(
          x + w / 2,
          y + 29,
          o.name.length > 15 ? o.name.slice(0, 14) + "…" : o.name,
          o.w === 1 ? 10 : 13,
        ) +
        txt(
          x + w / 2,
          y + 45,
          o.w === 4
            ? "0" + n
            : o.w === 1
              ? "" + o.c + n
              : "" + o.c + n + "–" + (o.c + o.w - 1) + n,
          11,
        );
      p += group("openItem(" + o.id + ")", b);
    }
  }
  $("shelf").innerHTML = p;
}
function objectArt(o, x, y, w) {
  let cx = x + w / 2,
    base = y + 51,
    art =
      '<ellipse cx="' +
      cx +
      '" cy="' +
      base +
      '" rx="' +
      Math.min(w * 0.44, 85) +
      '" ry="4" fill="#000" opacity=".18"/>';
  let name = o.name;
  if (/เทียน|ธูปยาว/.test(name)) {
    for (let i = 0; i < 2; i++) {
      let a = x + 12 + (i * (w - 24)) / 2;
      art +=
        rect(a, y + 9, (w - 30) / 2, 36, "#b52b25", 'rx="5" stroke="#8a201b"') +
        rect(a + 3, y + 12, 4, 28, "#f6a24d", 'opacity=".7"');
    }
  } else if (/กระถาง|ถ้วย|พาน|แจกัน|เชิงเทียน/.test(name)) {
    let count = o.w > 1 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      let a = x + (w * (i + 0.5)) / count,
        rr = Math.min(w / (count * 3), 25);
      art +=
        '<path d="M' +
        (a - rr) +
        " " +
        (y + 15) +
        " Q" +
        (a - rr) +
        " " +
        (y + 45) +
        " " +
        a +
        " " +
        (y + 48) +
        " Q" +
        (a + rr) +
        " " +
        (y + 45) +
        " " +
        (a + rr) +
        " " +
        (y + 15) +
        ' Z" fill="#b18a38" stroke="#79561f"/><ellipse cx="' +
        a +
        '" cy="' +
        (y + 15) +
        '" rx="' +
        rr +
        '" ry="5" fill="#e8c77a" stroke="#79561f"/>';
    }
  } else {
    art +=
      rect(x + 5, y + 11, w - 10, 38, "#bc9565", 'rx="3" stroke="#80613d"') +
      '<path d="M' +
      (x + 5) +
      " " +
      (y + 11) +
      " l7 -5 h" +
      (w - 17) +
      ' l-7 5 Z" fill="#e0bb89"/>' +
      rect(cx - 4, y + 11, 8, 38, "#e7c99b", 'opacity=".8"');
  }
  return art + rect(x + 3, y + 24, w - 6, 27, "#fff", 'opacity=".78" rx="3"');
}

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const itemButton = (x) =>
  '<button onclick="openItem(' +
  x.id +
  ')">' +
  esc(x.name) +
  " · " +
  code(x) +
  " | คงเหลือ " +
  (Number.isFinite(x.qty) ? x.qty - x.loan + " / " + x.qty : "ไม่ทราบ") +
  " | ค้างคืน " +
  x.loan +
  "</button>";

const oldShelf = renderShelf;
renderShelf = function () {
  oldShelf();
  if (rack === "GENERAL") return;
  let p = "";
  for (let n = 1; n <= 4; n++)
    for (let c = 1; c <= 4; c++) {
      let x = 32 + (c - 1) * 104,
        y = 15 + (4 - n) * 80,
        o = data.find(
          (o) =>
            o.r === room &&
            o.k === rack &&
            o.n === n &&
            o.c <= c &&
            c < o.c + o.w,
        );
      if (!o)
        p += group(
          "highlightSlot(" + n + "," + c + ")",
          rect(x, y, 103, 52, "#86c89a", 'opacity=".24"') +
            txt(x + 52, y + 18, "＋", 15, "#166534"),
        );
      else if (o.loan === o.qty)
        p += group(
          "openItem(" + o.id + ")",
          rect(x, y, 103, 52, "#f3c74f", 'opacity=".85"') +
            txt(x + 52, y + 30, "จองคืน", 12),
        );
      else if (o.loan)
        p += group(
          "openItem(" + o.id + ")",
          rect(x, y, 103, 12, "#f3c74f") +
            txt(x + 52, y + 10, "ค้างคืน " + o.loan, 9),
        );
    }
  $("shelf").innerHTML += p;
};
function panel(title, body) {
  $("extra").hidden = false;
  $("extra").innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    body +
    "<p><button onclick=\"home($('nav').firstElementChild)\">ปิด</button></p>";

}

function registry() {
  panel(
    "ทะเบียนพัสดุ",
    '<input id="query" placeholder="ค้นชื่อ / ตำแหน่ง" oninput="filterRegistry()"><div id="results"></div>',
  );
  filterRegistry();
}
function filterRegistry() {
  let q = $("query").value.toLowerCase();
  $("results").innerHTML = data
    .filter((x) => (x.name + " " + code(x)).toLowerCase().includes(q))
    .map(itemButton)
    .join("");
}

function activeTab(b) {
  document
    .querySelectorAll("#nav button")
    .forEach((x) => x.classList.toggle("active", x === b));
}
function home(b) {
  activeTab(b);
  $("warehouse").hidden = false;
  $("warehouse").style.display = "";
  $("extra").hidden = true;
  $("returnNotice").hidden = true;
}
function tab(b, fn) {
  menuTop();
  activeTab(b);
  $("warehouse").style.display = "none";
  $("returnNotice").hidden = true;
  fn();
}

const PROXY_URL =
  "https://script.google.com/macros/s/AKfycbynoc1Xyafl0dHozXZNnzxGCTABGw7C8W0qLLWd6J9OpL1gUIq36eGUpd2o3m8fRtUw/exec";
async function all(endpoint) {
  let out = [],
    seen = new Set();
  for (let offset = 0; offset < 100000; ) {
    const query = endpoint + "?limit=500" + (offset ? "&offset=" + offset : "");
    const r = await timedVisualFetch(
      PROXY_URL + "?" + new URLSearchParams({ endpoint: query, method: "GET" }),
      { cache: "no-store", headers: { Accept: "application/json" } },
    );
    const d = await r.json();
    if (!r.ok || !Array.isArray(d.rows) || d.status === "error" || d.error)
      throw Error(endpoint + " อ่านไม่ได้");
    if (!d.rows.length) {
      if (Number(d.total) > out.length) throw Error("ข้อมูลไม่ครบ");
      return out;
    }
    let added = 0;
    for (const x of d.rows) {
      if (seen.has(x.id)) continue;
      seen.add(x.id);
      out.push(x);
      added++;
    }
    if (!added) {
      if (Number(d.total) > out.length)
        throw Error(
          endpoint +
            " API ไม่รองรับหน้าถัดไป (" +
            out.length +
            "/" +
            d.total +
            ")",
        );
      return out;
    }
    if (added !== d.rows.length) throw Error("ข้อมูลซ้ำ กรุณาโหลดใหม่");
    offset += d.rows.length;
    if (
      (d.total != null && offset >= Number(d.total)) ||
      (d.total == null && d.rows.length < 500)
    )
      return out;
  }
  throw Error("ข้อมูลเกินกำหนด");
}

let rawItems = [],
  locationRows = [],
  unknown = [];
function parseLive(v) {
  let s = String(typeof v === "object" ? v?.name || "" : v || "")
    .normalize("NFKC")
    .toUpperCase()
    .trim();
  let m = s.match(
    /(?:^|[^A-Z0-9])S\s*([12])\s*[-–—_\/ ]*\s*([A-E])\s*(\d+)\s*[-–—_\/ ]+\s*([0-4])([1-4])(?=$|[^0-9])/,
  );
  if (m) return { r: "S" + m[1], k: m[2] + m[3], c: +m[4], n: +m[5] };
  const floorMatch=/^(S[345])-(\d{2})$/.exec(s);
  if (floorMatch && +floorMatch[2]>0 && +floorMatch[2]<=floorLayout[floorMatch[1]].count)
    return {r:floorMatch[1], k:"GENERAL", n:+floorMatch[2], c:0};
  if (rooms.includes(s)) return { r: s, k: "GENERAL", c: 0, n: 0 };
  return null;
}
function storedLocation(item) {
  const id = Number(item?.rtd_location?.id || item?.default_location?.id ||
    item?.rtd_location_id || item?.default_location_id);
  if (!id) return null;
  return locationRows.find(row => Number(row.id) === id) ||
    {id, name: item.rtd_location?.name || item.default_location?.name};
}

// A checkout can erase the current location. Only trust the latest matching
// checkout's old value, never an assignee's address or an unrelated log entry.
async function recoverHome(item) {
  if (!item.assigned_to?.id || storedLocation(item)) return;
  try {
    const history = await visualApi("reports/activity?item_type=asset&item_id="+Number(item.id)+"&limit=50");
    const event = history.rows.filter(a => a.item?.type === "asset" &&
      Number(a.item.id) === Number(item.id) &&
      /^(เช็คเอาท์|เช็คอิน|checkout|checkin)$/i.test(a.action_type))
      .sort((a,b)=>Number(b.id)-Number(a.id))[0];
    if (!event || !/^(เช็คเอาท์|checkout)$/i.test(event.action_type) ||
        Number(event.target?.id) !== Number(item.assigned_to.id) ||
        event.target?.type !== (item.assigned_to.type || "user")) return;
    const meta = event.log_meta;
    const old = (meta?.["ตำแหน่งปัจจุบัน"] || meta?.location_id || meta?.["Current Location"])?.old;
    const match = /^\[id: (\d+)\]\s+(.+)$/.exec(old);
    if (!match) return;
    const row = locationRows.find(l => Number(l.id) === Number(match[1]) && l.name === match[2]);
    if (row && parseLive(row)) item.historyHome = row;
  } catch {
    // Missing history must leave the manual picker available.
  }
}

function returnHome(item) {
  return storedLocation(item) || item?.historyHome;
}

async function originalId(item, snapshot) {
  await recoverHome(item);
  const id = returnHome(item)?.id;
  if (snapshot && Number(id) !== Number(returnHome(snapshot)?.id))
    throw Error("ที่เก็บเปลี่ยนไป กรุณาเลือกรายการใหม่");
  return id;
}

async function live() {
  inventoryReady = false;
  busy("กำลังโหลดข้อมูลทรัพย์สิน…");
  $("stats").textContent = "กำลังโหลดข้อมูลจริง…";
  try {
    locationRows = await all("locations");
    let by = new Map(
      locationRows.map((x) => [
        String(x.id),
        parseLive(x) || parseLive(x.full_name) || parseLive(x.full_path),
      ]),
    );
    let results = await Promise.allSettled(
      ["hardware", "accessories", "consumables"].map(all),
    );
    rawItems = results.flatMap((x, i) =>
      x.status === "fulfilled"
        ? x.value.map((o) => ({
            ...o,
            type: ["asset", "accessory", "consumable"][i],
          }))
        : [],
    );
    await Promise.all(rawItems.filter(o=>o.type==="asset").map(recoverHome));
    let groups = new Map();
    unknown = [];
    for (let x of rawItems) {
      let p;
      for (let v of [
        returnHome(x),
        x.rtd_location,
        x.default_location,
        x.location,
        x.location_id,
        x.rtd_location_id,
      ]) {
        p = by.get(String(typeof v === "object" ? v?.id : v)) || parseLive(v);
        if (p) break;
      }
      if (!p || (p.k !== "GENERAL" && !racks(p.r).includes(p.k))) {
        unknown.push(x);
        continue;
      }
      let width = p.k === "GENERAL" ? 0 : p.c === 0 ? 4 : 1;
      let wm = String(x.notes || "").match(/\[VISUAL_STORAGE_WIDTH:([1-4])\]/);
      if (x.type === "asset" && wm && p.c > 0)
        width = Math.min(Number(wm[1]), 5 - p.c);
      const floor=floorCells(p,x);
      let name = x.name || x.model?.name || x.asset_tag || "ไม่ระบุชื่อ",
        k = [
          p.r,
          p.k,
          p.n,
          p.c,
          x.type,
          name,
          width,
          floor.join(","),
          x.type === "consumable" ? x.id : "",
        ].join("|");
      if (!groups.has(k))
        groups.set(k, {
          ...p,
          floor,
          id: groups.size + 1,
          name,
          type: x.type,
          w: width,
          qty: 0,
          loan: 0,
          out: false,
          records: [],
        });
      let g = groups.get(k);
      g.records.push(x);
      g.qty +=
        x.type === "asset"
          ? 1
          : x.type === "consumable"
            ? remaining(x)
            : Number(x.qty ?? NaN);
      g.loan += x.type === "asset" && x.assigned_to ? 1 : 0;
    }
    data = [...groups.values()].map((x) => ({
      ...x,
      c: x.c || 1,
      out: x.qty > 0 && x.qty === x.loan,
    }));
    inventoryStatus(results.every((r) => r.status === "fulfilled"));
    render();
    $("stats").textContent =
      "โหลดแล้ว " +
      rawItems.length +
      " รายการ | อยู่ในผัง " +
      (rawItems.length - unknown.length) +
      " | ยังไม่ระบุตำแหน่งในผัง " +
      unknown.length +
      " | " +
      results
        .map(
          (x, i) =>
            ["ทรัพย์สิน", "อุปกรณ์ทั่วไป", "วัสดุสิ้นเปลือง"][i] +
            ": " +
            (x.status === "fulfilled" ? x.value.length : "ผิดพลาด"),
        )
        .join(" · ");
  } catch (e) {
    data = [];
    rawItems = [];
    locationRows = [];
    inventoryStatus(false);
    render();
    $("stats").textContent = "โหลดไม่สำเร็จ: " + e.message;
  } finally {
    unbusy();
  }
}

const baseShelf = renderShelf;
renderShelf = function () {
  renderSlots();
  if ($("rackCells").hidden) {
    baseShelf();
    return;
  }
  $("title").textContent = "ชั้นวาง " + room + "-" + rack;
  $("items").innerHTML = data
    .filter((g) => g.r === room && g.k === rack)
    .map(itemButton)
    .join("");
};
let slotTimer;
function clearSlotHighlight() {
  document.getElementById("slotHighlight")?.remove();
  document.querySelectorAll("#rackCells .focus, #floorBoard .focus").forEach(el => el.classList.remove("focus"));
}
function highlightSlot(n, c, w = 1) {
  clearTimeout(slotTimer);
  clearSlotHighlight();
  if (wholeRooms[room]) $("floorBoard").querySelector('[data-slot="' + n + '"]')?.classList.add("focus");
  slotTimer = setTimeout(clearSlotHighlight, 3000);
  rememberView(room, rack, n, c);
  for (const el of $("rackCells").children) {
    const t = el.dataset;
    el.classList.toggle(
      "focus",
      +t.level === n && +t.start < c + w && +t.end >= c,
    );
  }
  if (!$("rackCells").hidden || rack === "GENERAL") return;
  $("shelf").insertAdjacentHTML(
    "beforeend",
    rect(
      32 + (c - 1) * 104,
      15 + (4 - n) * 80,
      w * 104 - 1,
      60,
      "none",
      'id="slotHighlight" stroke="#e00052" stroke-width="5" pointer-events="none"',
    ),
  );
}
function showSlot(n, c) {
  highlightSlot(n, c);
  const floor = wholeRooms[room];
  const gs = data.filter((o) => o.r === room && o.k === rack &&
    (floor ? o.floor.includes(n) : o.n === n && o.c <= c && c < o.c + o.w));
  $("name").textContent = floor
    ? "รายการใน" + floorLayout[room].label + " " + floorNumber(n)
    : "รายการในล็อก " + c + n;
  $("info").textContent = floor ? floorCode(room, n) : room + "-" + rack;
  $("dest").hidden = true;
  $("msg").textContent = "เลือกรหัสทรัพย์สินที่ต้องการเบิก";
  $("actions").innerHTML =
    gs
      .map(
        (g) =>
          "<h3>" +
          esc(g.name) +
          "</h3>" +
          g.records
            .map(
              (o) =>
                "<p>" +
                (g.type === "asset" && AssetAvailability.canCheckout(o)
                  ? '<label><input type="checkbox" data-slot-pick="' +
                    Number(o.id) +
                    '"> ' +
                    esc(o.asset_tag || o.name) +
                    "</label>"
                  : esc(o.asset_tag || o.name || "") +
                    (g.type === "asset" && !o.assigned_to
                      ? " · ไม่พร้อมเบิก"
                      : g.type === "asset"
                        ? ' <strong style="color:#9a3412">ถูกเบิกออกแล้ว</strong> · ' +
                          esc(o.assigned_to?.name || "") +
                          ' <button onclick="sendReturn(' +
                          Number(o.id) +
                          ')">คืนของที่เบิกไป</button>'
                        : "")) +
                "</p>",
            )
            .join("") +
          (g.type === "accessory"
            ? "หยิบใช้ได้ ไม่ต้องเบิก"
            : g.type !== "asset"
              ? "<button onclick=\"$('dlg').close();openItem(" +
                g.id +
                ')">ดูรายละเอียด</button>'
              : ""),
      )
      .join("") +
    '<button onclick="addSlotTransfer()">เพิ่มรายการที่เลือกเข้าชุดเบิก</button>';
  if (!$("actions").querySelector("[data-slot-pick]")) {
    $("actions").lastElementChild.remove();
    $("msg").textContent = "";
  }
  $("dlg").showModal();
}
function addSlotTransfer() {
  let picks = [...document.querySelectorAll("[data-slot-pick]:checked")];
  if (!picks.length) return alert("กรุณาเลือกรายการ");
  for (let p of picks) {
    let o = rawItems.find(
      (x) => x.type === "asset" && Number(x.id) === Number(p.dataset.slotPick),
    );
    if (AssetAvailability.canCheckout(o))
      transferCart.set("asset-" + o.id, {
        type: "asset",
        id: o.id,
        qty: 1,
        name: o.name,
        tag: o.asset_tag,
      });
  }
  $("dlg").close();
  $("globalSearch").value = "";
  globalFind("");
  tab($("cartMenu"), cartView);
}
const historyPage = () =>
  panel(
    "ตรวจสอบรหัสตำแหน่ง",
    "<h3>ตัวอย่าง Location จริง</h3>" +
      locationRows
        .filter((x) => /S\s*[1-5]/i.test(x.name || ""))
        .slice(0, 60)
        .map(
          (x) =>
            "<p>" +
            esc(x.name) +
            " → " +
            esc(
              JSON.stringify(
                parseLive(x) ||
                  parseLive(x.full_name) ||
                  parseLive(x.full_path),
              ),
            ) +
            "</p>",
        )
        .join("") +
      "<h3>รายการยังไม่จับคู่ " +
      unknown.length +
      "</h3>" +
      unknown
        .slice(0, 100)
        .map(
          (x) =>
            "<p>" +
            esc(x.name || x.asset_tag || "") +
            " · " +
            esc(
              [
                x.rtd_location,
                x.default_location,
                x.location,
                x.location_id,
                x.rtd_location_id,
              ]
                .map((v) => v?.name || v?.id || v || "")
                .join(" / "),
            ) +
            "</p>",
        )
        .join(""),
  );
const transferCart = new Map();
try {
  for (const o of JSON.parse(sessionStorage.getItem("visualDraftV23") || "[]"))
    transferCart.set(o.type + "-" + o.id, o);
} catch (e) {}
function addTransfer(gid) {
  let g = data.find((x) => x.id === gid);
  if (!g) return;
  if (g.type === "asset") {
    if (!g.records.some((o) => $("pick" + o.id)?.checked))
      return alert("เลือกอย่างน้อยหนึ่งชิ้น");
    for (let o of g.records) {
      if (
        AssetAvailability.canCheckout(o) &&
        document.getElementById("pick" + o.id)?.checked
      )
        transferCart.set("asset-" + o.id, {
          type: "asset",
          id: o.id,
          qty: 1,
          name: o.name,
          tag: o.asset_tag,
        });
    }
  } else if (g.type === "consumable") {
    let o = g.records[0],
      q = Number($("transferQty").value);
    if (
      !Number.isInteger(q) ||
      q < 1 ||
      !Number.isFinite(remaining(o)) ||
      q > remaining(o)
    )
      return alert("จำนวนเกินคงเหลือ");
    transferCart.set("consumable-" + o.id, {
      type: "consumable",
      id: o.id,
      qty: q,
      name: o.name,
    });
  }
  $("dlg").close();
  $("globalSearch").value = "";
  globalFind("");
  tab($("cartMenu"), cartView);
}
function openItem(id) {
  let g = data.find((x) => x.id === id);
  if (!g) return;
  highlightSlot(g.n, g.c, g.w);
  $("name").textContent = g.name;
  $("info").textContent =
    code(g) +
    " · " +
    {
      asset: "ทรัพย์สิน",
      consumable: "วัสดุสิ้นเปลือง",
      accessory: "อุปกรณ์ทั่วไป",
    }[g.type] +
    " · " +
    (g.type === "consumable"
      ? "คงเหลือ " + (Number.isFinite(g.qty) ? g.qty : "ไม่ทราบ") + " ชิ้น"
      : "จำนวน " + g.qty + " ชิ้น");
  $("dest").hidden = true;
  $("msg").textContent =
    g.type === "accessory"
      ? "หยิบใช้ได้ ไม่ต้องเบิก"
      : g.type === "asset"
        ? "เลือกรหัสที่ต้องการเบิก"
        : "ระบุจำนวนที่ต้องการเบิก";
  $("actions").innerHTML =
    g.records
      .map(
        (o) =>
          "<p>" +
          (g.type === "asset" && AssetAvailability.canCheckout(o)
            ? '<input type="checkbox" id="pick' + Number(o.id) + '"> '
            : "") +
          esc(o.asset_tag || o.name || "") +
          (g.type === "asset" &&
          !o.assigned_to &&
          !AssetAvailability.canCheckout(o)
            ? " · ไม่พร้อมเบิก"
            : "") +
          (g.type === "asset" && o.assigned_to
            ? ' <strong style="color:#9a3412">ถูกเบิกออกแล้ว</strong> · ' +
              esc(o.assigned_to?.name || "") +
              ' <button onclick="sendReturn(' +
              Number(o.id) +
              ')">คืนของที่เบิกไป</button>'
            : "") +
          "</p>",
      )
      .join("") +
    (g.type === "consumable" && g.qty > 0 && g.records.length === 1
      ? "<label>จำนวนที่ต้องการเบิก (คงเหลือ " +
        g.qty +
        ')</label><input id="transferQty" type="number" min="1" max="' +
        g.qty +
        '" value="1">'
      : "") +
    ((g.type === "asset" && g.records.some(AssetAvailability.canCheckout)) ||
    (g.qty > 0 &&
      g.type === "consumable" &&
      g.qty > 0 &&
      g.records.length === 1)
      ? '<button onclick="addTransfer(' + id + ')">เพิ่มลงตะกร้า</button>'
      : "");
  $("dlg").showModal();
}

let pendingReturn = null;
function sendReturn(id) {
  let g = data.find(
    (x) =>
      x.type === "asset" && x.records.some((o) => Number(o.id) === Number(id)),
  );
  if (!g) return manualReturnPopup(id);
  pendingReturn = { id, g };
  if ($("dlg").open) $("dlg").close();
  home(document.querySelector("#nav button"));
  room = g.r;
  rack = g.k;
  render();
  if (g.w) highlightSlot(g.n, g.c, g.w);
  let el = $("returnNotice");
  el.hidden = false;
  el.innerHTML =
    '<div style="padding:12px;background:#fff3cd;color:#664d03;border-radius:8px"><b>รับคืน ' +
    esc(g.name) +
    "</b> · " +
    esc(code(g)) +
    '<p>เลือกตำแหน่งรับคืน</p><button onclick="finishVisualReturn(null)">คืนที่เก็บเดิม</button> <button onclick="pickReturnPlace()">เลือกตำแหน่งใหม่</button> <button onclick="cancelVisualReturn()">ยกเลิก</button></div>';
  activeTab($("returnMenu"));
  menuTop();
}
function cancelVisualReturn() {
  pendingReturn = null;
  returnCells = [];
  $("returnNotice").hidden = true;
  render();
}
function pickReturnPlace() {
  if (!requireInventory()) return;
  if (!pendingReturn) return;
  pendingReturn.picking = true;
  returnCells = [];
  $("returnNotice").innerHTML =
    '<div style="padding:12px;background:#fff3cd;color:#664d03"><b>เลือกห้อง ชั้นวาง และช่องที่ไม่พบรายการ</b><p>ต้องตรวจสอบพื้นที่จริงก่อนยืนยัน เนื่องจากข้อมูลความกว้างยังไม่ครบ</p><button onclick="cancelVisualReturn()">ยกเลิก</button></div>';
  render();
}

const priorShelfReturn = renderShelf;
renderShelf = function () {
  priorShelfReturn();
  if (!pendingReturn?.picking) return;
  if (rack === "GENERAL") {
    $("shelf").insertAdjacentHTML(
      "beforeend",
      group(
        "confirmGeneralReturn()",
        rect(20, 285, 440, 42, "#cce6c7") +
          txt(240, 310, "เลือกพื้นที่ทั่วไป " + room, 14),
      ),
    );
    return;
  }
  for (let n = 1; n <= 4; n++)
    for (let c = 1; c <= 4; c++) {
      if (
        data.some(
          (o) =>
            o.r === room &&
            o.k === rack &&
            o.n === n &&
            o.c <= c &&
            c < o.c + o.w,
        )
      )
        continue;
      let loc = locationRows.find((o) => {
        let p =
          parseLive(o) || parseLive(o.full_name) || parseLive(o.full_path);
        return p && p.r === room && p.k === rack && p.n === n && p.c === c;
      });
      if (!loc) continue;
      let x = 32 + (c - 1) * 104,
        y = 15 + (4 - n) * 80;
      $("shelf").insertAdjacentHTML(
        "beforeend",
        group(
          "selectVisualReturn(" + Number(loc.id) + "," + n + "," + c + ")",
          rect(x, y, 103, 60, "#cce6c7", 'stroke="#43834b"') +
            txt(x + 52, y + 30, "เลือกช่องนี้", 12),
        ),
      );
    }
};
let returnCells = [];
function selectVisualReturn(id, n, c) {
  if (!pendingReturn?.picking) return;
  if (
    returnCells.length &&
    (returnCells[0].r !== room ||
      returnCells[0].k !== rack ||
      returnCells[0].n !== n)
  )
    returnCells = [];
  let i = returnCells.findIndex((x) => x.c === c);
  if (i >= 0) {
    if (i !== 0 && i !== returnCells.length - 1)
      return alert("ลดพื้นที่จากช่องริมเท่านั้น");
    returnCells.splice(i, 1);
  } else {
    if (returnCells.length && !returnCells.some((x) => Math.abs(x.c - c) === 1))
      return alert("เลือกช่องที่อยู่ติดกัน");
    returnCells.push({ id, n, c, r: room, k: rack });
    returnCells.sort((a, b) => a.c - b.c);
  }
  render();
  showReturnCells();
}
function showReturnCells() {
  let el = $("returnNotice");
  el.hidden = false;
  el.innerHTML =
    '<div style="padding:12px;background:#fff3cd;color:#664d03"><b>เลือกพื้นที่รับคืน ' +
    returnCells.length +
    ' ช่อง</b><p>แตะช่องติดกันเพื่อขยายซ้ายหรือขวา ตรวจสอบพื้นที่จริงก่อนยืนยัน</p><button onclick="confirmReturnCells()" ' +
    (!returnCells.length ? "disabled" : "") +
    '>ยืนยันพื้นที่</button> <button onclick="returnCells=[];render();showReturnCells()">เลือกใหม่</button> <button onclick="cancelVisualReturn()">ยกเลิก</button></div>';
  for (let x of returnCells) {
    if (x.r !== room || x.k !== rack) continue;
    $("shelf").insertAdjacentHTML(
      "beforeend",
      group(
        "selectVisualReturn(" + x.id + "," + x.n + "," + x.c + ")",
        rect(
          32 + (x.c - 1) * 104,
          15 + (4 - x.n) * 80,
          103,
          60,
          "#f6d36b",
          'stroke="#d00045" stroke-width="3"',
        ) + txt(84 + (x.c - 1) * 104, 45 + (4 - x.n) * 80, "เลือกแล้ว", 12),
      ),
    );
  }
}
function confirmReturnCells() {
  if (!returnCells.length || !pendingReturn) return;
  let x = returnCells[0],
    id = x.id;
  if (returnCells.length === 4) {
    let loc = locationRows.find((o) => {
      let p = parseLive(o) || parseLive(o.full_name) || parseLive(o.full_path);
      return p && p.r === x.r && p.k === x.k && p.n === x.n && p.c === 0;
    });
    if (!loc)
      return alert("ไม่พบรหัสทั้งระดับชั้นใน Snipe-IT กรุณาตรวจสอบ Location");
    id = Number(loc.id);
  }
  pendingReturn.width = returnCells.length;
  rememberView(x.r, x.k, x.n, x.c);
  finishVisualReturn(id);
}

async function showBorrowed() {
  panel("ทรัพย์สินที่ถูกเบิกอยู่", "<p>กำลังโหลดข้อมูลล่าสุด…</p>");
  try {
    let rows = await all("hardware");
    let out = rows.filter((o) => o.assigned_to);
    await Promise.all(out.map(recoverHome));
    panel(
      "ทรัพย์สินที่ถูกเบิกอยู่ (" + out.length + ")",
      '<input placeholder="ค้นชื่อ รหัส หรือผู้เบิก" oninput="filterBorrowed(this.value)"><div id="borrowedRows"></div>',
    );
    for (const id of batchSelected)
      if (!out.some((o) => Number(o.id) === id)) {
        batchSelected.delete(id);
        batchPlans.delete(id);
      }
    window.borrowedRows = out;
    filterBorrowed("");
  } catch (e) {
    panel(
      "โหลดไม่สำเร็จ",
      esc(e.message) + ' <button onclick="showBorrowed()">ลองใหม่</button>',
    );
  }
}

function goFound(id) {
  let g = data.find((x) => x.id === id);
  if (!g) return;
  $("globalResults").hidden = true;
  $("globalSearch").value = "";
  home(document.querySelector("#nav button"));
  room = g.r;
  rack = g.k;
  rememberView(g.r, g.k, g.n, g.c);
  busy("กำลังเตรียมข้อมูลชั้นวาง…");
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      try {
        render();
        highlightSlot(g.n, g.c, g.w);
      } finally {
        unbusy();

      }
    }),
  );
}
function rememberView(r = room, k = rack, n = 0, c = 0) {
  try {
    let old = JSON.parse(sessionStorage.getItem("visualView") || "{}");
    if (!n && old.r === r && old.k === k) {
      n = old.n;
      c = old.c;
    }
    sessionStorage.setItem("visualView", JSON.stringify({ r, k, n, c }));
  } catch (e) {}
}
function busy(t) {
  let el = document.getElementById("visualBusy");
  if (!el) {
    el = document.createElement("div");
    el.id = "visualBusy";
    el.style.cssText =
      "position:fixed;inset:0;background:#0006;display:grid;place-items:center;z-index:99999";
    el.innerHTML =
      '<div style="background:white;padding:24px;border-radius:14px;text-align:center;box-shadow:0 8px 30px #0003"><div class="warehouse-loader" aria-hidden="true"><svg style="animation-delay:0s" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M9 4h30v40H9z M9 23h30 M15 9h18v9H15z M15 28h18v10H15z"/></svg><svg style="animation-delay:1s" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M5 14l19-9 19 9v23l-19 8-19-8z M5 14l19 9 19-9 M24 23v22 M15 10l19 9"/></svg><svg style="animation-delay:2s" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="6" width="32" height="28" rx="2"/><path d="M24 34v9 M15 43h18"/></svg><svg style="animation-delay:3s" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 6h24v17H12z M12 23v20 M36 23v20 M12 30h24 M8 43h8 M32 43h8"/></svg></div><div class="warehouse-progress"><i></i></div><strong id="visualBusyText"></strong></div>';
    document.body.append(el);
  }
  el.style.display = "grid";
  document.getElementById("visualBusyText").textContent = t;
}
function unbusy() {
  let el = document.getElementById("visualBusy");
  if (el) el.style.display = "none";
}
let restored = {};
try {
  restored = JSON.parse(sessionStorage.getItem("visualView") || "{}");
  if (
    rooms.includes(restored.r) &&
    (restored.k === "GENERAL" || racks(restored.r).includes(restored.k))
  ) {
    room = restored.r;
    rack = restored.k;
  }
} catch (e) {}

const helpText = {
  ตรวจสอบตำแหน่งข้อมูล:
    "ตรวจสอบรายการที่ระบบจับคู่รหัสตำแหน่งไม่ได้ เหมาะสำหรับผู้ดูแลระบบ",
  คืนที่เก็บเดิม: "คืนทรัพย์สินไปยังตำแหน่งที่บันทึกไว้ก่อนเบิก",
  เลือกที่เก็บใหม่: "เลือกช่องจัดเก็บใหม่จากภาพก่อนส่งรายการไปยังระบบรับคืน",
  รายการที่เลือกเบิก:
    "รายการที่เลือกไว้ก่อนยืนยันเบิก สามารถกลับไปเลือกของเพิ่มได้",
  คืนของที่เบิกไป:
    "ใช้สำหรับทรัพย์สินที่มีรหัสประจำชิ้นและถูกเบิกออกไปแล้วเท่านั้น",
  "ปรับจำนวนช่อง / ย้ายที่เก็บ":
    "เพิ่มหรือลดช่องตามพื้นที่จริง หรือเลือกห้องและชั้นวางใหม่ ไม่เปลี่ยนจำนวนสินค้า",
  บันทึกจำนวนที่นับได้:
    "กรอกจำนวนอุปกรณ์ที่ตรวจนับได้จริง ไม่ใช่จำนวนที่ต้องการเพิ่มหรือลด",
  รับสินค้าเพิ่ม: "กรอกจำนวนที่รับเข้ามาเพิ่มจากยอดคงเหลือเดิม",
  เลือกช่องจัดเก็บ:
    "เลือกช่องติดกันตามพื้นที่จริง สามารถวางร่วมกับของเดิมเมื่อมีพื้นที่พอ",
  เพิ่มของในช่องนี้:
    "เพิ่มรายการอื่นในช่องเดียวกัน ไม่จำเป็นต้องเป็นของชนิดเดียวกัน",
  เลือกไว้เบิก: "เพิ่มรายการเข้าชุดเบิก ยังไม่ตัดยอดจนกว่าจะยืนยัน",
  ยืนยันพื้นที่: "บันทึกช่องที่เลือก จำนวนสินค้าไม่เปลี่ยนตามจำนวนช่อง",
  คืนที่เดิม: "คืนทรัพย์สินเข้าพื้นที่ที่จองไว้ก่อนเบิก",
  คืนตำแหน่งใหม่: "เลือกพื้นที่ใหม่และปล่อยพื้นที่เดิมหลังยืนยัน",
  เพิ่มของเข้าคลัง: "ลงทะเบียนรายการใหม่ เลือกประเภท จำนวน และตำแหน่งจัดเก็บ",
};
function closeHelp() {
  document.querySelector(".help-pop")?.remove();
}
function openHelp(b, t) {
  closeHelp();
  let p = document.createElement("div");
  p.className = "help-pop";
  p.setAttribute("role", "dialog");
  p.textContent = t;
  let c = document.createElement("button");
  c.textContent = "ปิดคำอธิบาย";
  c.onclick = closeHelp;
  p.append(c);
  let host = b.closest("dialog[open]") || document.body;
  host.append(p);
  let r = b.getBoundingClientRect();
  p.style.left =
    Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px";
  p.style.top =
    Math.max(8, Math.min(r.bottom + 6, innerHeight - p.offsetHeight - 8)) +
    "px";
}
function attachHelp() {
  document.querySelectorAll("button:not(.help-dot)").forEach((b) => {
    if (b.closest("#nav,#rackCells")) return;
    let t = helpText[b.textContent.trim().replace(/^＋\s*/, "")];
    if (!t || b.nextElementSibling?.classList.contains("help-dot")) return;
    let q = document.createElement("button");
    q.className = "help-dot";
    q.type = "button";
    q.textContent = "?";
    q.setAttribute("aria-label", "คำอธิบาย " + b.textContent.trim());
    q.onclick = (e) => {
      e.stopPropagation();
      openHelp(q, t);
    };
    b.after(q);
  });
}
new MutationObserver(attachHelp).observe(document.body, {
  childList: true,
  subtree: true,
});
attachHelp();
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeHelp();
});

let placementEdit = null;
async function visualApi(endpoint, method = "GET", body) {
  let q = { endpoint, method };
  if (body !== undefined) q.body = JSON.stringify(body);
  let r = await timedVisualFetch(PROXY_URL + "?" + new URLSearchParams(q), {
    cache: "no-store",
  });
  let d = await r.json();
  if (!r.ok || d.error || d.status === "error")
    throw Error(
      typeof d.messages === "string" ? d.messages : "Snipe-IT ไม่ยืนยันรายการ",
    );
  if (method !== "GET" && d.status !== "success")
    throw Error("ยังไม่ทราบผล กรุณาตรวจประวัติก่อนดำเนินการต่อ");
  return d;
}
function placementLocation(r, k, n, c) {
  return locationRows.find((o) => {
    let p = parseLive(o) || parseLive(o.full_name) || parseLive(o.full_path);
    return p && p.r === r && p.k === k && p.n === n && p.c === c;
  });
}
function editPlacement(gid) {
  if (!requireInventory()) return;
  let g = data.find((x) => x.id === gid);
  if (!g) return;
  if (g.type !== "asset")
    return alert("การบันทึกพื้นที่ของวัสดุและอุปกรณ์ยังต้องตรวจสอบ API");
  if (g.records.some((x) => x.assigned_to))
    return alert("กรุณาคืนทรัพย์สินก่อนปรับพื้นที่");
  placementEdit = {
    g,
    floor: {room:g.r,cells:[...g.floor]},
    cells: Array.from({ length: g.w }, (_, i) => g.c + i),
    r: g.r,
    k: g.k,
    n: g.n,
  };
  if ($("dlg").open) $("dlg").close();
  home(document.querySelector("#nav button"));
  room = g.r;
  rack = g.k;
  render();
  placementNotice();
  menuTop();
}
function placementNotice() {
  if (!placementEdit) return;
  let e = $("returnNotice");
  e.hidden = false;
  if (rack === "GENERAL") {
    const label=floorNames(destinationFloor());
    e.innerHTML = '<p>เลือกช่องติดกันได้หลายช่อง หรือเก็บในห้องโดยไม่ระบุล็อก</p>' +
      '<button onclick="savePlacement()">ยืนยันเก็บใน '+label+'</button> ' +
      '<button onclick="placementEdit=null;this.parentElement.hidden=true;render()">ยกเลิก</button>';
    return;
  }
  e.innerHTML =
    '<div style="background:#fff3cd;padding:12px"><b>ปรับพื้นที่ ' +
    esc(placementEdit.g.name) +
    "</b><p>เลือกช่องติดกันตามพื้นที่จริง • " +
    placementEdit.cells.length +
    ' ช่อง</p><button onclick="savePlacement()">บันทึกพื้นที่จริง</button> <button onclick="placementEdit=null;$(\'returnNotice\').hidden=true;render()">ยกเลิก</button></div>';
}
function choosePlacement(n, c) {
  let e = placementEdit;
  if (!e) return;
  if (
    data.some(
      (x) =>
        x.id !== e.g.id &&
        x.loan > 0 &&
        x.r === room &&
        x.k === rack &&
        x.n === n &&
        x.c <= c &&
        c < x.c + x.w,
    )
  )
    return alert("พื้นที่จองคืน");
  if (e.r !== room || e.k !== rack || e.n !== n) {
    e.cells = [];
    Object.assign(e, { r: room, k: rack, n });
  }
  let i = e.cells.indexOf(c);
  if (i >= 0) {
    if (i !== 0 && i !== e.cells.length - 1) return alert("ลดจากช่องริม");
    e.cells.splice(i, 1);
  } else {
    if (e.cells.length && !e.cells.some((z) => Math.abs(z - c) === 1))
      return alert("เลือกช่องติดกัน");
    e.cells.push(c);
    e.cells.sort((a, b) => a - b);
  }
  render();
  placementNotice();
}
const placementShelf = renderShelf;
renderShelf = function () {
  placementShelf();
  if (!placementEdit || rack === "GENERAL") return;
  for (let n = 1; n <= 4; n++)
    for (let c = 1; c <= 4; c++) {
      let e = placementEdit,
        sel = e.r === room && e.k === rack && e.n === n && e.cells.includes(c),
        x = 32 + (c - 1) * 104,
        y = 15 + (4 - n) * 80;
      $("shelf").insertAdjacentHTML(
        "beforeend",
        group(
          "choosePlacement(" + n + "," + c + ")",
          rect(
            x,
            y,
            103,
            60,
            sel ? "#f6d36b" : "transparent",
            'stroke="' +
              (sel ? "#d00045" : "#888") +
              '" stroke-width="' +
              (sel ? 3 : 1) +
              '"',
          ) + (sel ? txt(x + 52, y + 30, "เลือกแล้ว", 12) : ""),
        ),
      );
    }
};
async function savePlacement() {
  if (!requireInventory()) return;
  let e = placementEdit;
  const general = rack === "GENERAL";
  if (!e || (!general && !e.cells.length)) return alert("เลือกพื้นที่ก่อน");
  let loc = general ? floorDestination() : placementLocation(
    e.r,
    e.k,
    e.n,
    e.cells.length === 4 ? 0 : e.cells[0],
  );
  if (!loc) return alert("ไม่พบ Location ที่ตรงกัน");
  if (
    !confirm(
      (general ? "ย้ายไป "+floorNames(destinationFloor()) : "บันทึกพื้นที่ "+e.cells.length+" ช่อง") +
        " สำหรับทรัพย์สิน " +
        e.g.records.length +
        " รายการ? ตรวจสอบพื้นที่จริงก่อนยืนยัน",
    )
  )
    return;
  busy("กำลังบันทึกพื้นที่…");
  let done = 0;
  try {
    for (let o of e.g.records) {
      let latest = await visualApi("hardware/" + o.id);
      if (latest.assigned_to) throw Error("มีทรัพย์สินถูกเบิกแล้ว");
      const notes=placementNotes(latest.notes,general?0:e.cells.length,general?e.floor:null);
      await visualApi("hardware/" + o.id, "PATCH", {
        notes,
        location_id: loc.id,
        rtd_location_id: loc.id,
      });
      done++;
    }
    placementEdit = null;
    $("returnNotice").hidden = true;
    await live();
    alert("บันทึกแล้ว " + done + " รายการ");
  } catch (err) {
    alert("บันทึกได้ " + done + " รายการ: " + err.message);
    placementEdit = null;
    await live();
  } finally {
    unbusy();
  }
}
const placementOpen = openItem;
openItem = function (id) {
  placementOpen(id);
  let g = data.find((x) => x.id === id);
  if (g && g.type === "asset" && !g.loan)
    $("actions").insertAdjacentHTML(
      "beforeend",
      '<p><button onclick="editPlacement(' +
        id +
        ')">ปรับจำนวนช่อง / ย้ายที่เก็บ</button></p>',
    );
};
function openAdminLive() {
  location.href = "admin.html";
}

function liveAddForm() {
  let e = $("returnNotice");
  e.hidden = false;
  e.innerHTML =
    '<div style="padding:12px;background:#fff3cd"><b>เพิ่มของเข้าคลัง</b><p>เลือกประเภทและพื้นที่จัดเก็บก่อนลงทะเบียน</p><select id="newLiveType"><option value="asset">ของที่ต้องคืน เช่น พัดลม</option><option value="consumable">ของใช้แล้วหมด เช่น ถุงขยะ</option><option value="accessory">ของใช้ทั่วไป ตรวจนับเป็นรอบ</option></select> <button onclick="beginLiveAdd()">เลือกพื้นที่</button></div>';
}
function beginLiveAdd() {
  if (!requireInventory()) return;
  let type = $("newLiveType").value;
  placementEdit = {
    g: { id: -1, name: "รายการใหม่", type, records: [] },
    cells: [],
    r: room,
    k: rack,
    n: 0,
    adding: true,
  };
  placementNotice();
  render();

}
const oldPlacementSave = savePlacement;
savePlacement = async function () {
  if (!requireInventory()) return;
  let e = placementEdit;
  if (!e?.adding) return oldPlacementSave();
  if (e.g.type !== "asset" && [2, 3].includes(e.cells.length))
    return alert("ประเภทนี้เลือกได้หนึ่งช่องหรือเต็มระดับเท่านั้น");
  let general = rack === "GENERAL";
  if (!general && !e.cells.length) return alert("เลือกพื้นที่ก่อน");
  let loc = general
    ? floorDestination()
    : placementLocation(e.r, e.k, e.n, e.cells.length === 4 ? 0 : e.cells[0]);
  if (!loc) return alert("ไม่พบ Location");
  if (!confirm("ยืนยันเก็บใน " + (general ? floorNames(destinationFloor()) : loc.name) + " ก่อนลงทะเบียน?")) return;
  sessionStorage.setItem(
    "visualAdminDraft",
    JSON.stringify({
      type: e.g.type,
      loc: loc.id,
      name: general ? floorNames(destinationFloor()) : loc.name,
      floor: general ? destinationFloor() : null,
      width: general ? 0 : e.cells.length,
    }),
  );
  rememberView();
  location.href = "admin.html?visual=1&v=26.4";
};
openAdminLive = function () {
  if (!requireInventory()) return;
  try {
    placementEdit = null;
    home(document.querySelector('#nav button[onclick="home(this)"]'));
    liveAddForm();
    menuTop();
  } catch (e) {
    alert("เปิดหน้าลงทะเบียนไม่ได้: " + e.message);
  }
};
function styleActionButtons() {
  document.querySelectorAll("button:not(.help-dot)").forEach((b) => {
    let t = b.textContent.trim();
    let kind = /^(ยกเลิก|ปิด|กลับ|ล้างทั้งหมด|เลือกใหม่|ใช้ที่เดิม)/.test(t)
      ? "secondary"
      : /^(ลบ|นำออกถาวร)/.test(t)
        ? "danger"
        : /^(ยืนยัน|บันทึก|ดำเนินการเบิก|รับคืนรายการที่เลือก)/.test(t)
          ? "primary"
          : /^(เพิ่มรายการ|เพิ่มเข้าชุด|เพิ่มของ|คืนที่เก็บเดิม)/.test(t)
            ? "success"
            : "";
    if (kind) {
      if (b.dataset.action !== kind) b.dataset.action = kind;
    } else if (b.dataset.action) delete b.dataset.action;
  });
}
function otherTools() {
  panel(
    "เมนูเพิ่มเติม",
    '<div class="more-tools"><h3>ผู้ดูแลระบบ</h3><a href="admin.html?v=26.1">จัดการทะเบียน / หมวดหมู่ / รุ่น / ผู้ใช้งาน</a><button onclick="historyPage()">ตรวจสอบรหัสตำแหน่ง</button><a href="../report/report.html">รายงานและสรุปทรัพย์สิน</a><h3>งานซ่อมและเตรียมงาน</h3><a href="../maintenance/maintenance.html">แจ้งซ่อมและซ่อมบำรุง</a><a href="../maintenance/history.html">ประวัติซ่อมบำรุง</a><a href="../require/index.html">เตรียมรายการเบิก</a><a href="../eventasset/index.html">จัดเตรียมพัสดุสำหรับงานพิธี</a><h3>เบิก–คืนโดยตรง (ระบบสำรอง)</h3><a href="store.html?mode=checkout">เบิกพัสดุ</a><a href="store.html?mode=checkin">รับคืน / เพิ่มสต็อก</a><a href="bulk-asset-checkout.html">เบิกทรัพย์สินหลายรายการ</a><a href="store.html?mode=search">ค้นหาพัสดุ / สแกน QR</a><a href="store.html?mode=stock">ตรวจสอบสต็อก</a><a href="../index.html">หน้าแรกระบบและคู่มือการใช้งาน</a></div>',
  );
}
function compactPicks() {
  let root = document.getElementById("actions");
  if (!root) return;
  let ps = [...root.querySelectorAll("p")].filter((p) =>
    p.querySelector("input[type=checkbox]"),
  );
  if (!ps.length || root.querySelector(".pick-toolbar")) return;
  let toolbar = document.createElement("div");
  toolbar.className = "pick-toolbar";
  let count = document.createElement("span");
  function update() {
    let boxes = [...root.querySelectorAll("input[type=checkbox]")];
    count.textContent =
      "เลือก " +
      boxes.filter((x) => x.checked).length +
      " / " +
      boxes.length +
      " รายการ";
  }
  for (let [name, value] of [
    ["เลือกทั้งหมด", true],
    ["ล้างทั้งหมด", false],
  ]) {
    let b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.onclick = () => {
      root
        .querySelectorAll("input[type=checkbox]")
        .forEach((x) => (x.checked = value));
      update();
    };
    toolbar.append(b);
  }
  toolbar.append(count);
  root.prepend(toolbar);
  let grid = null;
  for (let p of ps) {
    if (!grid || grid.nextElementSibling !== p) {
      grid = document.createElement("div");
      grid.className = "pick-grid";
      p.before(grid);
    }
    let input = p.querySelector("input");
    if (!input.closest("label")) {
      let label = document.createElement("label");
      while (p.firstChild) label.append(p.firstChild);
      p.append(label);
    }
    grid.append(p);
    input.addEventListener("change", update);
  }
  update();
}
new MutationObserver(compactPicks).observe(document.getElementById("actions"), {
  childList: true,
  subtree: true,
});
function manualReturnPopup(id) {
  let existing = document.getElementById("manual-return-popup");
  if (existing) existing.remove();
  let d = document.createElement("dialog");
  d.id = "manual-return-popup";
  d.style.cssText =
    "width:min(440px,90vw);border:0;border-radius:14px;padding:22px;box-shadow:0 12px 48px #0005";
  d.innerHTML =
    '<h2 style="margin-top:0">ไม่พบตำแหน่งจัดเก็บเดิม</h2><p>พัสดุนี้ยังสามารถรับคืนได้ แต่ไม่พบตำแหน่งเดิมในผังคลัง เลือกพื้นที่ใหม่จากผังคลัง หรือรับคืนแบบแมนนวล</p><div style="display:flex;flex-wrap:wrap;gap:10px"><a href="store.html?mode=checkin&manualAsset=' +
    encodeURIComponent(id) +
    '&v=26.1" style="background:#922525;color:white;padding:12px;border-radius:8px;text-decoration:none">ไปรับคืนแบบแมนนวล</a><button type="button">ยกเลิก</button></div>';
  let pick = document.createElement("button");
  pick.textContent = "เลือกพื้นที่ใหม่จากผัง";
  pick.onclick = () => {
    d.close();
    startExternalReturn(id);
  };
  d.querySelector("div").prepend(pick);
  d.querySelector("button:last-child").onclick = () => d.close();
  document.body.append(d);
  d.addEventListener("close", () => d.remove());
  d.showModal();
}
async function startExternalReturn(id) {
  try {
    if (!Number.isInteger(id) || id < 1) throw Error("รหัสไม่ถูกต้อง");
    let item = await visualApi("hardware/" + id, "GET");
    if (!item.assigned_to) throw Error("รายการไม่ได้อยู่ระหว่างเบิก");
    let g = data.find(
      (x) => x.type === "asset" && x.records.some((o) => Number(o.id) === id),
    ) || { name: item.name || item.asset_tag, w: 1 };
    pendingReturn = { id, g };
    home(document.querySelector("#nav button"));
    pickReturnPlace();
    $("returnNotice").hidden = false;
    menuTop();
  } catch (e) {
    alert("เปิดรายการรับคืนไม่ได้: " + e.message);
  }
}
function confirmGeneralReturn() {
  if (!pendingReturn?.picking) return;
  let loc = floorDestination();
  if (!loc) return alert("ไม่พบรหัสพื้นที่ทั่วไปในระบบ");
  pendingReturn.width = 0;
  rememberView(room, "GENERAL", 0, 0);
  finishVisualReturn(Number(loc.id));
}

function transactionDialog(title) {
  let old = document.getElementById("transaction-popup");
  if (old) old.remove();
  let d = document.createElement("dialog");
  d.id = "transaction-popup";
  d.style.cssText =
    "width:min(620px,90vw);max-height:85vh;overflow:auto;border:0;border-radius:14px;padding:20px";
  let head = document.createElement("h2");
  head.textContent = title;
  d.append(head);
  document.body.append(d);
  d.addEventListener("cancel", (e) => {
    if (d.dataset.busy === "1") e.preventDefault();
  });
  d.addEventListener("close", () => d.remove());
  d.showModal();
  return d;
}
function txButton(d, label, fn) {
  let b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = fn;
  d.append(b);
  return b;
}
function txLock(d, on) {
  d.dataset.busy = on ? "1" : "0";
  if (on) txProgress(d, "กำลังดำเนินการ กรุณารอ…");
  else d.querySelector(".tx-progress")?.remove();
  d.querySelectorAll("button,select,input,textarea").forEach(
    (b) => (b.disabled = on),
  );
}
function txResult(d, lines) {
  menuTop();
  d.addEventListener("close", menuTop, {once:true});
  d.scrollTop = 0;
  d.dataset.busy = "0";
  d.replaceChildren();
  let h = document.createElement("h2");
  h.textContent = "ผลการดำเนินการ";
  d.append(h);
  for (let line of lines) {
    let p = document.createElement("p");
    p.textContent = line;
    d.append(p);
  }
  txButton(d, "ปิด", () => d.close());
}
async function sendCheckout() {
  if (!transferCart.size) return alert("ยังไม่มีรายการ");
  if ($("dlg").open) $("dlg").close();
  let d = transactionDialog("ยืนยันการเบิกพัสดุ");
  let rows = [...transferCart.entries()];
  for (let [k, x] of rows) {
    let p = document.createElement("p");
    p.textContent = x.name + " · " + (x.tag || "") + " × " + x.qty;
    d.append(p);
  }
  let sel = document.createElement("select");
  sel.innerHTML = '<option value="">กำลังโหลดผู้รับ...</option>';
  sel.style.cssText = "display:block;width:100%;margin:10px 0";
  d.append(sel);
  let note = document.createElement("textarea");
  note.placeholder = "วัตถุประสงค์ / หมายเหตุ";
  note.style.cssText = "display:block;width:100%;margin:10px 0";
  d.append(note);
  let msg = document.createElement("p");
  d.append(msg);
  let go = txButton(d, "ยืนยันการเบิก", async () => {
    if (d.dataset.busy === "1") return;
    if (!sel.value) {
      msg.textContent = "กรุณาเลือกผู้รับก่อนยืนยัน";
      msg.style.cssText = "color:#a00;font-weight:bold";
      msg.scrollIntoView({ block: "nearest" });
      return;
    }
    txLock(d, true);
    msg.textContent = "กำลังบันทึก กรุณารอ...";
    let lines = [];
    let done = 0;
    for (let [key, x] of rows) {
      txProgress(
        d,
        "กำลังเบิก " + ++done + " / " + rows.length + " : " + x.name,
      );
      let sent = false;
      try {
        let ep =
          x.type === "asset"
            ? "hardware"
            : x.type === "consumable"
              ? "consumables"
              : null;
        if (!ep) throw Error("ประเภทนี้ไม่รองรับการเบิก");
        if (uncertain.has(key)) throw Error("ตรวจสอบประวัติรายการเดิมก่อน");
        let item = await visualApi(ep + "/" + x.id);
        let body = { note: "เบิกผ่านผังคลัง | " + note.value.trim() };
        if (x.type === "asset") {
          if (item.assigned_to || !AssetAvailability.canCheckout(item))
            throw Error("ไม่พร้อมเบิก");
          if (!storedLocation(item))
            throw Error("ยังไม่มีที่เก็บประจำ กรุณาบันทึกพื้นที่บนผังก่อนเบิก");
          Object.assign(body, {
            checkout_to_type: "user",
            assigned_user: Number(sel.value),
          });
        } else {
          let qty = Number(x.qty),
            left = remaining(item);
          if (
            !Number.isInteger(qty) ||
            qty < 1 ||
            !Number.isFinite(left) ||
            qty > left
          )
            throw Error("จำนวนคงเหลือไม่เพียงพอ");
          Object.assign(body, {
            assigned_to: Number(sel.value),
            checkout_qty: qty,
          });
        }
        sent = true;
        const response = await visualApi(
          ep + "/" + x.id + "/checkout",
          "POST",
          body,
        );
        if (response.status !== "success") throw Error("ยังไม่ได้รับคำยืนยัน");
        transferCart.delete(key);
        lines.push("สำเร็จ: " + x.name);
      } catch (e) {
        if (sent) {
          transferCart.delete(key);
          recordUncertain(key, x, sel.value);
        }
        lines.push(
          (sent ? "ยังไม่ทราบผล ห้ามเบิกซ้ำ: " : "ไม่ได้ส่งคำขอ: ") +
            x.name +
            " — " +
            e.message +
            " (ตรวจสอบประวัติก่อนลองใหม่)",
        );
      }
    }
    try {
      sessionStorage.setItem(
        "visualDraftV23",
        JSON.stringify([...transferCart.values()]),
      );
    } catch (e) {}
    txResult(d, lines);
    try {
      await live();
      cartView();
    } catch (e) {
      console.error(e);
    }
  });
  go.disabled = true;
  txButton(d, "ยกเลิก", () => d.close());
  txProgress(d, "กำลังโหลดรายชื่อผู้รับ…");
  try {
    userPicker(d, sel, await all("users"));
    go.disabled = false;
    d.querySelector(".tx-progress")?.remove();
  } catch (e) {
    d.querySelector(".tx-progress")?.remove();
    msg.textContent = "โหลดผู้รับไม่สำเร็จ: " + e.message;
    txButton(d, "ลองโหลดใหม่", () => {
      d.close();
      sendCheckout();
    });
  }
}
async function finishVisualReturn(loc) {
  if (!pendingReturn) return;
  let { id, g } = pendingReturn;
  const floor=loc ? pendingReturn.floor : null;
  let width = pendingReturn.width ?? g.w;
  let d = transactionDialog("ยืนยันรับคืนพัสดุ");
  let p = document.createElement("p");
  p.textContent =
    g.name +
    " · " +
    (loc
      ? (floor?.cells.length ? floorNames(floor) : locationRows.find((x) => Number(x.id) === Number(loc))?.name) ||
        "ตำแหน่งใหม่"
      : "ตำแหน่งเดิม") +
    (loc && width ? " · " + width + " ช่อง" : "");
  d.append(p);
  let msg = document.createElement("p");
  d.append(msg);
  let patch = null,
    checked = false;
  async function complete() {
    txLock(d, true);
    msg.textContent = "กำลังบันทึก กรุณารอ...";
    try {
      if (!checked) {
        let item = await visualApi("hardware/" + id);
        const snapshot = g.records?.find((o) => Number(o.id) === Number(id));
        if (
          !item.assigned_to ||
          (snapshot && item.assigned_to.id !== snapshot.assigned_to?.id)
        )
          throw Error("ผู้เบิกเปลี่ยนไป กรุณาโหลดรายการใหม่");
        let target =
          loc ||
          await originalId(item, snapshot);
        if (!target) throw Error("ไม่พบตำแหน่งเดิม กรุณาเลือกพื้นที่ใหม่");
        const location = await visualApi("locations/" + target);
        if (Number(location.id) !== Number(target))
          throw Error("กรุณาตรวจสอบตำแหน่งอีกครั้ง");
        patch = {
          location_id: Number(target),
          rtd_location_id: Number(target),
        };
        if (loc)
          patch.notes=placementNotes(item.notes,width,floor);
        await visualApi("hardware/" + id + "/checkin", "POST", {
          note: "รับคืนผ่านผังคลัง",
        });
        checked = true;
      }
      await visualApi("hardware/" + id, "PATCH", patch);
      pendingReturn = null;
      returnCells = [];
      $("returnNotice").hidden = true;
      txResult(d, ["รับคืนและบันทึกตำแหน่งสำเร็จ"]);
      await live();
    } catch (e) {
      if (checked) {
        menuTop();
        d.replaceChildren();
        let p = document.createElement("p");
        p.textContent = "รับคืนสำเร็จ แต่บันทึกตำแหน่งไม่สำเร็จ: " + e.message;
        d.append(p);
        msg = document.createElement("p");
        d.append(msg);
        txButton(d, "บันทึกตำแหน่งอีกครั้ง (ไม่รับคืนซ้ำ)", complete);
        txButton(d, "ปิดและตรวจสอบทะเบียน", () => {
          pendingReturn = null;
          returnCells = [];
          $("returnNotice").hidden = true;
          d.close();
          live();
        });
      } else {
        txResult(d, [
          "ไม่สามารถยืนยันผลรับคืน: " + e.message,
          "ตรวจสอบสถานะและประวัติก่อนดำเนินการอีกครั้ง",
        ]);
      }
    }
  }
  txButton(d, "ยืนยันรับคืน", complete);
  txButton(d, "ยกเลิก", () => d.close());
}

async function timedVisualFetch(url, opts) {
  let ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    let r = await fetch(url, { ...opts, signal: ctrl.signal });
    let data = await r.text();
    return { ok: r.ok, json: async () => JSON.parse(data) };
  } catch (e) {
    if (e.name === "AbortError")
      throw Error("หมดเวลารอการตอบกลับ กรุณาตรวจสอบสถานะก่อนทำซ้ำ");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
function txProgress(d, label) {
  let p = d.querySelector(".tx-progress");
  if (!p) {
    p = document.createElement("div");
    p.className = "tx-progress";
    p.setAttribute("role", "status");
    p.style.cssText =
      "position:sticky;top:0;background:#fff3cd;color:#633b00;padding:16px;border-radius:10px;border:1px solid #e2b65a;font-weight:700;z-index:2";
    d.prepend(p);
  }
  p.textContent = "⏳ " + label;
}

let batchSelected = new Set(),
  batchPlans = new Map(),
  batchPicking = null;
const oldShowBorrowed = showBorrowed;
showBorrowed = async function () {
  busy("กำลังโหลดรายการค้างคืน…");
  try {
    await oldShowBorrowed();
  } finally {
    unbusy();
  }
};
function filterBorrowed(q) {
  let rows = (window.borrowedRows || []).filter((o) =>
    [o.name, o.asset_tag, o.assigned_to?.name]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  $("borrowedRows").innerHTML =
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="batchMark(true)">เลือกทั้งหมดที่แสดง</button><button onclick="batchMark(false)">ล้างทั้งหมด</button><button onclick="batchSetup()">รับคืนรายการที่เลือก</button><b id="batchCount"></b></div><div class="pick-grid">' +
    rows
      .map(
        (o) =>
          '<label style="padding:8px;border:1px solid #ddd;border-radius:6px"><input type="checkbox" data-return-id="' +
          Number(o.id) +
          '" ' +
          (batchSelected.has(Number(o.id)) ? "checked" : "") +
          ' onchange="batchToggle(this)"> ' +
          esc(o.name || "") +
          " · " +
          esc(o.asset_tag || "") +
          "<br>" +
          esc(o.assigned_to?.name || "") +
          ' <button onclick="sendReturn(' +
          Number(o.id) +
          ')">คืนรายชิ้น</button></label>',
      )
      .join("") +
    "</div>";
  batchCount();
}
function batchCount() {
  if ($("batchCount"))
    $("batchCount").textContent = "เลือก " + batchSelected.size + " รายการ";
}
function batchToggle(el) {
  let id = Number(el.dataset.returnId);
  if (el.checked) batchSelected.add(id);
  else batchSelected.delete(id);
  batchCount();
}
function batchMark(on) {
  if (!on) batchSelected.clear();
  document.querySelectorAll("[data-return-id]").forEach((el) => {
    el.checked = on;
    batchToggle(el);
  });
  batchCount();
}

function batchStartPick(ids) {
  if (!requireInventory()) return;
  batchPicking = ids;
  let item = window.borrowedRows.find((x) => Number(x.id) === ids[0]);
  pendingReturn = {
    id: ids[0],
    g: { name: item?.name || "รายการที่เลือก", w: 1 },
  };
  home(document.querySelector("#nav button"));
  pickReturnPlace();
  $("returnNotice").hidden = false;
  menuTop();
}
const singleFinishReturn = finishVisualReturn;
finishVisualReturn = function (loc) {
  if (!batchPicking) return singleFinishReturn(loc);
  let label =
    locationRows.find((x) => Number(x.id) === Number(loc))?.name ||
    "พื้นที่ใหม่";
  for (let id of batchPicking)
    batchPlans.set(id, { loc, width: pendingReturn.width, floor:pendingReturn.floor, label:pendingReturn.floor?.cells.length ? floorNames(pendingReturn.floor):label });
  batchPicking = null;
  pendingReturn = null;
  returnCells = [];
  $("returnNotice").hidden = true;
  render();
  batchSetup();
};
const singleCancelReturn = cancelVisualReturn;
cancelVisualReturn = function () {
  let was = batchPicking;
  batchPicking = null;
  singleCancelReturn();
  if (was) batchSetup();
};
async function batchExecute(d) {
  if (d.dataset.busy === "1") return;
  txLock(d, true);
  let ids = [...batchSelected],
    lines = [],
    retry = [];
  for (let [i, id] of ids.entries()) {
    let name =
        window.borrowedRows.find((x) => Number(x.id) === id)?.asset_tag ||
        String(id),
      checked = false,
      patch = null;
    txProgress(d, "กำลังรับคืน " + (i + 1) + " / " + ids.length + " : " + name);
    try {
      let item = await visualApi("hardware/" + id);
      if (
        !item.assigned_to ||
        String(item.assigned_to.id) !==
          String(
            window.borrowedRows.find((o) => Number(o.id) === id)?.assigned_to
              ?.id,
          )
      )
        throw Error("ไม่ได้อยู่ระหว่างเบิก");
      let plan = batchPlans.get(id),
        target =
          plan?.loc ||
          await originalId(item, window.borrowedRows.find(o=>Number(o.id)===id));
      if (!target) throw Error("ไม่พบตำแหน่งเดิม ต้องเลือกพื้นที่ใหม่");
      let location = await visualApi("locations/" + target);
      if (Number(location.id) !== Number(target))
        throw Error("ไม่พบตำแหน่งจัดเก็บ");
      patch = { location_id: Number(target), rtd_location_id: Number(target) };
      if (plan)
        patch.notes=placementNotes(item.notes,plan.width,plan.floor);
      await visualApi("hardware/" + id + "/checkin", "POST", {
        note: "รับคืนหลายรายการผ่านผังคลัง",
      });
      checked = true;
      batchSelected.delete(id);
      batchPlans.delete(id);
      await visualApi("hardware/" + id, "PATCH", patch);
      lines.push("สำเร็จ: " + name);
    } catch (e) {
      lines.push(
        (checked ? "รับคืนแล้ว แต่ตำแหน่งยังไม่สำเร็จ: " : "ไม่ยืนยันผล: ") +
          name +
          " — " +
          e.message,
      );
      if (checked) retry.push({ id, patch, name });
    }
  }
  txResult(d, lines);
  if (retry.length)
    txButton(d, "บันทึกตำแหน่งที่ค้างอีกครั้ง", async () => {
      txLock(d, true);
      let result = [];
      for (let x of retry) {
        try {
          await visualApi("hardware/" + x.id, "PATCH", x.patch);
          result.push("บันทึกตำแหน่งสำเร็จ: " + x.name);
        } catch (e) {
          result.push(x.name + " : " + e.message);
        }
      }
      txResult(d, result);
      await live();
    });
  await live();
  await showBorrowed();
}

function focusWarehouseSearch(b) {
  home(b);
  menuTop();
  $("globalSearch").focus({preventScroll:true});
}
function syncCartCount() {
  let el = $("cartCount");
  if (el) {
    el.textContent = String(
      [...transferCart.values()].reduce((n, x) => n + (Number(x.qty) || 0), 0),
    );
    el.style.background = transferCart.size ? "#ffe08a" : "";
    el.style.color = transferCart.size ? "#532800" : "";
  }
}
const cartSet = transferCart.set.bind(transferCart),
  cartDelete = transferCart.delete.bind(transferCart),
  cartClear = transferCart.clear.bind(transferCart);
transferCart.set = function (k, v) {
  let r = cartSet(k, v);
  saveCart();
  return r;
};
transferCart.delete = function (k) {
  let r = cartDelete(k);
  saveCart();
  return r;
};
transferCart.clear = function () {
  cartClear();
  saveCart();
};
syncCartCount();

function batchSetup() {
  if (!batchSelected.size) return alert("กรุณาเลือกรายการรับคืน");
  let d = transactionDialog("รับคืน " + batchSelected.size + " รายการ");
  let missing = false;
  for (let id of batchSelected) {
    let item = window.borrowedRows.find((x) => Number(x.id) === id),
      plan = batchPlans.get(id),
      old = returnHome(item);
    let row = document.createElement("div");
    row.style.cssText = "border-bottom:1px solid #ddd;padding:12px 0";
    let p = document.createElement("strong");
    p.textContent = (item?.name || "") + " · " + (item?.asset_tag || "");
    row.append(p);
    let status = document.createElement("p");
    status.textContent = plan
      ? "ที่เก็บใหม่: " + plan.label
      : old?.id
        ? (item.historyHome ? "คืนตามประวัติก่อนเบิก: " : "คืนที่เดิม: ") + (old.name || old.id)
        : "ไม่พบที่เก็บเดิม กรุณาเลือกที่เก็บ";
    if (!plan && !old?.id) {
      missing = true;
      status.style.color = "#a00";
    }
    row.append(status);
    txButton(row, "เปลี่ยนที่เก็บ", () => {
      if (!requireInventory()) return;
      d.close();
      batchStartPick([id]);
    });
    if (plan && old?.id)
      txButton(row, "ใช้ที่เดิม", () => {
        batchPlans.delete(id);
        d.close();
        batchSetup();
      });
    d.append(row);
  }
  let b = txButton(d, "ยืนยันรับคืน " + batchSelected.size + " รายการ", () =>
    batchExecute(d),
  );
  b.disabled = missing;
  txButton(d, "ยกเลิก", () => d.close());
}

styleActionButtons();
new MutationObserver(styleActionButtons).observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
});
restoreUncertain();
render();
home(document.querySelector('#nav button[onclick="home(this)"]'));
live().then(() => {
  if (new URLSearchParams(location.search).has("returnAsset")) {
    startExternalReturn(
      Number(new URLSearchParams(location.search).get("returnAsset")),
    );
    return;
  }
  if (restored.n && restored.c && room === restored.r && rack === restored.k)
    highlightSlot(restored.n, restored.c);
});
