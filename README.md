# 🏢 Society Maintenance Tracker

A simple, complete, full-stack **Society Maintenance Tracker** web application built with Next.js, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

Designed specifically for residential societies, housing complexes, and apartment associations to manage maintenance requests, record transparent status audit histories, track overdue tasks, and broadcast community notices.

---

## 🚀 Tech Stack

- **Framework**: Next.js 14+ (App Router with Route Handlers)
- **Language**: TypeScript
- **Styling**: Tailwind CSS & Lucide Icons
- **Database**: PostgreSQL
- **ORM**: Prisma ORM
- **Authentication**: Stateless HTTP-Only Cookie with JWT (`jose`) & Password Hashing (`bcryptjs`)
- **Email Notifications**: Resend API (`lib/email.ts`) with safe dev fallback logging
- **Photo Storage**: Cloudinary (`lib/cloudinary.ts`) with graceful base64 fallback

---

## ✨ Features

### 👤 Resident Role
- **Authentication**: Register with flat/contact info, login, and secure logout.
- **Raise Complaints**: Submit maintenance requests across predefined categories (*Plumbing, Electrical, Cleaning, Security, Water, Parking, Other*) with description and an optional photo attachment (JPG, PNG, WebP ≤ 5MB).
- **Track Requests**: View personal complaints with real-time status badges (*Open, In Progress, Resolved*) and priority flags.
- **Audit Timeline**: View detailed history for every status change, timestamps, admin notes, and assigned personnel.
- **Community Notices**: View society announcements with high-priority pinned notices displayed at the top.

### 🛡️ Admin / Management Role
- **Centralized Dashboard**: Live counters for Total, Open, In Progress, Resolved, and Overdue complaints with category and status distribution breakdowns.
- **Complaint Management**: View all resident complaints with multi-parameter filtering (by status, category, and date range).
- **Overdue Detection**: Dynamically calculates overdue complaints (`status != RESOLVED` older than `OVERDUE_DAYS`) and prioritizes them at the top of the list.
- **Status & Priority Updating**: Change status (*Open → In Progress → Resolved*), set priority (*Low, Medium, High*), and attach internal/technician notes.
- **Transactional History**: Every status transition automatically creates an immutable `ComplaintHistory` audit record via Prisma transactions.
- **Email Alerts**: Automatic email notifications sent to residents upon status changes and important notice broadcasts.
- **Notice Board Management**: Create notices with an "Important" toggle that highlights the notice and notifies all residents.

---

## 🛠️ Getting Started (Local Setup)

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd simple
npm install
```

### 2. Configure Environment Variables
Copy the `.env.example` file to create `.env`:
```bash
cp .env.example .env
```

Ensure your PostgreSQL `DATABASE_URL` is configured in `.env`.

### 3. Initialize Database & Seed
Run Prisma migrations and seed the initial admin and sample resident accounts:
```bash
npx prisma migrate dev --name init
npm run seed
```

### 4. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Default Accounts (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `admin123` |
| **Resident** | `resident@example.com` | `resident123` |

*Note: You can also register new resident accounts directly from the UI or use the quick autofill buttons on the login page.*

---

## ⚙️ Environment Variables

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/society_db` |
| `AUTH_SECRET` | 32+ character key used to sign JWT session cookies | `society_tracker_secret_jwt_key_...` |
| `OVERDUE_DAYS` | Threshold in days before uncompleted complaints flag as overdue | `3` |
| `ADMIN_EMAIL` | Email for default seeded admin | `admin@example.com` |
| `ADMIN_PASSWORD` | Password for default seeded admin | `admin123` |
| `RESEND_API_KEY` | *(Optional)* Resend API key for live emails | `re_...` (Logs to console if empty) |
| `EMAIL_FROM` | Sender email address for notifications | `onboarding@resend.dev` |
| `CLOUDINARY_CLOUD_NAME` | *(Optional)* Cloudinary cloud name | `demo` (Uses data URL if empty) |
| `CLOUDINARY_API_KEY` | *(Optional)* Cloudinary API key | `123456789` |
| `CLOUDINARY_API_SECRET` | *(Optional)* Cloudinary API secret | `secret` |

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Create resident account
- `POST /api/auth/login` - Authenticate user & issue session cookie
- `POST /api/auth/logout` - Clear session cookie
- `GET  /api/auth/me` - Retrieve current session user

### Complaints
- `GET  /api/complaints` - Fetch complaints (filtered by role and query params)
- `POST /api/complaints` - Create a complaint and initial history entry
- `GET  /api/complaints/[id]` - Get single complaint with audit history
- `PATCH /api/admin/complaints/[id]` - Update status/priority with note (Admin only, transaction + email)

### Notices & Dashboard
- `GET  /api/notices` - Fetch all notices (Important pinned first)
- `POST /api/admin/notices` - Create notice and broadcast if important (Admin only)
- `GET  /api/admin/dashboard` - Retrieve aggregated statistics and metrics (Admin only)

### File Uploads
- `POST /api/upload` - Upload complaint photo (Cloudinary / Base64 fallback)

---

## 🗄️ Database Schema

```mermaid
erDiagram
    User ||--o{ Complaint : "files"
    User ||--o{ Notice : "authors"
    Complaint ||--o{ ComplaintHistory : "has audit trail"

    User {
        String id PK
        String name
        String email UK
        String password
        Role role
        DateTime createdAt
    }

    Complaint {
        String id PK
        String residentId FK
        String category
        String description
        String photoUrl
        Priority priority
        Status status
        DateTime createdAt
        DateTime resolvedAt
    }

    ComplaintHistory {
        String id PK
        String complaintId FK
        Status oldStatus
        Status newStatus
        String note
        String changedBy
        DateTime createdAt
    }

    Notice {
        String id PK
        String title
        String content
        Boolean isImportant
        String authorId FK
        DateTime createdAt
    }
```

---

## ☁️ Render Deployment Guide

The application is architected to deploy as a **single Render Web Service** connected to a **Render PostgreSQL** instance.

### Step 1: Create a PostgreSQL Database on Render
1. Go to your [Render Dashboard](https://dashboard.render.com/) and click **New +** → **PostgreSQL**.
2. Name the database (e.g. `society-db`) and select the Free tier.
3. Once created, copy the **Internal Database URL** (or External URL).

### Step 2: Create Web Service on Render
1. In Render Dashboard, click **New +** → **Web Service**.
2. Connect your GitHub repository (`main` branch).
3. Set the following build and start commands:
   - **Environment**: `Node`
   - **Build Command**:
     ```bash
     npm install && npx prisma generate && npx prisma migrate deploy && npm run build
     ```
   - **Start Command**:
     ```bash
     npm start
     ```

### Step 3: Configure Environment Variables on Render
Add the following in the **Environment** tab:
- `DATABASE_URL`: *(Your Render PostgreSQL connection string)*
- `AUTH_SECRET`: *(A random 32-character string)*
- `OVERDUE_DAYS`: `3`
- `ADMIN_EMAIL`: `admin@example.com`
- `ADMIN_PASSWORD`: `admin123`
- `RESEND_API_KEY`: *(Optional)*
- `EMAIL_FROM`: `onboarding@resend.dev`
- `CLOUDINARY_CLOUD_NAME`: *(Optional)*
- `CLOUDINARY_API_KEY`: *(Optional)*
- `CLOUDINARY_API_SECRET`: *(Optional)*

### Step 4: Seed Database & Open Application
1. Trigger deploy.
2. In the Render Shell tab, run `npm run seed` to seed the admin account.
3. Open your generated Render URL (e.g., `https://society-maintenance-tracker.onrender.com`).
