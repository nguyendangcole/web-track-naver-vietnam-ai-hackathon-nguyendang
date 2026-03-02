// src/hooks/useUserSettings.ts
import { useEffect, useState } from "react";
import { auth, db } from "../lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export type UserSettings = {
  email: string;
  notifyEmail: boolean;
  frequency: "immediate" | "daily";
  language?: "vi" | "en" | "ko"; 
  theme?: "light" | "night";// ⬅️ NEW
};

// ví dụ trong src/types.ts



const DEFAULTS: UserSettings = {
  email: "",
  notifyEmail: false,
  frequency: "immediate",
  language: "vi", 
  theme: "light",// ⬅️ NEW
};

export function useUserSettings() {
  const [uid, setUid] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUid(u?.uid ?? null);

      if (!u) {
        setSettings(DEFAULTS);
        setLoading(false);
        return;
      }

      // load settings từ Firestore
      const ref = doc(db, "users", u.uid);
      const snap = await getDoc(ref);
      const data = snap.data() as any;

      const merged: UserSettings = {
        email: u.email ?? data?.email ?? DEFAULTS.email,
        notifyEmail: data?.notifyEmail ?? DEFAULTS.notifyEmail,
        frequency: data?.frequency ?? DEFAULTS.frequency,
        language: (data?.language as "vi" | "en" | "ko" | undefined) ?? DEFAULTS.language, // ⬅️ NEW
      };

      setSettings(merged);
      setLoading(false);
    });
  }, []);

  async function save(next: Partial<UserSettings>) {
    if (!uid) throw new Error("Chưa đăng nhập");
    setSaving(true);
    try {
      const ref = doc(db, "users", uid);
      const payload: UserSettings = { ...settings, ...next };
      await setDoc(ref, payload, { merge: true });
      setSettings(payload);
    } finally {
      setSaving(false);
    }
  }

  return { uid, settings, setSettings, save, loading, saving };
}
