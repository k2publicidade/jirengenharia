# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**SaaS B2B** for HVAC (Heating, Ventilation, and Air Conditioning) companies. A complete operational management system for air conditioning and air renewal services, built with **Next.js 13 + TypeScript + Supabase + Vercel**.

**Current Status**: MVP Foundation Phase - Authentication and core UI implemented, CRUD modules pending.

---

## Tech Stack

- **Framework**: Next.js 13 (App Router)
- **Language**: TypeScript (strict mode enabled)
- **Styling**: Tailwind CSS 3.3.6
- **Database**: Supabase (PostgreSQL) with Row-Level Security (RLS)
- **Auth**: Supabase Auth (email/password)
- **Validation**: Zod + React Hook Form
- **Deploy**: Vercel (with Cron Job support)
- **Package Manager**: npm

**Key Libraries**:
- `@supabase/supabase-js` (v2.44.0) - Database client
- `@supabase/ssr` (v0.8.0) - Server-side auth handling
- `react-hook-form` (v7.51.0) - Form state management
- `zod` (v3.22.4) - Schema validation

---

## Development Commands

```bash
# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Run production server
npm start

# Type checking (no emit)
npm run type-check

# Linting with ESLint
npm run lint

# Install dependencies
npm install
```

---

## Architecture & Key Patterns

