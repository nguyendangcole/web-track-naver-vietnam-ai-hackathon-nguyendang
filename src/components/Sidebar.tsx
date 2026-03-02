import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

export type SidebarProject = { id: string; name: string; tasks?: unknown[] };

type Props = {
  projects: SidebarProject[];
  currentId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
  collapsed: boolean;
  onToggle: () => void;
};

export default function Sidebar({
  projects,
  currentId,
  onSelect,
  onAdd,
  onRename,
  onRemove,
  collapsed,
  onToggle,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  // phím tắt "M" để đóng/mở sidebar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "m" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        onToggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggle]);

  // width sidebar: 280 khi mở, 64 khi đóng
  const w = collapsed ? "w-16" : "w-72";

  const handleStartEdit = (id: string, name: string) => {
    setEditingId(id);
    setDraftName(name);
  };
  const handleCommit = () => {
    if (editingId) {
      const name = draftName.trim() || "Untitled";
      onRename(editingId, name);
      setEditingId(null);
      setDraftName("");
    }
  };

  const ProjectRow = ({ id, name, count }: { id: string; name: string; count: number }) => {
    const active = id === currentId;
    return (
      <li
        className={`group flex items-center gap-2 rounded-lg px-2 py-2 cursor-pointer
          ${active ? "bg-gray-900 text-white" : "hover:bg-gray-100"}`}
        onClick={() => onSelect(id)}
      >
        {/* icon folder đơn giản */}
        <span className={`inline-flex h-6 w-6 items-center justify-center rounded-md border ${active ? "border-white/40" : "border-gray-300"}`}>
          📁
        </span>

        {/* tên hoặc ô edit */}
        {!collapsed && (
          <div className="flex-1 min-w-0">
            {editingId === id ? (
              <input
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={handleCommit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCommit();
                  if (e.key === "Escape") {
                    setEditingId(null);
                    setDraftName("");
                  }
                }}
                className="w-full rounded-md border px-2 py-1 text-sm text-gray-900 outline-none"
              />
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate ${active ? "text-white" : "text-gray-900"}`}>{name}</span>
                <span className={`text-xs ${active ? "text-white/80" : "text-gray-500"}`}>{count}</span>
              </div>
            )}
          </div>
        )}

        {/* nút edit / delete hiện khi hover (và không collapsed) */}
        {!collapsed && editingId !== id && (
          <div className="ml-auto hidden shrink-0 items-center gap-1 group-hover:flex">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleStartEdit(id, name);
              }}
              className={`rounded-md border px-2 py-1 text-xs ${active ? "border-white/40 text-white/90" : "text-gray-700 hover:bg-gray-200"}`}
              title="Đổi tên"
            >
              Edit
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`Xoá project "${name}"?`)) onRemove(id);
              }}
              className={`rounded-md border px-2 py-1 text-xs ${active ? "border-white/40 text-white/90" : "text-rose-700 hover:bg-rose-100"}`}
              title="Xoá"
            >
              Del
            </button>
          </div>
        )}
      </li>
    );
  };

  const totalTasks = useMemo(
    () =>
      projects.reduce((sum, p) => sum + (Array.isArray(p.tasks) ? p.tasks.length : 0), 0),
    [projects]
  );

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 64 : 288 }}
      transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      className={`relative h-screen border-r bg-white/90 backdrop-blur ${w} z-30`}
    >
      {/* top bar của sidebar */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b bg-white/90 px-2 py-2">
        <button
          onClick={onToggle}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border hover:bg-gray-50"
          title="Open/close sidebar (M)"
        >
          {/* icon split */}
          <span className="text-lg">▮▯</span>
        </button>

        {!collapsed && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">My Projects</span>
            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{totalTasks}</span>
          </div>
        )}

        {!collapsed && (
          <button
            onClick={onAdd}
            className="ml-auto inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm hover:bg-gray-50"
            title="Add project"
          >
            <span className="text-base">＋</span> <span>Add</span>
          </button>
        )}
      </div>

      {/* danh sách project */}
      <div className="p-2">
        <ul className="space-y-1">
          {projects.map((p) => (
            <ProjectRow
              key={p.id}
              id={p.id}
              name={p.name}
              count={Array.isArray(p.tasks) ? p.tasks.length : 0}
            />
          ))}
        </ul>
      </div>
    </motion.aside>
  );
}
