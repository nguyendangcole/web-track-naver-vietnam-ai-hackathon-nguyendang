
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useParams,
  Link,
  useNavigate,
} from "react-router-dom";
import { motion } from "framer-motion";
import { createPortal } from "react-dom";

import ScheduleView from "./components/ScheduleView";
import { formatDateTimeVN } from "./utils/date";
import "./App.css";
 
import NoteSidebar from "./components/NoteSidebar";
import MainMenu from "./components/MainMenu";
import { useAlert, useConfirm } from "./MinimalConfirm";
import FloatingTimer from "./timerbox/FloatingTimer";
import ProfileButton from "./components/ProfileButton";
import HeaderBar from "./components/HeaderBar";
import SidebarRight from "./components/SidebarRight";

// Routing + Auth guard


// 🔔 Achievement
import { useAchievements } from "./hooks/useAchievements";
import AchievementToast from "./components/AchievementToast";

// Firestore (team mode)
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "./lib/firebase";

// Driver tour helper
import { runIntroTourOnce } from "./tour/DriverTour";
import "./driver-fix.css"; //

// ===== Dùng type dùng chung
import type { Task, LeadUnit } from "./types";

// =============== Kiểu dữ liệu nội bộ ===============
type Mode = "personal" | "team";

// =============== Helper key cho localStorage theo project ===============
function k(base: string, projectId: string) {
  return `${base}:${projectId}`;
}

