async function loadLocationPages(get) {
  const rows = [],
    ids = new Set();
  while (true) {
    const page = await get("locations?limit=500&offset=" + rows.length);
    if (!Array.isArray(page.rows) || page.status === "error" || page.error)
      throw Error("โหลดตำแหน่งไม่สำเร็จ");
    for (const row of page.rows) {
      if (!row.id || ids.has(row.id))
        throw Error("ข้อมูลตำแหน่งซ้ำ กรุณาโหลดใหม่");
      ids.add(row.id);
      rows.push(row);
    }
    if (
      page.total != null
        ? rows.length >= Number(page.total)
        : page.rows.length < 500
    )
      return { rows, total: rows.length };
    if (!page.rows.length) throw Error("ตำแหน่งไม่ครบ กรุณาโหลดใหม่");
  }
}
