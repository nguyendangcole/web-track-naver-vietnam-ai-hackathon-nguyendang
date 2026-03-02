import { motion } from "framer-motion";

export type Task = {
  id: string;
  title: string;
  deadline: string; // "YYYY-MM-DDTHH:mm"
  done: boolean;
  createdAt: string;
};

type Props = { tasks: Task[] };

function formatDateLabel(d: Date) {
  // Ví dụ: Th 3, 10/09/2025
  return d.toLocaleDateString("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Giờ 24h tiếng Việt, không AM/PM
function formatTimeVN(d: Date) {
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function ScheduleView({ tasks }: Props) {
  const byDate: Record<string, Task[]> = {};

  for (const t of tasks) {
    const date = new Date(t.deadline);

    // (Gợi ý an toàn múi giờ) key theo ngày local thay vì toISOString():
    const key =
      date.getFullYear() +
      "-" +
      String(date.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(date.getDate()).padStart(2, "0");

    if (!byDate[key]) byDate[key] = [];
    byDate[key].push(t);
  }

  const dayKeys = Object.keys(byDate).sort();

  return (
    <div className="space-y-6">
      {dayKeys.length === 0 ? (
        <motion.p 
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="text-gray-600">
          Chưa có công việc nào để hiển thị trong thời khóa biểu. Lười chẩy thây!
        </motion.p>
      ) : (
        dayKeys.map((key) => {
          const dayDate = new Date(key + "T00:00:00");
          const items = [...byDate[key]].sort(
            (a, b) => +new Date(a.deadline) - +new Date(b.deadline)
          );

          return (
            <motion.section 
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            key={key} className="rounded-2xl border bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-lg font-semibold">{formatDateLabel(dayDate)}</h3>

              <ul className="divide-y">
                {items.map((t) => {
                  const d = new Date(t.deadline);
                  const time = formatTimeVN(d); // <-- giờ 24h tiếng Việt

                  return (
                    <li key={t.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex w-16 shrink-0 justify-center rounded-md border px-2 py-0.5 text-sm text-gray-700">
                            {time}
                          </span>
                          <span
                            className={`truncate font-medium ${
                              t.done ? "line-through text-gray-500" : "text-gray-900"
                            }`}
                            title={t.title}
                          >
                            {t.title}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-xs rounded-full px-2 py-0.5 ${
                          t.done
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-indigo-100 text-indigo-700"
                        }`}
                      >
                        {t.done ? "Đã xong" : "Sắp tới"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </motion.section>
          );
        })
      )}
    </div>
  );
}