// =============== ỨNG DỤNG CHO MỖI PROJECT ===============
function ProjectApp({ projectId, mode }: { projectId: string; mode: Mode }) {
  // ======= State =======
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [note, setNote] = useState(""); // ghi chú khi tạo
  const [projectTitle, setProjectTitle] = useState<string>("");

  // Danh sách task
  const [tasks, setTasks] = useState<Task[]>([]);

  // ======= Lấy tên project + cập nhật document.title (team mode) =======
  useEffect(() => {
    if (mode !== "team") {
      setProjectTitle("");
      document.title = "QUAO TO DO";
      return;
    }
    const ref = doc(db, "projects", projectId);
    const unsub = onSnapshot(ref, (snap) => {
      const name = (snap.data()?.name as string) || "Project";
      setProjectTitle(name);
      document.title = `QUAO TO DO — ${name}`;
    });
    return () => {
      unsub();
      document.title = "QUAO TO DO";
    };
  }, [mode, projectId]);

  // ----- PERSONAL (localStorage) -----
  useEffect(() => {
    if (mode !== "personal") return;
    const raw = localStorage.getItem(k("tasks", projectId));
    setTasks(raw ? (JSON.parse(raw) as Task[]) : []);
  }, [mode, projectId]);

  useEffect(() => {
    if (mode !== "personal") return;
    localStorage.setItem(k("tasks", projectId), JSON.stringify(tasks));
  }, [mode, projectId, tasks]);

  // ----- TEAM (Firestore realtime) -----
  useEffect(() => {
    if (mode !== "team") return;
    const q = query(
      collection(db, "projects", projectId, "todos"),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      const arr: Task[] = [];
      snap.forEach((d) => {
        const x = d.data() as any;
        arr.push({
          id: d.id,
          title: x.title || "",
          deadline: x.deadline || "",
          done: !!x.done,
          createdAt:
            x.createdAt?.toDate?.()?.toISOString?.() ||
            new Date().toISOString(),
          urgent: !!x.urgent,
          note: x.note || "",
          completedAt: x.completedAt?.toDate?.()?.toISOString?.(),
          projectId,
        });
      });
      setTasks(arr);
    });
    return () => unsub();
  }, [mode, projectId]);

  // ===== Nhắc trước (lưu theo project) =====
  const [leadValue, setLeadValue] = useState<number>(() => {
    const saved = localStorage.getItem(k("leadValue", projectId));
    return saved ? Number(saved) : 30;
  });
  const [leadUnit, setLeadUnit] = useState<LeadUnit>(() => {
    const saved = localStorage.getItem(
      k("leadUnit", projectId)
    ) as LeadUnit | null;
    return saved ?? "minutes";
  });

  // tránh báo lặp
  const [alertedKeys, setAlertedKeys] = useState<Set<string>>(() => {
    const raw = localStorage.getItem(k("alertedKeys", projectId));
    return raw ? new Set<string>(JSON.parse(raw)) : new Set();
  });

  // toast
  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: "",
  });

  // ✅ Toggle Bật/Tắt âm thanh + toast (khôi phục)
  const [notificationEnabled, setNotificationEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(k("notificationEnabled", projectId));
    return saved ? saved === "true" : true;
  });
  useEffect(() => {
    localStorage.setItem(
      k("notificationEnabled", projectId),
      String(notificationEnabled)
    );
  }, [notificationEnabled, projectId]);

  const [view, setView] = useState<"list" | "schedule">("list");
  const [urgent, setUrgent] = useState(false);

  // ======= Persist một số cài đặt theo project =======
  useEffect(() => {
    localStorage.setItem(k("leadValue", projectId), String(leadValue));
  }, [leadValue, projectId]);

  useEffect(() => {
    localStorage.setItem(k("leadUnit", projectId), leadUnit);
  }, [leadUnit, projectId]);

  useEffect(() => {
    localStorage.setItem(
      k("alertedKeys", projectId),
      JSON.stringify(Array.from(alertedKeys))
    );
  }, [alertedKeys, projectId]);

  useEffect(() => {
    // đổi cấu hình nhắc trước thì reset bộ nhớ đã nhắc
    setAlertedKeys(new Set());
  }, [leadValue, leadUnit]);

  // ======= Helpers =======
  const unitMs = (u: LeadUnit) =>
    u === "hours" ? 3600_000 : u === "minutes" ? 60_000 : 1_000;

  const getLeadMs = () => Math.max(1, leadValue) * unitMs(leadUnit);

  const formatRemainingByUnit = (ms: number) => {
    const u = leadUnit;
    const value = Math.ceil(ms / unitMs(u));
    if (u === "hours") return `${value} giờ`;
    if (u === "minutes") return `${value} phút`;
    return `${value} giây`;
  };

  // ======= CRUD THỐNG NHẤT (unified) =======
  const showAlert = useAlert();
  const confirm = useConfirm();

  async function addTaskUnified(
    title: string,
    deadline: string,
    urgent: boolean,
    noteText?: string
  ) {
    if (!title.trim() || !deadline) {
      await showAlert({
        title: "Vui lòng nhập tên công việc và chọn deadline!",
        confirmText: "OK",
      });
      return;
    }

    if (mode === "personal") {
      const newTask: Task = {
        id: crypto.randomUUID(),
        title: title.trim(),
        deadline,
        done: false,
        createdAt: new Date().toISOString(),
        urgent,
        note: (noteText ?? "").trim(),
        projectId,
      };
      setTasks((prev) => [...prev, newTask]);
    } else {
      await addDoc(collection(db, "projects", projectId, "todos"), {
        title: title.trim(),
        deadline: deadline || null,
        done: false,
        urgent: !!urgent,
        note: (noteText ?? "").trim(),
        createdAt: serverTimestamp(),
        projectId,
      });
    }

    setOpen(false);
    setTitle("");
    setDeadline("");
    setUrgent(false);
    setNote("");

}   

  // 🔔 Achievement hook
  const { awardOnTaskComplete, recentUnlock } = useAchievements();

  async function toggleDoneUnified(id: string) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;

    const nowISO = new Date().toISOString();
    const next: Task = t.done
      ? { ...t, done: false, completedAt: undefined }
      : { ...t, done: true, completedAt: nowISO };

    if (mode === "personal") {
      setTasks((prev) => prev.map((x) => (x.id === id ? next : x)));
      if (!t.done) await awardOnTaskComplete(next);
    } else {
      try {
        setTasks((prev) => prev.map((x) => (x.id === id ? next : x)));
        await updateDoc(doc(db, "projects", projectId, "todos", id), {
          done: next.done,
          completedAt: next.done ? serverTimestamp() : null,
        });
        if (!t.done) await awardOnTaskComplete(next);
      } catch (e) {
        setTasks((prev) => prev.map((x) => (x.id === id ? t : x)));
        await showAlert({
          title: "Lỗi cập nhật task",
          description: (e as any)?.message || "unknown",
          confirmText: "OK",
        });
      }
    }
  }

  async function removeTaskUnified(id: string) {
    if (mode === "personal") {
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } else {
      await deleteDoc(doc(db, "projects", projectId, "todos", id));
    }
  }

  async function clearAllUnified() {
    const ok = await confirm({
      title: "Xoá toàn bộ công việc?",
      description: "Thao tác này sẽ xoá vĩnh viễn tất cả task.",
      confirmText: "OK",
      cancelText: "Huỷ",
      variant: "destructive",
    });
    if (!ok) return;

    if (mode === "personal") {
      setTasks([]);
    } else {
      await Promise.all(
        tasks.map((t) =>
          deleteDoc(doc(db, "projects", projectId, "todos", t.id))
        )
      );
    }
  }

  // Sắp xếp: khẩn cấp trước, rồi theo deadline gần nhất
  const sorted = useMemo(
    () =>
      [...tasks].sort((a, b) => {
        const aU = a.urgent ? 1 : 0;
        const bU = b.urgent ? 1 : 0;
        if (bU - aU !== 0) return bU - aU;
        return +new Date(a.deadline) - +new Date(b.deadline);
      }),
    [tasks]
  );

  // Việt hoá phần "còn/trễ"
  const timeLeftText = (deadlineStr: string) => {
    const now = new Date();
    const d = new Date(deadlineStr);
    const diff = +d - +now;
    const past = diff < 0;
    const mins = Math.round(Math.abs(diff) / 60000);

    if (mins < 60) return past ? `trễ ${mins} phút` : `còn ${mins} phút`;

    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;

    if (hrs < 24) {
      return past
        ? `trễ ${hrs} giờ ${remM} phút`
        : `còn ${hrs} giờ ${remM} phút`;
    }

    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;

    return past
      ? `trễ ${days} ngày ${remH} giờ`
      : `còn ${days} ngày ${remH} giờ`;
  };

  function showToastMsg(msg: string) {
    setToast({ open: true, message: msg });
    setTimeout(() => setToast({ open: false, message: "" }), 5000);
  }

  // ====== Audio notify (phát full length) ======
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioDur, setAudioDur] = useState<number>(0); // giây
  const [playingUntil, setPlayingUntil] = useState<number>(0); // timestamp ms

  // kiểm tra mỗi 15s để nhắc trước deadline
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const leadMs = getLeadMs();

      tasks.forEach((t) => {
        if (t.done) return;
        const due = new Date(t.deadline).getTime();
        const remainingMs = due - now;
        const shouldAlert =
          Number.isFinite(remainingMs) &&
          remainingMs <= leadMs &&
          remainingMs >= 0;

        if (shouldAlert) {
          const key = `${t.id}@${leadValue}${leadUnit}`;
          if (!alertedKeys.has(key)) {
            if (notificationEnabled) {
              showToastMsg(
                `kệ mình nhắm mắt fail luôn hay gì ? "${t.title}" sắp tới hạn trong ${formatRemainingByUnit(
                  remainingMs
                )}!`
              );

              const nowTs = Date.now();
              if (nowTs >= playingUntil) {
                const el = audioRef.current;
                if (el) {
                  try {
                    el.currentTime = 0;
                    const ret = el.play();
                    const dur = audioDur || el.duration || 0;
                    if (dur > 0) setPlayingUntil(nowTs + Math.ceil(dur * 1000));
                    if (ret && typeof (ret as any).catch === "function") {
                      (ret as any).catch(() => {});
                    }
                  } catch {}
                }
              }
            }

            setAlertedKeys((prev) => new Set(prev).add(key));
          }
        }
      });
    }, 15000);

    return () => clearInterval(timer);
  }, [
    tasks,
    leadValue,
    leadUnit,
    alertedKeys,
    audioDur,
    playingUntil,
    notificationEnabled,
  ]);


  //================================


  // ví dụ trong App hoặc ProjectApp:
