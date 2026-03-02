// src/components/AuthMini.tsx
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from "firebase/auth";
import { onAuthStateChanged, setPersistence, browserLocalPersistence } from "firebase/auth";
import { auth } from "../lib/firebase";
import { useEffect, useState } from "react";

export default function AuthMini() {
  const [me, setMe] = useState<{ uid: string | null; name: string; email: string }>(
    { uid: null, name: "", email: "" }
  );
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setMe({
        uid: u?.uid ?? null,
        name: u?.displayName ?? "",
        email: u?.email ?? "",
      });
    });
  }, []);

  async function login() {
    setErr(null); setLoading(true);
    try {
      await setPersistence(auth, browserLocalPersistence);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      // Nếu tới đây: thành công. User sẽ được tạo trong Authentication → Users.
    } catch (e: any) {
      console.error("Google login error:", e?.code, e?.message, e);
      // Fallback nếu popup bị chặn
      if (e?.code === "auth/popup-blocked") {
        try {
          const provider = new GoogleAuthProvider();
          await signInWithRedirect(auth, provider);
        } catch (e2: any) {
          setErr(`${e2?.code || "auth/unknown"}: ${e2?.message || ""}`);
        }
      } else {
        setErr(`${e?.code || "auth/unknown"}: ${e?.message || ""}`);
      }
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    setErr(null);
    await auth.signOut();
  }

  return (
    <div className="mb-4 flex items-center gap-2">
      {me.uid ? (
        <>
          <span className="text-sm text-gray-600">Hi, {me.name || me.email}</span>
          <button onClick={logout} className="rounded-lg border px-3 py-1.5 bg-white/80 hover:bg-white">
            Logout
          </button>
        </>
      ) : (
        <button
          onClick={login}
          disabled={loading}
          className="rounded-lg border px-3 py-1.5 bg-white/80 hover:bg-white disabled:opacity-60"
        >
          {loading ? "Đang đăng nhập..." : "Login Google"}
        </button>
      )}
      {err && <span className="text-xs text-red-600">{err}</span>}
    </div>
  );
}
