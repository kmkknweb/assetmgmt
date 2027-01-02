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
  if (r === "S3") return new Set(cells).size === cells.length &&
    Math.max(...cells) - Math.min(...cells) + 1 === cells.length;
  const seen = new Set([cells[0]]);
  for (const n of seen)
    for (const m of cells) {
      const dx = Math.abs(((m - 1) % columns) - ((n - 1) % columns));
      const dy = Math.abs(
        Math.floor((m - 1) / columns) - Math.floor((n - 1) / columns),
      );
      if (dx + dy === 1) seen.add(m);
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
// kongmakkn3d: rear fence depth at x=0 and 29; pavilion store depth at both shutters.
// Vertical scale is enlarged on small screens. All trapezoids share the same edges.
const endDepths = {S4:[1.0971,4.9143],S5:[2.74,1.30]};
function positionBay(button,n,columns) {
  if(room==="S3"){
    button.style.gridColumn = n<=4 ? n : 4;
    button.style.gridRow = n<=4 ? 1 : n-3;
    return;
  }
  const [left,right]=endDepths[room];
  const depth=x=>(left+(right-left)*x/columns)/Math.max(left,right);
  const i=(n-1)%columns, row=n<=columns ? 2 : 1;
  const a=depth(i), b=depth(i+1);
  const height=Math.max(a,b)*row - Math.min(a,b)*(row-1);
  const y=(factor,d)=>100*(Math.max(a,b)*row-factor*d)/height+"%";
  const mid=100*(Math.max(a,b)*row-(row-.5)*(a+b)/2)/height;
  Object.assign(button.style,{
    left:100*i/columns+"%", width:100/columns+"%",
    bottom:50*Math.min(a,b)*(row-1)+"%",height:50*height+"%",
    clipPath:"polygon(0 "+y(row,a)+",100% "+y(row,b)+",100% "+y(row-1,b)+",0 "+y(row-1,a)+")"
  });
  button.style.setProperty("--mid",mid+"%");
  if(Math.min(a,b)<.4) button.classList.add("narrow");
}
function drawWalls(board) {
  if(room==="S3") return;
  const [a,b]=endDepths[room];
  const top=x=>100*(1-(a+(b-a)*x)/Math.max(a,b));
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 100 100");
  svg.setAttribute("preserveAspectRatio","none");
  svg.setAttribute("aria-hidden","true");
  const line=(x,y,u,v,color,width,dash="")=>{
    const path=document.createElementNS(svg.namespaceURI,"line");
    for(const [k,val] of Object.entries({x1:x,y1:y,x2:u,y2:v,stroke:color,"stroke-width":width,"stroke-dasharray":dash,"vector-effect":"non-scaling-stroke"}))path.setAttribute(k,val);
    svg.append(path);
  };
  const columns=floorLayout[room].columns;
  for(let i=1;i<columns;i++)line(i*100/columns,top(i/columns),i*100/columns,100,"#899799",1.5,"4 3");
  line(0,50+top(0)/2,100,50+top(1)/2,"#899799",1.5,"4 3");
  line(0,top(0),100,top(1),"#665c50",6);
  line(0,100,100,100,"#665c50",5);
  for(const x of [0,100]){
    const y=top(x/100);
    line(x,y,x,100,"#665c50",6);
    if(x===100||room==="S5"){
      line(x,y+3,x,97,"#9baeb7",7);
      line(x,y+3,x,97,"#46565f",7,"1 4");
    }
  }
  board.append(svg);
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
    const content = document.createElement("div");
    content.append(...button.childNodes);
    button.append(content);
    button.setAttribute("aria-label",floorCode(room,n)+" "+text.textContent+(loans?" จองคืน "+loans:""));
    positionBay(button,n,cfg.columns);
    board.append(button);
  }
  drawWalls(board);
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
