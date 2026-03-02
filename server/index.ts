// server/index.ts
import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";

/**
 * Yêu cầu Node 18+ (có fetch sẵn). Nếu Node cũ hơn, cài:
 *   npm i cross-fetch
 * và:  import fetch from "cross-fetch"
 */

const app = express();
const PORT = Number(process.env.PORT || 8787);

app.use(cors());
app.use(express.json({ limit: "2mb" }));

/* ==========================
   ENV & Defaults
========================== */

const APP_URL = process.env.APP_URL || "http://localhost:5173";
const APP_NAME = process.env.APP_NAME || "Quao To Do";

const AI_PROVIDER = String(process.env.AI_PROVIDER || "openrouter").toLowerCase();

// OpenRouter
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";

// OpenAI
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// Nếu bạn muốn cố định 1 model OpenRouter, đặt AI_MODEL trong .env
const FIXED_OPENROUTER_MODEL = process.env.AI_MODEL || "";

/* ==========================
   OpenRouter: discover models
========================== */

type ORModel = { id: string };

let cachedModels: { when: number; ids: string[] } | null = null;

/** Tải danh sách model ID từ OpenRouter, cache 10 phút */
async function fetchOpenRouterModelIds(): Promise<string[]> {
  if (!OPENROUTER_API_KEY) return [];
  // dùng cache 10 phút
  const now = Date.now();
  if (cachedModels && now - cachedModels.when < 10 * 60_000) {
    return cachedModels.ids;
  }

  const r = await fetch("https://openrouter.ai/api/v1/models", {
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": APP_URL,
      "X-Title": APP_NAME,
    },
  });

  if (!r.ok) {
    console.warn("[openrouter] fetch models failed:", r.status);
    return [];
  }

  const data: any = await r.json().catch(() => ({}));
  const ids = (data?.data as ORModel[] | undefined)?.map((m) => m.id) ?? [];
  cachedModels = { when: now, ids };
  return ids;
}

/**
 * Tạo danh sách ứng viên model để gọi:
 * - Nếu đặt AI_MODEL cố định → ưu tiên model đó trước (nếu hợp lệ).
 * - Nếu không, tự chọn các model `:free` theo ưu tiên vendor ít nghẽn (Llama/Qwen/Mistral/Google).
 * - Nếu không có free, chọn vài model “nhẹ” để tránh 400 vì ID không tồn tại.
 */
async function pickOpenRouterCandidates(): Promise<string[]> {
  const ids = await fetchOpenRouterModelIds();

  // Nếu có FIXED_OPENROUTER_MODEL và model đó tồn tại → đặt đầu danh sách
  const cand: string[] = [];
  if (FIXED_OPENROUTER_MODEL && ids.includes(FIXED_OPENROUTER_MODEL)) {
    cand.push(FIXED_OPENROUTER_MODEL);
  }

  // lọc model free
  const free = ids.filter((id) => id.endsWith(":free"));

  // Ưu tiên vendor ít nghẽn hơn
  const buckets = [
    (s: string) => s.startsWith("meta-llama/"),
    (s: string) => s.startsWith("qwen/"),
    (s: string) => s.startsWith("mistralai/"),
    (s: string) => s.startsWith("google/"),
    (_s: string) => true, // các free khác
  ];

  for (const match of buckets) {
    for (const id of free) {
      if (match(id) && !cand.includes(id)) cand.push(id);
    }
  }

  // Không có free nào? chọn vài model “nhẹ”
  if (!cand.length) {
    const light = ids.filter(
      (id) =>
        id.includes("llama-3.2-") ||
        id.includes("llama-3.1-") ||
        id.includes("qwen2.5-") ||
        id.includes("mistral-") ||
        id.includes("gemini-2.0-flash")
    );
    if (light.length) cand.push(...light.slice(0, 6));
  }

  // Nếu vẫn trống, fallback cuối cùng (thường hợp lệ)
  if (!cand.length) {
    cand.push("google/gemini-2.0-flash-exp:free");
  }

  // Loại trùng (giữ thứ tự)
  return Array.from(new Set(cand));
}

/* ==========================
   OpenRouter calls
========================== */

