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
   - Completed audits persist to the `reviews` collection (`POST /ai/get-review`) and can be browsed, reloaded into the editor, deleted individually, or cleared in bulk from the **DB History** drawer.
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
│   │   │   └── api.test.js         # 10 integration tests for Auth, Validation & MongoDB CRUD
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
# Run the 10 Backend API + MongoDB integration tests
cd Code-Review/BackEnd
npm test

# Run Frontend ESLint & production build verification
cd ../Frontend
npm run lint
npm run build
```

---

## AI Development Experience — Using Code0 (`frigga.code0`)

During development, the **[Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** (`frigga.code0`) was used inside Visual Studio Code as a local-first codebase intelligence, agent workspace, and visual Git layer across `Code-Review/BackEnd` and `Code-Review/Frontend`.

### Documented Activities with Code0

1. **Cross-Folder Architecture & Data-Flow Mapping (`Frontend` ↔ `BackEnd`)**
   - **How Code0 helped:** Used Code0's workspace code-graph indexing in VS Code to trace payload contracts between `Frontend/src/services/reviewApi.js` and `BackEnd/src/controllers/ai.controller.js` + `auth.controller.js`, ensuring response shapes (`{ response, review }` and `{ user }`) stayed consistent across client and server modules.
   - **What I independently verified:** Verified every Axios call in `reviewApi.js` (`withCredentials: true`, status code handling for `401`/`409`/`400`) against Express route handlers and tested cookie transmission across `localhost:5173` and `localhost:3000`.
   - **Final outcome:** Eliminated a client-side `react-markdown` crash previously caused by passing raw `{ response }` objects instead of normalized Markdown strings.

2. **MongoDB Schema & Session Revocation Verification (`User`, `Session`, `Review`)**
   - **How Code0 helped:** Assisted in reviewing Mongoose schema indexes and designing dual JWT + MongoDB `Session` lookup middleware (`auth.middleware.js`) so logout revokes tokens server-side rather than relying on browser storage.
   - **What I independently verified:** Inspected the MongoDB `frigga_code_review` collections directly (`mongosh`), verified the `expiresAt` TTL index on `sessions`, confirmed `passwordHash` is excluded by `select: false`, and confirmed zero `localStorage` calls exist in `Frontend/src`.
   - **Final outcome:** Full user, session, draft-workspace, and review persistence backed strictly by MongoDB.

3. **API Input Validation & Error-Handling Hardening**
   - **How Code0 helped:** Identified edge cases in controller inputs (whitespace-only code submissions, short passwords, duplicate email key error `11000`, and malformed MongoDB `ObjectId` `CastError`s) and centralized them in `error.middleware.js`.
   - **What I independently verified:** Tested invalid payloads via automated tests and Postman (`400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`) to confirm clean JSON `{ error }` responses with no unhandled promise crashes.
   - **Final outcome:** Predictable HTTP status codes and actionable error banners in the React UI.

4. **Integration Test Suite & Pre-Push Visual Git Audit**
   - **How Code0 helped:** Assisted in structuring end-to-end test assertions in `BackEnd/tests/api.test.js` using Node's native `node:test` runner and inspecting staged diffs in Code0's visual Git view inside VS Code before pushing.
   - **What I independently verified:** Executed `npm test` (all 10 integration tests passing with automatic test-user cleanup in `after()`), ran `npm run lint` and `npm run build` on the frontend, and verified `.env` and `node_modules/` remained excluded from Git history.
   - **Final outcome:** Clean, reproducible repository with automated verification covering registration, login, workspace sync, review CRUD, and session revocation.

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
