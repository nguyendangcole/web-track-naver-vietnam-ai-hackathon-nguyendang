// netlify/functions/ai.ts
import type { Handler, HandlerEvent, HandlerResponse } from "@netlify/functions";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "meta-llama/llama-3.2-3b-instruct:free";

export const handler: Handler = async (
  event: HandlerEvent
): Promise<HandlerResponse> => {
  // Preflight CORS
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
      body: "", // body luôn là string
    };
  }

  try {
    const { system, user } = JSON.parse(event.body || "{}");

    if (!process.env.OPENROUTER_API_KEY) {
      return {
        statusCode: 500,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: "Missing OPENROUTER_API_KEY",
      };
    }

    const resp = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "HTTP-Referer": process.env.SITE_URL || "https://example.com",
        "X-Title": "Hackathon React Starter",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          ...(system ? [{ role: "system", content: system }] : []),
          { role: "user", content: user || "" },
        ],
        temperature: 0.2,
      }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      const msg =
        data?.error?.message || JSON.stringify(data)?.slice(0, 500) || "Error";
      return {
        statusCode: resp.status,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: `OpenRouter error: ${msg}`,
      };
    }

    const text = data?.choices?.[0]?.message?.content ?? "";
    return {
      statusCode: 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ text }),
    };
  } catch (e: any) {
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: typeof e?.message === "string" ? e.message : "Server error",
    };
  }
};
