# Verdict — MERN AI Code Review & Audit Workbench

**Verdict** is a full-stack **MERN** (`MongoDB`, `Express.js`, `React.js`, `Node.js`) web application built for the **Frigga Cloud Software Developer Intern Technical Assessment**.

Developers frequently merge subtle async bugs, unhandled promise rejections, injection vulnerabilities, and $O(n^2)$ performance bottlenecks during fast iteration. **Verdict** solves this by providing an authenticated, MongoDB-persisted code audit console powered by Google Gemini (`gemini-3.1-flash-lite`) that inspects code snippets across six languages, explains failure modes, and produces copy-ready refactored solutions—while storing every account, active session, draft workspace, and historical audit exclusively in **MongoDB**.

---

## Screenshots

### 1. Authenticated Console & Live MongoDB Health Telemetry
![Verdict Authentication Console](./docs/screenshots/01-auth-console.png)

### 2. Split-Pane Code Audit Workbench & Senior Review Verdict
![Verdict Code Audit Workbench](./docs/screenshots/02-audit-workbench.png)

### 3. MongoDB Reviews Collection Drawer (Reload, Delete & Clear Audits)
![Verdict MongoDB History Drawer](./docs/screenshots/03-mongodb-history.png)

---

## Core Features & User Workflows

1. **Account Registration, Login & Revocable MongoDB Sessions**
   - Passwords hashed with `bcryptjs` (10 salt rounds) and never exposed in query projections (`select: false`).
   - Dual-verified authentication: signed JWT stored in an `httpOnly` cookie (`verdict_token`) backed by a server-side `Session` collection in MongoDB with a TTL index (`expiresAt`). Signing out deletes the session document in MongoDB, revoking access immediately.
2. **Multi-Language Source Buffer**
   - Syntax-highlighted editor (`JavaScript`, `TypeScript`, `React JSX`, `Python`, `Java`, `SQL`) with synchronized line numbers, live line/character telemetry, one-click diagnostic sample presets, and `Ctrl + Enter` (`Cmd + Enter`) keyboard execution.
3. **AI Senior Code Review & Copyable Refactors**
   - Structured review pipeline analyzing correctness, async handling, security surface, algorithmic complexity, and maintainability.
   - Custom Markdown renderer wraps every refactored code block with a language header and one-click **Copy snippet** button.
4. **100% MongoDB Persistence (Zero Browser `localStorage`)**
   - Active workspace drafts (`language` and `code`) debounce-sync directly to the user's MongoDB profile (`PATCH /auth/workspace`) and restore automatically across sessions.
   - Completed audits persist to the `reviews` collection (`POST /ai/get-review`) and can be browsed, searched/filtered by title or language, reloaded into the editor, deleted individually, or cleared in bulk from the **DB History** drawer.
5. **Live Service & Database Telemetry**
   - Real-time status badge querying `GET /health` to report both Express API availability and Mongoose connection state.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Axios (`withCredentials`), PrismJS, `react-simple-code-editor`, `react-markdown`, `rehype-highlight`, Custom CSS Design System |
| **Backend** | Node.js 22, Express.js 5, `cors`, `cookie-parser`, `dotenv` |
| **Database** | MongoDB 8.0, Mongoose ODM (indexed `User`, TTL-indexed `Session`, compound-indexed `Review` schemas) |
| **Authentication** | `jsonwebtoken` (JWT), `bcryptjs`, `httpOnly` Cookie + `Authorization: Bearer` support |
| **AI Engine** | Google Gemini API (`@google/generative-ai`, `gemini-3.1-flash-lite`) |
| **Testing & Quality** | Node.js Built-in Test Runner (`node:test` + `node:assert/strict`), ESLint 10 |

---

## Application Architecture

```mermaid
flowchart LR
  subgraph Client["React 19 Frontend (Vite :5173)"]
    AuthUI["AuthScreen.jsx"]
    Workbench["App.jsx Split Workbench"]
    HistoryUI["HistoryDrawer.jsx"]
    ApiLayer["services/reviewApi.js (Axios)"]
  end

  subgraph Server["Node.js + Express 5 API (:3000)"]
    AuthMW["auth.middleware.js"]
    AuthCtrl["auth.controller.js"]
    AICtrl["ai.controller.js"]
    AISvc["ai.service.js"]
    ErrMW["error.middleware.js"]
  end

  subgraph Data["MongoDB (frigga_code_review)"]
    Users[("users")]
    Sessions[("sessions (TTL)")]
    Reviews[("reviews")]
  end

  Gemini["Google Gemini API"]

  AuthUI --> ApiLayer
  Workbench --> ApiLayer
  HistoryUI --> ApiLayer
  ApiLayer -- "HTTP + httpOnly Cookie" --> AuthCtrl
  ApiLayer -- "Protected REST" --> AuthMW
  AuthMW --> Sessions
  AuthMW --> Users
  AuthMW --> AICtrl
  AuthCtrl --> Users
  AuthCtrl --> Sessions
  AICtrl --> AISvc
  AISvc --> Gemini
  AICtrl --> Reviews
  AICtrl --> Users
```

