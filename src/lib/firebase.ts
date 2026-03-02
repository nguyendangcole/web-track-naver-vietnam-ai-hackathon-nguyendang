// src/lib/firebase.ts
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore, addDoc, collection, serverTimestamp } from "firebase/firestore";

// ----- DEBUG ENV (giúp bắt lỗi invalid-api-key) -----
const {
  VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID,
  VITE_FIREBASE_MEASUREMENT_ID,
} = import.meta.env;

if (!VITE_FIREBASE_API_KEY) {
  console.error("ENV missing: VITE_FIREBASE_API_KEY");
}

// ----- CẤU HÌNH DUY NHẤT (KHÔNG KHAI BÁO LẠI) -----
const firebaseConfig = {
  apiKey: VITE_FIREBASE_API_KEY,
  authDomain: VITE_FIREBASE_AUTH_DOMAIN,
  projectId: VITE_FIREBASE_PROJECT_ID,
  storageBucket: VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: VITE_FIREBASE_APP_ID,
  measurementId: VITE_FIREBASE_MEASUREMENT_ID,
};

// In ra để kiểm tra đã đọc đúng .env (ẩn bớt apiKey)
console.log("Firebase config (masked):", {
  ...firebaseConfig,
  apiKey: VITE_FIREBASE_API_KEY?.slice(0, 8) + "...",
});

// ----- INIT -----
const app = initializeApp(firebaseConfig);

// Chỉ gọi analytics khi chạy trên trình duyệt
try {
  if (typeof window !== "undefined") getAnalytics(app);
} catch (_) {}

export const auth = getAuth(app);
export const db = getFirestore(app);

// ----- API lưu liên hệ -----
export async function saveContact(input: {
  name: string;
  email: string;
  message: string;
  userId: string | null;
}) {
  const docRef = await addDoc(collection(db, "contacts"), {
    name: input.name,
    email: input.email,
    message: input.message,
    userId: input.userId ?? null,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}
