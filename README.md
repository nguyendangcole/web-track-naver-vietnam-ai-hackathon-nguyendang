[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/YHSq4TPZ)
# To-Do App – Preliminary Assignment Submission
⚠️ Please complete **all sections marked with the ✍️ icon** — these are required for your submission.

👀 Please Check ASSIGNMENT.md file in this repository for assignment requirements.

## 🚀 Project Setup & Usage
**How to install and run your project:**  

# Quao Study — React + Netlify Functions + OpenRouter

SPA (React + Vite + Tailwind/shadcn) với **Netlify Functions** gọi **OpenRouter** làm AI backend. Có **Study Copilot**, PDF extract, Timer, Analytics, Menu.

---

## Quickstart

```bash
npm install
npx netlify-cli dev           # local: http://localhost:8888  (FE + Functions proxy)
npm run build
npx netlify-cli deploy --prod --build
```

> Chưa link site?
> ```bash
> npx netlify-cli login
> npx netlify-cli link
> ```

---

## Environment (Netlify)

```bash
npx netlify-cli env:set OPENROUTER_API_KEY "sk-or-XXXX"
# optional
npx netlify-cli env:set SITE_URL "https://<your-site>.netlify.app"
```

---

## Netlify config (`netlify.toml`)

```toml
[build]
command = "npm run build"
publish = "dist"
functions = "netlify/functions"

# (optional) pretty /api/* routes
[[redirects]]
  from = "/api/*"
  to   = "/.netlify/functions/:splat"
  status = 200

# SPA fallback
[[redirects]]
  from = "/*"
  to   = "/index.html"
  status = 200

[functions]
  node_bundler = "esbuild"
```

---

## AI Function (`netlify/functions/ai.ts`)

```ts
import type { Handler } from "@netlify/functions";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "meta-llama/llama-3.2-3b-instruct:free";

const cors = () => ({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
});

export const handler: Handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: cors(), body: "" };

  try {
    const { system, user } = JSON.parse(event.body || "{}");
    if (!process.env.OPENROUTER_API_KEY) {
      return { statusCode: 500, headers: cors(), body: "Missing OPENROUTER_API_KEY" };
    }

    const r = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "HTTP-Referer": process.env.SITE_URL || "https://example.com",
        "X-Title": "Quao Study",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          ...(system ? [{ role: "system", content: system }] : []),
          { role: "user", content: user || "" },
        ],
        temperature: 0.2,
      }),
    });

    const data = await r.json();
    if (!r.ok) {
      return { statusCode: r.status, headers: cors(), body: String(data?.error?.message || "OpenRouter error") };
    }

    return { statusCode: 200, headers: cors(), body: JSON.stringify({ text: data?.choices?.[0]?.message?.content ?? "" }) };
  } catch (e: any) {
    return { statusCode: 500, headers: cors(), body: e?.message || "Server error" };
  }
};
```

---

## FE Helper (`src/lib/ai.ts`)

```ts
export async function aiChat(user: string, system?: string) {
  const r = await fetch("/.netlify/functions/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, user }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} - ${await r.text()}`);
  const data = await r.json();
  return String(data?.text ?? "");
}
```

---

## Study Copilot (controlled)

**Mount từ menubar:**
```tsx
// MainMenu.tsx
const [copilotOpen, setCopilotOpen] = useState(false);
<CopilotSheet open={copilotOpen} onOpenChange={setCopilotOpen} />
```

**Trigger menu item:**
```tsx
<button onClick={() => setCopilotOpen(true)}>Study Copilot</button>
```

**Đổi nền Copilot:**
```tsx
// CopilotSheet.tsx
<SheetContent side="bottom" className="max-h-[85vh] bg-[#fffbea]" />
```

---

## PDF.js (Vite)

```ts
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker?url";
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
```

---

## UX snippets

**Hover cho nút Add:**
```tsx
<Button className="transition-all hover:-translate-y-0.5 hover:shadow-md">Add</Button>
```

**Lazy load panel nặng:**
```tsx
import { lazy, Suspense } from "react";
const AnalyticsSheet = lazy(() => import("./AnalyticsSheet"));
<Suspense fallback={<div>Đang tải…</div>}><AnalyticsSheet/></Suspense>
```

---

## Test endpoint

```bash
# Production
curl -i https://<site>.netlify.app/.netlify/functions/ai   -H "content-type: application/json"   -d '{"user":"hello"}'

