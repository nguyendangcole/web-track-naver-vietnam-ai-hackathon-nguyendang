const API = "/api/ai"; // đã map trong netlify.toml

export async function aiChat(user: string, system?: string) {
    const r = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ system, user }),
    });
    if (!r.ok) {
      const msg = await r.text();
      throw new Error(`HTTP ${r.status} - ${msg.slice(0, 200)}`);
    }
    const data = await r.json();
    return String(data?.text ?? "");
  }