useEffect(() => {
  function onCreateTask(e: Event) {
    const detail = (e as CustomEvent).detail as {
      title: string;
      note?: string;
      estimateMinutes?: number | null;
      deadline?: string;
      urgent?: boolean;
    };
    // Gọi hàm addTaskUnified(...) của bạn ở đây
    addTaskUnified(detail.title, detail.deadline || "", !!detail.urgent, detail.note || "");
  }
  window.addEventListener("quao:createTask", onCreateTask as EventListener);
  return () => window.removeEventListener("quao:createTask", onCreateTask as EventListener);
}, []);


  //========== NOTE SIDEBAR ==========
  const [showNote, setShowNote] = useState<boolean>(() => {
    const saved = localStorage.getItem(k("show_note_left", projectId));
    return saved ? saved === "true" : false;
  });
  useEffect(() => {
    localStorage.setItem(k("show_note_left", projectId), String(showNote));
  }, [showNote, projectId]);

  //========== Đồng hồ =========
  const [showTimer, setShowTimer] = useState(false);
  const [timerSeconds] = useState(60);

  //========== Team Sidebar =========
  const [teamOpen, setTeamOpen] = useState(false);
  const nav = useNavigate();

  const now = new Date();

  // giới hạn theo đơn vị
  const maxByUnit: Record<LeadUnit, number> = {
    hours: 72,
    minutes: 1440,
    seconds: 3600,
  };
  const clampLeadValue = (n: number, unit: LeadUnit) =>
    Math.max(1, Math.min(maxByUnit[unit], n || 1));

  const handleChangeLeadUnit = (u: LeadUnit) => {
    setLeadUnit(u);
    setLeadValue((v) => clampLeadValue(v, u));
  };

  useEffect(() => {
    if (sessionStorage.getItem("quao_open_after_nav") === "1") {
      setTeamOpen(true);
      sessionStorage.removeItem("quao_open_after_nav");
    }
  }, [projectId, mode]);

  // ====== POPUP NOTE NHỎ (portal) ======
  const [notePopup, setNotePopup] = useState<{
    open: boolean;
    text: string;
    top: number;
    left: number;
  }>({ open: false, text: "", top: 0, left: 0 });

  function openNotePopup(text: string, btn: HTMLButtonElement | null) {
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const top = rect.bottom + 8;
    const left = Math.max(12, rect.right - 280);
    setNotePopup({
      open: true,
      text: text?.trim() || "— Không có ghi chú —",
      top,
      left,
    });
  }
  function closeNotePopup() {
    setNotePopup((s) => ({ ...s, open: false }));
  }

  // =============== RUN INTRO TOUR (only once) ===============
  useEffect(() => {
    runIntroTourOnce({
      selectors: {
        mainMenu: "#main-menu",
        quickNav: "#quick-nav",
        addBtn: "#btn-add-task",
        notifyToggle: "#notify-toggle",
        viewSwitch: "#view-switch",
        noteFab: "#note-fab",
      },
      // onceKey: "quao_tour_done_v1", // đổi version nếu muốn chạy lại cho tất cả user
    });
  }, []);

  return (
    <div className="min-h-screen">
      <HeaderBar />

      {/* Nút điều hướng nhanh */}
      <div id="quick-nav" className="fixed top-2 right-3 z-10 flex gap-2">
        <Link
          to="/todo"
          className="rounded border px-3 py-1 text-sm hover:bg-gray-50"
        >
          Personal
        </Link>
        <Link
          to="/todo/team/main"
          className="rounded border px-3 py-1 text-sm hover:bg-gray-50"
        >
          Team
        </Link>
      </div>

      {/* Menubar bọc id để tour bám */}
      <div id="main-menu">
        <MainMenu tasks={tasks} onOpenTeam={() => setTeamOpen(true)} />
      </div>

      <SidebarRight
        open={teamOpen}
        onOpenChange={setTeamOpen}
        onProjectChange={(id) => {
          if (id === "personal") nav("/todo");
          else nav(`/todo/team/${id}`);
        }}
      />

      <ProfileButton />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/Genz (27).png')" }}
      />

      <motion.button
        id="note-fab"
        onClick={() => setShowNote((v) => !v)}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="fixed left-4 bottom-4 z-[70] inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#84a404] text-white shadow-lg hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        title={showNote ? "Ẩn ghi chú" : "Hiện ghi chú"}
        aria-pressed={showNote}
      >
        {showNote ? "−" : "✎"}
      </motion.button>

      {/* Note (ẩn/hiện theo state) */}
      <NoteSidebar open={showNote} />

      {/* container chính */}
      <div className="mx-auto max-w-2xl p-6 space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="text-[20px] font-bold text-stroke-white-2 text-outline-fallback"
          >
            QUAO TO DO
            {mode === "team" && projectTitle && (
              <span
                className="ml-2 align-middle text-sm font-medium"
                style={{ color: "#6D94C5" }}
                title={projectTitle}
                aria-label={`Project: ${projectTitle}`}
              >
                — {projectTitle}
              </span>
            )}
          </motion.h1>

          {/* Nhóm điều khiển bên phải */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="flex flex-wrap items-center gap-3"
          >
            {/* ✅ Toggle nhắc nhở */}
            <label id="notify-toggle" className="flex items-center bg-white gap-2 rounded-lg border px-3 py-1.5">
              <input
                type="checkbox"
                checked={notificationEnabled}
                onChange={(e) => setNotificationEnabled(e.target.checked)}
                className="size-4 accent-indigo-600"
              />
              <span className="text-sm">
                Nhắc nhở:{" "}
                <strong className={notificationEnabled ? "text-emerald-600" : "text-rose-600"}>
                  {notificationEnabled ? "Bật" : "Tắt"}
                </strong>
              </span>
            </label>

            {/* Nhắc trước (giờ/phút/giây) */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-emerald-600 ">Nhắc trước:</label>
              <input
                type="number"
                min={1}
                max={maxByUnit[leadUnit]}
                value={leadValue}
                onChange={(e) => setLeadValue(clampLeadValue(Number(e.target.value), leadUnit))}
                className="w-20 rounded-lg border bg-white px-3 py-1.5 outline-none focus:ring-2 focus:ring-indigo-500"
                title={`Giá trị tối đa: ${maxByUnit[leadUnit]} ${leadUnit === "hours" ? "giờ" : leadUnit === "minutes" ? "phút" : "giây"}`}
              />
              <select
                value={leadUnit}
                onChange={(e) => handleChangeLeadUnit(e.target.value as LeadUnit)}
                className="rounded-lg border bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="hours">Giờ</option>
                <option value="minutes">Phút</option>
                <option value="seconds">Giây</option>
              </select>
            </div>

            {/* Nút chuyển view */}
            <div id="view-switch" className="flex items-center gap-2 rounded-lg bg-white border p-1">
              <button
                onClick={() => setView("list")}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${view === "list" ? "bg-[#cafc05] text-black" : "hover:bg-gray-100"}`}
              >
                Danh sách
              </button>

              <button
                onClick={() => setView("schedule")}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${view === "schedule" ? "bg-[#cafc05] text-black" : "hover:bg-gray-100"}`}
              >
                Thời khóa biểu
              </button>
            </div>

            {/* Nút hành động */}
            <motion.button
              id="btn-add-task"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
              onClick={() => setOpen(true)}
              className="add-btn"
            >
              ADD
            </motion.button>

            {tasks.length > 0 && (
              <button onClick={clearAllUnified} className="rounded-lg border px-4 py-2 bg-[#81c3ff] hover:bg-gray-50">
                Xóa tất cả
              </button>
            )}
          </motion.div>
        </header>

        {/* Khu vực nội dung chính */}
        {view === "list" ? (
          <section className="space-y-3">
            {sorted.length === 0 ? (
              <p className="text-gray-600">Lười quá đêy! Nhấn "ADD" để tạo việc làm đi</p>
            ) : (
              <ul className="space-y-3">
                {sorted.map((t) => {
                  const overdue = !t.done && new Date(t.deadline) < now;
                  const hasNote = !!(t.note && t.note.trim().length > 0);
                  return (
                    <li key={t.id} className={`rounded-xl border p-4 bg-[#f3f4f6] ${overdue ? "border-rose-300" : "border-black"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <label className="flex items-start gap-2">
                            <input type="checkbox" checked={t.done} onChange={() => toggleDoneUnified(t.id)} className="mt-1 size-4 accent-indigo-600" />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`text-base font-semibold ${t.done ? "line-through text-gray-500" : ""}`}>{t.title}</span>
                                {t.urgent && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">Cấp bách</span>
                                )}
                                {overdue && (
                                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">Trễ hạn</span>
                                )}
                              </div>
                              <p className={`mt-1 text-sm ${overdue ? "text-rose-600" : "text-gray-600"}`}>
                                Hạn: {formatDateTimeVN(new Date(t.deadline))} — {timeLeftText(t.deadline)}
                              </p>
                            </div>
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            className={`h-8 px-2.5 text-xs font-medium inline-flex items-center justify-center rounded-md border transition ${hasNote ? "bg-[#cafc05] hover:bg-gray-50 text-gray-700 border-black" : "bg-[#F5EFE6] text-gray-400 border-black cursor-not-allowed opacity-50"}`}
                            title={hasNote ? "Xem ghi chú" : "Chưa có ghi chú"}
                            disabled={!hasNote}
                            onClick={(e) => openNotePopup(t.note || "", e.currentTarget as HTMLButtonElement)}
                          >
                            Note
                          </button>
                          <button onClick={() => removeTaskUnified(t.id)} className="rounded-lg border px-3 py-1 text-sm bg-[#d395ff] hover:bg-gray-50" title="Xóa">
                            Xóa
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <ScheduleView tasks={tasks} />
        )}
      </div>

      {/* Popup (Modal) tạo task */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-lg font-semibold">Tạo công việc</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Tên công việc</label>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Nộp báo cáo" className="w-full rounded-lg border px3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input id="urgent" type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="size-4 accent-indigo-600" />
                <label htmlFor="urgent" className="text-sm font-medium">Khẩn cấp</label>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Deadline</label>
                <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Ghi chú</label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Những lưu ý, checklist nhỏ…" className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 min-h-[96px]" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 hover:bg-gray-50">Hủy</button>
              <button onClick={() => addTaskUnified(title, deadline, urgent, note)} className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">Lưu</button>
            </div>
          </div>
        </div>
      )}

      {/* NOTE POPOVER (nổi cạnh nút, dùng portal) */}
      {notePopup.open &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[9996]" onClick={closeNotePopup} />
            <div className="fixed z-[9997] max-w-[280px] rounded-xl border bg-white p-3 shadow-xl" style={{ top: notePopup.top, left: notePopup.left }}>
              <div className="mb-1 text-xs font-semibold text-gray-500">Ghi chú</div>
              <div className="whitespace-pre-wrap text-sm text-gray-800">{notePopup.text}</div>
            </div>
          </>,
          document.body
        )}

      {toast.open && (
        <div className="fixed right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-[60]">
          <div role="status" aria-live="polite" className="rounded-2xl bg-[#F5EFE6] px-5 py-4 text-base text-black shadow-xl md:text-lg">
            {toast.message}
          </div>
        </div>
      )}

      {/* 🔔 Hiện toast thành tựu */}
      <AchievementToast a={recentUnlock} />

      {showTimer && (
        <FloatingTimer initialSeconds={timerSeconds} onClose={() => setShowTimer(false)} />
      )}

      {/* 🔊 Audio hidden để phát notify khi tới mốc nhắc trước */}
      <audio ref={audioRef} src="/notify.mp3" preload="auto" onLoadedMetadata={(e) => setAudioDur(e.currentTarget.duration || 0)} />
    </div>
  );
}

// =============== ROUTES (Personal & Team) ===============
function TeamRoute() {
  const { teamId } = useParams();
  if (!teamId) return <Navigate to="/todo" replace />;
  return <ProjectApp projectId={teamId} mode="team" />;
}

function PersonalRoute() {
  return <ProjectApp projectId="personal" mode="personal" />;
}

//=================================



export default function App() {
  useEffect(() => {
    runIntroTourOnce({
      selectors: {
        // Nút mở menu + panel
        mainMenu: "#menu-button",
        menuPanel: "#menu-panel",

        // Các item trong Menubar
        menuTeamUp: "#menu-team-share",
        menuAnalytics: "#menu-analytics",
        menuTimer: "#menu-timer",
        menuExportIcs: "#menu-export-ics",
        menuSettings: "#menu-settings",

        // (tuỳ chọn) các khu khác của app
        quickNav: "#quick-nav",
        addBtn: "#btn-add-task",
        notifyToggle: "#notify-toggle",
        viewSwitch: "#view-switch",
        noteFab: "#note-fab",
      },
      // onceKey: "quao_tour_done_v1" // có thể đổi nếu muốn chạy lại cho tất cả user
    });
  }, []);


  return (
    <Routes>
      <Route index element={<PersonalRoute />} />
      <Route path="team/:teamId" element={<TeamRoute />} />
      <Route path="*" element={<Navigate to="/todo" replace />} />
    </Routes>
  );
}