### Repository Structure

```text
Frigga/
├── docs/
│   └── screenshots/                # Live application UI screenshots
├── Code-Review/
│   ├── BackEnd/
│   │   ├── src/
│   │   │   ├── config/db.js        # Mongoose connection bootstrap
│   │   │   ├── controllers/        # auth.controller.js, ai.controller.js
│   │   │   ├── middlewares/        # auth.middleware.js, error.middleware.js
│   │   │   ├── models/             # user.model.js, session.model.js, review.model.js
│   │   │   ├── routes/             # auth.routes.js, ai.routes.js
│   │   │   ├── services/           # ai.service.js (Gemini system instruction & client)
│   │   │   └── app.js              # Express app, CORS, health endpoints, error pipeline
│   │   ├── tests/
│   │   │   └── api.test.js         # 11 integration tests for Auth, Validation & MongoDB CRUD
│   │   ├── .env.example            # Environment variable template
│   │   ├── package.json
│   │   └── server.js               # Entry point: connects MongoDB then binds HTTP server
│   └── Frontend/
│       ├── src/
│       │   ├── components/         # AuthScreen.jsx, MarkdownViewer.jsx, HistoryDrawer.jsx
│       │   ├── constants/          # presets.js (supported languages & diagnostic samples)
│       │   ├── services/           # reviewApi.js (Axios client & error normalization)
│       │   ├── App.jsx             # Main authenticated workbench state & keyboard shortcuts
│       │   ├── App.css             # Component & responsive layout styles
│       │   └── index.css           # CSS design tokens & typography scale
│       ├── index.html
│       └── package.json
└── README.md
```

### REST API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | Public | Returns service status and live MongoDB connection state |
| `POST` | `/auth/register` | Public | Validates input, hashes password, creates `User` + `Session` in MongoDB |
| `POST` | `/auth/login` | Public | Verifies credentials, creates MongoDB `Session`, sets `httpOnly` cookie |
| `POST` | `/auth/logout` | Cookie/Bearer | Deletes active `Session` record in MongoDB and clears cookie |
| `GET` | `/auth/me` | Required | Returns authenticated user profile and saved `lastWorkspace` from MongoDB |
| `PATCH` | `/auth/workspace` | Required | Persists active editor `{ language, code }` draft to MongoDB |
| `POST` | `/ai/get-review` | Required | Runs Gemini code review, saves `Review` document in MongoDB, updates workspace |
| `GET` | `/ai/reviews` | Required | Lists authenticated user's saved reviews sorted newest-first (`limit: 50`) |
| `GET` | `/ai/reviews/:id` | Required | Fetches a single user-owned review record from MongoDB |
| `DELETE` | `/ai/reviews/:id` | Required | Deletes a single user-owned review from MongoDB |
| `DELETE` | `/ai/reviews` | Required | Clears all saved reviews for the authenticated user in MongoDB |

---

## Setup & Installation Instructions

### Prerequisites
- **Node.js** `v20+` (developed and tested on `v22.23.2`)
- **MongoDB** `v7+` / `v8.0` running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection URI
- A **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the Repository
```bash
git clone https://github.com/Ayush-AM/Frigga.git
cd Frigga
```

### 2. Configure & Install Backend
```bash
cd Code-Review/BackEnd
npm install
```

Create a `.env` file inside `Code-Review/BackEnd` (use `.env.example` as reference):
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/frigga_code_review
JWT_SECRET=replace_with_a_strong_random_secret_string
GOOGLE_GEMINI_KEY=your_google_gemini_api_key
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Install Frontend
```bash
cd ../Frontend
npm install
```

---

## Running the Application & Tests

### Start Backend (`http://localhost:3000`)
```bash
cd Code-Review/BackEnd
npm run dev
```

### Start Frontend (`http://localhost:5173`)
```bash
cd Code-Review/Frontend
npm run dev
```
Open `http://localhost:5173` in your browser, create an account, select a sample preset or paste your own code, and click **Run Code Audit** (or press `Ctrl + Enter`).

### Run Automated Tests & Linting
```bash
# Run the 11 Backend API + MongoDB integration tests
cd Code-Review/BackEnd
npm test

# Run Frontend ESLint & production build verification
cd ../Frontend
npm run lint
npm run build
```

---

## AI Development Experience — Using Code0 (`frigga.code0`)