# Local (sau `npx netlify-cli dev`)
curl -i http://localhost:8888/.netlify/functions/ai   -H "content-type: application/json"   -d '{"user":"hello"}'
```

---

## Troubleshooting (ngắn)

- **404 `Cannot POST /api/ai`** → FE đang gọi `/api/ai`. Dùng `/.netlify/functions/ai` **hoặc** thêm redirect `/api/*`.
- **Function 404** → Sai vị trí/tên (phải là `netlify/functions/ai.ts`). Xem deploy logs: *Bundled Functions: ai*.
- **500 `Missing OPENROUTER_API_KEY`** → Chưa set env trên Netlify.
- **CORS** → Đã xử lý `OPTIONS` + `Access-Control-Allow-Origin: *` trong function.






## 🔗 Deployed Web URL or APK file





https://quao-todo.netlify.app/
 





## 🎥 Demo Video
**Demo video link (≤ 2 minutes):**  
📌 **Video Upload Guideline:** when uploading your demo video to YouTube, please set the visibility to **Unlisted**.  
- “Unlisted” videos can only be viewed by users who have the link.  
- The video will not appear in search results or on your channel.  
- Share the link in your README so mentors can access it.  

✍️ [Paste your video link here]

https://youtu.be/CKJxxnYB_EY


or this

https://youtu.be/BZW3504iQyM




## 💻 Project Introduction

### a. Overview

✍️ Welcome to Quao To-Do — which playfully reads as either “Quao” (a “wow” feeling to get things done) or “Quạo” (a grumpy push to get moving, in Vietnamese). This small but mighty web app is made for Gen Z students who are creative, flexible, and always on the go. From cheerful alerts that keep you smiling to habit analytics that help you understand how you work, Quao To-Do aims to give Vietnamese students a friendly interface with the essential tools for those high-pressure, deadline-heavy weeks. Let’s team up with Quao To-Do and make every task feel lighter.

Quao To-Do is built to be simple, fast, and fun. It blends everyday planning with playful moments so you stay motivated, not overwhelmed. Whether you are planning your week, breaking big goals into steps, or tracking your study streak, the app keeps everything clear and close at hand. And because student life is full of changes, the design is flexible: you can switch views, adjust reminders, and keep your tasks in sync with your habits.

What you can expect:

Clean, student-first design: A calm, modern layout that is easy to read and easy to use on busy days.

Smart reminders: Playful notifications and scheduled alerts so you do not miss key deadlines, exams, or group work.

Habit & mood insights: Light analytics to show your study rhythm, focus time, and task patterns—so you can plan smarter.

Quick capture & fast search: Add tasks in seconds, find them just as quickly, and keep your list tidy.

Goal planning made simple: Break projects into small steps, set priorities, and celebrate progress with badges.

Study-friendly timers: Pomodoro or custom timers to help you stay in deep work and avoid distractions.

Team-ready options: Share lists, track progress, and keep everyone aligned for group assignments.

Localization for Vietnam: Wording, time formats, and helpful defaults that fit Vietnamese student life.

With Quao To-Do, the goal is not only to finish tasks—it is to build steady habits, reduce stress, and feel proud of your progress. In short: a friendly helper for long nights, tight timelines, and everything in between. Keep going, keep growing—cố gắng cùng Quao To-Do nha!






### b. Key Features & Function Manual

✍️ ) 
+ Highlights at a Glance

Deadline alerts with fun sounds: friendly (and a bit urgent) audio to pull you back to your tasks right on time.

Instant “Do it now” nudge: one tap opens a quick form to start a to-do immediately, no friction.

AI Copilot: create tasks, break projects into steps, draft study plans, or generate kickstart checklists in seconds.

Study timers (Pomodoro & custom): floating, draggable timer with long-focus mode and notification sounds.

Habit & mood analytics: see streaks, focus time, peak hours, and overdue patterns to plan smarter.

Projects & permissions: personal and team projects with Owner vs Editor roles.

Smart reminders: lead-time alerts (minutes/hours/days before), snooze, and auto-reschedule suggestions.

Gamified progress: badges like Early Bird, Marathon (30 tasks/week), Deep Work (2h+ focused), and streaks.

Calendar sync & export: see deadlines on a schedule, export to ICS, and view by day/week.

Customizable UI: themes, background sections, Vietnamese/English, notification sound picker (your own MP3).

Privacy & safety: sign-in via Google; clear controls for shared projects; project-level access.


+AI Copilot

Kickstart plans: “Give me a 3-step plan for Calculus revision this week.”

Break down big projects: “Split ‘Group PPT for Marketing’ into clear tasks with deadlines.”

Rewrite & organize: Paste a messy list, ask Copilot to convert it into properly tagged to-dos.

Study schedule: “Create a 7-day study schedule for OS exam, 2 hours per day, evenings.”

How to use: Open Copilot, type your request, then Insert tasks to add generated to-dos directly to a project.


+ Projects, Teams & Permissions

Personal project: private to you; sidebar won’t auto-open.

Team projects: invite members by email.

Owner: manage members, edit settings, delete project, edit tasks.

Editor: create/edit tasks, mark done, comment/notes.

Auto-open sidebar: when you create, delete, or select a team project, the right sidebar opens to keep context visible.

Shared lists: see who is working on what; filter by member.


+Analytics & Insights

Overview: total tasks, completion rate, overdue count, on-time vs late.

Focus report: time spent by day, week, or project; Pomodoro stats; longest streak.

Peak hours: discover when you complete the most tasks.

Sentiment & notes: light mood labels (positive/neutral/negative) help reflect on study sessions.

Recommendations: gentle tips like “Schedule harder tasks in your peak hour” or “Add lead time for morning tasks.”



+Personalization & UI

Theme: light, dark, or custom accent.

Background sections: homepage sections can use animated backgrounds for a lively feel.

Compact mode: denser layout for small screens.

Accessibility: larger font sizes, keyboard-first flows, clear contrast.






### c. Unique Features (What’s special about this app?) 

✍️ 
Quao To-Do blends playful motivation with serious study power—built for Gen Z students who want speed, clarity, and a little fun while racing deadlines.


+ Guided “First-Run” Tour (Driver)

An interactive, step-by-step tour highlights the main menu, quick add, Copilot, timers, analytics, and sharing.



+ Joyful Notifications

Mandatory upbeat alert for near-deadline moments to snap you back into action—tuned to be noticeable and cheerful.

Support for custom MP3 upload so you can bring your own sound.

If you prefer a specific track (e.g., “Kill This Love” – BLACKPINK), the app lets you set a personal clip you legally provide; we include clear guidance on licensing and fair use so your setup stays compliant.

“Do It Now” Nudge

When a reminder fires, you get a one-tap Start Now action that opens the task with a timer—no detours, no friction.

Built-in Snooze (5–15 min, 1 hour, tomorrow morning) and Auto-Reschedule suggestions if you miss the slot.

AI Copilot for Zero-Friction Planning

Turn a messy brain dump into clean, prioritized tasks (with due dates, urgency flags, and notes) in seconds.

Generate 3-step kickstart plans, week-long study schedules, or break a big assignment into milestones.


+Team-Up That Feels Natural

Create Team Projects, invite friends by email, and collaborate live.

Owner vs Editor roles: Owners manage members and settings; Editors can add/complete tasks and leave notes.

Smart UI behavior: when you create, delete, or select a team project, the sidebar auto-opens so everyone stays in context.

Focus Engine: Timers that Log Real Work

Floating, draggable Timer (Pomodoro & custom) with end-of-session sound and automatic focus-time logging.

Deep Work detection (2h+ uninterrupted): earn a badge and see it reflected in analytics.

Attach a timer to a specific task so your focus minutes count where it matters.



+ Habit & Mood Micro-Analytics

Light sentiment tags on notes (positive/neutral/negative) to reflect your study vibe.

Gentle, data-driven tips: “Schedule tough tasks in your peak window,” “Add a 2-hour block for essays,” etc.

Playful Progress, Serious Momentum

Badges: Early Bird (morning wins), Marathon (30 tasks/week), Deep Work (2h+), plus streaks (3-day, 7-day).

Anti-farm rules filter out duplicate/trivial completions—your achievements truly mean something.

+ Calendar-Grade Scheduling

Day/Week views with drag-to-reschedule and conflict highlights.

ICS export so deadlines show up in Google/Apple calendars.


Smooth, modern animations—background sections can be animated for a lively homepage.

Clear project-level permissions; leave or delete projects you own.



### d. Technology Stack and Implementation Methods

✍️ 
1)  Core Stack

Frontend: React (Vite/Next), TypeScript, Tailwind CSS, Headless UI, Framer Motion, Driver.js (product tour)

Auth & Data: Firebase Authentication (Google Sign-In), Cloud Firestore (real-time DB)

Cloud Functions / API: Serverless endpoint /api/ai-chat (Vercel/Netlify/Firebase Functions) calling OpenAI

AI Copilot: Openrout model (e.g., qwen/qwen3-next-80b-a3b-thinking) with thin serverless proxy

Notifications & Media: Web Notifications API, HTML5 Audio for custom MP3 alerts (user-supplied), optional Firebase Cloud Messaging (FCM) for push

Storage (optional): Firebase Storage for cross-device MP3/attachments; IndexedDB for local caches

Build & Deploy: Vercel or Netlify (zero-config deploy), GitHub Actions for CI

Analytics: In-app habit analytics (Firestore aggregation + client summaries), optional privacy-safe events

Testing: React Testing Library (UI), Vitest/Jest (logic), Playwright (flows)


2)  High-Level Architecture:
   
+ UI (React + Tailwind + Framer Motion)

Core feature modules: Tasks, Projects/Team, Timer, Copilot, Analytics.

Extras: Product tour (Driver.js), sound engine (HTMLAudioElement + user-provided MP3), basic i18n and accessibility helpers.

Performance: code-split heavy panels (Copilot/Analytics), lazy-load media.

+ State & Data

Auth: Firebase Auth (e.g., Google; email can be added if needed).

Database (when enabled): Firestore collections:

users, teams|projects, tasks, copilot_sessions (+ messages), badges, activity.

Client cache: React state plus optional IndexedDB for short-term/offline persistence.

+ Serverless (Netlify Functions)

/.netlify/functions/ai → proxies OpenRouter (chat completions).

Input sanitization, prompt length limits, error handling, soft retry on 429.

(Optional) Scheduled functions for reminders/notifications (cron) pushing via FCM.

Security (if Firestore is accessed from the client): rules with simple RBAC (Owner/Editor) per team/project.

+ Integrations

ICS export for calendar import (e.g., Google Calendar).

(Optional) Firebase Storage for MP3s/attachments.

Typical flow (Copilot → Tasks)

UI sends a prompt (optionally with a trimmed PDF extract) to /.netlify/functions/ai.

The function calls OpenRouter and returns assistant text + a JSON tasks array.

UI renders suggestions; user clicks Add → tasks are saved (personal or teamId scoped) to Firestore when DB is enabled.





3) Data Model (Firestore)

users/{uid}

displayName, email, photoURL, settings (language, theme, sounds)

projects/{projectId}

name, ownerId, memberEmails[], emoji?, color?, createdAt

projectMembers/{projectId}/{uid}

role: "owner" | "editor"

tasks/{taskId}

projectId, title, deadline, urgent?, note?,
done, createdAt, completedAt?, sentiment?

focusSessions/{sessionId}

taskId, projectId, uid, startedAt, endedAt, durationSec

badges/{uid}/{badgeId}

earnedAt, meta (e.g., week count for Marathon)

Indexes:

tasks composite: projectId + deadline, uid + done + deadline

focusSessions by uid + startedAt

badges by uid + badgeId


4) AI Copilot (Serverless Pattern)

Flow:

Client calls /api/ai-chat with user prompt (e.g., “make 3-step plan…”).

Serverless validates (size, profanity, rate limit per uid).

Calls OpenAI with curated system + user.

Responds { text }.

Client optionally parses structured JSON to auto-create tasks.


5) Reminders & Notification Sounds

In-tab (lightweight):

Schedule lead-time timers via setTimeout when the tab is active.

On fire: show Web Notification + play HTMLAudioElement with selected MP3.

User must interact once to unlock audio on many browsers (we prompt during tour).

Cross-device (robust): (optional)

Store reminders in Firestore; a Cloud Scheduler triggers a Function every minute.

Function resolves due reminders → sends FCM push to user devices.

Client receives push → shows notification; plays sound on open tab.

Custom MP3:

Option A (private, fast): store in IndexedDB (local only).

Option B (sync): store in Firebase Storage, keep a user-scoped path.

6) Timer & Deep Work Detection

Floating timer implemented with React + requestAnimationFrame fallback.

Attach timer to a taskId; every 30–60s checkpoint persist a focusSession.

Deep Work rule: if a single uninterrupted session ≥ 7200s, mark eligible.

On stop: write final durationSec, trigger badge check.

7) Product Tour (Driver.js)

First-run: When isNewUser or tourVersion mismatches, start guided steps.

Contextual tours: after creating first team project, show sharing/roles tips.

Re-launch via Help → Start Tour.

8) ICS Export (Calendar)

Build .ics text from visible tasks (title, description, start/end).

Offer download (blob URL) and “Add to calendar” hints.

Timezone safe: use UTC in ICS; display local in UI.

9) UI & UX Implementation

Tailwind for design tokens; Headless UI for accessible primitives.

Framer Motion for micro-interactions (menu, sidebar, background sections).

Keyboard shortcuts (? shows cheatsheet): N new task, T timer, / search.

Responsive: CSS grid + clamp typography; compact mode for small screens.

10) Analytics & Badges

Client computes quick stats (today/week), writes daily aggregates.

Weekly job (optional Cloud Function) confirms Marathon (≥30 tasks/week).

Anti-farm: ignore duplicates and ultra-short “spam” tasks via heuristics.

11) CI/CD & Environments

Preview deploys on PRs (Vercel/Netlify), prod on main branch.

.env per environment: API base, OpenAI key, Firebase config.

Basic E2E smoke tests (Playwright) run on CI before deploy.

12) Privacy & Compliance

Only minimal personal data stored (name, email).

Project membership controls prevent data leakage.

Music licensing: app plays user-provided clips locally; it doesn’t distribute copyrighted audio.

13) Implementation Snippets (Illustrative)

AI client helper

const API = import.meta.env.VITE_API_BASE || "/api";
export async function aiChat(user: string, system?: string) {
  const r = await fetch(`${API}/ai-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, user })
  });
  if (!r.ok) throw new Error(await r.text());
  const { text } = await r.json();
  return String(text ?? "");
}


Play custom alert

export async function playAlert(audioSrc: string | Blob) {
  const src = audioSrc instanceof Blob ? URL.createObjectURL(audioSrc) : audioSrc;
  const audio = new Audio(src);
  audio.preload = "auto";
  try { await audio.play(); } catch { /* show UI hint to click once to enable */ }
}


