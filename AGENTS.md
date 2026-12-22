# KTtrack (`app-lich-tap-luyen`) Project Rules

## Domain & Data Invariants
- **App name**: KTtrack. Do NOT rename `localStorage` keys (`irontrack_state_v1`, `kttrack_active_draft_v1`) so existing user data stays intact.
- **Weekly Radar (`src/lib/weeklyRadar.ts`)**:
  - Count **only working sets** (`s.type === 'working'`). Exclude both `warmup` and `drop` sets.
  - Saved sessions count a working set when `s.completed || parseNum(s.reps) > 0`; live drafts count `s.completed` only.
  - Display the exact week range (`T2 dd/MM – CN dd/MM`) and summary `X buổi • Y bài • Z sets` (include `'Khác'` category exercises in totals).
- **Workout UX**: Keep flexible exercise selection (*Chọn bài tập hôm nay*) rather than forcing fixed PPL templates. Preserve all 31 exercises and their `.webp` / Excel reference images.
- **No unrequested Drive uploads**: Never upload project files to Google Drive unless explicitly confirmed.

## Windows PowerShell & Testing Gotchas
- On Windows PowerShell 5.1, always use `npm.cmd`, `npx.cmd`, and `vercel.cmd` (bare shims are blocked by execution policy). Chain commands with `;` instead of `&&`.
- Playwright E2E (`npm.cmd run test:e2e`) runs with `channel: 'msedge'` across desktop (`1280×800`) and mobile (`390×844`).
- In `src/components/workout/SetRow.tsx`, set type is a cycle **button** with `title="Chạm để đổi loại Set (Chính / Khởi động / Drop)"` (click once: `working` → `warmup`, twice: `warmup` → `drop`), NOT a `<select>`.
- In `src/components/workout/ExerciseCard.tsx`, the add-set button label is `Thêm Set chính`.
- This repo has no ESLint config; use `npx.cmd tsc -b` and `npm.cmd run build` for static checks.

## PWA & Deploy Checklist
- Keep `Cache-Control: no-cache, no-store, must-revalidate` in `vercel.json` for `/sw.js`, `/registerSW.js`, and `/index.html`, and keep the `hadController` guard in `src/main.tsx` to avoid first-load reload loops.
- After code changes: run `npm.cmd run build` and `npm.cmd run test:e2e` → commit & push `origin main` → `vercel.cmd --prod --yes` → verify HTTP 200 on `https://app-lich-tap-luyen.vercel.app`.
- Do NOT redeploy when no files changed.
- When a browser subagent hits quota exhaustion, report it and ask before switching models or retrying.
