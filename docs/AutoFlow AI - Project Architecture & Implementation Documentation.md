# **AutoFlow AI — Project Architecture & Implementation Specification**

Complete technical and architectural specification designed for automated scaffolding, UI composition, and execution engine construction by the Anti-Gravity AI coding agent.

# **1\. Executive Summary & Project Overview**

AutoFlow AI is a high-throughput, enterprise-oriented email processing and automation platform designed specifically for Gmail workspaces. The platform automates repetitive incoming email tasks through user-orchestrated AI pipelines, providing categorization, automated drafting, intelligent classification, and autonomous rule-based routing within an interface built on dark-slate design paradigms.

* **Project Name:** AutoFlow AI  
* **Primary Objective:** Deliver an automated email operations console where users authenticate via Google OAuth 2.0, grant granular Gmail permissions, define event-driven execution rules, and monitor telemetry in real time.  
* **Target Development Agent:** Anti-Gravity. The agent must scaffold a complete full-stack workspace, generate mock fallback states for all external service interfaces (Gmail API, Large Language Model endpoints), implement all documented REST routes, assemble pixel-perfect dark UI screens matching Stitch system tokens, and provide isolated `.env` configuration surfaces.

# **2\. System Architecture & Tech Stack**

The application uses a separated client-server architecture with decoupled background job execution loops for processing email streams.

* **Client Layer:** React 18+ or Next.js (App Router), bundled with Tailwind CSS, Lucide React icon packs, and Chart.js or Recharts for metric sparklines and timeline area visualizations. Typography strictly follows the Inter font family.  
* **Server Layer:** Node.js with Express runtime, utilizing structured REST patterns, centralized error handling, and asynchronous workers for Gmail API interactions.  
* **Integrations & Identity:**  
  * Identity Provider: Google Identity Platform via OAuth 2.0 Web Application client flow.  
  * Mail API: `@googleapis/gmail` client library for thread traversal, message extraction, label manipulation, and draft generation.  
* **Data Persistence Strategy:** SQLite or local structured JSON stores for local development and continuous integration environments, with schema compatibility for PostgreSQL or MongoDB in containerized production deployments. Stores account metadata, encrypted OAuth refresh tokens, defined user workflows, and append-only execution audit trails.  
* **Design System Tooling:** Dark-slate enterprise surface tokens derived from Stitch UI specifications.

# **3\. Core Features & Functional Requirements**

## **3.1 Authentication & Session Management**

* Dual sign-in layout accommodating standard credential inputs alongside a primary Google OAuth 2.0 federated login trigger.  
* Handshake endpoint exchanges authorization code for short-lived access tokens and persistent refresh tokens.  
* User sessions are persisted via HTTP-only, secure, SameSite cookies containing encrypted JWT tokens.  
* Dynamic status indicators in the user profile tray reflect live OAuth token validity (green pulse dot when valid, amber/red warning states when revoked or expired).

## **3.2 Home Dashboard & Real-Time Analytics**

* **Top Metric Ribbon:** Four card widgets tracking 24-hour throughput: Emails Processed Today, Active Workflows, Human Time Saved (Calculated dynamically at 2.5 minutes per automated item), and System Success Rate (%). Each card includes directional percentage badges and micro-sparklines.  
* **Automation Activity Area Chart:** Time-series graph demonstrating processed volume broken down by action type, filterable across rolling 7-day, 30-day, and 90-day intervals.  
* **Recent Gmail Live Feed:** Stream reflecting executed automation runs with sender address, processed snippet, action badge, and relative timestamp (`e.g., 2m ago`).  
* **Active Workflows Overview:** Filterable table tracking workflow identifiers, conditional trigger rules, target accounts, cumulative execution counts, last run date, and quick-toggle state controls.  
* **Global Navigation:** Header bar with quick-search command bar (`⌘K` modal trigger), dynamic unread notification indicators, and direct action controls for manual synchronization and workflow creation.

## **3.3 AI Workflows Engine & Rule Evaluator**

* Full CRUD lifecycle management for workflow logic: Create, Read, Update, Delete, and Clone.  
* **Event Triggers Supported:**  
  * Message received matching explicit sender domain or address.  
  * Keyword expression search on incoming subject or body text.  
  * Attachment presence and mime-type classification.  
  * Existing Gmail label assignment or removal.  
* **Autonomous AI Actions:**  
  * Intent and urgency tier classification.  
  * Applying internal or system labels (e.g., `Urgent Client`, `Accounts Payable`).  
  * Assembling auto-generated context-aware draft replies placed in the user's Gmail Drafts folder.  
  * Direct execution of automated responses (when safe-mode policies are disabled).  
  * Long-thread conversational summarization.  
