// src/pages/Home.tsx
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { auth, saveContact } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";


/** ---------- Motion Background for a section (with subtle parallax) ---------- */
function SectionBG({
  bgUrl,
  overlay = "",
  className = "",
  delay = 0,
  strength = 20,
}: {
  bgUrl: string;
  overlay?: string;
  className?: string;
  delay?: number;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength]);

  return (
    <div ref={ref} className={`absolute inset-0 -z-10 ${className}`}>
      <motion.div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat will-change-transform"
        style={{ backgroundImage: `url('${bgUrl}')`, y }}
        initial={{ opacity: 0, scale: 1.03 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1], delay }}
      />
      {overlay ? (
        <motion.div
          className={`absolute inset-0 ${overlay}`}
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: "easeOut", delay }}
        />
      ) : null}
    </div>
  );
}



/** -------------------- Contact form -------------------- */
function ContactForm() {
  const [me, setMe] = useState<{ uid: string | null; name: string; email: string }>({
    uid: null,
    name: "",
    email: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState<null | boolean>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setMe({
        uid: u?.uid ?? null,
        name: u?.displayName ?? "",
        email: u?.email ?? "",
      });
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setOk(null);
    try {
      await saveContact({
        name: me.name || "Guest",
        email: me.email || "guest@example.com",
        message,
        userId: me.uid,
      });
      setOk(true);
      setMessage("");
    } catch (e) {
      console.error(e);
      setOk(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border overflow-hidden bg-white/70 backdrop-blur">
      <div className="grid md:grid-cols-2">
        <div className="p-8">
          <h3 className="text-2xl font-semibold">Liên hệ</h3>

          <form onSubmit={onSubmit} className="mt-6 grid gap-3">
            <input
              className="rounded-lg border px-4 py-2 bg-white/80"
              placeholder="Tên"
              value={me.name}
              onChange={(e) => setMe((s) => ({ ...s, name: e.target.value }))}
            />
            <input
              className="rounded-lg border px-4 py-2 bg-white/80"
              placeholder="Email"
              type="email"
              value={me.email}
              onChange={(e) => setMe((s) => ({ ...s, email: e.target.value }))}
            />
            <textarea
              className="rounded-lg border px-4 py-2 bg-white/80 min-h-[120px]"
              placeholder="Tin nhắn…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex items-center justify-center rounded-xl px-5 py-2.5 bg-[#fcc931] text-white hover:bg-[#f8d038] disabled:opacity-60"
            >
              {loading ? "Đang gửi..." : "Gửi"}
            </button>

            {ok === true && (
              <div className="text-green-700 bg-green-100 rounded-lg px-3 py-2">
                Đã lưu liên hệ!
              </div>
            )}
            {ok === false && (
              <div className="text-red-700 bg-red-100 rounded-lg px-3 py-2">
                Gửi thất bại, thử lại sau.
              </div>
            )}
          </form>
        </div>

        <div className="min-h-[260px] bg-[url('/cta-image.png')] bg-cover bg-center" />
      </div>
    </div>
  );
}

/** ------------------------------ Home page ------------------------------ */
export default function Home() {
  const nav = useNavigate();

  return (
    <div className="scroll-smooth">
      {/* ================= HERO ================= */}
      <section id="hero" className="relative min-h-screen flex items-center overflow-hidden">
        <SectionBG bgUrl="/Genz (90).png" overlay="bg-black/10" strength={24} />

        <div className="mx-auto max-w-6xl w-full grid grid-cols-1 md:grid-cols-2 items-center gap-10 px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="order-1 text-left md:pr-8"
          >
            <div className="mt-100 flex flex-col items-start gap-4">
              {/* 🔒 Nút vào To-Do: để RequireAuth xử lý ép đăng nhập */}
              <button
                onClick={() => nav("/todo")}
                className="inline-flex items-center justify-center gap-2 px-12 py-4 rounded-xl
                           bg-[#8ace00] text-white text-lg font-semibold shadow-md hover:shadow-lg
                           transition-colors duration-200 hover:bg-[#e5ed23]
                           focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5ed23] focus-visible:ring-offset-2
                           transform-gpu motion-safe:hover:-translate-y-0.5 motion-safe:hover:scale-[1.02]"
              >
                Đi tới Todo List
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10.293 15.707a1 1 0 010-1.414L13.586 11H4a1 1 0 110-2h9.586l-3.293-3.293a1 1 0 111.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z"/>
                </svg>
              </button>

              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 px-12 py-4 rounded-xl
                           bg-[#d395ff] backdrop-blur text-white text-lg font-semibold shadow-sm hover:bg-[#8558a3]
                           transition-colors duration-200"
              >
                Xem tính năng
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= ABOUT ================= */}
      <section id="about" className="relative py-20 overflow-hidden">
        <SectionBG bgUrl="/Genz (5).png" overlay="bg-white/10" delay={0.05} strength={18} />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.24 }}
          className="mx-auto max-w-6xl px-6 grid gap-10 md:grid-cols-2"
        >
          <div className="rounded-2xl border bg-white/70 backdrop-blur p-6">
            <h2 className="text-3xl font-bold">About — Quao To Do</h2>
            <p className="mt-3 text-gray-700">
              Chào mừng các bạn đến với Quao to do hoặc "Quạo to do!"
             Website này được tạo ra để giúp đỡ các bạn trẻ đặc biệt là sinh viên không lo lắng về việc quản lý thời gian nữa
            </p>
            <ul className="mt-6 space-y-3 text-gray-700">
              <li>• Mang phong cách trẻ giành riêng cho các bạn genZ năng động</li>
              <li>• Linh hoạt, tiện dụng và bánh cuốn luôn</li>
              <li>• 
                Cùng thoả sức sáng tạo và ứng biến trong công việc và học tập</li>
                <li>• Giao diện thân thiện và dễ dùng</li> 
                <li>• Miễn phí và không quảng cáo</li>
            </ul>
          </div>

          <div className="rounded-2xl border p-6 bg-white/60 backdrop-blur">
          <div
  className="aspect-[4/3] w-full rounded-xl bg-cover bg-center shadow-md"
  style={{ backgroundImage: "url('/homepage.png')" }}   // đổi đường dẫn ảnh của bạn
  role="img"
  aria-label="Ảnh giới thiệu QUAO To Do"
/>
          </div>

          
        </motion.div>
      </section>

      {/* ================= FEATURES ================= */}
      <section id="features" className="relative py-30 overflow-hidden">
  <SectionBG bgUrl="/Genz (11).png" overlay="bg-white/10" delay={0.07} strength={18} />
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    transition={{ duration: 0.24 }}
    className="mx-auto max-w-6xl px-6"
  >
    <div className="text-center">
      <h2 className="text-3xl font-bold">Features — Tính năng</h2>
      <p className="mt-4 text-4xl">Một số tính năng “hết sẩy con bà bảy” của QUAO To-Do.</p>
    </div>

    {/** Dữ liệu tính năng */}
    {(() => {
      const features = [
        {
          title: "Làm nhóm",
          desc:
            "Tạo project chung, phân quyền nhẹ nhàng, mọi người cùng thấy & cập nhật theo thời gian thực. Tag người phụ trách, đánh dấu khẩn cấp, theo dõi tiến độ tại một nơi.",
          bullets: [
            "Realtime với Firestore — không cần reload",
            "Rõ vai trò: ai làm gì, deadline ra sao",
            "Ghi chú/bình luận ngay trên từng task",
          ],
        },
        {
          title: "Phân tích thói quen",
          desc:
            "Hiểu cách bạn làm việc: giờ hay hoàn thành, tỉ lệ trễ hạn, chu kỳ bận rộn. Gợi ý khung giờ vàng để bạn hoàn thành nhanh hơn.",
          bullets: [
            "Biểu đồ hoàn thành theo ngày/tuần",
            "Tỉ lệ done đúng hạn vs trễ hạn",
            "Gợi ý ‘giờ vàng’ dựa trên lịch sử",
          ],
        },
        {
          title: "Đặt thông báo nhắc nhở",
          desc:
            "Chủ động trước deadline: đặt nhắc trước theo giây/phút/giờ, kèm âm thanh và toast cảnh báo. Không còn lỡ việc quan trọng.",
          bullets: [
            "Lead time tuỳ chỉnh (giây/phút/giờ)",
            "Toast + âm thanh cảnh báo",
            "Chống lặp nhắc thông minh",
          ],
        },
      ];

      return (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.24 }}
              className="rounded-2xl border bg-white/70 backdrop-blur p-6"
            >
              <h3 className="font-semibold text-lg">{f.title}</h3>
              <p className="mt-2 text-gray-700 text-sm">{f.desc}</p>
              <ul className="mt-3 space-y-1 text-sm text-gray-700 list-disc pl-5">
                {f.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      );
    })()}
  </motion.div>
</section>


      {/* ================= USERS ================= */}
      <section id="users" className="relative py-20 overflow-hidden">
        <SectionBG bgUrl="/Genz (12).png" overlay="bg-white/10" delay={0.09} strength={18} />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.24 }}
          className="mx-auto max-w-6xl px-6"
        >
          <div className="text-center">
            <h2 className="text-3xl font-bold">Users — Người dùng gần đây</h2>
           
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
  {[
    { name: "2brokegirls", email: "2brokegirls@gmail.com" },
    { name: "netflix", email: "friends@gmail.com" },
    { name: "quao", email: "quaotodo@naver.com" },
    { name: "productivity", email: "blackpink@yg.com" },
    { name: "teamlead", email: "moneyheist@gmail.com" },
    { name: "zenfocus", email: "strangerthings@gmail.com" },
  ].map((u) => (
    <div key={u.email} className="rounded-2xl border bg-white/70 backdrop-blur p-5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-gray-200 grid place-items-center text-sm font-semibold text-gray-700">
          {u.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{u.name}</div>
          <div className="text-sm text-gray-600 truncate">{u.email}</div>
        </div>
        <span className="text-xs rounded-full px-2 py-1 bg-emerald-100 text-emerald-700 shrink-0">
          Active
        </span>
      </div>
    </div>
  ))}
</div>

        </motion.div>
      </section>

      {/* ================= CONTACT ================= */}
      <section id="contact" className="relative py-15 overflow-hidden">
  <SectionBG bgUrl="/Genz (55).png" delay={0.11} strength={18} />

  <div className="mx-auto max-w-6xl w-full grid grid-cols-1 md:grid-cols-2 items-start gap-1 px-6">
    <div className="order-1 md:order-1 justify-self-start">
      <div className="mt-6 w-full max-w-sm mx-auto md:mx-0">
        <ContactForm />
      </div>
    </div>
  </div>
</section>


      {/* ================= FOOTER ================= */}
      <footer className="border-t bg-[#8ace00] backdrop-blur">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-gray-600 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div>© {new Date().getFullYear()} QUAO. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <a href="#about" className="hover:text-gray-900">About</a>
            <a href="#features" className="hover:text-gray-900">Features</a>
            <a href="#contact" className="hover:text-gray-900">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

