// src/components/AchievementsPanel.tsx
import { useEffect, useState } from "react";
import { auth, db } from "../lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import type { Achievement } from "../types";

export default function AchievementsPanel() {
  const [items, setItems] = useState<Achievement[]>([]);

  useEffect(() => {
    const u = auth.currentUser;
    if (!u) return;
    (async () => {
      const col = collection(db, "users", u.uid, "achievements");
      const snap = await getDocs(col);
      const list: Achievement[] = [];
      snap.forEach((d) => list.push(d.data() as Achievement));
      list.sort((a, b) => (a.achievedAt < b.achievedAt ? 1 : -1));
      setItems(list);
    })();
  }, []);

  if (!items.length) {
    return <div className="text-sm text-gray-500 p-4">Chưa có thành tựu nào, hoàn thành task để mở khóa nhé!</div>;
  }

  return (
    <div className="grid grid-cols-2 gap-3 p-4">
      {items.map((a) => (
        <div key={a.id} className="rounded-xl border p-3 bg-white shadow-sm">
          <div className="text-2xl">{a.icon ?? "🏆"}</div>
          <div className="font-semibold mt-1">{a.title}</div>
          <div className="text-xs text-gray-600">{a.description}</div>
          <div className="text-[10px] text-gray-400 mt-2">{new Date(a.achievedAt).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}