* **Evaluation Loop:** Scheduled worker process cross-referencing unprocessed inbox IDs using `messages.list` or listening via Google Cloud Pub/Sub webhook streams.

## **3.4 Connected Accounts Management**

* Multi-account status interface displaying authorized email addresses, authorization timestamp, current token health, requested scope permissions, and explicit manual re-authorization or revocation buttons.

## **3.5 Automation Logs & Audit Trail**

* High-volume logging interface with string-based keyword filtering and status drop-downs.  
* Records each invocation with timestamp, triggered workflow ID, source email sender and subject, discrete action output, confidence scoring (0.0 to 1.0), execution status (`Success`, `Pending`, `Failed`), and detailed error stacks on catch blocks.

## **3.6 Workflow Templates Library**

* Curated library containing ready-to-run automation configurations:  
  * *Urgent Client Triage:* Monitors inbox for contract clients, marks high priority, notifies via slack/email.  
  * *Auto-Draft Inquiries:* Generates helpful drafts from product documentation when prospects reach out.  
  * *Newsletter Auto-Archive:* Removes incoming bulk newsletters from main inbox view while keeping them marked unread under a custom label.  
  * *Meeting Request Summarizer:* Extracts dates, times, and core discussion topics into a concise summary note.  
* Each card includes a "Use Template" modal initializing the creation builder with pre-filled inputs.

## **3.7 Platform Settings**

* Organization profile settings, global AI response tone controls (`Formal`, `Friendly`, `Concise`), and mandatory safety gates (e.g., `Force Draft Only` mode preventing autonomous message transmission).

# **4\. Backend API Endpoints Specification**

| Method | Endpoint | Description | Query / Body Parameters |
| :---- | :---- | :---- | :---- |
| `GET` | `/api/auth/google` | Initiates Google OAuth 2.0 authorization redirect | `None` |
| `GET` | `/api/auth/google/callback` | Callback verifying code & issuing session tokens | `code, state query params` |
| `POST` | `/api/auth/logout` | Revokes current session and clears cookies | `None` |
| `GET` | `/api/auth/me` | Returns authenticated user profile and token health | `None` |
| `GET` | `/api/dashboard/metrics` | Returns aggregates for KPI cards and chart vectors | `range (7d, 30d, 90d)` |
| `GET` | `/api/gmail/recent` | Retrieves live stream of processed messages | `limit (default: 20)` |
| `POST` | `/api/gmail/sync` | Triggers immediate inbox polling evaluation run | `accountId (optional)` |
| `GET` | `/api/workflows` | Lists all defined automation workflows for account | `status (active, inactive)` |
| `POST` | `/api/workflows` | Creates a new automation pipeline configuration | JSON payload with trigger & actions |
| `PATCH` | `/api/workflows/:id` | Modifies workflow parameters or toggles active state | `id path param, partial update JSON` |
| `DELETE` | `/api/workflows/:id` | Permanently removes an automation pipeline | `id path param` |
| `GET` | `/api/logs` | Fetches audit log records with pagination | `page, limit, status, query` |
| `GET` | `/api/templates` | Returns catalog of baseline workflow templates | `None` |
| `GET` | `/api/settings` | Retrieves user account preferences & guardrails | `None` |
| `PATCH` | `/api/settings` | Modifies AI tone rules, personas, or safety controls | Partial settings JSON payload |

# **5\. Environment Variables & Google Cloud Setup**

Anti-Gravity must never bundle hardcoded secrets. Instead, read variables strictly through process environments with explicit fallbacks or console warnings notifying the developer that credentials need provisioning.

## **Configuration Template (`.env.example`)**

```
# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Google OAuth 2.0 Credentials (Fill in from Google Cloud Console)
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Session / Security
SESSION_SECRET=your_random_session_secret_here

# AI Model API Key (for email classification, summarization & draft generation)
AI_API_KEY=your_ai_api_key_here
```

## **Required Google OAuth 2.0 Scopes**

When initializing the Google OAuth client inside `services/gmailService.js`, verify that the authorization URL generation includes the following scopes:

* `openid`  
* `email`  
* `profile`  
* `https://www.googleapis.com/auth/gmail.readonly`  
* `https://www.googleapis.com/auth/gmail.modify`  
* `https://www.googleapis.com/auth/gmail.compose`

# **6\. UI/UX Design System (Dark Slate Enterprise Theme)**

The UI interface must adhere to the high-contrast enterprise design system below:

