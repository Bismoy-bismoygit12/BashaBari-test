# Bashabari — Residential Rent Management Platform (Bangladesh)

Full-stack TypeScript monorepo implementing a residential rent management platform for Bangladesh (`BDT` integer minor-unit `paisa` accounting, `Asia/Dhaka` billing cycles, permanent unit `HomeID`s, bKash/Nagad/Rocket/Card/Bank adapters, Promise-to-Pay installment plans, SMS/WhatsApp/Email reminders, bilingual `EN`/`BN` public CMS, Homeowner/Tenant/Admin web portals, durable MySQL worker, and an isolated Expo React Native mobile app).

## Architecture

- **`apps/web`** — Next.js App Router web application (public bilingual CMS, `/login`, `/invite/[token]`, `/reminder/[token]`, `/homeowner/*`, `/tenant/*`, `/admin/*`).
- **`apps/api`** — Express.js `/api/v1` REST API + standalone durable MySQL worker (`apps/api/src/worker.ts`).
- **`packages/shared`** — Shared Zod schemas, `BDT` minor-unit formatters, Bangladesh phone normalization/masking, `Asia/Dhaka` date helpers, and typed API client.
- **`apps/mobile`** — Isolated Expo React Native mobile workspace (`expo-secure-store` Bearer auth, `expo-web-browser` payment checkout return re-polling, Homeowner & Tenant experiences).
- **`prisma/`** — MySQL Prisma schema (`prisma/schema.prisma`), initial MySQL DDL migration (`prisma/migrations/20261128000000_init/migration.sql`), realistic dev seed (`prisma/seed.ts`), and 1,000/10,000-tenancy benchmark seed (`prisma/perf-seed.ts`).
- **`server.ts`** — Unified port `3000` Node entrypoint routing `/api/v1/*` to Express and all web pages to Next.js.

---

## Local Setup & MySQL Execution

### 1. Start MySQL 8.4 & Configure `.env`

```bash
docker compose up -d
cp .env.example .env
```

Default `.env` uses `DATABASE_URL="mysql://bashabari:bashabari_dev@127.0.0.1:3306/bashabari"`.

### 2. Apply Migrations & Seed Development Data

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

### 3. Start Web, API, and Background Worker

Single unified process (web + API on port `3000`):

```bash
npm run dev
```

Or run the API server (`4000`), web (`3000`), and durable worker separately:

```bash
npx tsx apps/api/src/server.ts
npm run worker
```

### 4. Run Tests & Scale Benchmark

```bash
# Unit + API tests (plus AT-01..AT-06 live MySQL acceptance tests when MySQL is running)
npm test

# Synthetic scale seed (1,000 tenancies x 12 periods default; set PERF_TENANCY_COUNT=10000 for 120k invoices)
npm run db:perf-seed
npm run perf:benchmark
```

### 5. Launch Isolated Expo Mobile App (`apps/mobile`)

```bash
cd apps/mobile
cp .env.example .env
# Android emulator uses http://10.0.2.2:4000; iOS simulator uses http://127.0.0.1:4000
npm install
npx expo start --android
# or: npx expo start --ios
```

You can also tap **Configure API Server URL** directly on the mobile sign-in screen to point a physical phone at your machine's LAN IP.

---

## Admin Access & Seeded Test Accounts

> Note: Public `/login` displays **only** `Log in as Homeowner` and `Log in as Tenant`. Administrator sign-in lives strictly at `/admin/login`.

- **Admin (`/admin/login`)**: `admin@bashabari.bd` / `AdminPass!2026`
- **Homeowner**: `tariq.homeowner@bashabari.bd` (`01711000101`) / `Owner@1234`
- **Tenant — Part-paid BDT 15k invoice + approved Promise-to-Pay**: `nusrat.tenant@bashabari.bd` (`01711000201`) / `Tenant@1234`
- **Tenant — Paid + Active bKash Auto-Pay**: `samira.tenant@bashabari.bd` (`01711000202`) / `Tenant@1234`
- **Tenant — Overdue + EXHAUSTED Auto-Pay**: `rafiq.tenant@bashabari.bd` (`01711000203`) / `Tenant@1234`
- **Previous Tenant (Turnover isolation on `BD-DHK-GUL-101`)**: `kamrul.prev@bashabari.bd` / `Tenant@1234`
- **Pending Invite Onboarding**: `/invite/demo-invite-dhn301` (Phone `01711000299`, OTP `123456`)
- **Actionable Reminder Link**: `/reminder/demo-reminder-rafiq` (Phone `01711000203`)

---

## Pending External Integrations & Policy Decisions

- **Payment Gateways (`PAYMENT_PROVIDER_MODE`)**: Defaults to `simulator` with explicit simulator/sandbox labeling. Switching to `live` requires verified merchant credentials (`BKASH_*`, `NAGAD_*`, `SSLCZ_*`, `WEBHOOK_SIGNING_SECRET`) and live gateway webhooks; live mode fails explicitly when credentials are absent.
- **Messaging Gateways (`MESSAGING_PROVIDER_MODE`)**: Defaults to `simulator`. Live mode requires verified `SMTP_*`, `SMS_PROVIDER_*`, or `WHATSAPP_*` credentials.
- **Policy Defaults**: Configurable in `apps/api/src/lib/policy.ts` (`LATE_FEE` disabled by default; account suspension pauses active Auto-Pay mandates while preserving full ledger history).
