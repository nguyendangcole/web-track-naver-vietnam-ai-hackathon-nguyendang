// src/components/SettingsSlideOver.tsx
import { motion, AnimatePresence } from "framer-motion";
import { useEffect } from "react";
import { useUserSettings } from "../hooks/useUserSettings";
import { sendTestEmail } from "../lib/sendEmail";

// ===== Accent palette (theo #dd8f61) =====
const ACCENT = "#dd8f61";        // màu chủ đạo
const ACCENT_BG = "#fff4ee";     // nền panel dịu (không trắng)
const ACCENT_BORDER = "black";
const ACCENT_FAINT = "#dd8f6122"; // badge/nhãn nhạt

const ACCENT_DARK = "#b76a3e";    // đậm cho header/nút
const TEXT_DARK = "#3a1f12";

type Props = { open: boolean; onClose: () => void };

export default function SettingsSlideOver({ open, onClose }: Props) {
  const { settings, save, loading, saving } = useUserSettings();

  // --- 1) Apply theme class to <html> whenever settings.theme changes ---
  useEffect(() => {
    const html = document.documentElement;
    // fallback mặc định
    const theme = (settings?.theme as "light" | "night") || "light";
    html.classList.remove("theme-light", "theme-night");
    html.classList.add(theme === "night" ? "theme-night" : "theme-light");
  }, [settings?.theme]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    await save(settings);
    onClose();
  }

  async function onSendTest() {
    try {
      await sendTestEmail(settings.email, {
        subject: "QUAO — Test notification",
        message:
          "Chào bạn, đây là email thử nghiệm thông báo từ QUAO, hy vọng nó không làm bạn cảm thấy phiền",
      });
      alert("Đã gửi email thử.");
    } catch (e: any) {
      alert("Gửi thất bại: " + (e?.message ?? "unknown"));
    }
  }

  // Switch UI nhỏ gọn
  function ThemeToggle() {
    const theme = (settings.theme as "light" | "night") || "light";
    const isNight = theme === "night";
    return (
      <div
        className="flex items-center justify-between rounded-lg px-3 py-3"
        style={{
          background: "rgba(255,255,255,0.8)",
          border: `1px solid ${ACCENT_BORDER}`,
        }}
      >
        <div>
          <div className="text-sm font-medium" style={{ color: TEXT_DARK }}>
            Giao diện: {isNight ? "Night mode" : "Light mode"}
          </div>
          <div className="text-xs text-gray-600">
            Đổi nền tổng thể (mình sẽ dùng ảnh nền bạn cung cấp sau).
          </div>
        </div>
        <button
          type="button"
          onClick={() => save({ theme: isNight ? "light" : "night" })}
          className="w-16 h-7 rounded-full relative transition"
          style={{
            background: isNight ? "#111827" : ACCENT_DARK,
            boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.06)",
          }}
          aria-pressed={isNight}
          aria-label="Toggle theme"
          title="Bật/tắt Night mode"
        >
          <span
            className="absolute top-0.5 h-6 w-6 rounded-full bg-white transition"
            style={{
              left: isNight ? "calc(100% - 1.75rem)" : "0.25rem",
            }}
          />
        </button>
      </div>
    );
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-[9997] bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Panel phải */}
          <motion.aside
            className="fixed right-0 top-0 z-[9998] h-full w-full max-w-md shadow-2xl border-l flex flex-col"
            style={{ background: ACCENT_BG, borderLeftColor: ACCENT_BORDER }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.22 }}
          >
            <header
              className="px-5 py-4 flex items-center justify-between"
              style={{
                background: ACCENT_DARK,
                color: "white",
                borderBottom: `1px solid ${ACCENT_BORDER}`,
              }}
            >
              <h2 className="text-lg font-semibold">Settings</h2>
              <button
                onClick={onClose}
                className="text-sm px-3 py-1.5 rounded border border-black hover:bg-white/10"
              >
                Đóng
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              {loading ? (
                <div className="text-sm text-gray-600">Đang tải…</div>
              ) : (
                <form onSubmit={onSave} className="space-y-5">
                  {/* THEME */}
                  <ThemeToggle />

                  {/* Email */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium" style={{ color: TEXT_DARK }}>
                      Email nhận thông báo
                    </label>
                    <input
                      className="w-full rounded-md border px-3 py-2"
                      style={{ background: "white", borderColor: ACCENT_BORDER }}
                      value={settings.email}
                      onChange={(e) => save({ email: e.target.value })}
                    />
                    <p className="text-xs text-gray-600">
                      Mặc định lấy từ Google khi bạn đăng nhập.
                    </p>
                  </div>

                  {/* Toggle notify */}
                  <div
                    className="flex items-center justify-between rounded-lg px-3 py-3"
                    style={{
                      background: "rgba(255,255,255,0.8)",
                      border: `1px solid ${ACCENT_BORDER}`,
                    }}
                  >
                    <div>
                      <div className="text-sm font-medium" style={{ color: TEXT_DARK }}>
                        Bật thông báo qua email
                      </div>
                      <div className="text-xs text-gray-600">
                        Nếu bật, hệ thống có thể gửi mail khi có sự kiện.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => save({ notifyEmail: !settings.notifyEmail })}
                      className="w-12 h-6 rounded-full relative transition"
                      style={{
                        background: settings.notifyEmail ? ACCENT_DARK : "#d1d5db",
                        boxShadow: settings.notifyEmail
                          ? "inset 0 0 0 1px rgba(0,0,0,0.05)"
                          : "none",
                      }}
                      aria-pressed={settings.notifyEmail}
                      aria-label="Toggle email notifications"
                    >
                      <span
                        className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition"
                        style={{
                          left: settings.notifyEmail ? "calc(100% - 1.375rem)" : "0.125rem",
                        }}
                      />
                    </button>
                  </div>

                  {/* Frequency */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium" style={{ color: TEXT_DARK }}>
                      Tần suất
                    </label>
                    <select
                      className="w-full rounded-md border-black px-3 py-2"
                      style={{ background: "white", borderColor: ACCENT_BORDER }}
                      value={settings.frequency}
                      onChange={(e) => save({ frequency: e.target.value as any })}
                    >
                      <option value="immediate">ngay lập tức</option>
                      <option value="daily">hằng ngày</option>
                    </select>
                    <p className="text-xs text-gray-600">
                      Bạn có thể gom thông báo hằng ngày về sau.
                    </p>
                  </div>

                  {/* CTA */}
                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl px-4 py-2 text-white disabled:opacity-60 transition"
                      style={{ background: ACCENT_DARK, border: `1px solid ${ACCENT_BORDER}` }}
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={onSendTest}
                      className="rounded-xl px-4 py-2 transition"
                      style={{ background: ACCENT, color: "white", border: `1px solid ${ACCENT_BORDER}` }}
                    >
                      Gửi email thử
                    </button>
                  </div>

                  {/* Note */}
                  <div
                    className="rounded-lg px-3 py-2 text-xs"
                    style={{
                      background: ACCENT_FAINT,
                      color: TEXT_DARK,
                      border: `1px solid ${ACCENT_BORDER}`,
                    }}
                  >
                    Tip: Bạn có thể tắt email và chỉ nhận thông báo trong app sau.
                  </div>
                </form>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