async function callOpenRouterOnce(model: string, system: string, user: string) {
  if (!OPENROUTER_API_KEY) {
    return { ok: false, status: 401, text: "Missing OPENROUTER_API_KEY" };
  }

  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": APP_URL,
      "X-Title": APP_NAME,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system || "" },
        { role: "user", content: user || "" },
      ],
      temperature: 0.4,
    }),
  });

  const text = await r.text();
  return { ok: r.ok, status: r.status, text };
}




async function callOpenRouterWithFallback(system: string, user: string) {
  const candidates = await pickOpenRouterCandidates();
  let last = { status: 500, text: "Unknown error" as string };

  for (const model of candidates) {
    const r = await callOpenRouterOnce(model, system, user);
    if (r.ok) {
      try {
        const data: any = JSON.parse(r.text);
        const out = data?.choices?.[0]?.message?.content ?? "";
        return { ok: true as const, text: String(out || "") };
      } catch {
        return { ok: true as const, text: r.text };
      }
    }
    // 429 (rate limit) → thử model tiếp theo
    if (r.status === 429) {
      last = r;
      continue;
    }
    // 400/401/403/5xx → dừng và trả lỗi
    return { ok: false as const, status: r.status, text: r.text };
  }

  // thử hết mà vẫn 429/lỗi
  return { ok: false as const, status: last.status, text: last.text };
}

/* ==========================
   OpenAI calls (nếu bạn có billing)
========================== */

async function callOpenAI(system: string, user: string) {
  if (!OPENAI_API_KEY) {
    return { ok: false as const, status: 401, text: "Missing OPENAI_API_KEY" };
  }

  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: [
        { role: "system", content: system || "" },
        { role: "user", content: user || "" },
      ],
      temperature: 0.4,
    }),
  });

  const raw = await r.text();
  if (!r.ok) return { ok: false as const, status: r.status, text: `OpenAI ${r.status}: ${raw}` };

  try {
    const data: any = JSON.parse(raw);
    const out = data?.choices?.[0]?.message?.content ?? "";
    return { ok: true as const, text: String(out || "") };
  } catch {
    return { ok: true as const, text: raw };
  }
}

/* ==========================
   Routes
========================== */

app.get("/api/ai/health", async (_req, res) => {
  res.json({
    ok: true,
    provider: AI_PROVIDER,
    fixedModel: FIXED_OPENROUTER_MODEL || null,
    openaiModel: OPENAI_MODEL,
    time: new Date().toISOString(),
  });
});

/** Body: { system?: string, user: string } → { text: string } */
app.post("/api/ai-chat", async (req: Request, res: Response) => {
  try {
    const { system, user } = (req.body ?? {}) as { system?: string; user?: string };

    if (!user || typeof user !== "string") {
      return res.status(400).json({ error: "Missing 'user' text" });
    }

    if (AI_PROVIDER === "mock") {
      const mock =
        `🤖 (mock) Tóm tắt nhanh: "${user.slice(0, 80)}..."\n` +
        `Gợi ý tasks:\n- Đọc lại đề cương\n- Lập checklist 3 bước\n- Bắt đầu làm trong 25'\n` +
        JSON.stringify([
          { title: "Đọc đề cương", estimateMinutes: 20 },
          { title: "Tạo checklist", estimateMinutes: 10 },
          { title: "Bắt đầu làm", estimateMinutes: 25, urgent: true },
        ]);
      return res.json({ text: mock });
    }

    if (AI_PROVIDER === "openai") {
      const out = await callOpenAI(String(system || ""), String(user));
      if (!out.ok) return res.status(out.status || 500).json({ error: out.text });
      return res.json({ text: out.text });
    }

    // Mặc định: openrouter (có discover + fallback)
    const out = await callOpenRouterWithFallback(String(system || ""), String(user));
    if (!out.ok) {
      const status = out.status === 429 ? 429 : 500;
      return res.status(status).json({ error: `OPENROUTER ${out.status}: ${out.text}` });
    }
    return res.json({ text: out.text });
  } catch (e: any) {
    console.error("[/api/ai-chat] error:", e);
    return res.status(500).json({ error: e?.message || "Server error" });
  }
});

/* ==========================
   Start server
========================== */

app.listen(PORT, () => {
  console.log(`AI server listening on http://localhost:${PORT}`);
  console.log(
    `Provider: ${AI_PROVIDER} | Fixed OR model: ${FIXED_OPENROUTER_MODEL || "(auto-discover :free)"} | OpenAI model: ${OPENAI_MODEL}`
  );
});
