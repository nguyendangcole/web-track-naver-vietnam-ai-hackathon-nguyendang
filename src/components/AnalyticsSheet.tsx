// src/components/AnalyticsSheet.tsx
import { Fragment, useMemo } from "react";
import { Dialog, Transition } from "@headlessui/react";

type Task = {
  id: string;
  title: string;
  deadline: string;
  done: boolean;
  createdAt: string;
  urgent?: boolean;
  note?: string;
  sentiment?: { label: "negative" | "neutral" | "positive"; score: number };
  completedAt?: string; // cần cho đúng hạn/trễ
};

// ===== Mono tone color =====
const MONO = "#d395ff"; // đổi sang "#ef94ca" nếu bạn muốn

export default function AnalyticsSheet({
  tasks,
  open,
  onOpenChange,
}: {
  tasks: Task[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const now = new Date();

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.done);
    const done = completed.length;

    const overdueOpen = tasks.filter(
      (t) => !t.done && new Date(t.deadline) < now
    ).length;

    // đếm đúng hạn / trễ trong nhóm đã hoàn thành
    const onTime = completed.filter(
      (t) => t.completedAt && new Date(t.completedAt) <= new Date(t.deadline)
    ).length;
    const lateDone = Math.max(0, done - onTime);

    // 7 ngày gần đây
    const last7: Date[] = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - i));
      return d;
    });
    const dayKey = (d: Date) => d.toISOString().slice(0, 10);
    const donePerDay = last7.map((d) => {
      const key = dayKey(d);
      const cnt = completed.filter(
        (t) => t.completedAt && dayKey(new Date(t.completedAt)) === key
      ).length;
      return { key, cnt };
    });

    // 30 ngày tỉ lệ hoàn thành
    const since30 = new Date();
    since30.setDate(since30.getDate() - 30);
    const created30 = tasks.filter((t) => new Date(t.createdAt) >= since30)
      .length || 0;
    const done30 =
      completed.filter(
        (t) => t.completedAt && new Date(t.completedAt) >= since30
      ).length || 0;
    const rate30 = created30 ? done30 / created30 : 0;

    const openCount = tasks.filter((t) => !t.done).length;

    return {
      total,
      done,
      openCount,
      overdueOpen,
      onTime,
      lateDone,
      donePerDay,
      rate30,
    };
  }, [tasks]);

  const donutDonePct = stats.total ? stats.done / stats.total : 0;
  const donutStyle: React.CSSProperties = {
    // Donut đơn sắc: foreground = trắng, track = trắng mờ
    background: `conic-gradient(white ${donutDonePct * 360}deg, rgba(255,255,255,0.25) 0)`,
  };

  // phần trăm đúng hạn vs trễ
  const onTimePct = stats.done ? stats.onTime / stats.done : 0;
  const latePct = stats.done ? stats.lateDone / stats.done : 0;

  const maxBar = Math.max(1, ...stats.donePerDay.map((x) => x.cnt));

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={() => onOpenChange(false)} className="relative z-[80]">
        {/* overlay */}
        <Transition.Child
          as={Fragment}
          enter="transition-opacity ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="transition-opacity ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
            <Transition.Child
              as={Fragment}
              enter="transform transition ease-out duration-300"
              enterFrom="translate-x-full"
              enterTo="translate-x-0"
              leave="transform transition ease-in duration-200"
              leaveFrom="translate-x-0"
              leaveTo="translate-x-full"
            >
              <Dialog.Panel
                className="w-screen max-w-md shadow-xl flex flex-col text-white
             border-2 border-black rounded-l-2xl"
                style={{
                  // NỀN 1 MÀU (mono tone)
                  background: MONO,
                }}
              >
                {/* Header */}
                <div className="px-5 py-4 border-b flex items-center justify-between border-black">
                  <div>
                    <Dialog.Title className="text-lg font-semibold">
                      Phân tích gần đây
                    </Dialog.Title>
                    <p className="text-sm text-white/85">
                      Tổng quan tiến độ & thói quen hoàn thành
                    </p>
                  </div>
                  <button
                    onClick={() => onOpenChange(false)}
                    className="rounded-md px-3 py-1.5 text-sm border border-black hover:bg-white/10 transition"
                  >
                    Đóng
                  </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-auto px-5 py-4 space-y-6">
                  {/* Số liệu */}
                  <div className="grid grid-cols-2 gap-3">
                    <StatCard label="Tổng task" value={String(stats.total)} />
                    <StatCard label="Đã hoàn thành" value={String(stats.done)} />
                    <StatCard label="Đang mở" value={String(stats.openCount)} />
                    <StatCard
                      label="Trễ (đang mở)"
                      value={String(stats.overdueOpen)}
                      danger
                    />
                  </div>

                  {/* Donut: tỉ lệ hoàn thành tổng thể */}
                  <div className="rounded-xl border p-4 bg-white/10 border-black">
                    <h3 className="font-medium mb-3">Tỉ lệ hoàn thành</h3>
                    <div className="flex items-center gap-4">
                      <div
                        className="relative h-24 w-24 rounded-full"
                        style={donutStyle}
                      >
                        <div className="absolute inset-2 rounded-full bg-white/10 grid place-items-center text-sm font-semibold">
                          {Math.round(donutDonePct * 100)}%
                        </div>
                      </div>
                      <div className="text-sm text-white/90">
                        <div>
                          Đúng hạn: <b className="text-white">{stats.onTime}</b>
                        </div>
                        <div>
                          Hoàn thành nhưng trễ:{" "}
                          <b className="text-white">{stats.lateDone}</b>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Đúng hạn vs Trễ (trong các task đã hoàn thành) */}
                  <div className="rounded-xl border p-4 bg-white/10 border-black">
                    <h3 className="font-medium mb-3">
                      Đúng hạn vs Trễ (trong số đã hoàn thành)
                    </h3>

                    {/* thanh tiến độ phân đoạn - vẫn giữ mono: on-time = MONO, trễ = trắng mờ */}
                    <div
                      className="w-full h-4 rounded-full overflow-hidden"
                      style={{ background: "rgba(255,255,255,0.18)" }}
                      title={`Đúng hạn: ${Math.round(
                        onTimePct * 100
                      )}% • Trễ: ${Math.round(latePct * 100)}%`}
                    >
                      <div
                        className="h-full"
                        style={{
                          width: `${onTimePct * 100}%`,
                          background: "rgba(255,255,255,0.35)", // phần nền mốc để phần MONO nổi
                        }}
                      />
                      <div
                        className="h-full"
                        style={{
                          width: `${latePct * 100}%`,
                          background: "rgba(255,255,255,0.7)", // cùng tông trắng mờ
                        }}
                      />
                      {/* viền mảnh bằng MONO để giữ nhận diện */}
                      <div
                        className="pointer-events-none absolute -mt-4"
                        style={{ borderTop: `0.5px solid ${MONO}55` }}
                      />
                    </div>

                    {/* chú thích */}
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-3 w-3 rounded-sm"
                          style={{ background: "rgba(255,255,255,0.7)" }}
                        />
                        <span>
                          Đúng hạn: <b className="text-white">{stats.onTime}</b>{" "}
                          ({Math.round(onTimePct * 100)}%)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-3 w-3 rounded-sm"
                          style={{ background: "rgba(255,255,255,0.35)" }}
                        />
                        <span>
                          Trễ: <b className="text-white">{stats.lateDone}</b> (
                          {Math.round(latePct * 100)}%)
                        </span>
                      </div>
                    </div>

                    {!stats.done && (
                      <p className="mt-2 text-xs text-white/75">
                        Chưa có task nào hoàn thành để phân tích.
                      </p>
                    )}
                  </div>

                  {/* Bar 7 ngày */}
                  <div className="rounded-xl border p-4 bg-white/10 border-black">
                    <h3 className="font-medium mb-3">
                      Hoàn thành theo ngày (7 ngày)
                    </h3>
                    <div className="flex items-end gap-2 h-28">
                      {stats.donePerDay.map((d) => (
                        <div
                          key={d.key}
                          className="flex flex-col items-center gap-1"
                        >
                          <div
                            className="w-8 rounded transition-[height]"
                            style={{
                              height: `${(d.cnt / maxBar) * 100 || 2}%`,
                              background: "rgba(255,255,255,0.9)", // cột trắng để giữ mono
                              outline: `1px solid rgba(255,255,255,0.25)`,
                              outlineOffset: -1,
                            }}
                            title={`${d.key}: ${d.cnt}`}
                          />
                          <div className="text-[10px] text-white/85">
                            {d.key.slice(5)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 30 ngày */}
                  <div className="rounded-xl border p-4 bg-white/10 border-black">
                    <h3 className="font-medium mb-1">
                      Tỉ lệ hoàn thành 30 ngày
                    </h3>
                    <p className="text-sm text-white/90">
                      {Math.round(stats.rate30 * 100)}% (done / tạo trong 30
                      ngày)
                    </p>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

function StatCard({
  label,
  value,
  danger,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-3 border ${
        danger ? "bg-white/5 border-black" : "bg-white/10 border-black"
      }`}
    >
      <div className="text-xs text-white/85">{label}</div>
      <div className="text-xl font-semibold text-white">{value}</div>
    </div>
  );
}
