// src/components/NoteLeft.tsx
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";


const MIN_W = 220;
const MIN_H = 220;

export default function NoteLeft({ open = true }: { open?: boolean }) {
  const [note, setNote] = useState(() => localStorage.getItem("note_left_text") || "");
  const [pos, setPos] = useState(() => {
    const left = Number(localStorage.getItem("note_left_x") ?? 16);
    const top  = Number(localStorage.getItem("note_left_y") ?? 96);
    return { left, top };
  });
  

  const boxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const id = setTimeout(() => localStorage.setItem("note_left_text", note), 250);
    return () => clearTimeout(id);
  }, [note]);

  useEffect(() => {
    const id = setTimeout(() => {
      localStorage.setItem("note_left_x", String(pos.left));
      localStorage.setItem("note_left_y", String(pos.top));
    }, 150);
    return () => clearTimeout(id);
  }, [pos]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || !("ResizeObserver" in window)) return;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(MIN_W, Math.round(rect.width));
      const h = Math.max(MIN_H, Math.round(rect.height));
      localStorage.setItem("note_left_w", String(w));
      localStorage.setItem("note_left_h", String(h));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      setPos({
        left: Math.max(8, Math.round(e.clientX - dragOffsetRef.current.x)),
        top:  Math.max(8, Math.round(e.clientY - dragOffsetRef.current.y)),
      });
    };
    const onUp = () => (draggingRef.current = false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const startDrag = (e: React.MouseEvent) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    draggingRef.current = true;
    dragOffsetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  if (!open) return null; // ẩn khi tắt

  return (
    <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      ref={boxRef}
      className="fixed z-50 flex flex-col rounded-xl border bg-[#F5EFE6]/95 backdrop-blur shadow-lg overflow-auto resize"
      style={{
        left: pos.left,
        top: pos.top,
        width: Number(localStorage.getItem("note_left_w") ?? 320),
        height: Number(localStorage.getItem("note_left_h") ?? 360),
        maxHeight: "80vh",
        maxWidth: "80vw",
      }}
    >
      
      <div className="relative">
       {/* Drag handle ở GIỮA MÉP TRÊN */}
  <button
    type="button"
    onMouseDown={startDrag}
   
    className="group absolute left-1/2 -translate-x-1/2 -top-3 cursor-grab active:cursor-grabbing select-none"
  >
    <span className="flex h-6 items-center rounded-full bg-white dark:bg-neutral-700/70 
                     px-2 backdrop-blur shadow-md ring-1 ring-black/10">
      {/* 6 chấm •••••• kiểu “grip” */}
      <span className="grid grid-cols-3 gap-0.5">
        <span className="size-1.5 rounded-full bg-neutral-500/90 group-hover:bg-neutral-700/90" />
        <span className="size-1.5 rounded-full bg-neutral-500/90 group-hover:bg-neutral-700/90" />
        <span className="size-1.5 rounded-full bg-neutral-500/90 group-hover:bg-neutral-700/90" />
        <span className="size-1.5 rounded-full bg-neutral-500/90 group-hover:bg-neutral-700/90" />
        <span className="size-1.5 rounded-full bg-neutral-500/90 group-hover:bg-neutral-700/90" />
        <span className="size-1.5 rounded-full bg-neutral-500/90 group-hover:bg-neutral-700/90" />
      </span>
    </span>
  </button>

  {/* Thanh tiêu đề (bên dưới handle) */}
  <div
    className="flex cursor-grab active:cursor-grabbing select-none items-center justify-between 
               border-b px-3 py-2"
  
    onMouseDown={startDrag}
    role="toolbar"
    
  >
    <div className="flex items-center gap-2">
     
     
      <span className="text-sm font-semibold">Ghi chú</span>
    </div>

    <span className="text-[11px] leading-tight text-gray-500">
     
    </span>
  </div>

        
      </div>

      <div className="flex-1 p-3">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Viết ghi chú ở đây..."
          className="h-full w-full resize-none rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
    </motion.div>
  );
}
