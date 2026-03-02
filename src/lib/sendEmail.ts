import emailjs from "emailjs-com";

/**
 * Dùng EmailJS để gửi mail nhanh từ client.
 * - Vào emailjs.com tạo Service, Template, lấy PUBLIC KEY.
 * - Điền 3 giá trị bên dưới.
 */
const SERVICE_ID = "YOUR_SERVICE_ID";
const TEMPLATE_ID = "YOUR_TEMPLATE_ID";
const PUBLIC_KEY = "YOUR_PUBLIC_KEY";

/** fields tuỳ theo template bạn tạo trong EmailJS */
export async function sendTestEmail(toEmail: string, payload: {
  subject?: string;
  message?: string;
}) {
  if (!toEmail) throw new Error("Thiếu email người nhận");

  const vars = {
    to_email: toEmail,
    subject: payload.subject ?? "Test notification",
    message: payload.message ?? "Xin chào, đây là email test từ QUAO 🚀",
  };

  await emailjs.send(SERVICE_ID, TEMPLATE_ID, vars, PUBLIC_KEY);
}
