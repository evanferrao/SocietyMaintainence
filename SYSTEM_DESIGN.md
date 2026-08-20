# System Design: Society Maintenance Tracker

## 1. Executive Summary & Architecture Overview

The **Society Maintenance Tracker** is a multi-tenant residential management platform engineered to streamline issue resolution, establish complete operational transparency between residents and society management, and prevent SLA violations through automated overdue tracking.

The application follows a modern monolithic architecture leveraging **Next.js (App Router)** for unified server-side rendering, React client components, and API route handlers.

### 1.1 Multi-Database Architecture (SQLite & PostgreSQL)
The data layer is configured to support both **SQLite** (for zero-setup local dev/testing) and **PostgreSQL** (for hosted environments like Supabase, Neon, AWS RDS, Railway):
- **Universal Feature Set**: The Prisma schema and all application queries strictly adhere to features and types universally supported across SQLite and PostgreSQL (e.g. CUID primary keys, ISO DateTime timestamps, string-backed status and role representations, atomic transactions, batch insertions).
- **Environment-Driven Switching**: Controlled via `DATABASE_TYPE` (`sqlite` | `postgresql`) and `DATABASE_URL`.
- **Automated Synchronization**: A zero-dependency script (`scripts/sync-db.mjs`) automatically aligns Prisma's datasource provider before dev, build, db push, and seed phases.

```
[ Resident Client / Admin Client ]
               │
               ▼ (HTTPS / HTTP-Only JWT Cookie)
      [ Next.js Middleware & Auth ]
               │
     ┌─────────┴─────────┐
     ▼                   ▼
[ Resident APIs ]   [ Admin APIs ]
     │                   │
     ├───────────────────┼───────────────────┐
     ▼                   ▼                   ▼
[ Prisma ORM ]   [ In-DB Base64 Photos ] [ Email Dispatcher ]
(SQLite / PG)    (Complaint.photoUrl)    (Maileroo / Dev Log)
```

---

## 2. Complaint History & State Machine Model

### 2.1 State Lifecycle Design
Each complaint transitions through three explicit states:
- **`OPEN`**: Logged by a resident; pending administrative triage or technician dispatch.
- **`IN_PROGRESS`**: Under active repair or technician inspection.
- **`RESOLVED`**: Closed; work verified and completed (`resolvedAt` timestamp captured).

### 2.2 Immutable Audit Trail (`ComplaintHistory`)
To prevent disputes and ensure accountability, complaint modifications do not overwrite past states. Instead, state transitions are wrapped in atomic database transactions (`prisma.$transaction`):
1. **Primary Entity Update**: Updates the `status`, `priority`, and `resolvedAt` in the `Complaint` table.
2. **Audit Record Creation**: An append-only entry is committed to `ComplaintHistory` containing:
   - `complaintId`: Foreign key reference.
   - `oldStatus` and `newStatus`: Explicit delta tracking.
   - `note`: Optional technician remark or administrative explanation.
   - `changedBy`: Actor identity (e.g., `Admin (Society Admin)` or `Alice (Resident)`).
   - `createdAt`: ISO-8601 audit timestamp.

This design guarantees that any view of the timeline produces a chronological, tamper-proof progression of work.

---

## 3. Dynamic Overdue Detection & Prioritization

### 3.1 Threshold-Based Overdue Calculation
Rather than relying on brittle cron jobs or polling daemons to mutate database flags, overdue status is calculated dynamically:
$$\text{Age} = \text{Current Time} - \text{Created Time}$$
$$\text{isOverdue} = (\text{Status} \neq \text{RESOLVED}) \land (\text{Age} > \text{OVERDUE\_DAYS} \times 86,400,000\text{ ms})$$

- The threshold is configurable via the `OVERDUE_DAYS` environment variable (default: 3 days).
- Resolved complaints are strictly excluded from overdue evaluation.

### 3.2 Prioritization & Ranking Strategy
In administrative views, complaints are sorted using a two-tier comparator:
1. **Primary Key**: `isOverdue` descending (Overdue complaints surface immediately at the top).
2. **Secondary Key**: `createdAt` descending (Newest standard complaints follow).

This guarantees immediate visibility for at-risk tickets without requiring recurring database update locks.

---

## 4. In-Database Photo Storage (Base64 Data URL)

```
[ Resident Browser ] ──(Client validation: <5MB, Image MIME)──┐
                                                               │
  ┌────────────────────────────────────────────────────────────┘
  ▼
[ POST /api/upload ]
  │
  ├─► Validates MIME type (JPG, PNG, WebP) & size (<= 5MB)
  ├─► Converts binary buffer into Base64 Data URL string:
  │   `data:${mimeType};base64,${base64String}`
  │
  ▼
[ Complaint Creation (POST /api/complaints) ]
  │
  ▼
[ Saved directly in DB (Complaint.photoUrl) ] ──► Zero external cloud dependencies
```

1. **Client-Side Validation**: Checks file MIME type (`image/jpeg`, `image/png`, `image/webp`) and enforces a strict 5MB limit before transmission.
2. **In-Database Encoding**:
   - The server converts the raw image buffer to a Base64 Data URL format (`data:image/jpeg;base64,...`) and stores it directly in the `photoUrl` text field of the `Complaint` table.
   - **Advantages**: Eliminates external cloud dependencies (no Cloudinary/AWS S3 keys needed), guarantees atomicity with database backups, and renders directly via standard HTML `<img src="..." />` tags with zero external network latency.

---

## 5. Notification & Notice Board Flow

### 5.1 Asynchronous Event Notifications (Maileroo SDK)
Notification dispatch is decoupled from the main HTTP response pipeline to avoid latency degradation:
- **Complaint Status Changes**: When an admin updates a ticket, an asynchronous dispatch triggers `notifyComplaintStatusChange` via Maileroo (`maileroo-sdk`) to deliver an HTML status update to the resident's email.
- **Resilient Fallback**: If `MAILEROO_API_KEY` is not provided, notifications gracefully log formatted event payloads to the system console without throwing exceptions or interrupting the admin request.

### 5.2 Notice Board Architecture
- **Pinned Ordering**: Notices are indexed by `[{ isImportant: 'desc' }, { createdAt: 'desc' }]`, guaranteeing that emergency or society-critical notices remain anchored at the top of resident feeds.
- **Broadcast Trigger**: When a notice is marked `isImportant = true`, a broadcast job queries all active `RESIDENT` email addresses and dispatches alert emails via Maileroo in a single batch request.

---

## 6. Security & Role-Based Access Control (RBAC)

- **Authentication**: Stateless authentication using encrypted HTTP-Only cookies with JSON Web Tokens (JWT via `jose`) signed with SHA-256 HMAC (`AUTH_SECRET`). Passwords are salted and hashed using `bcryptjs` (10 rounds).
- **Authorization**: API endpoints and server components enforce strict role checks:
  - **Resident**: Restricted to their own complaints (`where: { residentId: session.userId }`). Cannot invoke admin PATCH or notice creation routes.
  - **Admin**: Full access to global complaints, administrative triage routes, dashboard analytics, and notice broadcasting.