## **Color Palette & Token Definitions**

| Token Name | Hex Code | Visual Application |
| :---- | :---- | :---- |
| Deep Slate | `#0F172A` | Global application canvas background |
| Elevated Slate | `#1E293B` | Card surfaces, modals, popovers, table bodies |
| Subtle Border | `#334155` | Card dividers, input borders, structural edges |
| Electric Blue | `#3B82F6` | Primary CTAs, active tab strokes, focus indicators |
| Soft Emerald | `#10B981` | Connection status indicators, success badges |
| Warning Amber | `#F59E0B` | Pending operations, rate limit warnings, drafts |

## **Layout & Component Patterns**

* **Primary Shell:** Left-docked navigation bar fixed at `240px` width. Features AutoFlow AI glowing blue badge, route icon navigation links, and bottom-anchored session card displaying current authenticated user and a live status indicator.  
* **Main Stage:** Fluid layout with a maximum horizontal container width of `1440px`, padded with `32px` gutters.  
* **Component Surface Rules:** Cards utilize background `#1E293B`, subtle borders in `#334155`, and uniform border radius values of `12px` (`rounded-xl` in Tailwind).  
* **Login Card Specification:** Center-aligned container rendered atop `#0F172A`. Features a branded header, form fields with `#334155` borders shifting to `#3B82F6` on focus, high-contrast label typography, a primary submission button, and an integrated Google OAuth sign-in option.

# **7\. Recommended Project Directory Structure**

Anti-Gravity should implement the following unified, clean full-stack repository structure:

```
autoflow-ai/
├── .env.example
├── package.json
├── README.md
├── backend/
│   ├── server.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── gmailRoutes.js
│   │   ├── workflowRoutes.js
│   │   ├── logRoutes.js
│   │   ├── templateRoutes.js
│   │   └── settingRoutes.js
│   ├── services/
│   │   ├── gmailService.js
│   │   └── aiWorkflowEngine.js
│   ├── middleware/
│   │   └── auth.js
│   └── data/
│       └── mockData.js
└── frontend/
    ├── package.json
    ├── tailwind.config.js
    ├── src/
    │   ├── App.jsx
    │   ├── index.css
    │   ├── components/
    │   │   ├── Sidebar.jsx
    │   │   ├── Header.jsx
    │   │   ├── MetricCard.jsx
    │   │   ├── ActivityChart.jsx
    │   │   └── StatusBadge.jsx
    │   └── pages/
    │       ├── LoginPage.jsx
    │       ├── DashboardPage.jsx
    │       ├── WorkflowsPage.jsx
    │       ├── ConnectedAccountsPage.jsx
    │       ├── LogsPage.jsx
    │       ├── TemplatesPage.jsx
    │       └── SettingsPage.jsx
```

# **8\. Implementation Checklist for Anti-Gravity**

Execute the scaffolding and validation of AutoFlow AI in the following sequential order:

- [ ] **Step 1: Workspace Initialization:** Initialize root, backend, and frontend packages. Install backend dependencies (`express`, `cors`, `dotenv`, `cookie-parser`, `jsonwebtoken`, `@googleapis/gmail`). Install frontend packages (`lucide-react`, `recharts`, `tailwindcss`, `clsx`).  
- [ ] **Step 2: Environment Configuration:** Generate `.env.example` at the project root. Build a configuration reader (`config.js`) that detects empty keys and outputs clear development warnings while instantiating dummy mock models.  
- [ ] **Step 3: Service Layer & Mock Sandbox:** Implement `services/gmailService.js` and `services/aiWorkflowEngine.js`. Include a mock execution mode that returns realistic simulated message threads, label applications, and draft records if real Google credentials are not yet populated.  
- [ ] **Step 4: API Endpoint Assembly:** Wire all routes specified in Section 4 to their respective controllers. Ensure responses pass accurate schema formats suitable for immediate frontend consumption.  
- [ ] **Step 5: Frontend Assembly & Design Tokens:** Configure Tailwind with `#0F172A`, `#1E293B`, and `#3B82F6`. Construct the persistent `Sidebar` shell and assemble all 7 functional pages (`LoginPage`, `DashboardPage`, `WorkflowsPage`, `ConnectedAccountsPage`, `LogsPage`, `TemplatesPage`, `SettingsPage`).  
- [ ] **Step 6: End-to-End Hand-off Validation:** Verify end-to-end client routing, layout rendering across standard desktop resolutions, mock execution runs via the `POST /api/gmail/sync` route, and ensure the terminal logs clear instructions directing the developer to update `.env` with their production credentials.

