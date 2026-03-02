// src/components/SidebarRight.tsx
// Team Projects Sidebar (controlled/uncontrolled + MinimalConfirm)

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { useConfirm } from "../MinimalConfirm";

// ===== Accent palette =====
  // base
const ACCENT_BG = "#e9f7fc";   // sidebar background (không trắng)
const ACCENT_BORDER = "black";
const ACCENT_FAINT = "#79cced22";

const ACCENT_DARK = "#2ea3c5"; // nút/active đậm hơn cho dễ nhìn
const ACCENT_TEXT_DARK = "#072b36";

// =====================
// Types
// =====================
export type Project = {
  id: string;
  name: string;
  ownerId: string;
  memberEmails?: string[];
  createdAt?: any;
};

export type Todo = {
  id: string;
  title: string;
  done: boolean;
  deadline?: string; // ISO
  createdAt?: any;
};

// =====================
// Helpers
// =====================
function emailToInitials(email?: string | null) {
  if (!email) return "?";
  const name = (email.split("@")[0] || "?").replace(/[._-]+/g, " ").trim();
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function cleanEmail(s: string) {
  return (s || "").trim().toLowerCase();
}

function buildMailtoInvite({
  to,
  projectName,
  appUrl,
}: {
  to: string;
  projectName: string;
  appUrl: string;
}) {
  const subject = encodeURIComponent(`Join my project: ${projectName}`);
  const body = encodeURIComponent(
    `Chào bạn,\n\nMời bạn cộng tác trong dự án "${projectName}" trên ME Web.\n` +
      `Đăng nhập bằng Gmail, dự án sẽ xuất hiện trong sidebar.\n\nLink: ${appUrl}\n\n— Sent from ME Web`
  );
  return `mailto:${to}?subject=${subject}&body=${body}`;
}

// =====================
// Firestore actions
// =====================
async function createProject(name: string) {
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in");
  const ref = doc(collection(db, "projects"));
  await setDoc(ref, {
    name: name.trim() || "Untitled",
    ownerId: user.uid,
    memberEmails: [cleanEmail(user.email || "")],
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

async function renameProject(projectId: string, name: string) {
  await updateDoc(doc(db, "projects", projectId), {
    name: name.trim() || "Untitled",
  });
}

async function addMemberEmail(projectId: string, email: string) {
  const e = cleanEmail(email);
  await updateDoc(doc(db, "projects", projectId), {
    memberEmails: arrayUnion(e),
  });
}

async function removeMemberEmail(projectId: string, email: string) {
  const e = cleanEmail(email);
  await updateDoc(doc(db, "projects", projectId), {
    memberEmails: arrayRemove(e),
  });
}

async function addTodo(projectId: string, title: string, deadline?: string) {
  const todosCol = collection(db, "projects", projectId, "todos");
  await addDoc(todosCol, {
    title: title.trim(),
    done: false,
    deadline: deadline || null,
    createdAt: serverTimestamp(),
  });
}

// Xoá toàn bộ todos trong project rồi xoá project
async function deleteProjectDeep(projectId: string) {
  const todosCol = collection(db, "projects", projectId, "todos");
  const snap = await getDocs(todosCol);
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  await deleteDoc(doc(db, "projects", projectId));
}

// =====================
// Hooks
// =====================
function useMyProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const user = auth.currentUser;

  useEffect(() => {
    if (!user?.uid || !user?.email) return;
    const emailLower = cleanEmail(user.email);

    const qOwner = query(
      collection(db, "projects"),
      where("ownerId", "==", user.uid)
    );
    const qMember = query(
      collection(db, "projects"),
      where("memberEmails", "array-contains", emailLower)
    );

    const mergeAndSort = (snap: any) => {
      setProjects((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        snap.forEach((d: any) => {
          const data = d.data();
          map.set(d.id, { id: d.id, ...data });
        });
        const arr = Array.from(map.values());
        arr.sort(
          (a: any, b: any) =>
            (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
        );
        return arr as Project[];
      });
    };

    const un1 = onSnapshot(qOwner, mergeAndSort);
    const un2 = onSnapshot(qMember, mergeAndSort);
    return () => {
      un1();
      un2();
    };
  }, [user?.uid, user?.email]);

  return projects;
}

function useTodos(projectId?: string) {
  const [todos, setTodos] = useState<Todo[]>([]);
  useEffect(() => {
    if (!projectId) return;
    const q = query(
      collection(db, "projects", projectId, "todos"),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      const arr: Todo[] = [];
      snap.forEach((d) => arr.push({ id: d.id, ...(d.data() as any) }));
      setTodos(arr);
    });
    return () => unsub();
  }, [projectId]);
  return todos;
}

// =====================
// Component
// =====================
export type SidebarRightProps = {
  appUrl?: string;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;

  /** Controlled project id (optional) */
  projectId?: string;

  /** Notify parent when user switches project inside sidebar (optional) */
  onProjectChange?: (id: string) => void;
};

export default function SidebarRight({
  appUrl = location.origin,
  open = false,
  onOpenChange,
  projectId, // controlled id
  onProjectChange,
}: SidebarRightProps) {
  const confirm = useConfirm();

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");

  // internal state only used when parent does NOT pass projectId
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(
    undefined
  );

  const projects = useMyProjects();

  // Pick which id to use: controlled (prop) or internal state
  const effectiveProjectId = projectId ?? activeProjectId;

  // Auto-select first project when uncontrolled
  useEffect(() => {
    if (projectId) return; // controlled mode: do nothing
    if (!activeProjectId && projects[0]?.id) setActiveProjectId(projects[0].id);
  }, [projects, activeProjectId, projectId]);

  const activeProject = useMemo(
    () =>
      projects.find((p) => p.id === effectiveProjectId) ||
      (projectId ? undefined : projects[0]),
    [projects, effectiveProjectId, projectId]
  );

  const todos = useTodos(activeProject?.id);
  const meEmail = cleanEmail(auth.currentUser?.email || "");
  const isOwner =
    !!activeProject && auth.currentUser?.uid === activeProject.ownerId;

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const id = await createProject(newName);
      setNewName("");
      sessionStorage.setItem("quao_open_after_nav", "1"); // 👈
      onProjectChange?.(id);
      setActiveProjectId(id);
      onOpenChange?.(false); // 🔒 đóng sidebar sau khi tạo
    } catch (e) {
      console.error(e);
      alert("Không tạo được project. Hãy kiểm tra đăng nhập & rules Firestore.");
    } finally {
      setCreating(false);
    }
  };

  const goPersonal = () => {
    onProjectChange?.("personal"); // App sẽ nav("/todo" hoặc "/")
    onOpenChange?.(false); // 🔒 đóng sidebar khi về personal
  };

  const handleInvite = async () => {
    if (!activeProject) return;
    const to = cleanEmail(inviteEmail);
    if (!to) return;
    await addMemberEmail(activeProject.id, to);
    const link = buildMailtoInvite({
      to,
      projectName: activeProject.name,
      appUrl,
    });
    window.open(link, "_blank", "noopener,noreferrer");
    setInviteEmail("");
  };

  const handlePickProject = (id: string) => {
    sessionStorage.setItem("quao_open_after_nav", "1"); // 👈
    onProjectChange?.(id);
    if (!projectId) setActiveProjectId(id);
    onOpenChange?.(false); // 🔒 đóng sidebar khi chọn project
  };

  const handleDeleteProject = async () => {
    if (!activeProject || !isOwner) return;

    const ok = await confirm({
      title: "Xoá dự án?",
      description: `Bạn có chắc muốn xoá dự án “${activeProject.name}”? Tất cả công việc bên trong sẽ bị xoá vĩnh viễn.`,
      confirmText: "Xoá",
      cancelText: "Huỷ",
      variant: "destructive",
    });
    if (!ok) return;

    try {
      await deleteProjectDeep(activeProject.id);
      sessionStorage.setItem("quao_open_after_nav", "1"); // 👈
      onProjectChange?.("personal");
      onOpenChange?.(false); // 🔒 đóng sidebar sau khi xoá
    } catch (e) {
      console.error(e);
      alert("Xoá project thất bại. Kiểm tra quyền hoặc kết nối mạng.");
    }
  };

  return (
    <motion.aside
      initial={{ x: 360, opacity: 0 }}
      animate={{ x: open ? 0 : 360, opacity: open ? 1 : 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      className="fixed right-0 top-14 z-30 flex h-[calc(100vh-56px)] w-[360px] flex-col border-l backdrop-blur"
      style={{
        background: ACCENT_BG,
        borderLeftColor: ACCENT_BORDER,
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{
          background: ACCENT_DARK,
          color: "white",
          borderBottom: `1px solid ${ACCENT_BORDER}`,
        }}
      >
        <div className="text-sm font-semibold">Team · Projects</div>
        <button
          onClick={() => onOpenChange?.(false)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/10 hover:bg-white/20 transition"
          title="Đóng"
          aria-label="Đóng"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ color: "white" }}
          >
            <path d="M6 6l12 12M18 6l-12 12" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* 🔽 Nội dung cuộn được */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y">
        {/* Tạo project */}
        <div
          className="space-y-2 p-4"
          style={{
            borderBottom: `1px solid ${ACCENT_BORDER}`,
            background: "rgba(255,255,255,0.45)",
          }}
        >
          <div
            className="text-xs font-medium"
            style={{ color: ACCENT_TEXT_DARK }}
          >
            Tạo project mới
          </div>
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tên project"
              className="flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring"
              style={{
                background: "white",
                borderColor: ACCENT_BORDER,
              }}
            />
            <button
              onClick={handleCreate}
              disabled={creating || !newName.trim()}
              className="rounded-md px-3 py-2 text-sm shadow disabled:opacity-50 transition"
              style={{
                background: ACCENT_DARK,
                color: "white",
                border: `1px solid ${ACCENT_BORDER}`,
              }}
              title="Tạo"
            >
              {creating ? "..." : "+"}
            </button>
          </div>
        </div>

        {/* Danh sách project */}
        <div
          className="p-4"
          style={{ borderBottom: `1px solid ${ACCENT_BORDER}` }}
        >
          <div
            className="mb-2 text-xs font-medium"
            style={{ color: ACCENT_TEXT_DARK }}
          >
            Projects của bạn
          </div>

          {/* Nút về dự án cá nhân */}
          <button
            onClick={goPersonal}
            className="mb-2 flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition"
            style={{
              background: "rgba(255,255,255,0.65)",
              border: `1px solid ${ACCENT_BORDER}`,
              color: "#0f172a",
            }}
            title="Mở danh sách việc cá nhân của bạn"
          >
            <span className="truncate">Dự án của riêng bạn</span>
            <span
              className="ml-2 rounded px-1.5 py-0.5 text-[10px]"
              style={{
                background: ACCENT_FAINT,
                color: ACCENT_TEXT_DARK,
                border: `1px solid ${ACCENT_BORDER}`,
              }}
            >
              cá nhân
            </span>
          </button>

          <div className="max-h-40 space-y-1 overflow-auto pr-1">
            {projects.map((p) => {
              const isActive = activeProject?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handlePickProject(p.id)}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition"
                  style={{
                    background: isActive ? ACCENT_DARK : "rgba(255,255,255,0.7)",
                    color: isActive ? "white" : "#0f172a",
                    border: `1px solid ${ACCENT_BORDER}`,
                  }}
                >
                  <span className="truncate">{p.name}</span>
                  {p.ownerId === auth.currentUser?.uid ? (
                    <span
                      className="ml-2 rounded px-1.5 py-0.5 text-[10px]"
                      style={{
                        background: isActive ? "rgba(255,255,255,0.18)" : ACCENT_FAINT,
                        color: isActive ? "white" : ACCENT_TEXT_DARK,
                        border: `1px solid ${ACCENT_BORDER}`,
                      }}
                    >
                      chủ dự án
                    </span>
                  ) : (
                    <span
                      className="ml-2 rounded px-1.5 py-0.5 text-[10px]"
                      style={{
                        background: isActive ? "rgba(255,255,255,0.18)" : ACCENT_FAINT,
                        color: isActive ? "white" : ACCENT_TEXT_DARK,
                        border: `1px solid ${ACCENT_BORDER}`,
                      }}
                    >
                      được chia sẻ
                    </span>
                  )}
                </button>
              );
            })}
            {!projects.length && (
              <div className="text-xs text-slate-600">
                Chưa có project. Hãy tạo một cái ở trên.
              </div>
            )}
          </div>
        </div>

        {/* Khu điều khiển project đang chọn */}
        {activeProject && (
          <div
            className="space-y-3 p-4"
            style={{
              borderBottom: `1px solid ${ACCENT_BORDER}`,
              background: "rgba(255,255,255,0.45)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-800">
                {activeProject.name}
              </div>
              {isOwner && (
                <div className="flex items-center gap-2">
                  <RenameInline
                    onRename={async (name) => renameProject(activeProject.id, name)}
                  />
                  <button
                    onClick={handleDeleteProject}
                    className="text-xs hover:underline"
                    style={{ color: "#b91c1c" }}
                    title="Xoá project"
                  >
                    Xoá project
                  </button>
                </div>
              )}
            </div>

            {/* Thành viên */}
            <div>
              <div
                className="mb-2 text-xs font-medium"
                style={{ color: ACCENT_TEXT_DARK }}
              >
                Thành viên
              </div>
              <div className="flex flex-wrap gap-2">
                {(activeProject.memberEmails || []).map((e) => (
                  <div
                    key={e}
                    className="group flex items-center gap-1 rounded-full px-2 py-1 text-xs"
                    style={{
                      background: "rgba(255,255,255,0.9)",
                      border: `1px solid ${ACCENT_BORDER}`,
                    }}
                  >
                    <div
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold"
                      style={{
                        background: ACCENT_FAINT,
                        color: ACCENT_TEXT_DARK,
                        border: `1px solid ${ACCENT_BORDER}`,
                      }}
                    >
                      {emailToInitials(e)}
                    </div>
                    <span className="max-w-[140px] truncate">{e}</span>
                    {isOwner && cleanEmail(e) !== meEmail && (
                      <button
                        onClick={() => removeMemberEmail(activeProject.id, e)}
                        className="opacity-0 transition-opacity group-hover:opacity-100"
                        title="Gỡ thành viên"
                        style={{ color: "#64748b" }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Mời qua Gmail */}
              <div className="mt-3 flex gap-2">
                <input
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  type="email"
                  placeholder="Gmail người bạn..."
                  className="flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring"
                  style={{
                    background: "white",
                    borderColor: ACCENT_BORDER,
                  }}
                />
                <button
                  onClick={handleInvite}
                  disabled={!inviteEmail.trim()}
                  className="rounded-md px-3 py-2 text-sm shadow disabled:opacity-50 transition"
                  style={{
                    background: ACCENT_DARK,
                    color: "white",
                    border: `1px solid ${ACCENT_BORDER}`,
                  }}
                >
                  Mời
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Thêm việc nhanh */}
        {activeProject && <QuickAddTodo projectId={activeProject.id} />}

        {/* Todos preview */}
        <div className="p-4">
          <div
            className="mb-2 text-xs font-medium"
            style={{ color: ACCENT_TEXT_DARK }}
          >
            Todo list
          </div>
          {!activeProject && (
            <div className="text-xs text-slate-600">Chọn một project.</div>
          )}
          {activeProject && (
            <ul className="space-y-2">
              {todos.map((t) => (
                <li
                  key={t.id}
                  className="rounded-md px-3 py-2 text-sm"
                  style={{
                    background: "rgba(255,255,255,0.9)",
                    border: `1px solid ${ACCENT_BORDER}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{t.title}</span>
                    {t.deadline && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px]"
                        style={{
                          background: ACCENT_FAINT,
                          color: ACCENT_TEXT_DARK,
                          border: `1px solid ${ACCENT_BORDER}`,
                        }}
                      >
                        {new Date(t.deadline).toLocaleString("vi-VN", {
                          hour12: false,
                        })}
                      </span>
                    )}
                  </div>
                </li>
              ))}
              {!todos.length && (
                <div className="text-xs text-slate-600">Chưa có todo nào.</div>
              )}
            </ul>
          )}
        </div>
      </div>
    </motion.aside>
  );
}

// =====================
// Subcomponents
// =====================
function RenameInline({ onRename }: { onRename: (name: string) => Promise<any> }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState("");
  return (
    <div>
      {!editing ? (
        <button
          onClick={() => setEditing(true)}
          className="text-xs hover:underline"
          style={{ color: ACCENT_DARK }}
          title="Đổi tên"
        >
          Đổi tên
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <input
            autoFocus
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="Tên mới"
            className="w-40 rounded-md border px-2 py-1 text-xs"
            style={{ background: "white", borderColor: ACCENT_BORDER }}
          />
          <button
            onClick={async () => {
              await onRename(val);
              setEditing(false);
              setVal("");
            }}
            className="rounded-md px-2 py-1 text-xs shadow hover:opacity-90 transition"
            style={{
              background: ACCENT_DARK,
              color: "white",
              border: `1px solid ${ACCENT_BORDER}`,
            }}
          >
            Lưu
          </button>
          <button
            onClick={() => setEditing(false)}
            className="text-xs text-slate-600"
          >
            Huỷ
          </button>
        </div>
      )}
    </div>
  );
}

function QuickAddTodo({ projectId }: { projectId: string }) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setLoading(true);
    try {
      await addTodo(projectId, title, deadline || undefined);
      setTitle("");
      setDeadline("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="space-y-2 p-4"
      style={{
        borderBottom: `1px solid ${ACCENT_BORDER}`,
        background: "rgba(255,255,255,0.45)",
      }}
    >
      <div className="text-xs font-medium" style={{ color: ACCENT_TEXT_DARK }}>
        Thêm việc nhanh
      </div>
      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tên việc..."
          className="flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring"
          style={{ background: "white", borderColor: ACCENT_BORDER }}
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="rounded-md border px-2 py-1 text-xs"
          style={{ background: "white", borderColor: ACCENT_BORDER }}
        />
        <button
          onClick={submit}
          disabled={loading || !title.trim()}
          className="rounded-md px-3 py-2 text-sm shadow disabled:opacity-50 transition"
          style={{
            background: ACCENT_DARK,
            color: "white",
            border: `1px solid ${ACCENT_BORDER}`,
          }}
        >
          {loading ? "Đang lưu..." : "Thêm"}
        </button>
      </div>
    </div>
  );
}
