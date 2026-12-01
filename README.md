# Collaborative Kanban Board

A real-time collaborative Kanban board built with React, TypeScript, Tailwind CSS v4, TanStack React Query, dnd-kit, Express.js, MongoDB (with multi-document transactions), and Server-Sent Events (SSE).

## Deployment Links

- **Frontend (Vercel):** `<FRONTEND_VERCEL_URL_PLACEHOLDER>`
- **Backend (Render Web Service):** `<BACKEND_RENDER_URL_PLACEHOLDER>`
- **Health Check:** `<BACKEND_RENDER_URL_PLACEHOLDER>/health`

---

## Project Overview

This application enables teams to create, organize, edit, filter, and reorder tasks across four workflow columns (**Backlog**, **Todo**, **In Progress**, **Done**) with immediate optimistic UI updates, automatic rollback on failures, URL-synchronized filters, and live multi-tab synchronization via Server-Sent Events.

---

## Implemented Features

- **4-Column Kanban Board:** Displays tasks in exact column order (`Backlog`, `Todo`, `In Progress`, `Done`) with column counts and task statistics (`Total tasks`, `Todo`, `In Progress`, `Completed`).
- **Task CRUD & Details Modal:** Create, view, edit (`title`, `description`, `priority`, `assignee`, `status`), and delete tasks with client-side and server-side validation preventing empty titles.
- **Drag and Drop (`dnd-kit`):**
  - Reorder tasks within the same column.
  - Move tasks across columns (including dropping into empty columns, at the beginning, middle, or end).
  - Visual drag overlay and drop-target column highlighting.
  - Persistent `status` and zero-based `position` values stored atomically in MongoDB.
- **Search, Filters & URL Persistence:**
  - Simultaneous `AND` filtering by title search, priority (`low`, `medium`, `high`), and assignee.
  - Synchronized with URL query parameters (`?search=...&priority=...&assignee=...`) via React Router `useSearchParams` so refreshes and shared links preserve filter state.
  - One-click **Clear filters** control.
- **Optimistic Updates & Rollback:**
  - Immediate cache updates on drag-and-drop, task edits, and deletions via TanStack Query.
  - Overlap-safe pending operation queue so rapid sequential mutations never corrupt rollback snapshots.
  - Automatic rollback and error toast notifications via React Hot Toast when requests fail.
  - Built-in **Simulate failure** header toggle that attaches `x-simulate-failure: true` to the next write request for easy rollback verification.
- **Real-Time Collaboration (SSE):**
  - Live connection status indicator (`Live connection` / `Reconnecting`).
  - Broadcasts `connected`, `task:created`, `board:updated`, and `task:deleted` events only after database writes/transactions commit.
  - Automatic reconnection and board resynchronization on reconnect.
  - Pending local optimistic updates are protected from being overwritten by incoming SSE events.
  - Partial updates on task edits: only user-modified fields are submitted in `PATCH /api/tasks/:id`, preventing unrelated remote changes from being overwritten.

---

## Technology Stack