### 1. **Folder Structure**

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                  # Auth routes group (public)
│   │   ├── login/page.tsx       # Login form
│   │   ├── register/page.tsx    # Registration form
│   │   └── layout.tsx           # Shared auth layout
│   ├── (dashboard)/             # Protected routes group
│   │   ├── page.tsx             # Dashboard home
│   │   ├── layout.tsx           # Sidebar + header
│   │   └── [module]/            # Feature modules (TBD)
│   ├── api/                     # API routes (TBD: cron jobs)
│   ├── page.tsx                 # Landing page
│   ├── layout.tsx               # Root layout
│   └── globals.css              # Tailwind directives
├── components/
│   ├── ui/                      # Reusable UI components
│   │   ├── Button.tsx           # Styled button with variants
│   │   └── ...
│   └── forms/                   # Form-specific components
│       └── FormField.tsx        # Input wrapper with validation
├── hooks/
│   └── useAuth.ts              # Auth logic (sign in/up/out)
├── lib/
│   ├── supabase/
│   │   ├── client.ts           # Browser client
│   │   └── server.ts           # Server-side helpers
│   ├── constants.ts            # Enums and role permissions
│   └── validations/
│       └── auth.ts             # Zod schemas for auth forms
├── types/
│   └── database.types.ts       # Supabase table types
└── middleware.ts               # Route protection logic
```

### 2. **Multi-Tenant Architecture**

- **Every table** has `organization_id` as a foreign key (except `organizations` and auth tables)
- **RLS Policies** ensure users only see data from their organization
- **Authentication** creates an organization on first signup and automatically assigns `owner` role
- **Current org** is passed via cookies managed by Supabase SSR

### 3. **Authentication Flow**

**Client Side** (`src/hooks/useAuth.ts`):
- `useAuth()` hook manages user state and auth operations
- `signIn(email, password)` - Login user
- `signUp(email, password, fullName, orgName)` - Register new organization + owner user
- `signOut()` - Logout and redirect to `/login`
- Watches `onAuthStateChange` events for real-time updates

**Server Side** (`src/middleware.ts`):
- Protects `/dashboard/*` routes by validating Supabase session
- Redirects unauthenticated users to `/login`
- Public routes: `/`, `/login`, `/register`

**Database Layer**:
- `users` table has `organization_id`, `role`, and references `auth.users(id)`
- On signup, creates: organization → user record in DB with `owner` role
- RLS policies check `organization_id` match

### 4. **Form Validation Pattern**

Uses **Zod + React Hook Form**:

```typescript
// Define schema in src/lib/validations/
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// Use in component
const { handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(loginSchema),
});
```

### 5. **Component Patterns**

- **UI Components** (`src/components/ui/`): Reusable, styled, no business logic
  - Accept `variant`, `size`, `isLoading`, `fullWidth` props
  - Use Tailwind for styling + `class-variance-authority` for variants
- **Form Components** (`src/components/forms/`): Input wrappers with error display
- **Page Components**: Client components (`'use client'`) with form logic

### 6. **Supabase Client Initialization**

**Browser** (`src/lib/supabase/client.ts`):
```typescript
import { createBrowserClient } from '@supabase/ssr';
// Creates singleton instance
```

**Server** (`src/lib/supabase/server.ts`):
```typescript
import { createServerClient, serializeCookieHeader } from '@supabase/ssr';
// Handles cookies from `next/headers`
```

**Never** expose `SUPABASE_SERVICE_ROLE_KEY` in client code. It's for server-only operations.

---

## Database Schema Overview

### Core Tables

**Multi-tenant foundation**:
- `organizations` - Company accounts (one per user on signup)
- `users` - App users, linked to `auth.users`, has `organization_id` + `role`

**Operational entities** (all have `organization_id`):
- `services` - Service catalog (installation, preventive, corrective)
- `professionals` - Technicians/contractors
- `materials` - Inventory catalog
- `clients` - Customer companies/condos
- `client_locations` - Site locations for clients
- `assets` - Equipment/units at customer locations

**Work Orders** (core domain):
- `work_orders` - Service requests, linked to client/location/service/asset
- `work_order_assignments` - Technician allocations
- `work_order_materials` - Materials consumed per work order
- `work_order_photos` - Evidence photos (stored in Supabase Storage)
- `work_order_checklists` - Task lists per work order

**Business processes**:
- `maintenance_plans` - Scheduled preventive maintenance (generates OS weekly via cron)
- `suppliers` - Vendor management
- `purchase_orders` - Procurement requests
- `purchase_order_items` - Items in POs

**Auditing**:
- `audit_logs` - Tracks critical actions (created_at indexed, organization_id indexed)
- `stock_movements` - Tracks material movements (purchase, consumption, adjustment)

### Key Constraints

- `materials.current_stock >= 0` (CHECK constraint prevents negative stock)
- `work_orders.wo_number` unique per organization (formatted: OS-YYYY-NNN)
- `purchase_orders.po_number` unique per organization
- All org-scoped tables have indexes on `organization_id`

### RLS Policy Pattern

All protected tables follow this pattern:

```sql
-- SELECT: Users see data from their org
CREATE POLICY "view_own_org" ON table_name FOR SELECT
  USING (organization_id = (SELECT organization_id FROM users WHERE id = auth.uid()));

-- INSERT/UPDATE: Admins/supervisors only
CREATE POLICY "admin_only" ON table_name FOR INSERT
  WITH CHECK (
    organization_id = (SELECT organization_id FROM users WHERE id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('owner', 'admin')
    )
  );
```

---

## Common Development Tasks

### Adding a New CRUD Module

**Step 1: Create page structure**
```
src/app/(dashboard)/my-module/
├── page.tsx           # List view
├── new/
│   └── page.tsx       # Create form
└── [id]/
    └── page.tsx       # Detail/edit view
```

**Step 2: Create validation schema**
```typescript
// src/lib/validations/my-module.ts
import { z } from 'zod';
export const createMyModuleSchema = z.object({
  // Define fields
});
```

**Step 3: Create component with useAuth hook**
- Use `useAuth()` to get current user and check organization
- Query Supabase client with `.from('table_name').select()`
- Always filter by `organization_id` in WHERE clause
- Handle errors with try/catch

**Step 4: Add RLS policy to migration**
- Ensure table has `organization_id`
- Create SELECT policy for users
- Create INSERT/UPDATE policy with role check

### Modifying Database Schema

1. Edit `supabase/migrations/001_initial_schema.sql` (or create `002_*.sql` for new migrations)
2. Test locally: Connect Supabase CLI to dev project, run `supabase db push`
3. Verify RLS policies work with test queries
4. Generate updated types: `supabase gen types typescript > src/types/database.types.ts` (if using CLI)

### Working with Authentication

**Get current user**:
```typescript
const { user } = useAuth();  // Browser
// OR
const user = await getCurrentUser();  // Server-side in middleware/API routes
```

**Check user role** (after fetching user record from DB):
```typescript
import { ROLE_PERMISSIONS } from '@/lib/constants';
const canEdit = ROLE_PERMISSIONS[userRole].includes('edit_work_order');
```

### Implementing Form Validation

1. Define schema with Zod in `src/lib/validations/`
2. Use React Hook Form + `zodResolver`
3. Display errors from `formState.errors` using `FormField` component
4. Server-side validation happens in API routes (if created)

---

## Environment Variables

**Required** (in `.env.local`):
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public API key (safe for client)
- `SUPABASE_SERVICE_ROLE_KEY` - Service role (server-side only!)
- `NEXT_PUBLIC_APP_URL` - App URL (e.g., `http://localhost:3000`)
- `CRON_SECRET` - Secret for Vercel Cron endpoint

**Template**: Copy from `.env.example`

**Do not commit** `.env.local` or `.env.*.local`

---

## Deployment to Vercel

1. **Connect GitHub repo** to Vercel
2. **Set environment variables** in Vercel project settings
3. **Deploy** - automatic on push to `main`
4. **Cron job** configured in `vercel.json` runs Mondays 00:00 UTC

**Important**:
- `SUPABASE_SERVICE_ROLE_KEY` is needed in Vercel env for server-side operations
- Keep cron endpoint (`/api/cron/generate-preventive`) protected with `CRON_SECRET`

---

## Testing Checklist Before Commit

```bash
npm run type-check    # Catch TypeScript errors
npm run lint          # ESLint check
npm run build         # Production build (catches next.js issues)
```

**If build fails**:
```bash
rm -rf .next          # Clear cache
npm run build         # Try again
```

---

## Patterns to Follow / Avoid

### ✅ DO:

- Use `'use client'` at the top of components with hooks or event handlers
- Always filter queries by `organization_id` (RLS won't execute in all contexts)
- Use Zod for runtime validation (catch bugs early)
- Keep forms in client components for interactive feedback
- Use `Next Link` for internal navigation (instead of `<a>` tags)
- Leverage Supabase's RLS rather than app-level checks
- Store role-based logic in `src/lib/constants.ts`
- Use TypeScript `as const` for enums that map to DB values

### ❌ DON'T:

- Expose `SUPABASE_SERVICE_ROLE_KEY` in client-side code
- Skip organization_id filters in queries
- Hardcode styles (use Tailwind classes)
- Create API routes that bypass RLS (write policies instead)
- Use `any` type (keep strict TypeScript)
- Commit `.env.local` with real credentials

---

## Key Files Quick Reference

| File | Purpose |
|------|---------|
| `src/hooks/useAuth.ts` | Authentication state & operations (sign in/up/out) |
| `src/middleware.ts` | Route protection for `/dashboard/*` |
| `src/lib/constants.ts` | Enums: USER_ROLES, WORK_ORDER_STATUS, ROLE_PERMISSIONS |
| `src/lib/supabase/client.ts` | Browser Supabase client |
| `src/lib/supabase/server.ts` | Server-side Supabase + session helpers |
| `src/types/database.types.ts` | Typed Supabase tables |
| `src/lib/validations/auth.ts` | Zod schemas for login/register |
| `supabase/migrations/001_initial_schema.sql` | Full DB schema + RLS policies |
| `.env.example` | Template for environment variables |
| `vercel.json` | Cron job configuration |

---

## MVP Roadmap (Features)

✅ Completed:
- Next.js + Supabase foundation
- Multi-tenant auth (login/register)
- Dashboard layout (sidebar + header)
- Route protection middleware
- Button & FormField UI components

⏳ In Progress / Pending:
- CRUD modules (Services, Professionals, Materials, Clients, Assets)
- Work Orders management
- Stock control
- Maintenance plans + auto-generation
- Procurement (suppliers/POs)
- Reports
- Audit logging
- Email notifications

---

## Debugging Tips

**Build Error: "SUPABASE_URL not found"**
- Check `.env.local` exists and is populated
- Restart dev server: `npm run dev`

**Auth not working**
- Verify Supabase project has Auth enabled
- Check RLS policies in SQL Editor
- Ensure `users` table row exists for logged-in user
- Check browser console for Supabase errors

**Type errors on Supabase queries**
- Regenerate types from DB: Use Supabase CLI or manually update `database.types.ts`
- Match database column names exactly (case-sensitive)

**CSS not applied**
- Ensure `src/app/globals.css` imports Tailwind directives
- Build must complete successfully (`npm run build`)

---

## Notes for Future Development

- **API Routes**: When implementing server actions, place in `src/app/api/` and use `SUPABASE_SERVICE_ROLE_KEY` for admin operations
- **Cron Jobs**: Endpoint at `/api/cron/generate-preventive` (Vercel Cron) should validate `CRON_SECRET` header
- **Email Notifications**: Currently commented out in code; add provider (Resend, SendGrid, etc.) when ready
- **Photos**: Supabase Storage bucket `work-order-photos` configured for RLS; max 5MB per file, 10 per work order
- **Testing**: Add Playwright/Vitest when critical paths need E2E/unit tests
