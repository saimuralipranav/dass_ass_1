# Felicity 2026 Event Management System

A full-stack MERN platform for managing technical/cultural fest events with **role-based workflows** for participants, organizers, and admins.

---

## Project Overview

This system supports two core event types:

- **Normal events** (direct registration + instant ticket/QR generation)
- **Merchandise events** (payment proof upload + organizer approval + ticket/QR generation)

It also includes real-time discussion forums, trending events, personalized discovery, calendar export, announcements, attendance tracking, and admin-governed organizer management.

---

## Architecture

- **Frontend:** React SPA (role-based protected routes)
- **Backend:** Node.js + Express REST API + Socket.IO
- **Database:** MongoDB (Mongoose models)
- **Auth:** JWT-based authentication with role authorization
- **Media:** Multer uploads for payment proofs
- **Realtime:** Event forum message sync over WebSockets

---

## Tech Stack (with Justification)

### Frontend Libraries

| Library / Framework | Why it was chosen |
|---|---|
| **React 18** | Component-based architecture for complex multi-role UI with reusable dashboards and pages. |
| **react-router-dom** | Clean client-side navigation and role-protected routes (participant / organizer / admin). |
| **axios** | Simple and reliable HTTP client with shared API configuration and token headers. |
| **react-hook-form** | Lightweight form state/validation for auth, profile, and event workflows. |
| **socket.io-client** | Realtime forum updates (new/edit/delete messages) without manual refresh. |
| **tailwindcss + postcss + autoprefixer** | Fast utility-first styling for responsive, consistent UI without large custom CSS overhead. |
| **date-fns** | Safer date formatting and relative date handling in dashboards and event timelines. |
| **react-qr-code** | Quick participant-side QR rendering in dashboard/event contexts. |
| **html5-qrcode** | Camera-based organizer scanning for live ticket verification at venue. |
| **jsqr** | Image-upload QR decoding fallback when camera access is unavailable. |
| **react-scripts (CRA)** | Stable build/test/dev tooling with minimal setup for academic project speed. |

### Backend Libraries

| Library / Framework | Why it was chosen |
|---|---|
| **Node.js + Express** | Fast API development with clear route/controller structure. |
| **mongoose** | Schema validation, model relationships, and MongoDB query ergonomics. |
| **jsonwebtoken** | Stateless, scalable auth with role claims in token payload. |
| **bcryptjs** | Secure password hashing for all login-capable roles. |
| **socket.io** | Low-latency realtime communication for event discussion forums. |
| **multer** | Multipart file upload handling for merchandise payment proofs. |
| **qrcode** | Server-side QR generation for ticketing and attendance verification. |
| **nodemailer** | Automated emails for registration, approval, credentials, and reset flows. |
| **helmet** | Security hardening via HTTP headers. |
| **express-rate-limit** | API abuse protection at the gateway layer. |
| **express-mongo-sanitize** | Mitigates NoSQL injection vectors from untrusted input. |
| **express-validator** | Consistent request validation and cleaner controller logic. |
| **cors** | Safe frontend-backend cross-origin communication in local/deployed setups. |
| **dotenv** | Environment-specific configuration without hardcoding secrets. |
| **uuid** | Stable unique identifiers where needed for domain logic. |
| **nodemon (dev)** | Faster local iteration with auto-restart during backend development. |

---

## Advanced Features Implemented

Selection summary (exactly as required for 30 marks):

- **Tier A:** 2 features selected
- **Tier B:** 2 features selected
- **Tier C:** 1 feature selected

### Tier A (Chosen 2)

#### A2. Merchandise Payment Approval Workflow

- **Why chosen:** Merchandise sales in college fests frequently rely on screenshot-based payments, so verification workflow was critical.
- **Implementation:** Participants upload payment proof images; registrations move to `Pending`; organizers review proofs and `Approve/Reject`; on approval the system generates ticket ID + QR and sends confirmation email.
- **Design decisions:**
  - No QR/ticket generation while payment is pending/rejected.
  - Stock is decremented only on approval to avoid false inventory reduction.
  - Separate organizer review UI with status filters for operational clarity.
- **Technical decisions:** `multer` for image uploads, explicit `paymentStatus` state transitions in registration model, organizer-protected approval/rejection endpoints.

#### A3. QR Scanner & Attendance Tracking

- **Why chosen:** High-throughput entry validation was required for event day operations.
- **Implementation:** Organizers scan participant QR via camera or uploaded image; backend validates ticket/event; attendance marked with timestamp; duplicate scans are rejected.
- **Design decisions:**
  - Camera and file-upload modes both supported for device/browser compatibility.
  - Attendance dashboard clearly separates scanned vs not-scanned participants.
  - Manual attendance override retained for exceptional edge cases.