### Frontend

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **TanStack React Query v5** (server state, optimistic updates, scoped mutation serialization)
- **dnd-kit** (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`)
- **React Router DOM v7** (`useSearchParams`)
- **Axios** (HTTP client + request interceptor for failure simulation)
- **Lucide React** & **React Hot Toast**

### Backend

- **Node.js** + **Express.js v5**
- **MongoDB Atlas & Mongoose** (schema validation, compound indexes, transactions)
- **Server-Sent Events (SSE)** (custom in-memory client registry + 25s heartbeat)
- **Custom Async Mutex (`withTaskLock`)** + **Global Error Handling** + **Failure Simulation Middleware**

---

## Project Architecture

```text
+-------------------------------------------------------------------+
|                        Browser Client (React)                     |
|  BoardPage + SearchBar + Filters + KanbanBoard (dnd-kit) + Modal  |
|                                                                   |
|  TanStack Query Cache <--- Optimistic Queue & Rollback            |
|          ^                                                        |
|          | (deferred while mutations pending)                     |
|  useSSE (EventSource) <--- /api/events                            |
|  Axios (/api/board, /api/tasks)                                   |
+-------------------------------------------------------------------+
                 | HTTP + x-simulate-failure        ^ SSE Stream
                 v                                  |
+-------------------------------------------------------------------+
|                      Express Server (Port 8000)                   |
|  simulateFailure -> taskLockMiddleware -> Controller              |
|                                               |                   |
|                         Mongoose Transaction (withTransaction)    |
|                                               |                   |
|                         sseService.broadcastEvent (post-commit)   |
+-------------------------------------------------------------------+
                                                |
                                                v
+-------------------------------------------------------------------+
|                     MongoDB Atlas (Replica Set)                   |
|                     tasks collection ({status, position})         |
+-------------------------------------------------------------------+
```

---

## Folder Structure

```text
Kanban/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vercel.json
│   ├── vite.config.ts
│   └── src/
│       ├── api/
│       │   ├── axios.ts
│       │   └── taskApi.ts
│       ├── components/
│       │   ├── Filters.tsx
│       │   ├── KanbanBoard.tsx
│       │   ├── KanbanColumn.tsx
│       │   ├── SearchBar.tsx
│       │   ├── TaskCard.tsx
│       │   └── TaskModel.tsx
│       ├── hooks/
│       │   ├── useSSE.ts
│       │   └── useTask.ts
│       ├── pages/
│       │   └── BoardPage.tsx
│       ├── types/
│       │   └── task.ts
│       ├── utils/
│       │   └── reOrderTask.ts
│       ├── App.tsx
│       ├── index.css
│       └── main.tsx
└── server/
    ├── .env.example
    ├── .gitignore
    ├── index.js
    ├── package.json
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── event.controller.js
    │   └── task.Controller.js
    ├── middlewares/
    │   ├── errorHandler.js
    │   ├── simulateFailure.js
    │   └── taskLockMiddleware.js
    ├── models/
    │   └── task.js
    ├── routes/
    │   ├── event.route.js
    │   └── task.route.js
    ├── services/
    │   └── sseService.js
    └── utils/
        ├── taskLock.js
        └── taskPosition.js
```

---

## Local Installation & Setup

### Prerequisites

- Node.js v20+ (LTS recommended)
- A MongoDB Atlas cluster (or local MongoDB replica set, required for multi-document transactions)

### 1. Configure Backend

```bash
cd server
cp .env.example .env
# Edit server/.env with your MongoDB Atlas MONGO_URI
npm install
npm run dev
```

The backend starts on **http://localhost:8000** (port 5000 is intentionally avoided due to macOS AirPlay Receiver conflict).

### 2. Configure Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

The frontend starts on **http://localhost:5173**.

---

## Environment Variables

### Backend (`server/.env`)

| Variable                    | Description                                                             | Default / Example       |
| --------------------------- | ----------------------------------------------------------------------- | ----------------------- |
| `PORT`                      | HTTP server port                                                        | `8000`                  |
| `NODE_ENV`                  | Runtime environment (`development` / `production`)                      | `development`           |
| `MONGO_URI`                 | MongoDB Atlas connection string (replica set required for transactions) | `mongodb+srv://...`     |
| `CORS_ORIGIN`               | Comma-separated allowed frontend origins                                | `http://localhost:5173` |
| `ENABLE_FAILURE_SIMULATION` | Enables `x-simulate-failure` / random failures (`true` / `false`)       | `true`                  |
| `API_FAILURE_RATE`          | Random failure probability `0` to `1`                                   | `0`                     |

### Frontend (`client/.env`)

| Variable       | Description                                 | Default / Example           |
| -------------- | ------------------------------------------- | --------------------------- |
| `VITE_API_URL` | Base URL for backend API (including `/api`) | `http://localhost:8000/api` |

---

## API Documentation

### `GET /api/board`

Returns all tasks sorted by `status` and `position`.

- **Response `200 OK`:** Array of Task objects:
  ```json
  [
    {
      "id": "67...",
      "title": "Implement login",
      "description": "Add OAuth flow",
      "priority": "high",
      "assignee": "Rohan",
      "status": "In Progress",
      "position": 0,
      "updatedAt": "2026-12-01T07:30:00.000Z"
    }
  ]
  ```

### `POST /api/tasks`

Creates a new task at the end of the target status column and broadcasts `task:created`.

- **Body:** `{ "title": "...", "description": "...", "priority": "low|medium|high", "assignee": "...", "status": "Backlog|Todo|In Progress|Done" }`
- **Responses:** `201 Created` (task JSON), `400 Bad Request` (validation failure), `503 Service Unavailable` (simulated failure).

### `PATCH /api/tasks/:id`

Updates one or more task fields (`title`, `description`, `priority`, `assignee`, `status`, `position`). When `status` or `position` changes, executes a MongoDB transaction via `reorderTask` to shift affected task positions atomically, then broadcasts `board:updated`.

- **Responses:** `200 OK` (updated task JSON), `400 Bad Request`, `404 Not Found`, `503 Service Unavailable`.

### `DELETE /api/tasks/:id`

Deletes the task inside a MongoDB transaction, decrements `position` for subsequent tasks in the same column, and broadcasts `task:deleted` and `board:updated`.

- **Responses:** `200 OK` (`{ "message": "Task deleted successfully", "id": "..." }`), `400 Bad Request`, `404 Not Found`, `503 Service Unavailable`.

### `GET /api/events`

Opens a persistent Server-Sent Events stream (`text/event-stream`) with `connected` handshake and 25-second heartbeat comments (`: heartbeat`).

- **Events:** `connected`, `task:created`, `board:updated`, `task:deleted`.

---

## How Optimistic Updates & Rollback Work

1. **Immediate Optimistic Update (`onMutate`):** In `client/src/hooks/useTask.ts`, `useUpdateTask` and `useDeleteTask` cancel any in-flight `["board"]` queries (`queryClient.cancelQueries`) so stale responses cannot overwrite local edits.
2. **Overlap-Safe Baseline + Pending Operation Queue:**
   - All board mutations share `scope: { id: "board" }` in TanStack Query, serializing network requests in order.
   - Before the first active mutation mutates the cache, `baselineTasks` captures the last server-confirmed board snapshot.
   - Each optimistic mutation appends an operation (`reorderTasks` or `removeTaskOptimistically`) to `pendingOps`, and the UI cache is computed as `pendingOps` reduced over `baselineTasks`.
   - If mutation 1 succeeds while mutation 2 is still in flight, mutation 1 advances `baselineTasks` without triggering a premature refetch.
   - If a mutation fails (`onError`), only that failed operation is removed from `pendingOps`, and the cache is recomputed from `baselineTasks` + any still-pending operations—preserving valid concurrent edits while cleanly rolling back the failed one and showing a React Hot Toast notification.
3. **Final Reconciliation (`onSettled`):** Once `pendingOps` is empty and no board mutations remain active, `queryClient.invalidateQueries({ queryKey: ["board"] })` reconciles the client cache with MongoDB.

---

## How Real-Time Collaboration & Pending Update Protection Work

- `client/src/hooks/useSSE.ts` opens an `EventSource` to `${API_URL}/events` and listens for `connected`, `task:created`, `board:updated`, and `task:deleted`.
- If a remote SSE event arrives while `queryClient.isMutating({ mutationKey: ["task-mutation"] }) > 0`, `useSSE` does **not** immediately invalidate the board cache; instead it sets `pendingRefresh.current = true`.
- As soon as local mutations settle (`pendingMutations === 0`), the deferred refresh runs automatically, syncing remote changes without clobbering optimistic local state.
- When `EventSource` disconnects (`onerror`), the header indicator switches to **Reconnecting**. If the browser closes the stream (`EventSource.CLOSED`), exponential-backoff reconnection is scheduled, and upon reconnecting the board is refetched to catch any missed events.
- When saving edits from `TaskModel.tsx`, `BoardPage.tsx` diffs the submitted values against the task snapshot loaded when the modal opened and sends only changed fields in `PATCH /api/tasks/:id`.

---

## MongoDB Transactions & Concurrency Handling

- **In-Process Serialization (`taskLockMiddleware` / `withTaskLock`):** All write endpoints (`POST`, `PATCH`, `DELETE`) pass through `withTaskLock`, chaining operations sequentially onto an in-memory promise queue. This prevents concurrent requests from racing on `countDocuments` or position shifts.
- **Atomic Multi-Document Transactions:** `updateTask` and `deleteTask` run inside `session.withTransaction(...)`, ensuring that moving a task across columns or deleting a task and shifting sibling positions either commits completely or rolls back cleanly on error.
- **Post-Commit SSE Broadcasts:** `broadcastEvent(...)` is invoked only after `await session.withTransaction(...)` resolves, so connected clients never receive events for aborted transactions.

---

## Testing Instructions

### Automated Build, Lint & Integration Checks

```bash
# Frontend TypeScript check, production Vite build, and ESLint
cd client
npm run build
npm run lint

# Backend syntax check
cd ../server
node --check index.js config/db.js models/task.js routes/task.route.js routes/event.route.js controllers/task.Controller.js controllers/event.controller.js middlewares/errorHandler.js middlewares/simulateFailure.js middlewares/taskLockMiddleware.js services/sseService.js utils/taskLock.js utils/taskPosition.js
```

### Manual End-to-End Verification Checklist

1. Start backend (`cd server && npm run dev`) and frontend (`cd client && npm run dev`).
2. **CRUD & Validation:** Click **New Task**, try submitting an empty title (blocked with validation error), create tasks across columns, edit fields in the modal, and delete a task.
3. **Drag and Drop:** Reorder within a column, move across columns, drop at the start/end of a column, drop into an empty column, and refresh the page to confirm MongoDB persistence.
4. **Search, Filters & URL State:** Filter by title, priority, and assignee simultaneously; copy/refresh the URL (`/?search=...&priority=...&assignee=...`) and verify filters restore; click **Clear filters**.
5. **Optimistic Rollback:** Click **Simulate failure** in the header (turns amber: `Next update will fail`), drag a task or edit a task, and verify the UI updates immediately, then snaps back on the simulated `503` response with a toast notification.
6. **Multi-Tab Real-Time Collaboration:** Open `http://localhost:5173` in two browser tabs; create, drag, edit, and delete tasks in Tab 1 and verify Tab 2 updates automatically without reloading.

---

## Deployment Instructions

### 1. Database (MongoDB Atlas)

- Use an M0 or higher MongoDB Atlas cluster (replica set enabled by default for transactions).
- Whitelist Render's outbound IPs (or `0.0.0.0/0` for dynamic Render IPs) and copy the `mongodb+srv://...` connection string.

### 2. Backend (Render Web Service)

- Create a **Web Service** on Render pointing to the `server` root directory.
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance Count:** **Keep at 1 single instance** (required because `withTaskLock` and the SSE `clients` registry are in-memory).
- Set environment variables:
  - `NODE_ENV=production`
  - `MONGO_URI=<your-atlas-uri>`
  - `CORS_ORIGIN=http://localhost:5173,<your-vercel-frontend-url>`
  - `ENABLE_FAILURE_SIMULATION=true` (optional; set `false` to disable failure header in production)
  - `API_FAILURE_RATE=0`

### 3. Frontend (Vercel)

- Import the repository on Vercel and set **Root Directory** to `client`.
- **Framework Preset:** Vite (`npm run build`, output directory `dist`).
- `client/vercel.json` is included so SPA routes and URL query states resolve to `/index.html`.
- Set environment variable:
  - `VITE_API_URL=<your-render-backend-url>/api`

---

## Known Limitations & Incomplete Features

- **Drag and Drop Disabled While Filtering:** Drag-and-drop is intentionally disabled while search, priority, or assignee filters are active (`disabled={hasFilters}`) so filtered view indices cannot produce ambiguous or unintended position shifts on the full board.
- **Single-Instance Backend Required:** Both the task lock queue (`server/utils/taskLock.js`) and the SSE client registry (`server/services/sseService.js`) live in process memory; horizontal scaling across multiple backend instances would require replacing them with a shared store such as Redis.
- **Manual Browser Verification Scope:** Automated TypeScript compilation, Vite bundling, ESLint, backend syntax/import checks, unit reordering assertions, and live API/SSE integration tests against MongoDB Atlas were executed from the terminal; interactive browser drag-and-drop and two-tab UI checks should be verified manually in Chrome after starting both dev servers.

---

## AI Coding Tools Used

- ChatGPT
