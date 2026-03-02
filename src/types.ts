export type Project = {
    id: string;
    name: string;
    emoji?: string;    // tuỳ chọn: hiển thị trong list
    color?: string;    // tuỳ chọn: màu nhãn
  };
  
  export type LeadUnit = "hours" | "minutes" | "seconds";
  
  export type Task = {
    id: string;
    title: string;
    deadline: string;
    done: boolean;
    createdAt: string;
    urgent?: boolean;
    note?: string;
    sentiment?: { label: "negative" | "neutral" | "positive"; score: number };
    completedAt?: string;
    projectId: string; // <— quan trọng
    focusMinutes?: number;
  };
  

  export type AchievementId =
  | "first_task"
  | "five_tasks"
  | "ten_tasks"
  | "streak_3"
  | "streak_7"
  | "on_time_5"
  | "night_owl"
  | "early_bird"         // ⬅️ NEW
  | "marathon_30_week"   // ⬅️ NEW
  | "deep_work_2h";   

export type Achievement = {
  id: AchievementId;
  title: string;
  description: string;
  icon?: string; // emoji / icon code
  achievedAt: string; // ISO
};

export type AchievementProgress = {
  totalCompleted: number;
  totalOnTime: number;
  currentStreak: number; // ngày liên tiếp có ít nhất 1 task hoàn thành
  lastCompleteDate?: string; // "YYYY-MM-DD"
  unlocked: Record<AchievementId, true>;
  weeklyCounts?: Record<string, number>;
  creditedTaskIds?: Record<string, string>;
};