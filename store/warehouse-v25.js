// Helpers shared by the room view, item dialog and transaction checks.
let inventoryReady = false;
function remaining(item) {
  const value = item.remaining ?? item.remaining_qty;
  const valid = (n) =>
    ["string", "number"].includes(typeof n) &&
    String(n).trim() &&
    Number.isSafeInteger(+n) &&
    +n >= 0;
  if (value != null) return valid(value) ? +value : NaN;
  if (
    valid(item.qty) &&
    valid(item.checkedout) &&
    +item.qty >= +item.checkedout
  )
    return item.qty - item.checkedout;
  return NaN;
}

function inventoryStatus(ready) {
  inventoryReady = ready;
  $("statusWarning").hidden = ready;
  globalFind($("globalSearch").value);
}

function requireInventory() {
  if (inventoryReady) return true;
  alert("ข้อมูลยังไม่ครบ กรุณาโหลดใหม่ก่อนเลือกพื้นที่");
  return false;
}

function globalFind(query) {
  const box = $("globalResults");
  box.replaceChildren();
  box.hidden = !query.trim();
  if (box.hidden) return;
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = data.filter((g) => {
    const text = [g.name, code(g), ...g.records.map((o) => o.asset_tag)]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  box.textContent = matches.length
    ? "พบ " + matches.length + " รายการ"
    : "ไม่พบรายการบนผัง ลองค้นด้วยชื่อสั้น ๆ หรือรหัส";
  for (const g of matches) {
    const row = document.createElement("div");
    row.className = "hit";
    const text = document.createElement("div");
    const detail = document.createElement("small");
    const count =
      g.type === "asset"
        ? g.records.filter(AssetAvailability.canCheckout).length
        : g.qty;
    detail.textContent =
      code(g) +
      " · " +
      (g.type === "asset" ? "พร้อมเบิก " : "คงเหลือ ") +
      (Number.isFinite(count) ? count : "ไม่ทราบ") +
      (g.loan ? " · ถูกเบิก " + g.loan : "") +
      (g.type === "accessory" ? " · หยิบใช้ได้ ไม่ต้องเบิก" : "");
    text.append(g.name, detail);
    row.append(text);
    txButton(row, "ดูตำแหน่ง", () => goFound(g.id));
    txButton(
      row,
      g.type !== "accessory" && count > 0 ? "เลือกเบิก" : "รายละเอียด",
      () => {
        room = g.r;
        rack = g.k;
        render();
        openItem(g.id);
      },
    ).className = "issue";
    box.append(row);
  }
}

function renderSlots() {
  const grid = $("rackCells");
  grid.replaceChildren();
  const editing = !!(placementEdit || pendingReturn?.picking);
  grid.hidden = editing || rack === "GENERAL";
  $("shelf").toggleAttribute("hidden", !grid.hidden);
  $("wideShelf").hidden = grid.hidden;
  if (grid.hidden) return;
  const groups = data.filter((g) => g.r === room && g.k === rack);
  for (let level = 4; level >= 1; level--) {
    const cells = [1, 2, 3, 4].map((c) =>
      groups.filter((g) => g.n === level && g.c <= c && c < g.c + g.w),
    );
    for (let i = 0; i < 4; ) {
      const found = cells[i],
        start = i + 1;
      i++;
      while (
        found.length &&
        i < 4 &&
        cells[i].length === found.length &&
        cells[i].every((g) => found.includes(g))
      )
        i++;
      const loan = found.reduce((n, g) => n + g.loan, 0);
      const total = found.reduce((n, g) => n + g.qty - g.loan, 0);
      const cell = txButton(grid, "", () => showSlot(level, start));
      cell.dataset.level = level;
      cell.dataset.start = start;
      cell.dataset.end = i;
      cell.style.gridColumn = start + " / " + (i + 1);
      cell.className = !found.length
        ? "empty"
        : loan && total === 0
          ? "reserved"
          : start % 2
            ? ""
            : "alt";
      cell.disabled = !found.length;
      const label = document.createElement("b");
      label.textContent =
        "" + start + level + (i > start ? "–" + i + level : "");
      cell.append(label);
      if (!found.length)
        cell.append(inventoryReady ? "ไม่พบรายการ" : "ข้อมูลไม่ครบ");
      const limit = loan ? 2 : 3;
      for (const g of found.slice(0, limit)) {
        const line = document.createElement("span"),
          name = document.createElement("i");
        name.textContent = g.name;
        line.append(
          name,
          Number.isFinite(g.qty) ? "×" + (g.qty - g.loan) : "ไม่ทราบ",
        );
        cell.append(line);
      }
      if (found.length > limit)
        cell.append("+ อีก " + (found.length - limit) + " รายการ");
      if (loan) {
        const mark = document.createElement("mark");
        mark.textContent = "จองคืน " + loan + " ชิ้น";
        cell.append(mark);
      }
    }
  }
}

function userPicker(dialog, select, users) {
  const search = document.createElement("input");
  search.className = "person-search";
  search.type = "search";
  search.placeholder = "ค้นหาชื่อผู้เบิก";
  select.before(search);
  const filter = () => {
    select.replaceChildren(new Option("เลือกผู้เบิก", ""));
    for (const u of users) {
      const name =
        [u.first_name, u.last_name].filter(Boolean).join(" ") ||
        u.name ||
        u.username;
      if (
        name &&
        name.toLowerCase().includes(search.value.trim().toLowerCase())
      )
        select.add(new Option(name + " (#" + u.id + ")", String(u.id)));
    }
    if (select.length === 1) select.options[0].text = "ไม่พบชื่อผู้เบิก";
  };
  search.oninput = filter;
  filter();
}

const uncertain = new Map();
function recordUncertain(key, item, user) {
  uncertain.set(key, {
    name: item.name,
    tag: item.tag,
    qty: item.qty,
    user,
    time: new Date().toLocaleString("th-TH"),
  });
  displayUncertain();
}
function restoreUncertain() {
  try {
    for (const [key, value] of JSON.parse(
      sessionStorage.getItem("pendingIssues25") || "[]",
    ))
      uncertain.set(key, value);
  } catch {}
  displayUncertain();
}
function displayUncertain() {
  try {
    sessionStorage.setItem("pendingIssues25", JSON.stringify([...uncertain]));
  } catch {}
  const box = $("uncertainList");
  box.hidden = !uncertain.size;
  box.textContent = "ยังไม่ทราบผลการเบิก โปรดตรวจประวัติก่อนทำรายการอีกครั้ง";
  for (const [key, x] of uncertain) {
    const row = document.createElement("p");
    row.textContent = [
      x.time,
      x.name,
      x.tag,
      "×" + x.qty,
      "ผู้เบิก #" + x.user,
    ].join(" ");
    txButton(row, "ตรวจประวัติแล้ว", () => {
      if (
        !confirm("ตรวจสอบประวัติการเบิกแล้วใช่ไหม? การปลดล็อกจะไม่ส่งรายการซ้ำ")
      )
        return;
      uncertain.delete(key);
      displayUncertain();
    });
    box.append(row);
  }
}

function saveCart() {
  syncCartCount();
  try {
    sessionStorage.setItem(
      "visualDraftV23",
      JSON.stringify([...transferCart.values()]),
    );
  } catch {}
}

function cartView() {
  syncCartCount();
  panel("ตะกร้าเบิก", '<div id="cartLines"></div>');
  const list = $("cartLines");
  if (!transferCart.size) {
    list.textContent = "ตะกร้ายังว่าง ค้นหาของหรือเลือกจากชั้นวาง";
    txButton(list, "ค้นหาพัสดุ", () =>
      focusWarehouseSearch(document.querySelector("#nav button")),
    );
    return;
  }
  for (const [key, item] of transferCart) {
    const row = document.createElement("div");
    row.className = "hit";
    const label = document.createElement("div");
    label.textContent = [item.name, item.tag].filter(Boolean).join(" · ");
    row.append(label);
    if (item.type === "consumable") {
      const change = (delta) => {
        const source = rawItems.find(
          (o) => o.type === item.type && Number(o.id) === Number(item.id),
        );
        const qty = item.qty + delta;
        if (qty < 1) return;
        if (delta > 0 && !(qty <= remaining(source || {})))
          return alert("จำนวนเกินยอดที่ตรวจสอบได้");
        transferCart.set(key, { ...item, qty });
        cartView();
      };
      txButton(row, "−", () => change(-1)).disabled = item.qty <= 1;
      row.append(String(item.qty));
      txButton(row, "+", () => change(1));
    }
    txButton(row, "ลบ", () => {
      transferCart.delete(key);
      cartView();
    });
    list.append(row);
  }
  list.insertAdjacentHTML(
    "beforeend",
    '<button onclick="sendCheckout()">ดำเนินการเบิก ' +
      $("cartCount").textContent +
      " ชิ้น</button>",
  );
}
