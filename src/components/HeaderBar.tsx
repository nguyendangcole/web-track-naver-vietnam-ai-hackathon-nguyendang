// ===============================
// src/components/HeaderBar.tsx — Minimal
// Top fixed header (56px). NO logo, NO menu. Only profile avatar at right.
// ===============================

import ProfileButton from "./ProfileButton"; // ensure this exists

export default function HeaderBar() {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-14 border-b bg-[#e5ed23] backdrop-blur">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-end px-3">
          {/* Right: Avatar only */}
          <div className="flex items-center gap-2">
            <ProfileButton />
          </div>
        </div>
      </header>
      {/* Spacer to avoid content overlap */}
      <div className="h-14" />
    </>
  );
}
