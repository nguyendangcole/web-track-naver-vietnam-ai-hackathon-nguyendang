// src/tour/DriverTour.tsx
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";

export type IntroSelectors = {
  // chung
  mainMenu?: string;
  quickNav?: string;
  addBtn?: string;
  notifyToggle?: string;
  viewSwitch?: string;
  noteFab?: string;

  // menubar
  menuPanel?: string;       // panel đã mở
  menuTeamUp?: string;      // "Team up (chia sẻ to do list)"
  menuAnalytics?: string;   // "Xem phân tích dữ liệu"
  menuTimer?: string;       // "Bật đếm giờ"
  menuExportIcs?: string;   // "Xuất lịch (.ics) → Google Calendar"
  menuSettings?: string;    // "Cài đặt"
};

export function runIntroTourOnce(opts: {
  selectors: IntroSelectors;
  onceKey?: string; // default: 'quao_tour_done_v1'
}) {
  const { selectors, onceKey = "quao_tour_done_v1" } = opts;
  if (typeof window === "undefined") return;
  if (localStorage.getItem(onceKey) === "1") return;

  // 👉 bảo đảm menu mở trước khi highlight
  const openMenu = () => {
    const btn = selectors.mainMenu
      ? (document.querySelector(selectors.mainMenu) as HTMLElement)
      : null;
    // nếu panel chưa có trong DOM hoặc đang hidden thì thử click nút
    const panel = selectors.menuPanel
      ? (document.querySelector(selectors.menuPanel) as HTMLElement)
      : null;
    const panelHidden = panel && (panel as any).offsetParent === null; // thg hay dùng hidden
    if (btn && (!panel || panelHidden)) btn.click();
  };

  const steps: DriveStep[] = [
    {
      popover: {
        title: "Chào mừng đến QUAO TO DO or Quạo To Do",
        description:
          "Cùng xem nhanh các khu vực chính và Menubar ở góc trái nhé các tình yêu!",
        side: "bottom",
        align: "start",
      },
    },

    // Nút mở Menubar (nếu có)
    selectors.mainMenu
      ? {
          element: selectors.mainMenu,
          popover: {
            title: "Menubar",
            description:
              "Nhấn để mở bảng chức năng nhanh. Mình sẽ giới thiệu từng mục ngay bên dưới.",
            side: "bottom",
            align: "end",
          },
          // onNextClick: () => openMenu(), // ❌ driver.js không hỗ trợ prop này
        }
      : undefined,

    // Toàn bộ panel: mô tả theo nhóm giống ảnh của bạn
    selectors.menuPanel
      ? {
          element: selectors.menuPanel,
          popover: {
            title: "Menubar (tổng quan)",
            description: `
Tạo/chia sẻ project nhóm </br>
Xem phân tích dữ liệu, hiệu suất, streak, on-time vs trễ </br>
Bật đếm giờ — Phương pháp Pomodoro , chu kỳ làm việc sâu, v.v.. </br>
Xuất lịch (.ics) và Google Calendar (xuất công việc sang lịch ngoài) </br>
Cài đặt — gửi mail tự động`,
            side: "right",
            align: "center",
          },
        }
      : undefined,

    // Lướt qua từng mục (nếu bạn truyền selector)
    selectors.menuTeamUp && {
      element: selectors.menuTeamUp,
      popover: {
        title: "Team up",
        description:
          "Chia sẻ to-do list với mọi người, phân quyền và đồng bộ tức thời.",
        side: "right",
        align: "start",
      },
    },
    selectors.menuAnalytics && {
      element: selectors.menuAnalytics,
      popover: {
        title: "Xem phân tích dữ liệu",
        description: "Biểu đồ hoàn thành công việc và hiệu suất",
        side: "right",
        align: "start",
      },
    },
    selectors.menuTimer && {
      element: selectors.menuTimer,
      popover: {
        title: "Bật đếm giờ",
        description:
          "Pomodoro/Timer nổi, kéo thả, kèm thông báo hết thời gian.",
        side: "right",
        align: "start",
      },
    },
    selectors.menuExportIcs && {
      element: selectors.menuExportIcs,
      popover: {
        title: "Xuất lịch (.ics)",
        description:
          "Tạo file .ics để import Google/Apple/Outlook Calendar.",
        side: "right",
        align: "start",
      },
    },
    selectors.menuSettings && {
      element: selectors.menuSettings,
      popover: {
        title: "Cài đặt",
        description: "có chứa tính năng gửi mail thông báo",
        side: "right",
        align: "start",
      },
    },

    // Các khu khác của app (giữ nguyên nếu bạn muốn)
    selectors.quickNav && {
      element: selectors.quickNav,
      popover: {
        title: "Profile",
        description:
          "xem thông tin cá nhân - đăng nhập/ đăng xuất tài khoản và thành tựu",
        side: "bottom",
        align: "end",
      },
    },
    selectors.addBtn && {
      element: selectors.addBtn,
      popover: {
        title: "Thêm công việc",
        description: "Tạo task, đặt deadline và ghi chú.",
        side: "bottom",
        align: "center",
      },
    },
    selectors.notifyToggle && {
      element: selectors.notifyToggle,
      popover: {
        title: "Thông báo",
        description:
          "Gần đến hạn sẽ gửi thông báo kèm âm thanh đặc biệt nhá tình yêu.",
        side: "bottom",
        align: "start",
      },
    },
    selectors.viewSwitch && {
      element: selectors.viewSwitch,
      popover: {
        title: "Chế độ hiển thị",
        description: "Danh sách hoặc thời khoá biểu.",
        side: "bottom",
        align: "center",
      },
    },
    selectors.noteFab && {
      element: selectors.noteFab,
      popover: {
        title: "Ghi chú nổi",
        description:
          "Mở Note Sidebar để ghi nhanh ý tưởng, checklist,v.v..",
        side: "top",
        align: "start",
      },
    },

    {
      popover: {
        title: "Xong!",
        description:
          "Và còn nhiều tính năng khác mong bạn khám phá, cảm ơn bạn đã đồng hành cùng Quao To Do",
        side: "top",
        align: "center",
      },
    },
  ].filter(Boolean) as DriveStep[];

  const drv = driver({
    showProgress: true,
    allowClose: true,
    overlayOpacity: 0.35,
    steps,
    onDestroyed: () => localStorage.setItem(onceKey, "1"),
  });

  // Chờ DOM & đảm bảo menu có thể mở
  setTimeout(() => {
    try {
      openMenu(); // mở menu nếu đang đóng
      drv.drive(0);
    } catch {}
  }, 300);
}
