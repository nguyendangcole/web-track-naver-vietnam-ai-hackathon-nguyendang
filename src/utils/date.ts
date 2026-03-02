// src/utils/date.ts


  
  // Ngày + giờ (Thứ Hai, 10/09/2025, 09:30)
  export const formatDateTimeVN = (d: Date) =>
    d.toLocaleString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  