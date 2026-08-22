# Demo Video
https://youtu.be/CVNLuro-rSs


# Live project demo
http://societymaintainance.demo.evanferrao.com/


# Society Maintenance Tracker

A simple, complete, full-stack **Society Maintenance Tracker** web application built with Next.js, TypeScript, Tailwind CSS, Prisma, and SQLite / PostgreSQL.

Designed specifically for residential societies, housing complexes, and apartment associations to manage maintenance requests, record transparent status audit histories, track overdue tasks, and broadcast community notices.

---

## Tech Stack

- **Framework**: Next.js 14+ (App Router with Route Handlers)
- **Language**: TypeScript
- **Styling**: Tailwind CSS & Lucide Icons
- **Database**: SQLite (Local Dev) / PostgreSQL (Production)
- **ORM**: Prisma ORM
- **Authentication**: Stateless HTTP-Only Cookie with JWT (`jose`) & Password Hashing (`bcryptjs`)
- **Email Notifications**: Maileroo (`maileroo-sdk` / `lib/email.ts`)
- **Photo Storage**: Direct In-Database Base64 Data URL Encoding (zero external cloud dependencies)

---

## Features

### Resident Role
- **Authentication**: Register with flat/contact info, login, and secure logout.
- **Raise Complaints**: Submit maintenance requests across predefined categories (*Plumbing, Electrical, Cleaning, Security, Water, Parking, Other*) with description and an optional photo attachment (JPG, PNG, WebP ≤ 5MB).
- **Track Requests**: View personal complaints with real-time status badges (*Open, In Progress, Resolved*) and priority flags.
- **Audit Timeline**: View detailed history for every status change, timestamps, admin notes, and assigned personnel.
- **Community Notices**: View society announcements with high-priority pinned notices displayed at the top.

### Admin / Management Role
- **Centralized Dashboard**: Live counters for Total, Open, In Progress, Resolved, and Overdue complaints with category and status distribution breakdowns.
- **Complaint Management**: View all resident complaints with multi-parameter filtering (by status, category, and date range).
- **Overdue Detection**: Dynamically calculates overdue complaints (`status != RESOLVED` older than `OVERDUE_DAYS`) and prioritizes them at the top of the list.
- **Status & Priority Updating**: Change status (*Open -> In Progress -> Resolved*), set priority (*Low, Medium, High*), and attach internal/technician notes.
- **Transactional History**: Every status transition automatically creates an immutable `ComplaintHistory` audit record via Prisma transactions.
- **Email Alerts**: Automatic email notifications sent to residents via Maileroo upon status changes and important notice broadcasts.
- **Notice Board Management**: Create notices with an "Important" toggle that highlights the notice and notifies all residents.

---

## Getting Started (Local Setup)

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

Set your preferred database in `.env`:
- **SQLite (Default / Local)**:
  ```env
  DATABASE_TYPE="sqlite"
  DATABASE_URL="file:./dev.db"
  ```
- **PostgreSQL (Supabase / Neon / Cloud Postgres)**:
  ```env
  DATABASE_TYPE="postgresql"
  DATABASE_URL="postgresql://[user]:[password]@[host]:5432/[db]?sslmode=require"
  ```

### 3. Initialize Database & Seed
Push the schema to your database (SQLite or PostgreSQL) and seed default accounts & sample data:
```bash
npm run db:push
npm run seed
```

### 4. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Demo & Seeded Accounts

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `Evan Ferrao` | `admin@example.com` | `admin123` |
| **Resident (Primary)** | `Aarav Sharma (Flat 101)` | `resident@example.com` | `resident123` |
| **Resident 2** | `Priya Patel (Flat 104)` | `priya.patel@example.com` | `resident123` |
| **Resident 3** | `Rohan Verma (Flat 202)` | `rohan.verma@example.com` | `resident123` |
| **... +12 others** | Indian names (Flats 101-903) | `[name]@example.com` | `resident123` |

*Note: You can use the quick autofill buttons on the login page to immediately sign in as Admin (`admin@example.com`) or Resident (`resident@example.com`).*

---

## Multi-Database Support (SQLite & PostgreSQL)

The application includes zero-configuration multi-database switching:
- **`DATABASE_TYPE`**: `"sqlite"` or `"postgresql"` (or `"postgres"`). Auto-inferred from `DATABASE_URL` if omitted.
- **`DATABASE_URL`**: Connection string (`file:./dev.db` for SQLite or `postgresql://...` for PostgreSQL / Supabase / Neon).
- Automatic provider synchronization (`scripts/sync-db.mjs`) automatically aligns `prisma/schema.prisma` before `dev`, `build`, `db:push`, or `seed`.

---

## Environment Variables

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DATABASE_TYPE` | Database engine type (`sqlite` or `postgresql`) | `sqlite` |
| `DATABASE_URL` | Database connection string | `file:./dev.db` or `postgresql://...` |
| `AUTH_SECRET` | 32+ character key used to sign JWT session cookies | `society_tracker_secret_jwt_key_...` |
| `OVERDUE_DAYS` | Threshold in days before uncompleted complaints flag as overdue | `3` |
| `ADMIN_EMAIL` | Email for default seeded admin | `admin@example.com` |
| `ADMIN_PASSWORD` | Password for default seeded admin | `admin123` |
| `MAILEROO_API_KEY` | Maileroo API key for live emails | `f8e0a3cf5d7893bf...` |
| `MAILEROO_FROM_EMAIL` | Maileroo verified sending address | `noreply@cbd323e7128a5e5e.maileroo.org` |
| `MAILEROO_FROM_NAME` | Sender display name | `Society Maintenance Tracker` |

---

## API Endpoints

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
- `POST /api/upload` - Converts uploaded complaint photo into in-database Base64 Data URL

---

## Database Schema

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

## Deployment Guide (Render / Vercel / Railway)

The application is architected to deploy seamlessly without any external storage setup.

### Step 1: Push Repository to GitHub
Push this codebase to your GitHub repository.

### Step 2: Create Web Service
1. Create a Web Service on Render / Railway / Vercel.
2. Set build and start commands:
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Start Command**: `npm start`

### Step 3: Configure Environment Variables
Add the following in the environment settings:
- `DATABASE_URL`: `file:./dev.db` (or PostgreSQL connection string)
- `AUTH_SECRET`: A random 32-character string
- `OVERDUE_DAYS`: `3`
- `ADMIN_EMAIL`: `admin@example.com`
- `ADMIN_PASSWORD`: `admin123`
- `MAILEROO_API_KEY`: `f8e0a3cf5d7893bf...`
- `MAILEROO_FROM_EMAIL`: `noreply@cbd323e7128a5e5e.maileroo.org`
