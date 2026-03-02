export type ProposedTask = {
    title: string;
    note?: string;
    estimateMinutes?: number;
    deadline?: string;
    urgent?: boolean;
  };
  
  /** Chuẩn hoá chuỗi “giống JSON” → JSON thật:
   * - trích mảng [...] hoặc object { tasks: [...] }
   * - thêm quote cho key chưa có quote
   * - đổi ' thành "
   */
  function normalizeToJsonArray(text: string): string | null {
    // 1) Ưu tiên object { "tasks": [...] }
    let m = text.match(/\{\s*["']?tasks["']?\s*:\s*\[[\s\S]*?\]\s*\}/);
    if (m) {
      let objStr = m[0];
      // chuẩn hoá quote và key
      objStr = objStr.replace(/'/g, '"')
                     .replace(/([{,]\s*)([a-zA-Z_]\w*)\s*:/g, '$1"$2":');
      try {
        const obj = JSON.parse(objStr);
        if (obj && Array.isArray(obj.tasks)) return JSON.stringify(obj.tasks);
      } catch {}
    }
  
    // 2) fallback: tìm mảng [...]:
    m = text.match(/\[[\s\S]*\]/);
    if (!m) return null;
    let arrStr = m[0];
  
    // Chuẩn hoá: ' → " và thêm quote cho key chưa có quote
    arrStr = arrStr.replace(/'/g, '"')
                   .replace(/([{,]\s*)([a-zA-Z_]\w*)\s*:/g, '$1"$2":');
  
    // Loại dấu phẩy thừa trước ] nếu có
    arrStr = arrStr.replace(/,\s*]/g, ']');
    return arrStr;
  }
  
  /** Parse JSON (hoặc “gần JSON”) thành danh sách task */
  export function robustParseTasks(text: string): ProposedTask[] {
    const norm = normalizeToJsonArray(text);
    if (!norm) return [];
    try {
      const arr = JSON.parse(norm);
      if (!Array.isArray(arr)) return [];
      return arr
        .map((x) => ({
          title: String(x?.title ?? "").trim(),
          note: x?.note ? String(x.note) : undefined,
          estimateMinutes:
            typeof x?.estimateMinutes === "number"
              ? x.estimateMinutes
              : undefined,
          deadline: x?.deadline ? String(x.deadline) : undefined,
          urgent: !!x?.urgent,
        }))
        .filter((t) => t.title);
    } catch {
      return [];
    }
  }
  
  /** Heuristic: bóc từ văn bản thường (dự phòng cuối) */
  export function heuristicParseTasksFromPlainText(text: string): ProposedTask[] {
    // Rất đơn giản: tách dòng có dạng "1. **Tiêu đề**: mô tả"
    const lines = text.split(/\r?\n/);
    const out: ProposedTask[] = [];
    for (const ln of lines) {
      const m = ln.match(/^\s*\d+[).\-]\s*(?:\*\*)?(.+?)(?:\*\*)?(?:[:\-–]\s*(.+))?$/);
      if (m) {
        out.push({ title: m[1].trim(), note: m[2]?.trim() });
      }
    }
    return out;
  }
  