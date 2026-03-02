// src/FloatingTimer.tsx
import { useEffect, useState, useRef } from "react";
import { motion, useMotionValue } from "framer-motion";

type Props = {
  initialSeconds: number;
  onClose: () => void;
  onFinish?: () => void;
  size?: "sm" | "md" | "lg";
};

export default function FloatingTimer({
  initialSeconds,
  onClose,
  onFinish,
  size = "md",
}: Props) {
  const [seconds, setSeconds] = useState(initialSeconds);

  // ----- ĐẾM NGƯỢC -----
  useEffect(() => {
    if (seconds <= 0) return;
    const t = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [seconds]);

  useEffect(() => {
    if (seconds === 0) onFinish?.();
  }, [seconds, onFinish]);

  const hh = Math.floor(seconds / 3600);
  const mm = Math.floor((seconds % 3600) / 60);
  const ss = seconds % 60;

  // ----- DRAG MƯỢT BẰNG FRAMER -----
  const x = useMotionValue(100);
  const y = useMotionValue(100);
  const ref = useRef<HTMLDivElement>(null);

  // tuỳ size cho dễ tăng/giảm
  const textSize = size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-2xl";
  const pad = size === "lg" ? "px-6 py-5" : size === "sm" ? "px-3 py-2" : "px-5 py-4";
  const gap = size === "lg" ? "gap-5" : size === "sm" ? "gap-2" : "gap-4";

  // (tuỳ chọn) giữ trong khung màn hình khi thả
  const clampIntoViewport = () => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const margin = 8;

    let nx = x.get();
    let ny = y.get();

    if (r.left < margin) nx += margin - r.left;
    if (r.top < margin) ny += margin - r.top;
    if (r.right > w - margin) nx -= r.right - (w - margin);
    if (r.bottom > h - margin) ny -= r.bottom - (h - margin);

    x.set(nx);
    y.set(ny);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y, position: "fixed", zIndex: 100 }}
      className="cursor-grab active:cursor-grabbing select-none"
      drag
      dragMomentum={false}
      dragElastic={0}
      whileDrag={{ scale: 1.03 }}
      onDragEnd={clampIntoViewport}
      aria-live="polite"
    >
      <div className={`bg-white/95 backdrop-blur-md shadow-lg rounded-xl border ${pad} flex items-center ${gap}`}>
        <span className={`font-mono ${textSize} font-semibold`}>
          {String(hh).padStart(2, "0")}:{String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
        </span>

        {/* Nút đóng — tone #fcc931 */}
        <button
          onClick={onClose}
          className="
            text-base px-3 py-1.5 rounded
            bg-[#fcc931] text-black
            shadow-[0_2px_0_rgba(0,0,0,0.2)]
            hover:brightness-105 active:translate-y-[1px]
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-offset-2
          "
          aria-label="Đóng đồng hồ"
          title="Đóng"
        >
          ✕
        </button>
      </div>
    </motion.div>
  );
}
