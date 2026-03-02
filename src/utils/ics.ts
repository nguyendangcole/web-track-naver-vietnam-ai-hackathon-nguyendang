// Tạo nội dung file .ics từ danh sách events
export type ICSItem = {
    uid?: string;         // optional, auto-gen nếu không có
    title: string;
    description?: string;
    location?: string;
    start: Date;          // local date
    end: Date;            // local date
  };
  
  function fmtICSDateUTC(d: Date) {
    // -> 20250913T070000Z
    return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  }
  
  export function buildICS(items: ICSItem[]) {
    const now = fmtICSDateUTC(new Date());
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ME Web//Hackathon//VI",
      "CALSCALE:GREGORIAN",
    ];
  
    for (const it of items) {
      const uid = it.uid || `${crypto.randomUUID()}@me-web`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${now}`,
        `DTSTART:${fmtICSDateUTC(it.start)}`,
        `DTEND:${fmtICSDateUTC(it.end)}`,
        `SUMMARY:${escapeICS(it.title)}`,
        it.description ? `DESCRIPTION:${escapeICS(it.description)}` : "",
        it.location ? `LOCATION:${escapeICS(it.location)}` : "",
        "END:VEVENT"
      );
    }
  
    lines.push("END:VCALENDAR");
    return lines.filter(Boolean).join("\r\n");
  }
  
  function escapeICS(s: string) {
    // escape theo RFC5545
    return s
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }
  
  export function downloadICS(filename: string, icsText: string) {
    const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  