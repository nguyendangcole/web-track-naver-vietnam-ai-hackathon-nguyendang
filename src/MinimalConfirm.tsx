import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

// ==========================
// 1) TYPES
// ==========================
export type ConfirmOptions = {
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "destructive"; // red for danger
  showCancel?: boolean; // false => Alert (only OK)
};

type Request = ConfirmOptions & {
  id: number;
  resolve: (value: boolean) => void; // true confirmed, false canceled/closed
};

// ==========================
// 2) CONTEXT HOOKS
// ==========================
const Ctx = createContext<{
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  alert: (opts: ConfirmOptions) => Promise<void>;
} | null>(null);

export function useConfirm() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useConfirm must be used inside <MinimalConfirmProvider>");
  return ctx.confirm;
}

export function useAlert() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAlert must be used inside <MinimalConfirmProvider>");
  return useCallback(async (opts: ConfirmOptions) => {
    await ctx.confirm({ ...opts, showCancel: false });
  }, [ctx]);
}

// ==========================
// 3) PROVIDER + RENDERER
// ==========================
export function MinimalConfirmProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<Request[]>([]);
  const current = queue[0];

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setQueue((q) => [
        ...q,
        {
          id: Date.now() + Math.random(),
          resolve,
          title: opts.title ?? "Xác nhận",
          description: opts.description ?? "Hành động này có thể không thể hoàn tác.",
          confirmText: opts.confirmText ?? "OK",
          cancelText: opts.cancelText ?? "Huỷ",
          variant: opts.variant ?? "default",
          showCancel: opts.showCancel ?? true,
        },
      ]);
    });
  }, []);

  const value = useMemo(() => ({
    confirm,
    alert: async (opts: ConfirmOptions) => {
      await confirm({ ...opts, showCancel: false });
    },
  }), [confirm]);

  const close = useCallback((ok: boolean) => {
    const cur = queue[0];
    if (!cur) return;
    cur.resolve(ok);
    setQueue((q) => q.slice(1));
  }, [queue]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <MinimalDialog open={!!current} onClose={() => close(false)}>
        {current && (
          <DialogBody
            title={current.title!}
            description={current.description}
            confirmText={current.confirmText!}
            cancelText={current.cancelText!}
            variant={current.variant}
            showCancel={current.showCancel}
            onConfirm={() => close(true)}
            onCancel={() => close(false)}
          />
        )}
      </MinimalDialog>
    </Ctx.Provider>
  );
}

// ==========================
// 4) PRESENTATION COMPONENTS (NO LIBS)
// ==========================
function MinimalDialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode; }) {
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on ESC
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;
  return createPortal(
    <div aria-hidden={!open} className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}>
      {/* overlay */}
      <div
        className={`absolute inset-0  transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      {/* container */}
      <div className="absolute inset-0 grid place-items-center p-4">
        <div
          ref={ref}
          role="alertdialog"
          aria-modal="true"
          className={`w-full max-w-md rounded-2xl bg-[#F5EFE6] shadow-xl border border-black/10 transition-all ${
    open ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

function DialogBody({
  title,
  description,
  confirmText,
  cancelText,
  variant = "default",
  showCancel = true,
  onConfirm,
  onCancel,
}: {
  title: string;
  description?: string;
  confirmText: string;
  cancelText: string;
  variant?: "default" | "destructive";
  showCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold leading-tight text-black">{title}</h2>
        {description && (
          <p className="text-sm text-neutral-600 dark:text-black">{description}</p>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        {showCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            {cancelText}
          </button>
        )}
        <button
          onClick={onConfirm}
          className={`px-4 py-2 rounded-xl text-sm text-white shadow-sm hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black/20 dark:focus:ring-white/20 ${
            variant === "destructive" ? "bg-red-600" : "bg-indigo-600"
          }`}
        >
          {confirmText}
        </button>
      </div>
    </div>
  );
}

// ==========================
// 5) EXAMPLE USAGE (remove in prod)
// ==========================
export function DemoArea() {
  const confirm = useConfirm();
  const alert = useAlert();

  const doDeleteAll = async () => {
    const ok = await confirm({
      title: "Xoá toàn bộ công việc?",
      description: "Thao tác này sẽ xoá vĩnh viễn tất cả task.",
      variant: "destructive",
      confirmText: "OK",
      cancelText: "Cancel",
    });
    if (ok) console.log("Đã xác nhận xoá");
  };

  const showAlert = async () => {
    await alert({ title: "Vui lòng nhập tên công việc và chọn deadline!", confirmText: "OK" });
  };

  return (
    <div className="flex gap-2">
      <button className="px-3 py-2 rounded-md border" onClick={doDeleteAll}>Confirm xoá</button>
      <button className="px-3 py-2 rounded-md border" onClick={showAlert}>Alert lỗi</button>
    </div>
  );
}

// ==========================
// 6) HOW TO WIRE IN APP
// ==========================
// In App.tsx or main.tsx:
// import { MinimalConfirmProvider } from "./MinimalConfirm"; // <- path to this file
// export default function App() {
//   return (
//     <MinimalConfirmProvider>
//       <YourApp />
//     </MinimalConfirmProvider>
//   );
// }
// then inside components:
// const confirm = useConfirm();
// const alert = useAlert();
// const ok = await confirm({ title: "Xoá?", variant: "destructive" });
// await alert({ title: "Thiếu dữ liệu" });