- **Technical decisions:** `html5-qrcode` for camera scanning, `jsqr` for image decoding fallback, server-side QR verification before persistence.

### Tier B

#### B1. Real-Time Discussion Forum

- **Why chosen:** Participants need a single live channel for event Q&A and updates instead of fragmented chat groups.
- **Implementation:** Event page forum with post/reply/threading, reactions, organizer moderation (pin/delete), and live sync across connected users.
- **Design decisions:**
  - Access restricted to authorized users of that event context.
  - Threaded nested replies used instead of flat comment list for readability.
  - Organizer moderation controls kept in-context to reduce response latency.
- **Technical decisions:** `socket.io` + `socket.io-client` for realtime events; recursive rendering for nested replies; REST + socket hybrid for reliability.

#### B2. Organizer Password Reset Workflow

- **Why chosen:** Organizers do not self-register, so reset flow must remain admin-governed and auditable.
- **Implementation:** Organizer submits reset request with reason; admin reviews pending requests and approves/rejects; on approval system issues a new password and notifies organizer.
- **Design decisions:**
  - Centralized admin control to preserve account governance.
  - Request status tracking (`Pending/Approved/Rejected`) for transparency.
  - History retained to avoid repeated ambiguity around prior reset decisions.
- **Technical decisions:** dedicated reset model/workflow endpoints, admin role guards, email-based credential communication via `nodemailer`.

### Tier C

#### C2. Add to Calendar Integration

- **Why chosen:** Participants often miss event timings; one-click calendar export reduces no-shows.
- **Implementation:** Registered users can access downloadable `.ics`, Google Calendar deep link, and Outlook link from event details.
- **Design decisions:**
  - Calendar options shown only for valid registrations.
  - Merchandise events require approved/completed payment before calendar actions appear.
- **Technical decisions:** server-side generation of iCalendar content and provider URLs; frontend conditional rendering based on registration/payment state.

---

## Key Design Choices & Technical Decisions

1. **Separation by role and domain**
	- Backend organized by domain controllers (`auth`, `event`, `participant`, `organizer`, `admin`).
	- Frontend split by role components to keep flows maintainable and easier to test.

2. **Status-driven workflow control**
	- Registration and payment statuses are explicit and used as access gates for tickets, calendars, and attendance.
	- Prevents invalid transitions and hidden side effects.

3. **Security-first API middleware stack**
	- Helmet + sanitizer + rate-limiter + validators were added early to avoid bolt-on security.

4. **Realtime only where needed**
	- WebSockets are scoped to forums; core CRUD remains REST for simplicity and debuggability.

5. **Pragmatic UX fallback strategy**
	- QR scanning supports camera and file upload modes for different device/browser permissions.

---

## Folder Structure

```text
2024113022/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── uploads/
│   └── utils/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── pages/
│       └── services/
├── README.md
└── deployment.txt
```

---

## Local Setup & Installation

### Prerequisites

- Node.js 18+
- npm 9+
- MongoDB (local instance or MongoDB Atlas)

### 1) Clone and open project

```bash
git clone <your-repo-url>
cd 2024113022
```

### 2) Backend setup

```bash
cd backend
npm install
```

Create `.env` in `backend/`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/felicity

JWT_SECRET=your_super_secret_key
JWT_EXPIRE=7d

FRONTEND_URL=http://localhost:3000
FRONTEND_BASE_URL=http://localhost:3000

EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email_user
EMAIL_PASSWORD=your_email_password
EMAIL_FROM=Felicity Events <noreply@felicity.com>
```

Optional: seed admin user

```bash
npm run seed-admin
```

Run backend:

```bash
npm run dev
```

### 3) Frontend setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create `.env` in `frontend/`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

Run frontend:

```bash
npm start
```

### 4) Access app

- Frontend: `http://localhost:3000`
- Backend health check: `http://localhost:5000/api/health`

---

## API Modules (High-Level)

- `/api/auth` → registration, login, current user, logout
- `/api/events` → browse, trending, event details, register, calendar, forum
- `/api/participant` → dashboard, profile, follow/unfollow, payment proof upload
- `/api/organizer` → create/manage events, payment approval, QR scan, attendance, announcements
- `/api/admin` → organizer management, password reset approvals

---

## Deployment Summary

- Frontend and backend are deployment-ready with environment-driven config.
- Current deployment notes are maintained in `deployment.txt`.

---

## Future Enhancements

- Payment gateway integration (to reduce manual proof verification)
- Push notifications / in-app notifications
- Analytics dashboard with cohort metrics
- Automated test coverage (unit + integration + E2E)

---

## Contributors

- Project developed for Felicity 2026 event operations and workflow automation.