During development, the **[Code0 (CodeZero) VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** (`frigga.code0`) was used inside Visual Studio Code as a local-first codebase intelligence graph, agent workspace (`Code-Zero` lead agent), and visual Git client across `Code-Review/BackEnd` and `Code-Review/Frontend`.

### CodeZero Dependency Graph (`22 nodes · 26 edges`)
![CodeZero Code Graph](./docs/screenshots/04-code0-graph.jpg)

### CodeZero Agent Chat & Automated Test Verification (`11/11 Passing`)
![CodeZero Chat and Test Suite](./docs/screenshots/05-code0-chat-and-tests.jpg)

### Documented Activities with Code0

1. **Repository Indexing & Cross-Module Dependency Graph Analysis (`Graph` View)**
   - **How Code0 helped:** Indexed the `Frigga` repository (`36` indexed entries, `22 nodes · 26 edges`) in CodeZero's **Graph** view, visually separating and mapping the **BackEnd** cluster (`server.js` → `db.js` / `app.js` → routes & middlewares → controllers → `user.model.js`, `session.model.js`, `review.model.js`, `ai.service.js`) alongside the **Frontend** cluster (`main.jsx` → `App.jsx` → `AuthScreen.jsx`, `HistoryDrawer.jsx`, `MarkdownViewer.jsx`, `presets.js`, `reviewApi.js`).
   - **What I independently verified:** Checked every dependency arrow to confirm clean separation of concerns (controllers only talk to models/services, UI components only talk to the backend through `services/reviewApi.js`) with zero circular imports.
   - **Final outcome:** Validated the layered MERN architecture visually before adding new features and tests.

2. **Component Development — MongoDB Audit History Search Filter (`Chat` View)**
   - **How Code0 helped:** Used CodeZero's **Chat** (`Agent: Code-Zero`) with workspace context to add a real-time search input in `Code-Review/Frontend/src/components/HistoryDrawer.jsx` that filters saved MongoDB reviews case-insensitively by `title` or `language` using the existing `.field-input` design token styling from `App.css`. During its own self-review pass, CodeZero also caught and guarded potential `undefined` `title`/`language` fields and wrapped sibling JSX elements cleanly in a fragment.
   - **What I independently verified:** Inspected the diff in `HistoryDrawer.jsx`, ran `npm run lint` (0 errors) and `npm run build` in `Code-Review/Frontend`, and tested live filtering inside the **DB History** drawer.
   - **Final outcome:** Fast client-side search across saved MongoDB review records without introducing extra CSS bloat or runtime crashes on untitled snippets.

3. **Integration Test Authoring & Session-State Debugging (`Chat` View + `node:test`)**
   - **How Code0 helped:** Used CodeZero **Chat** to add an integration test in `Code-Review/BackEnd/tests/api.test.js` verifying `DELETE /ai/reviews` bulk-deletes multiple user review records in MongoDB and returns the exact `deletedCount`. When the initial test run exited with `401`, CodeZero traced the failure to the preceding logout test (`POST /auth/logout`), which had revoked `sessionCookie` in MongoDB's `sessions` collection, and added a clean re-authentication step (`POST /auth/login`) before seeding the 3 test documents.
   - **What I independently verified:** Re-ran `npm test` independently in PowerShell (`Code-Review/BackEnd`), confirming all **11/11** integration tests pass (`fail 0`) and verifying that the `after()` teardown cleans up all temporary user, session, and review documents from MongoDB.
   - **Final outcome:** Increased automated integration coverage across the full MongoDB `Review` and `Session` lifecycle while proving server-side session revocation works as designed.

4. **Visual Commit History & Working-Tree Inspection (`Git Tree` View)**
   - **How Code0 helped:** Used CodeZero's **Git Tree** tab to inspect commit history (`main` vs `origin/main`), review working-tree file diffs before staging, and verify no untracked secrets or build artifacts were included.
   - **What I independently verified:** Cross-checked `git status` in PowerShell to ensure `Code-Review/BackEnd/.env` and `node_modules/` remained excluded before pushing to `origin/main`.
   - **Final outcome:** Clean, well-structured commit history on the public GitHub repository.

---

## Known Limitations

1. **Single-Snippet Scope (60,000-Character Limit):** Each review request evaluates a single pasted file or snippet (capped at `60,000` characters and `1 MB` JSON body limit) rather than cloning and diffing multi-file pull requests.
2. **External Gemini API Latency & Quota:** Audit duration depends on Google Gemini API latency and rate limits for the configured key. To keep UX responsive, the client displays a live `0.1s` elapsed timer and provides a one-click **Retry Audit** action on network/API timeouts (`90s` ceiling).
3. **Atomic Response vs. Token Streaming:** `POST /ai/get-review` awaits full Markdown completion so the verified review document can be written atomically to MongoDB alongside `durationMs` before returning `201 Created`, rather than streaming partial SSE chunks.
4. **Local Cookie Defaults:** Session cookies default to `sameSite: 'lax'` with `secure: false` in local HTTP development (`secure: true` activates automatically when `NODE_ENV=production` over HTTPS).

---

## Author

**Ayush Mahajan**  
GitHub: [@Ayush-AM](https://github.com/Ayush-AM)
