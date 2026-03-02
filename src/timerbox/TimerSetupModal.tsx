// src/TimerSetupModal.tsx
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: (totalSeconds: number) => void;
  title?: string;
  description?: string;
};

export default function TimerSetupModal({
  open,
  onClose,
  onConfirm,
  title = "Bật đếm giờ",
  description = "Nhập thời gian đếm ngược (HH:MM:SS)",
}: Props) {
  const [hh, setHh] = useState(0);
  const [mm, setMm] = useState(1);
  const [ss, setSs] = useState(0);

  useEffect(() => {
    if (!open) { setHh(0); setMm(1); setSs(0); }
  }, [open]);

  const clamp = (n: number, min: number, max: number) => (isNaN(n) ? 0 : Math.min(Math.max(n, min), max));
  const total = hh * 3600 + mm * 60 + ss;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] bg-black/40 flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: .96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: .96, y: 8 }}
            transition={{ duration: .18, ease: [0.2, 0.8, 0.2, 1] }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            role="dialog" aria-modal="true"
          >
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-gray-600">{description}</p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <label className="text-sm text-gray-600">Thời gian</label>
              <div className="flex items-center gap-2">
                <input type="number" min={0} max={23} value={hh}
                  onChange={(e) => setHh(clamp(Number(e.target.value), 0, 23))}
                  className="w-20 rounded-lg border px-3 py-2 text-center" />
                <span>:</span>
                <input type="number" min={0} max={59} value={mm}
                  onChange={(e) => setMm(clamp(Number(e.target.value), 0, 59))}
                  className="w-20 rounded-lg border px-3 py-2 text-center" />
                <span>:</span>
                <input type="number" min={0} max={59} value={ss}
                  onChange={(e) => setSs(clamp(Number(e.target.value), 0, 59))}
                  className="w-20 rounded-lg border px-3 py-2 text-center" />
              </div>
            </div>

            <p className="mt-2 text-sm text-gray-500">
              Tổng: <strong>{total.toLocaleString()}</strong> giây
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-lg border px-4 py-2 hover:bg-gray-50">Hủy</button>
              <button
                disabled={total <= 0}
                onClick={() => { onConfirm(total); onClose(); }}
                className={`rounded-lg px-4 py-2 text-white ${total>0 ? "bg-indigo-600 hover:bg-indigo-500" : "bg-gray-400 cursor-not-allowed"}`}
              >
                Bắt đầu
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
