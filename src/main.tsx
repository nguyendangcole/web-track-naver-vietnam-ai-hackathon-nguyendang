import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import { MinimalConfirmProvider } from "./MinimalConfirm";
// import các page
import Home from "./pages/homepage";
import App from "./App"; 
// App hiện tại chính là Todo list


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    
    <BrowserRouter>
      <MinimalConfirmProvider>
        <Routes>
          {/* Trang chủ */}
          <Route path="/" element={<Home />} />

          {/* Quan trọng: thêm /* để App chứa được các route con (team/:id, ...) */}
          <Route path="/todo/*" element={<App />} />
        </Routes>
      </MinimalConfirmProvider>
    </BrowserRouter>
   
  </StrictMode>
);
