// src/hooks/useAchievements.ts
import { useCallback, useEffect, useState } from "react";
import { auth, db } from "../lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import type { Task, Achievement, AchievementId, AchievementProgress } from "../types";

/* =============================
 * 1) Helpers (không dùng date-fns)
 * ============================= */
function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function subDays(d: Date, n: number) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() - n);
  return copy;
}
function formatISODate(d: Date) {
  return d.toISOString().split("T")[0]; // "YYYY-MM-DD"
}
function parseISODate(s?: string | null) {
  return s ? new Date(s) : null;
}
// ISO week key "YYYY-Www" (Thứ Hai là đầu tuần)
function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7; // 1..7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((+d - +yearStart) / 86400000 + 1) / 7);
  const yyyy = d.getUTCFullYear();
  const ww = String(weekNo).padStart(2, "0");
  return `${yyyy}-W${ww}`;
}
function dayKey(d: Date) {
  return formatISODate(startOfDay(d));
}

/* =============================
 * 2) Default progress
 *    (thêm weeklyCounts và creditedTaskIds)
 * ============================= */
// Gợi ý: trong ../types, thêm optional fields:
//   weeklyCounts?: Record<string, number>
//   creditedTaskIds?: Record<string, string>
const DEFAULT_PROGRESS = {
  totalCompleted: 0,
  totalOnTime: 0,
  currentStreak: 0,
  unlocked: {} as Record<AchievementId, true>,
  weeklyCounts: {} as Record<string, number>,
  // Sổ cái: task.id -> ngày (ISO) khi đã credit (để chống toggle farm)
  creditedTaskIds: {} as Record<string, string>,
} as AchievementProgress & {
  weeklyCounts?: Record<string, number>;
  creditedTaskIds?: Record<string, string>;
};

/* =============================
 * 3) Hook chính
 * ============================= */
