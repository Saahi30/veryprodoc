# VeryProdoc — Full-Stack Healthcare Platform

A production-ready full-stack web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Prisma**, **NextAuth.js**, and **Zustand**.

---

## 🧱 Tech Stack

| Layer       | Technology                               |
| ----------- | ---------------------------------------- |
| Framework   | Next.js 14 (App Router)                  |
| Language    | TypeScript                               |
| Styling     | Tailwind CSS + shadcn/ui                 |
| Database    | PostgreSQL + Prisma ORM                  |
| Auth        | NextAuth.js (Credentials + Google OAuth) |
| State       | Zustand (persisted)                      |
| Forms       | React Hook Form + Zod                    |
| Lint/Format | ESLint + Prettier + Husky                |

---

## 📁 Folder Structure

```
src/
├── app/
│   ├── (auth)/login/         # Login page
│   ├── (dashboard)/          # Dashboard layout (sidebar + topbar)
│   │   └── dashboard/        # Role-based dashboard home
│   ├── api/
│   │   ├── auth/             # NextAuth handler + register endpoint
│   │   └── users/            # Admin-only user list
│   ├── layout.tsx            # Root layout (Inter font, providers)
│   └── page.tsx              # Redirects → /dashboard
│
├── components/
│   ├── layout/
│   │   ├── sidebar.tsx       # Collapsible, role-filtered sidebar
│   │   └── topbar.tsx        # Search, notifications, user dropdown
│   ├── ui/                   # shadcn/ui components
│   └── providers.tsx         # SessionProvider + Toaster
│
├── features/
│   ├── auth/schemas.ts       # Zod schemas (login, register)
│   └── dashboard/role-dashboards.tsx  # Admin / Provider / Patient panels
│
├── lib/
│   ├── auth.ts               # NextAuth options (JWT, callbacks, providers)
│   ├── prisma.ts             # Prisma singleton client
│   └── api-response.ts       # Response helpers (success/error/forbidden…)
│
├── middleware.ts             # Auth + RBAC route protection
├── store/sidebar-store.ts    # Zustand sidebar state
└── types/
    ├── index.ts              # Re-exports from @prisma/client
    └── next-auth.d.ts        # Module augmentation (id, role on Session)
```

---

## 🚀 Getting Started

### 1. Clone & Install

```bash
git clone <repo-url>
cd veryprodoc
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your real values:

- **DATABASE_URL** — your PostgreSQL connection string
- **NEXTAUTH_SECRET** — run `openssl rand -base64 32`
- **GOOGLE_CLIENT_ID / SECRET** — from [Google Cloud Console](https://console.cloud.google.com/)

### 3. Set Up the Database

```bash
# Apply schema & generate Prisma client
npm run db:migrate

# (Optional) Open Prisma Studio to browse data
npm run db:studio
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

---

## 🔐 Role-Based Access Control

| Role       | Access                        |
| ---------- | ----------------------------- |
| `ADMIN`    | All routes + admin panel      |
| `PROVIDER` | Dashboard + provider routes   |
| `PATIENT`  | Dashboard only (patient view) |

Roles are stored in the `User` table and propagated via **JWT session callbacks**. The middleware at `src/middleware.ts` enforces rules on every request.

---

## 📜 Available Scripts

| Script               | Description                   |
| -------------------- | ----------------------------- |
| `npm run dev`        | Start development server      |
| `npm run build`      | Production build              |
| `npm run lint`       | Run ESLint                    |
| `npm run lint:fix`   | Auto-fix lint issues          |
| `npm run format`     | Format with Prettier          |
| `npm run db:migrate` | Apply Prisma migrations       |
| `npm run db:studio`  | Open Prisma Studio            |
| `npm run db:push`    | Push schema without migration |

---

## 🪝 Git Hooks

Pre-commit hooks via **Husky + lint-staged** auto-run:

- ESLint fix on TypeScript files
- Prettier on all staged files

---

## 🗺 Roadmap / Next Steps

- [ ] Seed script (`prisma/seed.ts`) with demo users
- [ ] tRPC API layer (optional, over REST routes)
- [ ] Admin user management page
- [ ] Provider patient management page
- [ ] Patient appointment booking flow
- [ ] Email verification (Resend / Nodemailer)
- [ ] Dark mode toggle
- [ ] Unit tests (Jest + React Testing Library)
- [ ] E2E tests (Playwright)