Quick lead-time schedule

export function scheduleLeadTime(deadlineISO: string, leadMs: number, cb: () => void) {
  const now = Date.now();
  const fireAt = new Date(deadlineISO).getTime() - leadMs;
  const delay = Math.max(0, fireAt - now);
  const id = window.setTimeout(cb, delay);
  return () => clearTimeout(id);
}

14) Roadmap (Tech)

Offline-first sync (service worker + background sync)

Push notifications (FCM) for true background alerts

Export/Import CSV; richer calendar 2-way sync

More Copilot skills (auto-estimate, rewrite notes → subtasks)

Role-based activity logs (audits) for large study groups


### e. Service Architecture & Database structure (when used)

✍️ 
Service Architecture
End-to-end flow

Client (SPA – React/Vite)
UI, routing, Study Copilot, Analytics, Timer.

Edge/Static (Netlify)
Builds the SPA → serves static assets with SPA fallback.

Serverless (Netlify Functions)

ai → proxy to OpenRouter (chat completions).

(optional) tasks, team, webhook/* for future expansion.

AI Provider (OpenRouter)
Receives prompt → returns content.

Database (optional) – Firestore
Stores tasks, teams, notes, user profiles, activity logs.

Auth (optional) – Firebase Auth
Email/password, OAuth (Google), anonymous (optional).

[React SPA] → [Netlify Edge (static + redirects)] → [Netlify Functions] → OpenRouter
                                          ↘︎ (when used) Firebase Auth + Firestore

Primary endpoints

POST /.netlify/functions/ai
Body: { system?: string, user: string }
Response: { text: string }

(Optional) GET/POST /.netlify/functions/tasks
Task CRUD (use if you don’t want the FE to talk to Firestore directly).

(Optional) POST /.netlify/functions/webhook/*
Incoming webhooks (calendar/sync integrations, etc.).

Cross-cutting concerns

CORS: Access-Control-Allow-Origin: * + handle OPTIONS.

Secrets: only in Netlify env (OPENROUTER_API_KEY).

Rate limit: FE retries on 429; cap prompt length in the Function.

Observability: log x-nf-request-id; surface OpenRouter JSON errors.

Security: auth before writing to DB; strict input validation, strip HTML.

Database Structure (when using Firestore)

Optimized for To-Do, Team sharing, and Copilot-suggested tasks.

Collections & docs
users/{uid}
{
  "displayName": "Cole Nguyen",
  "photoURL": "https://...",
  "email": "cole@example.com",
  "createdAt": "serverTimestamp",
  "plan": "free|pro",
  "settings": {
    "theme": "light|dark",
    "language": "vi",
    "copilotHints": true
  }
}

teams/{teamId}
{
  "name": "Web Hackathon VN",
  "ownerUid": "uid123",
  "members": ["uid123", "uid456"],
  "createdAt": "serverTimestamp",
  "inviteCode": "ABCDEF"
}

Subcollection: teams/{teamId}/tasks/{taskId}
{
  "title": "Write README",
  "note": "Concise — include Quickstart",
  "deadline": "2025-09-20T10:00:00.000Z",
  "estimateMinutes": 60,
  "urgent": false,
  "status": "todo|doing|done",
  "assignees": ["uid123"],
  "createdBy": "uid123",
  "createdAt": "serverTimestamp",
  "updatedAt": "serverTimestamp",
  "source": {
    "type": "copilot|manual|import",
    "url": "https://..."
  }
}

tasks/{taskId} (personal, non-team)
{
  "ownerUid": "uid123",
  "title": "Read Chapter 2",
  "note": "",
  "deadline": "2025-09-16T14:00:00.000Z",
  "estimateMinutes": 30,
  "urgent": true,
  "status": "todo",
  "createdAt": "serverTimestamp",
  "updatedAt": "serverTimestamp"
}

notes/{noteId} (long content / AI summaries)
{
  "ownerUid": "uid123",
  "taskId": "task123",
  "content": "PDF summary...",
  "createdAt": "serverTimestamp"
}

activity/{logId}
{
  "actorUid": "uid123",
  "teamId": "team456",
  "type": "TASK_CREATED|TASK_UPDATED|TASK_DONE|INVITE_ACCEPTED",
  "meta": { "taskId": "task789", "field": "deadline" },
  "createdAt": "serverTimestamp"
}

copilot_sessions/{sessionId}
{
  "ownerUid": "uid123",
  "sourceUrl": "https://...",
  "pdfExtractHash": "sha1...",
  "lastMessageAt": "serverTimestamp"
}

copilot_sessions/{sessionId}/messages/{msgId}
{
  "role": "user|assistant",
  "content": "text",
  "createdAt": "serverTimestamp"
}

Suggested indexes & queries

tasks:

ownerUid + status + deadline (filter by user + state, sort by deadline)

teamId + status + updatedAt (team boards)

activity:

teamId + createdAt (timeline)

copilot_sessions:

ownerUid + lastMessageAt (recent sessions)

Firestore Security Rules (draft)
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {

    function isSignedIn() { return request.auth != null; }
    function isOwner(uid) { return request.auth.uid == uid; }
    function inArray(arr) { return arr.hasAny([request.auth.uid]); }

    match /users/{uid} {
      allow read: if isSignedIn() && isOwner(uid);
      allow write: if isOwner(uid);
    }

    match /tasks/{taskId} {
      allow read, write: if isSignedIn()
        && request.resource.data.ownerUid == request.auth.uid;
    }

    match /teams/{teamId} {
      allow read:  if isSignedIn() && inArray(resource.data.members);
      allow write: if isSignedIn() && inArray(resource.data.members);

      match /tasks/{taskId} {
        allow read, write: if isSignedIn() &&
          inArray(get(/databases/$(database)/documents/teams/$(teamId)).data.members);
      }
    }

    match /notes/{noteId} {
      allow read, write: if isSignedIn() && isOwner(resource.data.ownerUid);
    }

    match /activity/{logId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn();
      allow update, delete: if false;
    }

    match /copilot_sessions/{sessionId} {
      allow read, write: if isSignedIn()
        && isOwner(resource.data.ownerUid);

      match /messages/{msgId} {
        allow read, write: if isSignedIn() &&
          isOwner(get(/databases/$(database)/documents/copilot_sessions/$(sessionId)).data.ownerUid);
      }
    }
  }
}

Deployment modes
1) No-DB (current)

No server-side persistence; everything runs on the client + OpenRouter via a Function.

Pros: simple, cheap, fast.

Cons: no sync/cross-device, no team permissions.

2) With DB (recommended for team/sync)

Add Firebase Auth + Firestore.

FE can choose:

Direct-to-Firestore (client SDK): less code, lower latency; requires strict rules.

Function proxy (Netlify Functions): centralize validation/quotas; more code.

Typical call sequence

Study Copilot → create tasks

FE opens CopilotSheet → user sends prompt (+ optional PDF/URL).

FE calls POST /.netlify/functions/ai → OpenRouter → returns text + tasks JSON.

FE parses JSON → shows list → user clicks “Add”.

(If DB) Write to tasks (personal) or teams/{teamId}/tasks.

Team Share

Owner creates teams/{teamId} and populates members.

All task operations include teamId; permissions enforced via rules.

Security & performance

Do not leak API keys: keep only in Netlify env; FE calls the Function, never OpenRouter directly.

Prompt limits: trim pdfText, reject oversized inputs in the Function if needed.

Retry & timeouts: FE does light retry on 429; Function timeout ~10–15s to avoid hangs.

Logging: capture OpenRouter errors + x-nf-request-id for tracing.

Quotas: if user base grows, consider caching or using a cheaper model tier.



## 🧠 Reflection

### a. If you had more time, what would you expand?


✍️ 
+ Social Integrations (make it lively, not noisy)

Share wins to socials (story-sized exports for Instagram/TikTok; weekly recap cards).

Study-with-me rooms: lightweight links to co-focus with friends; optional camera-off “presence dots.”

Group challenges: e.g., “7-day Deep Work,” with a small leaderboard you can post.

Privacy-first templates: blur names/notes by default when exporting to social.




+Deeper Multilingual Support

Full i18n: UI strings, date/number formats, RTL readiness.

Localized study templates: exam prep packs tailored to local curricula.

On-the-fly AI translation: convert task notes or team messages between VN/EN.

Language preference per project so mixed-language teams stay comfortable.



+Reduce Boredom, Increase Flow

Micro-quests: tiny, time-boxed prompts (e.g., “10-minute tidy,” “2-minute start”).

Ambient encouragement: subtle confetti, streak glow, progress streak sounds.

Dynamic themes that react to time of day (sunrise/late-night vibe).

“Bored? Press here”: one-click Copilot suggestions (pick a 5-minute task from your backlog).



+Content & Community

Curated study playlists (user-provided, non-copyright snippets for alerts).

Template gallery (exam prep, thesis, IELTS, hackathon sprints).

Opt-in anonymous benchmarks (“You’re in top 20% for on-time this week!”).


+Governance & Trust

Transparent AI settings (explain prompts, data usage).

Open plugin spec for campus clubs to build custom flows.

Bug bounty & security disclosure page


### b. If you integrate AI APIs more for your app, what would you do?

✍️ [Write your content here]
1) Sentiment & Tone Intelligence (from notes and activity)

What it does

Analyze task notes and quick reflections to detect mood (positive/neutral/negative), stress level, and urgency vibe.

Spot phrases like “khó quá”, “chán”, “gấp gáp”, “đã xong” to auto-suggest actions (snooze, split task, start timer).

How it shows up

A tiny mood badge on each task.

Weekly “emotional heatmap” to see when you feel stuck vs. energized.

Gentle nudges: “Có vẻ bạn đang quá tải—muốn chia nhỏ task này không?”

Implementation

Text-only sentiment models (VN/EN), zero images/mic access.

On-device or serverless call; store labels only (no raw text) to respect privacy.

2) Daily Motivational Quotes (context-aware)

What it does

Generate or retrieve motivational quotes tied to your current focus: exams, group projects, writing sprints.

Adapt tone: concise in the morning, soothing at night, hype before deadlines.

How it shows up

Quote card on the Home screen; one-tap to set as notification subtitle.

“If bored → new quote” button for a quick boost.

Implementation

Lightweight LLM prompt with guardrails (≤ 25 words, no medical/financial advice).

Optional: curated quote bank + AI rephrasing for style consistency.

3) Mood-Based Sound Suggestions

What it does

Suggest sound types (lo-fi, upbeat, white noise, rain) based on recent mood and task category.

If user enables, rotate non-copyright ambient clips; or map moods → user’s own MP3s for alerts/timers.

How it shows up

“Today’s vibe: Calm Focus. Want rain ambience for 30 minutes?”

For alerts, pick the fun, upbeat tone when energy dips; respect quiet hours.

Implementation

No streaming of copyrighted music. Provide mood → playlist genre tags and let users link their own sources.

Local preference learning (“user completes more tasks with ‘rain’ → recommend more often”).





## ✅ Checklist
- [✅] Code runs without errors  
- [✅] All required features implemented (add/edit/delete/complete tasks)  
- [✅ ] All ✍️ sections are filled  
