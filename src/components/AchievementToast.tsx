// src/components/AchievementToast.tsx
import { motion, AnimatePresence } from "framer-motion";
import type { Achievement } from "../types";

export default function AchievementToast({ a }: { a: Achievement | null }) {
  return (
    <AnimatePresence>
      {a && (
        <motion.div
          initial={{ y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -16, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] rounded-2xl bg-[#d8e4aa] backdrop-blur px-4 py-3 shadow-xl border"
        >
          <div className="flex items-center gap-3">
            <div className="text-2xl">{a.icon ?? "🏆"}</div>
            <div>
              <div className="font-semibold">{a.title}</div>
              <div className="text-xs text-black">{a.description || "Achievement unlocked!"}</div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
