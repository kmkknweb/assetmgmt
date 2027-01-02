// Room-local numbers are stable even when the schematic is redrawn.
const floorLayout = {
  S3: { columns: 4, count: 8, label: "ตู้" },
  S4: { columns: 3, count: 6, label: "ล็อก" },
  S5: { columns: 5, count: 10, label: "ล็อก" },
};
const floorNumber = (n) => String(n).padStart(2, "0");
const floorCode = (r, n) => (n ? r + "-" + floorNumber(n) : r);
function floorCells(p, item) {
  if (!floorLayout[p.r] || !p.n) return [];
  const match = String(item.notes || "").match(
    /\[VISUAL_FLOOR:(S[345]):([0-9,]+)\]/,
  );
  if (item.type !== "asset" || !match || match[1] !== p.r) return [p.n];
  const cells = match[2].split(",").map(Number);
  return cells[0] === p.n && connected(p.r, cells) ? cells : [p.n];
}
function connected(r, cells) {
  const { columns, count } = floorLayout[r];
  if (
    !cells.length ||
    cells.some((n) => !Number.isInteger(n) || n < 1 || n > count)
  )
    return false;
  const seen = new Set([cells[0]]);
  for (const n of seen)
    for (const m of cells) {
      const dx = Math.abs(((m - 1) % columns) - ((n - 1) % columns));
      const dy = Math.abs(
        Math.floor((m - 1) / columns) - Math.floor((n - 1) / columns),
      );
      if (dx + dy === 1 && !(r === "S3" && dy)) seen.add(m);
    }
  return seen.size === cells.length;
}
function placementNotes(notes, width, floor) {
  const base = String(notes || "")
    .replace(/\n?\[VISUAL_(?:STORAGE_WIDTH:[1-4]|FLOOR:S[345]:[0-9,]+)\]/g, "")
    .trimEnd();
  if (floor?.cells.length > 1)
    return (
      base + "\n[VISUAL_FLOOR:" + floor.room + ":" + floor.cells.join(",") + "]"
    );
  return base + (width ? "\n[VISUAL_STORAGE_WIDTH:" + width + "]" : "");
}
function destinationFloor() {
  const owner = pendingReturn?.picking ? pendingReturn : placementEdit;
  if (!owner || !floorLayout[room]) return null;
  if (owner.floor?.room !== room) owner.floor = { room, cells: [] };
  return owner.floor;
}
function floorNames(floor) {
  return floor?.cells.length
    ? floor.cells.map((n) => floorCode(floor.room, n)).join(", ")
    : room;
}
function floorDestination() {
  const floor = destinationFloor();
  if (floor?.cells.length) {
    const rows = floor.cells.map((n) =>
      placementLocation(room, "GENERAL", n, 0),
    );
    if (rows.some((x) => !x)) return null;
    return rows[0];
  }
  return placementLocation(room, "GENERAL", 0, 0);
}
let floorFilter = 0;
function renderFloor() {
  const cfg = floorLayout[room],
    dest = destinationFloor();
  const groups = data.filter((g) => g.r === room);
  const board = $("floorBoard"),
    list = $("items");
  board.replaceChildren();
  board.dataset.room = room;
  board.style.setProperty("--cols", cfg.columns);
  const active = dest ? dest.cells : [floorFilter];
  $("floorHint").textContent = dest
    ? "แตะเลือกตำแหน่งที่เก็บ • " + floorNames(dest)
    : "แตะ" + cfg.label + "เพื่อดูรายการ • ผังโดยประมาณ";
  $("floorAll").textContent = dest ? "ไม่ระบุ" + cfg.label : "ดูทั้งหมด";
  $("floorAll").onclick = () => {
    floorFilter = 0;
    if (dest) dest.cells = [];
    if (placementEdit) placementNotice();
    renderFloor();
  };
  $("useRoom").hidden = !pendingReturn?.picking;
  $("useRoom").textContent = "เลือกคืนที่ " + floorNames(dest);
  for (let n = 1; n <= cfg.count; n++) {
    const found = groups.filter((g) => g.floor.includes(n));
    const loans = found.reduce((sum, g) => sum + g.loan, 0);
    const button = document.createElement("button");
    button.dataset.slot = n;
    button.className = found.length ? "occupied" : "";
    button.setAttribute("aria-pressed", String(active.includes(n)));
    const number = document.createElement("b");
    number.textContent = floorNumber(n);
    button.append(number);
    const text = document.createElement("span");
    text.textContent = found.length
      ? found[0].name +
        (Number.isFinite(found[0].qty)
          ? " ×" + (found[0].qty - found[0].loan)
          : "") +
        (found.length > 1 ? " +" + (found.length - 1) : "")
      : inventoryReady
        ? "ไม่พบรายการ"
        : "ข้อมูลไม่ครบ";
    button.append(text);
    if (loans) {
      const badge = document.createElement("mark");
      badge.textContent = "จองคืน " + loans;
      button.append(badge);
    }
    button.onclick = () => {
      if (dest) {
        const multi =
          pendingReturn?.picking || placementEdit?.g.type === "asset";
        const next = dest.cells.includes(n)
          ? dest.cells.filter((x) => x !== n)
          : multi
            ? [...dest.cells, n]
            : [n];
        if (next.length && !connected(room, next))
          return alert(
            "เลือกตำแหน่งที่ติดกัน หรือกดไม่ระบุตำแหน่งเพื่อเริ่มใหม่",
          );
        if (
          next.includes(n) &&
          found.length &&
          !confirm(
            "ตำแหน่งนี้มีพัสดุหรือพื้นที่จองคืนอยู่ ตรวจสอบแล้วว่าเก็บร่วมกันได้หรือไม่",
          )
        )
          return;
        dest.cells = next.sort((a, b) => a - b);
        if (placementEdit) placementNotice();
      } else floorFilter = floorFilter === n ? 0 : n;
      renderFloor();
    };
    board.append(button);
  }
  const filtered =
    dest || !floorFilter
      ? groups
      : groups.filter((g) => g.floor.includes(floorFilter));
  $("title").textContent =
    dest || !floorFilter
      ? "พัสดุในห้อง " + room
      : cfg.label + " " + floorCode(room, floorFilter);
  list.innerHTML =
    filtered.map(itemButton).join("") ||
    (inventoryReady ? "ไม่พบรายการในระบบ" : "ข้อมูลยังไม่ครบ");
}