export function useAchievements() {
  const [uid, setUid] = useState<string | null>(null);
  const [progress, setProgress] = useState<
    AchievementProgress & { weeklyCounts?: Record<string, number>; creditedTaskIds?: Record<string, string>; lastCompleteDate?: string }
  >(DEFAULT_PROGRESS);
  const [recentUnlock, setRecentUnlock] = useState<Achievement | null>(null);
  const [loading, setLoading] = useState(true);

  // Load progress khi đăng nhập
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUid(u?.uid ?? null);
      setLoading(false);
      if (!u) {
        setProgress(DEFAULT_PROGRESS);
        return;
      }
      const ref = doc(db, "users", u.uid, "meta", "achievementsProgress");
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as Partial<AchievementProgress> & {
          weeklyCounts?: Record<string, number>;
          creditedTaskIds?: Record<string, string>;
          lastCompleteDate?: string;
        };
        setProgress({
          ...DEFAULT_PROGRESS,
          ...data,
          weeklyCounts: { ...(DEFAULT_PROGRESS.weeklyCounts ?? {}), ...(data.weeklyCounts ?? {}) },
          creditedTaskIds: { ...(DEFAULT_PROGRESS.creditedTaskIds ?? {}), ...(data.creditedTaskIds ?? {}) },
        });
      } else {
        await setDoc(ref, { ...DEFAULT_PROGRESS, createdAt: serverTimestamp() }, { merge: true });
        setProgress(DEFAULT_PROGRESS);
      }
    });
  }, []);

  // Save progress
  const saveProgress = useCallback(
    async (next: typeof progress) => {
      setProgress(next);
      if (!uid) return;
      const ref = doc(db, "users", uid, "meta", "achievementsProgress");
      // Lưu kèm cả sổ cái và weeklyCounts
      await setDoc(ref, next as any, { merge: true });
    },
    [uid]
  );

  // Ghi unlock gần nhất (để UI hiện toast)
  const pushUnlock = useCallback(
    async (a: Achievement) => {
      if (!uid) return;
      await setDoc(doc(db, "users", uid, "achievements", a.id), { ...a, serverTime: serverTimestamp() }, { merge: true });
      setRecentUnlock(a);
      // ẩn sau 5s
      setTimeout(() => setRecentUnlock(null), 5000);
    },
    [uid]
  );

  /* ===============================================
   * 4) Core: Gọi khi một task được hoàn thành
   *    — Chỉ credit 1 lần / task
   *    — Chỉ credit nếu completedAt > createdAt
   * =============================================== */
  const awardOnTaskComplete = useCallback(
    async (task: Task) => {
      const now = new Date();
      const todayKey = dayKey(now);

      // Guard 1: task phải đang ở trạng thái done
      if (!task?.done) return;

      // Guard 2: phải có createdAt & completedAt hợp lệ và completedAt > createdAt
      const dCreated = parseISODate(task.createdAt);
      const dCompleted = parseISODate(task.completedAt);
      if (!dCreated || !dCompleted || +dCompleted <= +dCreated) return;

      // Guard 3: task này chưa từng được credit
      const alreadyCredited = !!(progress.creditedTaskIds?.[task.id]);
      if (alreadyCredited) return;

      // ---- On-time check ----
      let totalOnTime = progress.totalOnTime || 0;
      const dDeadline = parseISODate(task.deadline);
      if (dDeadline && +dCompleted <= +dDeadline) {
        totalOnTime += 1;
      }

      // ---- Streak theo ngày ----
      let currentStreak = progress.currentStreak || 0;
      if (!progress.lastCompleteDate) {
        currentStreak = 1;
      } else {
        const last = parseISODate(progress.lastCompleteDate)!;
        if (isSameDay(last, subDays(now, 1))) currentStreak = (progress.currentStreak || 0) + 1;
        else if (isSameDay(last, now)) currentStreak = progress.currentStreak || 0;
        else currentStreak = 1;
      }

      // ---- Đếm theo tuần (Marathon) ----
      const wKey = isoWeekKey(now);
      const nextWeekly: Record<string, number> = { ...(progress.weeklyCounts ?? {}) };
      nextWeekly[wKey] = (nextWeekly[wKey] || 0) + 1;

      // ---- Đánh dấu task đã credit (idempotent per task) ----
      const nextCredited: Record<string, string> = { ...(progress.creditedTaskIds ?? {}) };
      nextCredited[task.id] = todayKey;

      const next = {
        ...progress,
        totalCompleted: (progress.totalCompleted || 0) + 1,
        totalOnTime,
        currentStreak,
        lastCompleteDate: todayKey,
        weeklyCounts: nextWeekly,
        creditedTaskIds: nextCredited,
      };

      // ---- Tính thành tựu ----
      const toUnlock: Achievement[] = [];
      const unlocked = { ...(next.unlocked || {}) };

      const ensure = (id: AchievementId, title: string, description: string, icon?: string) => {
        if (!unlocked[id]) {
          (unlocked as any)[id] = true;
          toUnlock.push({ id, title, description, icon, achievedAt: new Date().toISOString() });
        }
      };

      // Base milestones
      if (next.totalCompleted >= 1) ensure("first_task", "First Task!", "Hoàn thành task đầu tiên - mê ly🎉", "🥳");
      if (next.totalCompleted >= 5) ensure("five_tasks", "Five Alive", "Hoàn thành 5 task - giỏi quá vị", "🖐️");
      if (next.totalCompleted >= 10) ensure("ten_tasks", "Decathlon", "Hoàn thành 10 task", "🏅");

      // Đúng hạn
      if (next.totalOnTime >= 5) ensure("on_time_5", "Right On Time", "5 task đúng hạn", "⏱️");

      // Night Owl (00:00–05:59)
      const h = now.getHours();
      if (h >= 0 && h <= 5) ensure("night_owl", "Night Owl", "Hoàn thành task lúc nửa đêm - cú đêm hay gì, mê quá đi!", "🌙");

      // Early Bird (< 08:00)
      if (h < 8) ensure("early_bird", "Early Bird", "Hoàn thành task trước 8:00 sáng - chú chim chăm chỉ", "🕊️");

      // Marathon: 30 task/tuần
      if ((nextWeekly[wKey] || 0) >= 30) {
        ensure("marathon_30_week", "Marathon", "Hoàn thành 30 task trong cùng một tuần - quá khủng!", "🏃‍♂️");
      }

      // Deep Work 2h+ (không break) — ưu tiên task.focusMinutes; fallback chênh lệch createdAt->completedAt
      let focusMinutes = (task as any).focusMinutes ?? 0;
      if (!focusMinutes && dCreated && dCompleted) {
        focusMinutes = Math.max(0, Math.round((+dCompleted - +dCreated) / 60000));
      }
      if (focusMinutes >= 120) {
        ensure("deep_work_2h", "Deep Work", "Tập trung khoảng 2 giờ để hoàn thành một task - quá tập trung!", "🎧");
      }

      // Gán lại unlocked
      (next as any).unlocked = unlocked;

      // Lưu và đẩy unlock
      await saveProgress(next);
      if (toUnlock.length) {
        await pushUnlock(toUnlock[toUnlock.length - 1]);
      }
    },
    [progress, saveProgress, pushUnlock]
  );

  return { loading, progress, recentUnlock, awardOnTaskComplete };
}
