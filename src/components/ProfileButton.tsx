// src/components/ProfileButton.tsx
import { useEffect, useState, useRef } from "react";
import { auth } from "../lib/firebase";
import {
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  updateProfile,
  type User,
} from "firebase/auth";
import AchievementsPanel from "./AchievementsPanel";

type UIUser = { name?: string; email?: string; photoURL?: string } | null;

export default function ProfileButton() {
  const [user, setUser] = useState<UIUser>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // ==== Auth state ====
  useEffect(() => {
    return onAuthStateChanged(auth, (u: User | null) => {
      setUser(
        u
          ? {
              name: u.displayName ?? undefined,
              email: u.email ?? undefined,
              photoURL: u.photoURL ?? undefined,
            }
          : null
      );
    });
  }, []);

  // ==== Click outside ====
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (!open) return;
      const root = ref.current;
      if (root && root.contains(e.target as Node)) return;
      setOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // ==== Sign-in/Sign-up state ====
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // ==== Helpers ====
  const initials =
    user?.name?.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase() ||
    user?.email?.slice(0, 2).toUpperCase() ||
    "U";

  async function withPersistence(rememberChecked: boolean) {
    await setPersistence(auth, rememberChecked ? browserLocalPersistence : browserSessionPersistence);
  }

  // ==== Actions ====
  async function loginGoogle() {
    setBusy(true);
    setErr(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setOpen(false);
    } catch (e: any) {
      setErr(e?.message || "Google Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setErr(null);
    try {
      await signOut(auth);
      setOpen(false);
    } catch (e: any) {
      setErr(e?.message || "Sign out failed");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmitEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await withPersistence(remember);
      const mail = email.trim();

      if (mode === "signin") {
        await signInWithEmailAndPassword(auth, mail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, mail, password);
        // Cập nhật displayName nếu có
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
      }
      setOpen(false);
    } catch (e: any) {
      setErr(e?.message || "Authentication error");
    } finally {
      setBusy(false);
    }
  }

  async function onForgotPw() {
    if (!email.trim()) {
      setErr("Vui lòng nhập email trước khi đặt lại mật khẩu.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      alert("Đã gửi email đặt lại mật khẩu.");
    } catch (e: any) {
      setErr(e?.message || "Gửi email thất bại");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      ref={ref}
      className="fixed top-3 right-3 z-[70]"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Nút avatar */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`h-10 w-10 rounded-full overflow-hidden border bg-white/80 backdrop-blur flex items-center justify-center transition
          ${open ? "opacity-0 pointer-events-none" : ""}`}
        title={user?.name || user?.email || "Profile"}
        aria-label="Profile"
        aria-expanded={open}
        aria-controls="profile-popup"
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt="avatar"
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="text-sm font-semibold text-gray-700">{initials}</span>
        )}
      </button>

      {open && (
        <div
          id="profile-popup"
          className="mt-2 w-[360px] rounded-xl border bg-white/95 backdrop-blur shadow-lg p-3 relative z-[80]"
        >
          {user ? (
            // =================== ĐÃ ĐĂNG NHẬP ===================
            <>
              <div className="flex items-center gap-3 p-2">
                <div className="h-10 w-10 rounded-full overflow-hidden border bg-gray-100 flex items-center justify-center">
                  {user.photoURL ? (
                    <img
                      key={user.photoURL}
                      src={user.photoURL}
                      alt="avatar"
                      className="h-full w-full object-cover"
                      loading="eager"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-sm font-semibold">{initials}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate">{user.name || "User"}</div>
                  <div className="text-xs text-gray-500 truncate">{user.email}</div>
                </div>
              </div>

              {/* Achievements */}
              <div className="mt-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-xs font-medium text-gray-600">🏆 Thành tựu</div>
                </div>
                <div className="max-h-64 overflow-auto rounded-lg border bg-white">
                  <AchievementsPanel />
                </div>
              </div>

              {/* Sign out */}
              <button
                onClick={logout}
                disabled={busy}
                className="w-full mt-3 rounded-lg border px-3 py-2 hover:bg-gray-50 disabled:opacity-60"
              >
                {busy ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            // =================== CHƯA ĐĂNG NHẬP ===================
            <>
              <div className="px-2 pt-1 pb-2">
                <div className="text-sm text-gray-700 font-semibold">Welcome!</div>
                <div className="text-xs text-gray-500">Đăng nhập để đồng bộ To-Do, thành tựu, v.v.</div>
              </div>

              {/* Toggle Sign in / Sign up */}
              <div className="mx-2 inline-flex rounded-xl border p-1 text-sm">
                <button
                  onClick={() => { setMode("signin"); setErr(null); }}
                  className={`px-3 py-1.5 rounded-lg ${mode === "signin" ? "bg-gray-100 font-medium" : "hover:bg-gray-50"}`}
                  disabled={busy}
                >
                  Sign in
                </button>
                <button
                  onClick={() => { setMode("signup"); setErr(null); }}
                  className={`px-3 py-1.5 rounded-lg ${mode === "signup" ? "bg-gray-100 font-medium" : "hover:bg-gray-50"}`}
                  disabled={busy}
                >
                  Sign up
                </button>
              </div>

              {/* Error */}
              {err && (
                <div className="mx-2 mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {err}
                </div>
              )}

              {/* Email form */}
              <form onSubmit={onSubmitEmail} className="mt-3 grid gap-2 px-2">
                {mode === "signup" && (
                  <div>
                    <label className="mb-1 block text-xs font-medium">Name (optional)</label>
                    <input
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Your name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      disabled={busy}
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium">Email address</label>
                  <input
                    type="email"
                    required
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={busy}
                    autoComplete="email"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      required
                      className="w-full rounded-lg border px-3 py-2 pr-12 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={busy}
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-100"
                      tabIndex={-1}
                    >
                      {showPw ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      className="size-4 accent-indigo-600"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      disabled={busy}
                    />
                    Remember for 30 days
                  </label>

                  <button
                    type="button"
                    onClick={onForgotPw}
                    className="text-xs text-indigo-600 hover:underline"
                    disabled={busy}
                  >
                    Forgot password
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-1 rounded-lg bg-[#3b82f6] px-3 py-2 text-sm font-medium text-white hover:brightness-105 disabled:opacity-60"
                >
                  {mode === "signin" ? (busy ? "Signing in…" : "Sign in") : (busy ? "Signing up…" : "Sign up")}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-3 mx-2 text-center text-[11px] text-gray-500">
                <span className="bg-white px-2 relative z-10">or</span>
                <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-gray-200" />
              </div>

              {/* Google */}
              <div className="px-2">
                <button
                  type="button"
                  onClick={loginGoogle}
                  disabled={busy}
                  className="w-full rounded-lg border px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  <span className="inline-block h-5 w-5" aria-hidden>
                    <svg viewBox="0 0 533.5 544.3" className="h-5 w-5"><path fill="#4285F4" d="M533.5 278.4c0-18.5-1.6-36.4-4.7-53.6H272v101.5h146.9c-6.3 34.1-25.3 63-54.1 82.2v68h87.6c51.2-47.2 81.1-116.8 81.1-198.1z"/><path fill="#34A853" d="M272 544.3c73.5 0 135.3-24.3 180.4-66.1l-87.6-68c-24.3 16.3-55.4 26-92.8 26-71.3 0-131.8-48.1-153.5-112.7H28.7v70.9C73.4 492.5 167.1 544.3 272 544.3z"/><path fill="#FBBC05" d="M118.5 323.5c-10-29.8-10-61.8 0-91.6v-70.9H28.7c-40.5 80.9-40.5 174.4 0 255.3l89.8-70.9z"/><path fill="#EA4335" d="M272 107.7c39.9-.6 78.2 14.5 107.4 42.9l80.6-80.6C410.4 24.1 343.4-2 272 0 167.1 0 73.4 51.8 28.7 139.9l89.8 70.9C140.2 155.8 200.7 107.7 272 107.7z"/></svg>
                  </span>
                  Sign in with Google
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
