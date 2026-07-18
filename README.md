# CampusBridge

A responsive College Alumni and Placement Portal for students, alumni, and Placement Officers.

## Stack

- React 19, Vite, Tailwind CSS
- Node.js, Express, JWT authentication
- Supabase (hosted database via `@supabase/supabase-js`)

## Project structure

```text
frontend/                 React application and role-based routes
backend/
  src/config/             Supabase client
  src/middleware/         JWT, role, and validation middleware
  src/routes/             REST API modules
  src/seed.js             Seeds the Placement Officer account
```

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy the **Project URL** (`https://<ref>.supabase.co`) and the **service_role** key (starts with `eyJ`).
3. Create tables: open **SQL Editor**, paste the contents of [`backend/supabase/schema.sql`](backend/supabase/schema.sql), and click **Run**.
4. Confirm in **Table Editor** that `users` (and the other tables) appear under `public`.

The service role key bypasses Row Level Security, so the Express backend can use these tables without extra policies.

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and fill in your Supabase values, JWT secret, and admin password.

2. Seed the Placement Officer and start the API:

   ```bash
   cd backend
   npm install
   npm run db:setup
   npm run dev
   ```

3. In another terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Open `http://localhost:5173`. The default seeded admin email is `placement@campus.edu`; its password comes from `ADMIN_PASSWORD`.

## Access rules

- Students are active immediately after signup.
- Alumni can sign in only after Placement Officer approval.
- Alumni job posts remain private until approved.
- Only students can apply to jobs and request alumni connections.
- Messaging is available only within an accepted connection.
- Admin-only endpoints cover approvals, dashboard metrics, moderation, and announcements.

The displayed placement activity rate is the percentage of students who have recorded at least one job application.
