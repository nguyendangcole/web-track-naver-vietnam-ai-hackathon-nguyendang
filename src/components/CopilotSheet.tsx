import { useMemo, useState, useEffect } from "react";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { aiChat } from "@/lib/ai";
// Parser chịu lỗi & heuristic
import {
  robustParseTasks,
  heuristicParseTasksFromPlainText,
} from "@/utils/tasksParse";

// ✅ pdf.js (Vite)
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker?url";
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

type ProposedTask = {
  title: string;
  note?: string;
  estimateMinutes?: number;
  deadline?: string; // ISO hoặc rỗng
  urgent?: boolean;
};

type ChatMsg = { role: "user" | "assistant"; content: string };

/** Chuyển ISO -> value cho <input type="datetime-local" /> (local time, yyyy-MM-ddTHH:mm) */
function toLocalInputValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(+d)) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const MM = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  return `${yyyy}-${MM}-${dd}T${hh}:${mm}`;
}

/** Chuyển value local (yyyy-MM-ddTHH:mm) -> ISO string */
function fromLocalInputValue(localVal: string): string {
  if (!localVal) return "";
  const d = new Date(localVal); // coi như local timezone
  if (isNaN(+d)) return "";
  return d.toISOString();
}

export default function CopilotSheet() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content:
        "Chào bạn! Dán đề cương/ghi chú hoặc tải PDF ở dưới. Mình sẽ tóm tắt & gợi ý các task cụ thể (kèm ước tính thời gian).",
    },
  ]);
  const [input, setInput] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [loading, setLoading] = useState(false);

  // ==== PDF state ====
  const [pdfName, setPdfName] = useState<string>("");
  const [pdfPages, setPdfPages] = useState<number>(0);
  const [pdfText, setPdfText] = useState<string>("");
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string>("");

  const lastAssistant = useMemo(
    () => [...messages].reverse().find((m) => m.role === "assistant"),
    [messages]
  );

  // Parse từ AI (robust → heuristic)
  const aiTasks = useMemo(() => {
    const txt = lastAssistant?.content || "";
    const t1 = robustParseTasks(txt);
    return t1.length ? t1 : heuristicParseTasksFromPlainText(txt);
  }, [lastAssistant]);

  // 🆕 State cho danh sách task có thể chỉnh sửa (deadline)
  const [editableTasks, setEditableTasks] = useState<
    Array<ProposedTask & { _localDeadline: string }>
  >([]);

  // Đồng bộ editableTasks mỗi khi aiTasks đổi
  useEffect(() => {
    const mapped = aiTasks.map((t) => ({
      ...t,
      _localDeadline: toLocalInputValue(t.deadline),
    }));
    setEditableTasks(mapped);
  }, [aiTasks]);

  // ======= PDF helpers =======
  async function extractPdfTextFromFile(file: File) {
    const ab = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: ab }).promise;
    setPdfPages(doc.numPages);

    const MAX_PAGES = Math.min(10, doc.numPages);
    const chunks: string[] = [];
    for (let i = 1; i <= MAX_PAGES; i++) {
      const page = await doc.getPage(i);
      const txt = await page.getTextContent();
      const s = (txt.items as any[]).map((it: any) => it.str).join(" ");
      chunks.push(s);
    }
    const full = chunks.join("\n\n").replace(/\s+/g, " ").slice(0, 12000);
    setPdfText(full);
  }

  async function onPickPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
      setPdfPreviewUrl("");
    }
    setPdfName(f.name);
    setPdfPages(0);
    setPdfText("");
    const url = URL.createObjectURL(f);
    setPdfPreviewUrl(url);
    try {
      await extractPdfTextFromFile(f);
    } catch {
      /* noop */
    }
  }

  // ======= Gọi AI qua Netlify Function (dùng aiChat helper) =======
  async function callAI(userText: string) {
    const system =
      "Bạn là trợ lý lập kế hoạch học tập/việc vặt cho Gen Z. Trả lời ngắn gọn, thân thiện tiếng Việt. Cuối câu trả lời, in JSON array 'tasks' theo: [{title, note?, estimateMinutes?, deadline?, urgent?}]. Không thêm text sau JSON.";

    const condensedPdf = pdfText
      ? `\n\n---\nTrích PDF (rút gọn): ${pdfText.slice(0, 8000)}\n---`
      : "";

    const user =
      `Nguồn tham chiếu (URL có thể rỗng): ${sourceUrl || "(none)"}\n` +
      `Yêu cầu/ghi chú:\n${userText}\n` +
      `${condensedPdf}\n\n` +
      `Hãy: (1) tóm tắt nhanh 1–2 câu; (2) gợi ý 3–6 task rõ ràng; (3) ước tính thời gian; (4) nếu có hạn, đề xuất deadline hợp lý (ISO).`;

    // Gọi helper (POST /api/ai → Netlify Function ai.ts)
    return await aiChat(user, system);
  }

  // ======= Gửi tin nhắn tới AI =======
  async function onSend() {
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const out = await callAI(text);
      setMessages((m) => [...m, { role: "assistant", content: out }]);
    } catch (err: any) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: `Xin lỗi, server AI không trả lời.\n${err?.message || ""}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // ======= Parse từ văn bản đang gõ (không cần AI) =======
  function createFromInput() {
    const txt = input.trim();
    if (!txt) return;
    const t1 = robustParseTasks(txt);
    const arr = t1.length ? t1 : heuristicParseTasksFromPlainText(txt);
    if (!arr.length) {
      alert("Không nhận dạng được task trong văn bản.");
      return;
    }
    setMessages((m) => [
      ...m,
      {
        role: "assistant",
        content:
          "Tasks gợi ý từ văn bản bạn nhập:\n" + JSON.stringify(arr, null, 2),
      },
    ]);
    setInput("");
  }

  // ======= Gửi task vào app (event bus) với deadline đã chỉnh =======
  function addOneByIndex(i: number) {
    const t = editableTasks[i];
    if (!t?.title) return;
    const finalDeadlineISO =
      fromLocalInputValue(t._localDeadline) || t.deadline || "";
    window.dispatchEvent(
      new CustomEvent("quao:createTask", {
        detail: {
          title: t.title,
          note: t.note ?? "",
          estimateMinutes:
            typeof t.estimateMinutes === "number" ? t.estimateMinutes : null,
          deadline: finalDeadlineISO,
          urgent: !!t.urgent,
        },
      })
    );
  }

  function addAll() {
    editableTasks.forEach((_, i) => addOneByIndex(i));
  }

  // Áp dụng editor (ghi _localDeadline -> deadline ISO trong mảng state)
  function applyOne(i: number) {
    setEditableTasks((list) => {
      const copy = [...list];
      const cur = copy[i];
      if (!cur) return list;
      const iso = fromLocalInputValue(cur._localDeadline);
      copy[i] = { ...cur, deadline: iso };
      return copy;
    });
  }

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pdfPreviewUrl]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" id="menu-copilot" className=" bg-[#81c3ff]">
         Tạo todo list bằng copilot
        </Button>
      </SheetTrigger>

      <SheetContent side="bottom" className="max-h-[85vh] border-black text-black">
        <SheetHeader>
          <SheetTitle>Study Copilot</SheetTitle>
          <SheetDescription>
            Chat với AI, đọc PDF & tạo task tự động. Có thể chỉnh hạn cho từng
            task trước khi thêm vào To-Do.
          </SheetDescription>
        </SheetHeader>

        {/* Container cuộn */}
        <div className="mt-3 grid gap-3 md:grid-cols-3 max-h-[60vh] overflow-y-auto pr-1">
          {/* Cột chat + nhập liệu */}
          <div className="md:col-span-2">
            {/* URL (tuỳ chọn) */}
            <div className="flex items-center gap-2">
              <Label htmlFor="src" className="whitespace-nowrap text-sm">
                Nguồn (URL)
              </Label>
              <Input
                id="src"
                placeholder="https://... (tuỳ chọn)"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
            </div>

            {/* Upload PDF */}
            <div className="mt-2 flex items-center gap-2">
              <Label htmlFor="pdf" className="whitespace-nowrap text-sm">
                PDF
              </Label>
              <Input
                id="pdf"
                type="file"
                accept="application/pdf"
                onChange={onPickPdf}
              />
              {pdfName && (
                <span className="text-xs text-gray-600">
                  {pdfName} {pdfPages ? `— ${pdfPages} trang` : ""}
                </span>
              )}
            </div>

            {/* Preview PDF nhỏ */}
            {pdfPreviewUrl && (
              <div className="mt-2 rounded-lg border overflow-hidden">
                <iframe
                  src={pdfPreviewUrl}
                  className="w-full h-40"
                  title="PDF preview"
                />
              </div>
            )}

            {/* Chat window */}
            <div className="mt-3 h-[38vh] overflow-auto rounded-xl border bg-white p-3 space-y-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={m.role === "user" ? "text-right" : "text-left"}
                >
                  <div
                    className={`inline-block rounded-2xl px-3 py-2 text-sm ${
                      m.role === "user"
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-xs text-[#cafc05]">AI đang soạn…</div>
              )}
            </div>

            {/* Input */}
            <div className="mt-3 text-black border-black flex items-start gap-2">
              <Textarea
                placeholder="Dán đề cương/ghi chú, hoặc hỏi: 'Tạo cho tôi to do list học môn (toán)'"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={3}
              />
              <div className="flex flex-col gap-2">
                <Button onClick={onSend} disabled={loading || !input.trim()}>
                  Gửi
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={createFromInput}
                  disabled={!input.trim()}
                >
                  Tạo task từ văn bản
                </Button>
              </div>
            </div>
          </div>

          {/* Cột task đề xuất (có editor deadline) */}
          <div className="md:col-span-1">
            <div className="rounded-xl border-black bg-white p-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold">Tasks đề xuất</div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={addAll}
                  disabled={!editableTasks.length}
                >
                  Add all
                </Button>
              </div>

              {!editableTasks.length ? (
                <p className="mt-2 text-sm text-gray-500">
                  Chưa có đề xuất. Gửi 1 tin nhắn để AI gợi ý — hoặc dùng nút
                  “Tạo task từ văn bản”.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {editableTasks.map((t, idx) => (
                    <li key={idx} className="rounded-lg border p-3">
                      <div className="text-sm font-medium">{t.title}</div>
                      {t.note && (
                        <div className="text-xs text-gray-600 mt-1">
                          {t.note}
                        </div>
                      )}

                      <div className="mt-2 grid gap-2">
                        {/* Editor deadline */}
                        <div className="flex items-center gap-2">
                          <Label
                            htmlFor={`deadline-${idx}`}
                            className="text-xs text-gray-600"
                          >
                            Deadline
                          </Label>
                          <Input
                            id={`deadline-${idx}`}
                            type="datetime-local"
                            value={t._localDeadline}
                            onChange={(e) =>
                              setEditableTasks((list) => {
                                const copy = [...list];
                                copy[idx] = {
                                  ...copy[idx],
                                  _localDeadline: e.target.value,
                                };
                                return copy;
                              })
                            }
                            className="h-9"
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => applyOne(idx)}
                            title="Áp dụng (chuyển thành ISO lưu trong bản nháp)"
                          >
                            Áp dụng
                          </Button>
                        </div>

                        {/* Info phụ */}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                          {typeof t.estimateMinutes === "number" && (
                            <span>⏱ {t.estimateMinutes}’</span>
                          )}
                          {(t.deadline || t._localDeadline) && (
                            <span>
                              🗓{" "}
                              {t._localDeadline ||
                                toLocalInputValue(t.deadline) ||
                                ""}
                            </span>
                          )}
                          {t.urgent && (
                            <span className="text-rose-600 font-medium">
                              🔥 urgent
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="mt-1 flex gap-2">
  <Button
    size="sm"
    onClick={() => addOneByIndex(idx)}
    className="
      transition-all
      hover:-translate-y-0.5 hover:shadow-md
      focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2
    "
  >
    Add
  </Button>
</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline">Đóng</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
