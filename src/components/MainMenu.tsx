// src/MainMenu.tsx
import { useState, useMemo } from "react";
import { Menu } from "@headlessui/react";
import { motion, AnimatePresence } from "framer-motion";
import AnalyticsSheet from "./AnalyticsSheet";
import TimerSetupModal from "../timerbox/TimerSetupModal";
import FloatingTimer from "../timerbox/FloatingTimer";
import { useAlert } from "../MinimalConfirm";
import SettingsSlideOver from "./SettingsSlideOver";

import { aiChat } from "../lib/ai";
import CopilotSheet from "./CopilotSheet";

/* =============================
 * 1) TYPES & HELPERS (local)
 * ============================= */
type Task = {
  id: string;
  title: string;
  deadline?: string; // "YYYY-MM-DDTHH:mm" hoặc ISO
  note?: string;
};

export type ICSItem = {
  uid?: string;
  title: string;
  description?: string;
  location?: string;
  start: Date; // local
  end: Date;   // local
};

async function handleAskAI(topic: string, note: string) {
  const system = "Bạn là trợ lý ngắn gọn, tiếng Việt.";
  const user = `Give a 3-step kickstart for: ${topic}. Context: ${note}.`;
  const text = await aiChat(user, system);
  console.log(text);
}

function fmtICSDateUTC(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}
function escapeICS(s: string) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}
function buildICS(items: ICSItem[]) {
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
function downloadICS(filename: string, icsText: string) {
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
function mapTasksToICS(tasks: Task[], defaultDurationMinutes = 60): ICSItem[] {
  return (tasks || [])
    .filter((t) => !!t?.deadline)
    .map((t) => {
      const start = new Date(t.deadline as string);
      const end = new Date(start.getTime() + defaultDurationMinutes * 60 * 1000);
      return {
        uid: `${t.id || crypto.randomUUID()}@me-web`,
        title: t.title || "(No title)",
        description: t.note || "",
        start,
        end,
        location: "",
      } as ICSItem;
    });
}




/* =============================
 * 2) COMPONENT
 * ============================= */
export default function MainMenu({
  tasks,
  onOpenTeam, // mở SidebarRight
}: {
  tasks: any[];
  onOpenTeam?: () => void;
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  // Timer states
  const [openTimerSetup, setOpenTimerSetup] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(60);

  // Slide-over Settings
  const [openSettings, setOpenSettings] = useState(false);

  const alert = useAlert();
  const icsEvents = useMemo(() => mapTasksToICS(tasks as Task[], 60), [tasks]);

  const handleTimerFinish = async () => {
    try {
      await alert({
        title: "Hết giờ",
        description: "You did great job- đỉnh nóc kịch trần bay phấp phới",
        confirmText: "OK",
        showCancel: false,
        variant: "default",
      });
    } finally {
      setShowTimer(false);
    }
  };

  const handleExportICS = async () => {
    if (!icsEvents.length) {
      await alert({
        title: "Không có sự kiện",
        description: "Chưa có task nào có deadline để xuất .ics",
        confirmText: "OK",
        showCancel: false,
      });
      return;
    }
    const ics = buildICS(icsEvents);
    downloadICS("my-schedule.ics", ics);
    window.open(
      "https://calendar.google.com/calendar/u/0/r/settings/import",
      "_blank",
      "noopener,noreferrer"
    );
    await alert({
      title: "Đã xuất lịch (.ics)",
      description:
        "File my-schedule.ics đã được tải về. Mở tab Google Calendar vừa bật → Settings → Import để thêm vào lịch.",
      confirmText: "OK",
      showCancel: false,
    });
  };

  // 👉 Về trang chủ
  const goHome = () => {
    if (typeof window !== "undefined") {
      window.location.href = "/"; // hoạt động với mọi setup (có/không có router)
    }
  };

  return (
    <>
      {/* Nút hamburger — màu phẳng brat */}
      <Menu as="div" className="fixed top-3 left-4 z-[70]">
        <Menu.Button
          id="menu-button" // để tour bám
          as={motion.button}
          onClick={() => setOpenMenu((v) => !v)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] } }}
          className="
            inline-flex h-10 w-10 items-center justify-center rounded-md
            bg-[#8ace00] text-black shadow-[0_3px_0_rgba(0,0,0,0.25)]
            hover:bg-[#8ace00]
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ace00] focus-visible:ring-offset-2
          "
          title="Menu"
          aria-haspopup="true"
          aria-expanded={openMenu}
        >
          <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            animate={{ rotate: openMenu ? 90 : 0 }}
            transition={{ type: "spring", stiffness: 350, damping: 22 }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </motion.svg>
        </Menu.Button>

        {/* Dropdown */}
        <AnimatePresence>
          {openMenu && (
            <Menu.Items
              id="menu-panel"
              static
              as={motion.div}
              key="menu"
              initial={{ opacity: 0, scale: 0.95, y: -2 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] } }}
              exit={{ opacity: 0, scale: 0.95, y: -2, transition: { duration: 0.12, ease: "easeInOut" } }}
              onMouseLeave={() => setOpenMenu(false)}
              className="
                mt-2 w-72 origin-top-left rounded-xl border-2 border-black
                bg-[#fcffb5] shadow-xl focus:outline-none
              "
            >
              {/* gạch accent trên/dưới */}
              <div className="mx-2 mt-2 mb-1 h-1.5 rounded-full bg-black" />

              {/* === Điều hướng === */}
              <div className="px-3 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#577a00]">
                Điều hướng
              </div>
              <Menu.Item>
                {({ active }) => (
                  <button
                    id="menu-home"
                    onClick={() => {
                      goHome();
                      setOpenMenu(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition
                      ${active ? "bg-[#e5ed23] text-black" : "text-gray-900 hover:bg-[#e5ed23]"}
                    `}
                  >
                    Về trang chủ
                  </button>
                )}
              </Menu.Item>

              {/* === Team & Projects === */}
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#577a00]">
                Team
              </div>
              <Menu.Item>
                {({ active }) => (
                  <button
                    id="menu-team-share"
                    onClick={() => {
                      onOpenTeam?.();
                      setOpenMenu(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition
                      ${active ? "bg-[#e5ed23] text-black" : "text-gray-900 hover:bg-[#e5ed23]"}
                    `}
                  >
                    Team up (share to do list)
                  </button>
                )}
              </Menu.Item>

              {/* === Chức năng === */}
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#577a00]">
                Chức năng
              </div>

              <Menu.Item>
                {({ active }) => (
                  <button
                    id="menu-analytics"
                    onClick={() => {
                      setShowAnalytics(true);
                      setOpenMenu(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition
                      ${active ? "bg-[#e5ed23] text-black" : "text-gray-900 hover:bg-[#e5ed23]"}
                    `}
                  >
                    Xem phân tích dữ liệu
                  </button>
                )}
              </Menu.Item>

              <Menu.Item>
                {({ active }) => (
                  <button
                    id="menu-timer"
                    onClick={() => {
                      setOpenTimerSetup(true);
                      setOpenMenu(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition
                      ${active ? "bg-[#e5ed23] text-black" : "text-gray-900 hover:bg-[#e5ed23]"}
                    `}
                  >
                    Bật đếm giờ
                  </button>
                )}
              </Menu.Item>

              {/* === Lịch & Đồng bộ === */}
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#577a00]">
                Lịch & Đồng bộ
              </div>
              <Menu.Item>
                {({ active }) => (
                  <button
                    id="menu-export-ics"
                    onClick={() => {
                      handleExportICS();
                      setOpenMenu(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition
                      ${active ? "bg-[#e5ed23] text-black" : "text-gray-900 hover:bg-[#e5ed23]"}
                    `}
                  >
                    Xuất lịch (.ics) → Google Calendar
                  </button>
                )}
              </Menu.Item>

              {/* === Cấu hình === */}
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#577a00]">
                Cấu hình
              </div>
              <Menu.Item>
                {({ active }) => (
                  <button
                    id="menu-settings"
                    onClick={() => {
                      setOpenSettings(true);
                      setOpenMenu(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm transition
                      ${active ? "bg-[#e5ed23] text-black" : "text-gray-900 hover:bg-[#e5ed23]"}
                    `}
                  >
                    Cài đặt
                  </button>
                )}
              </Menu.Item>

              <div className="mx-2 mt-1 mb-2 h-1 rounded-full bg-black" />
            </Menu.Items>
          )}
        </AnimatePresence>
      </Menu>

      {/* Sheet phân tích */}
      <AnalyticsSheet
        tasks={tasks as any[]}
        open={showAnalytics}
        onOpenChange={setShowAnalytics}
      />

      {/* Modal thiết lập timer HH:MM:SS */}
      <TimerSetupModal
        open={openTimerSetup}
        onClose={() => setOpenTimerSetup(false)}
        onConfirm={(totalSeconds) => {
          setTimerSeconds(totalSeconds);
          setShowTimer(true);
        }}
      />

      {/* Floating Timer */}
      {showTimer && (
        <FloatingTimer
          initialSeconds={timerSeconds}
          onClose={() => setShowTimer(false)}
          onFinish={handleTimerFinish}
        />
      )}

<CopilotSheet />

      {/* Slide-over Settings */}
      <SettingsSlideOver
        open={openSettings}
        onClose={() => setOpenSettings(false)}
      />
    </>
  );
}
