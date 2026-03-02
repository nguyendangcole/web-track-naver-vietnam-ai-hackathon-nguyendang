import { useEffect, useMemo, useState } from "react";
import { type Task } from "../types";

type StoreShape = {
  [projectId: string]: {
    tasks: Task[];
    leadMinutes: number; // phút nhắc trước
  };
};

const STORAGE = "tasks_by_project_v1";

function loadStore(): StoreShape {
  try {
    const raw = localStorage.getItem(STORAGE);
    return raw ? (JSON.parse(raw) as StoreShape) : {};
  } catch {
    return {};
  }
}

function saveStore(store: StoreShape) {
  localStorage.setItem(STORAGE, JSON.stringify(store));
}

export function useProjectTasks(projectId: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [leadMinutes, setLeadMinutes] = useState<number>(30);

  // load theo projectId
  useEffect(() => {
    const store = loadStore();
    const slot = store[projectId];
    setTasks(slot?.tasks ?? []);
    setLeadMinutes(slot?.leadMinutes ?? 30);
  }, [projectId]);

  // persist khi tasks/leadMinutes đổi
  useEffect(() => {
    const store = loadStore();
    store[projectId] = { tasks, leadMinutes };
    saveStore(store);
  }, [projectId, tasks, leadMinutes]);

  const addTask = (title: string, deadline: string) => {
    const t: Task = {
      id: crypto.randomUUID(),
      title: title.trim() || "Untitled",
      deadline,
      done: false,
      createdAt: new Date().toISOString(),
      projectId,    
    };
    setTasks((prev) => [t, ...prev]);
  };

  const toggleDone = (id: string, checked: boolean) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              done: checked,
              completedAt: checked ? new Date().toISOString() : undefined,
            }
          : t
      )
    );
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const updateTask = (id: string, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  // sắp xếp: chưa xong trước, theo deadline tăng dần; xong để sau
  const sorted = useMemo(() => {
    const undones = tasks.filter((t) => !t.done);
    const dones = tasks.filter((t) => t.done);
    const byDeadline = (a: Task, b: Task) =>
      (a.deadline || "").localeCompare(b.deadline || "");
    undones.sort(byDeadline);
    dones.sort(byDeadline);
    return [...undones, ...dones];
  }, [tasks]);

  return {
    tasks,
    sorted,
    addTask,
    toggleDone,
    removeTask,
    updateTask,
    leadMinutes,
    setLeadMinutes,
  };
}
