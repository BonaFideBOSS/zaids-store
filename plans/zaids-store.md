# Plan: Zaid's Store — Full-Stack E-Commerce Platform

> Generated: 2026-04-01
> Branch: `feat/zaids-store`
> Mode: EXPANSION

## Overview

A production-ready e-commerce platform for the Indian market where admins manage products, categories, and brands while customers browse, search, add to cart, and purchase via Razorpay. Built with Next.js 16, TypeScript, Prisma, Better Auth, Shadcn UI, Tailwind CSS, and Dockerized PostgreSQL. Product images are hosted on Gyazo with automatic background removal. All customer-facing content is customizable from the admin dashboard.

## Scope Challenge

This is a **greenfield project** with zero existing code. The platform spans 3 delivery phases: Phase 1 (infrastructure + auth + admin product management + catalog browsing), Phase 2 (cart + checkout + Razorpay payment + customer order management), Phase 3 (admin order/customer management + polish + tests). At ~54 tasks, EXPANSION mode was selected for production-ready quality with comprehensive test coverage and edge case handling. All phases are planned upfront to avoid architectural surprises.

Key technology decisions confirmed with user:
- **Auth**: Better Auth v1.5+ (email/password + Google OAuth, admin plugin for RBAC)
- **ORM**: Prisma with PostgreSQL
- **Payment**: Razorpay (Indian market)
- **Image hosting**: Gyazo API (bearer token auth, upload endpoint)
- **Background removal**: @imgly/background-removal-node (free, no API key, runs server-side)
- **Framework**: Next.js 16.x (latest stable is 16.2)

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     Docker Compose (TASK-001)                     │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              Next.js 16 App Router (TASK-002)               │  │
│  │                                                              │  │
│  │  ┌─────────────┐  ┌───────────────┐  ┌──────────────────┐  │  │
│  │  │  (auth)      │  │   (store)      │  │     admin/       │  │  │
│  │  │  TASK-008    │  │   TASK-024     │  │     TASK-010     │  │  │
│  │  │  sign-in     │  │   home  026    │  │     dashboard 011│  │  │
│  │  │  sign-up     │  │   PLP   028    │  │     products  022│  │  │
│  │  └─────────────┘  │   PDP   030    │  │     categories013│  │  │
│  │                    │   cart  033    │  │     brands    015│  │  │
│  │                    │   checkout 034 │  │     orders    043│  │  │
│  │                    │   orders  040  │  │     customers 045│  │  │
│  │                    └───────────────┘  │     settings  047│  │  │
│  │                                       └──────────────────┘  │  │
│  │  ┌──────────────────────────────────────────────────────┐   │  │
│  │  │                  API Routes                           │   │  │
│  │  │  /api/auth/*  (TASK-006)  │  /api/products (TASK-020)│   │  │
│  │  │  /api/categories (012)    │  /api/brands (014)       │   │  │
│  │  │  /api/cart (031)          │  /api/orders (038)       │   │  │
│  │  │  /api/payments (035)      │  /api/webhooks (037)     │   │  │
│  │  │  /api/upload (017)        │  /api/settings (047)     │   │  │
│  │  └──────────────────────────────────────────────────────┘   │  │
│  │  ┌──────────────────────────────────────────────────────┐   │  │
│  │  │                Services Layer                         │   │  │
│  │  │  auth.ts (006)  │  prisma.ts (004)  │  env.ts (003)  │   │  │
│  │  │  gyazo.ts (016) │  bg-removal (016) │  razorpay (035)│   │  │
│  │  │  order-service (038)  │  cart-store (031)             │   │  │
│  │  └──────────────────────────────────────────────────────┘   │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────┐                                                  │
│  │ PostgreSQL  │ (TASK-001)                                      │
│  │ Docker      │                                                  │
│  └────────────┘                                                  │
└──────────────────────────────────────────────────────────────────┘
        │                    │                    │
   ┌────┴────┐         ┌────┴────┐         ┌────┴────┐
   │  Gyazo  │         │Razorpay │         │ Google  │
   │  API    │         │  API    │         │  OAuth  │
   │TASK-016 │         │TASK-035 │         │TASK-006 │
   └─────────┘         └─────────┘         └─────────┘
```

## Existing Code Leverage

| Sub-problem | Existing Code | Action |
|------------|---------------|--------|
| Project structure | (none) | Build new — greenfield |
| Authentication | (none) | Build new with Better Auth |
| Database schema | (none) | Build new with Prisma |
| UI components | (none) | Build new with Shadcn UI |
| Image upload | (none) | Build new with Gyazo API |
| Background removal | (none) | Build new with @imgly/background-removal-node |
| Payment processing | (none) | Build new with Razorpay SDK |
| Docker infrastructure | (none) | Build new |

## Tasks

---

### TASK-001: Docker infrastructure setup

Create Docker configuration for the application and PostgreSQL database. The `docker-compose.yml` should define two services: the Next.js app (building from Dockerfile) and a PostgreSQL 16 container with persistent volume. The Dockerfile should use multi-stage build (deps → build → production) with Node.js 22 Alpine base. Include health checks for PostgreSQL.

**Type:** infra
**Effort:** M

**Acceptance Criteria:**
- [ ] `docker compose up` starts both Next.js app and PostgreSQL containers successfully
- [ ] PostgreSQL data persists across container restarts via named volume
- [ ] Build fails gracefully with clear error if .env file is missing required database variables

**Agent:** devops-docker-senior-engineer

**Files to create:** `Dockerfile`, `docker-compose.yml`, `.dockerignore`

**Priority:** P0

---

### TASK-002: Initialize Next.js 16 project with TypeScript and Tailwind

Scaffold a new Next.js 16.x project using `create-next-app@latest` with TypeScript strict mode, Tailwind CSS, ESLint, and App Router. Configure `next.config.ts` with image domains for Gyazo (`i.gyazo.com`). Set up path aliases (`@/` → `src/`). Install core dependencies: `prisma`, `@prisma/client`, `better-auth`, `razorpay`, `@imgly/background-removal-node`, `react-markdown`, `zod`.

**Type:** infra
**Effort:** M

**Acceptance Criteria:**
- [ ] `npm run dev` starts the development server on port 3000 without errors
- [ ] TypeScript strict mode is enabled in tsconfig.json
- [ ] Attempting to import from a non-existent path alias produces a clear TS error (not a silent failure)

**Agent:** nextjs-senior-engineer

**Files to create:** `package.json`, `next.config.ts`, `tsconfig.json` (+ Tailwind/PostCSS configs from scaffold)

**Priority:** P0

---

### TASK-003: Environment configuration and validation

Create `.env.example` with all required environment variables (DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GYAZO_ACCESS_TOKEN, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID, NEXT_PUBLIC_APP_URL). Create a Zod-based validation module at `src/lib/env.ts` that validates and exports typed env vars at build time. Update `.gitignore` to exclude `.env`, `.env.local`, `node_modules`, `.next`, `postgres-data`.

**Type:** infra
**Effort:** S

**Acceptance Criteria:**
- [ ] `.env.example` documents every required variable with placeholder values and comments
- [ ] Importing `env` from `src/lib/env.ts` returns fully typed environment variables
- [ ] Application fails fast with descriptive error listing missing vars when a required env var is absent

**Agent:** nextjs-senior-engineer

**Files to create:** `.env.example`, `src/lib/env.ts`, `.gitignore` (update)

**Depends on:** TASK-002
**Priority:** P0

---

### TASK-004: Prisma schema and database client

Define the complete Prisma schema with all models: Better Auth core tables (user, session, account, verification) plus e-commerce models (Category, Brand, Product, ProductImage, Cart, CartItem, Order, OrderItem, SiteSettings). Use `postgresql` provider. Add indexes on frequently queried fields (slug, email, status). The Product model should include: name, slug, description (text/markdown), price (Decimal), compareAtPrice, sku, stock (Int), isFeatured (Boolean), isActive (Boolean), categoryId, brandId. SiteSettings uses a key-value pattern (key: String @unique, value: String, type: String). Create the Prisma client singleton at `src/lib/prisma.ts` using the global pattern to avoid connection exhaustion in development. Use `prisma db push` for initial development (greenfield — no migration rollback needed yet). Note: since the database is Dockerized, the volume can be wiped and recreated if schema iteration is needed during development.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] `npx prisma generate` succeeds and produces typed client with all models
- [ ] `npx prisma db push` creates all tables in PostgreSQL without errors
- [ ] Prisma client singleton prevents multiple instances in development (uses `globalThis` caching)

**Agent:** nextjs-senior-engineer

**Files to create:** `prisma/schema.prisma`, `src/lib/prisma.ts`

**Depends on:** TASK-001, TASK-002
**Priority:** P0

---

### TASK-005: Install and configure Shadcn UI components

Initialize Shadcn UI with `npx shadcn@latest init`. Install essential components: Button, Input, Label, Card, Dialog, Sheet, Table, DropdownMenu, Select, Badge, Tabs, Form, Textarea, Separator, Avatar, Skeleton, Tooltip, Sonner (toast). Configure `components.json` for the `src/components/ui` path with New York style and zinc color scheme.

**Type:** infra
**Effort:** S

**Acceptance Criteria:**
- [ ] All listed Shadcn components are installed in `src/components/ui/`
- [ ] `components.json` specifies correct aliases and paths
- [ ] Components render correctly with Tailwind styles (no missing CSS)

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-002
**Priority:** P0

---

### TASK-006: Better Auth server configuration

Configure Better Auth server at `src/lib/auth.ts` with: Prisma adapter (PostgreSQL), email/password authentication, Google OAuth social provider, and the admin plugin for role-based access. Set `adminUserIds` from env for initial admin bootstrapping. Configure `trustedOrigins` from `NEXT_PUBLIC_APP_URL`. Create the API catch-all route at `src/app/api/auth/[...all]/route.ts` using `toNextJsHandler`. Enable the `nextCookies()` plugin for Server Component session access.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] POST to `/api/auth/sign-up/email` creates a new user in the database
- [ ] POST to `/api/auth/sign-in/email` returns a valid session cookie for existing users
- [ ] Returns 401 with clear error message when signing in with incorrect credentials

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-003, TASK-004
**Priority:** P0

---

### TASK-007: Better Auth client and React hooks

Create the auth client at `src/lib/auth-client.ts` using `createAuthClient()` with the admin plugin. Create a custom hook at `src/hooks/use-session.ts` that wraps `authClient.useSession()` and provides typed user/session data with loading state. Export convenience methods: `signIn`, `signUp`, `signOut`, `signInWithGoogle`.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] `useSession()` hook returns `{ user, session, isLoading }` with correct TypeScript types
- [ ] `signOut()` clears the session and redirects to the sign-in page
- [ ] Hook returns `{ user: null, session: null, isLoading: false }` when no session exists

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-006
**Priority:** P0

---

### TASK-008: Authentication pages — Sign In and Sign Up

Build sign-in and sign-up pages under the `(auth)` route group with a centered card layout. Each page includes email/password form fields with Zod validation, a "Sign in with Google" button, and a link to switch between sign-in/sign-up. The shared `(auth)/layout.tsx` provides the centered layout with the store logo. Use Shadcn Form, Input, Button, and Card components. Show inline validation errors and toast on server errors.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] User can sign up with email/password and is redirected to the store home page
- [ ] Google sign-in button initiates the OAuth flow (redirects to Google consent screen)
- [ ] Form shows inline validation error for invalid email format and password shorter than 8 characters

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-005, TASK-007
**Priority:** P1

---

### TASK-009: Route protection middleware

Create Next.js middleware at `src/middleware.ts` that protects `/admin/*` routes (requires authenticated user with admin role) and `/checkout`, `/orders` routes (requires any authenticated user). Use Better Auth's `getSessionCookie()` for optimistic cookie checks and redirect unauthenticated users to `/sign-in?callbackUrl=<original-url>`. Admin role verification should use a server-side session check via `auth.api.getSession()`.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Unauthenticated user visiting `/admin` is redirected to `/sign-in?callbackUrl=%2Fadmin`
- [ ] Authenticated non-admin user visiting `/admin` sees a 403 forbidden page
- [ ] After sign-in, user is redirected back to the original callbackUrl

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-006
**Priority:** P1

---

### TASK-010: Admin layout shell with sidebar navigation

Create the admin layout at `src/app/admin/layout.tsx` with a collapsible sidebar (`src/components/admin/sidebar.tsx`) containing navigation links: Dashboard, Products, Categories, Brands, Orders, Customers, Settings. Include a top header bar (`src/components/admin/admin-header.tsx`) with the admin user's avatar, name, and sign-out button. Sidebar should be responsive — collapsed to hamburger menu on mobile.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin layout renders sidebar with all navigation links and active state highlighting
- [ ] Clicking the hamburger icon on mobile toggles the sidebar overlay
- [ ] Sidebar collapses gracefully on viewport < 768px without breaking layout

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-005, TASK-009
**Priority:** P1

---

### TASK-011: Admin dashboard overview page

Create the admin dashboard at `src/app/admin/page.tsx` with a stats overview component (`src/components/admin/dashboard-stats.tsx`) showing: total products, total orders, total revenue, total customers. Fetch stats using Prisma aggregations in a Server Component. Display as a grid of Shadcn Cards with icons and trend indicators.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Dashboard displays 4 stat cards with correct data from the database
- [ ] Stats show "0" gracefully when database is empty (no errors)
- [ ] Page loads within 1 second with server-side rendering

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010
**Priority:** P1

---

### TASK-012: Category CRUD API routes

Create API routes for category management at `src/app/api/categories/route.ts` (GET list + POST create) and `src/app/api/categories/[id]/route.ts` (GET single + PUT update + DELETE). GET is public (no auth required). POST/PUT/DELETE require admin auth (verify session + admin role). Auto-generate slugs from names using a utility. Include pagination on GET list (page, limit query params).

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] GET `/api/categories` returns paginated list with total count in response
- [ ] POST `/api/categories` with admin auth creates a category with auto-generated slug
- [ ] POST `/api/categories` without auth returns 401; non-admin auth returns 403

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-004, TASK-006
**Priority:** P1

---

### TASK-013: Category management admin UI

Create the category management page at `src/app/admin/categories/page.tsx` with a data table listing categories (name, slug, product count, status, actions). Include a dialog form (`src/components/admin/category-form.tsx`) for creating/editing categories with fields: name, description, image URL, display order, active toggle. Use Shadcn Dialog, Form, and Table components. Support inline delete with confirmation.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can create a new category via the dialog form and see it appear in the table
- [ ] Admin can edit an existing category and changes persist after page refresh
- [ ] Deleting a category with associated products shows a warning confirmation dialog

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-012
**Priority:** P1

---

### TASK-014: Brand CRUD API routes

Create API routes for brand management at `src/app/api/brands/route.ts` (GET list + POST create) and `src/app/api/brands/[id]/route.ts` (GET single + PUT update + DELETE). Same auth pattern as categories. Auto-generate slugs. Include pagination.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] GET `/api/brands` returns paginated list sorted by name
- [ ] PUT `/api/brands/:id` updates brand fields and regenerates slug if name changed
- [ ] DELETE `/api/brands/:id` returns 400 if brand has associated products

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-004, TASK-006
**Priority:** P1

---

### TASK-015: Brand management admin UI

Create the brand management page at `src/app/admin/brands/page.tsx` with a data table and dialog form (`src/components/admin/brand-form.tsx`) for creating/editing brands. Fields: name, description, logo URL, active toggle. Same UI patterns as category management.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can create, edit, and delete brands from the management page
- [ ] Brand logo displays as a thumbnail in the data table
- [ ] Form validation prevents saving a brand with an empty name

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-014
**Priority:** P1

---

### TASK-016: Image services — Gyazo upload and background removal

Create two service modules: `src/lib/gyazo.ts` for uploading images to Gyazo (POST to `https://upload.gyazo.com/api/upload` with bearer token auth, returns `{ url, image_id, permalink_url }`), and `src/lib/background-removal.ts` using `@imgly/background-removal-node` to process images server-side (accepts Buffer, returns PNG Buffer with transparent background). Both modules should export typed async functions with proper error handling.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] `uploadToGyazo(buffer, filename)` uploads image and returns the Gyazo URL
- [ ] `removeBackground(buffer)` returns a PNG buffer with transparent background
- [ ] Gyazo upload returns descriptive error when access token is invalid or missing

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-003
**Priority:** P1

---

### TASK-017: Image upload API route

Create the image upload endpoint at `src/app/api/upload/route.ts` that accepts multipart form data with an image file. The pipeline: receive file → optionally remove background (if `removeBg=true` query param) → upload to Gyazo → return the Gyazo URL. Require admin auth. Validate file type (JPEG, PNG, WebP) and size (max 10MB).

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] POST with a valid image file returns `{ url, imageId }` from Gyazo
- [ ] POST with `removeBg=true` processes background removal before uploading
- [ ] POST with a 15MB file returns 413 with "File too large" error message

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-016, TASK-006
**Priority:** P1

---

### TASK-018: Multi-image upload component with background removal

Create a reusable image upload component at `src/components/admin/image-upload.tsx` that supports multiple image uploads via drag-and-drop or file picker. Each image shows an upload progress indicator, a preview thumbnail, a toggle for "Remove Background", and a delete button. Create `src/components/admin/image-preview.tsx` for the thumbnail grid with drag-to-reorder support. Images are uploaded to the `/api/upload` endpoint and the component returns an array of Gyazo URLs.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] User can drag-and-drop multiple images and see upload progress for each
- [ ] Toggling "Remove Background" on an image re-uploads it with transparent background
- [ ] Attempting to upload a non-image file (e.g., .pdf) shows an inline error without crashing

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-017, TASK-005
**Priority:** P1

---

### TASK-019: WYSIWYG markdown editor component

Create a rich text editor component at `src/components/admin/markdown-editor.tsx` that outputs markdown. Use `@uiw/react-md-editor` (install via `npm install @uiw/react-md-editor`) which provides toolbar buttons for headings, bold, italic, lists, links, images, and code blocks. The component should accept `value` and `onChange` props and support both edit and preview modes. Style to match the Shadcn design system.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Editor renders with a toolbar and supports headings, bold, italic, lists, links
- [ ] Toggling preview mode shows rendered markdown correctly
- [ ] Empty editor with required validation shows error state when form is submitted

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-005
**Priority:** P1

---

### TASK-020: Product CRUD API routes

Create API routes at `src/app/api/products/route.ts` (GET list + POST create) and `src/app/api/products/[id]/route.ts` (GET single + PUT update + DELETE). GET is public with support for: pagination, filtering by category/brand/price range, search by name, sorting (price, name, createdAt). POST/PUT/DELETE require admin auth. POST/PUT accept product fields + an array of image URLs to create/update ProductImage records. Auto-generate slug from name.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] GET `/api/products?category=electronics&sort=price_asc&page=1` returns filtered, sorted, paginated results
- [ ] POST creates product with multiple associated ProductImage records in a single transaction
- [ ] GET `/api/products/:id` returns product with images, category, and brand relations included

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-004, TASK-006
**Priority:** P1

---

### TASK-021: Product create/edit form page

Create the product creation page at `src/app/admin/products/new/page.tsx` and a shared form component at `src/components/admin/product-form.tsx`. The form includes: name, slug (auto-generated), description (WYSIWYG markdown editor from TASK-019), price, compare-at price, SKU, stock quantity, category (dropdown from API), brand (dropdown from API), featured toggle, active toggle, and multi-image uploader (from TASK-018). Use Zod for form validation. Submit via the product API.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] Admin can fill out all fields including images and description, and submit to create a product
- [ ] Category and brand dropdowns load options from the API dynamically
- [ ] Form shows validation errors for: missing name, negative price, duplicate SKU

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-018, TASK-019, TASK-020
**Priority:** P1

---

### TASK-022: Product list page (admin)

Create the admin product list at `src/app/admin/products/page.tsx` with a data table (`src/components/admin/product-table.tsx`) showing: thumbnail, name, price, stock, category, brand, status (active/draft), and action buttons (edit, delete). Include a search bar, category/brand filters, and a "New Product" button linking to the create page. Support bulk actions (delete selected, toggle active).

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Product table displays with all columns, sortable by name and price
- [ ] Search filters products by name in real-time (debounced)
- [ ] Deleting a product with existing order items shows warning before proceeding

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-020
**Priority:** P1

---

### TASK-023: Product edit page (admin)

Create the product edit page at `src/app/admin/products/[id]/edit/page.tsx` that loads existing product data (including images) and renders the shared product form from TASK-021 in edit mode. On submit, call PUT on the product API. Handle the case where the product ID doesn't exist (show 404).

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Edit page loads with all existing product data pre-filled in the form including images
- [ ] Saving updates persists changes and shows success toast
- [ ] Navigating to `/admin/products/nonexistent-id/edit` shows a 404 page

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-021
**Priority:** P1

---

### TASK-024: Public storefront layout

Create the customer-facing layout at `src/app/(store)/layout.tsx` with a header (`src/components/store/header.tsx`) containing: store logo/name, navigation links (Home, Products), search bar, cart icon with item count badge, and user menu (sign in / my orders / sign out). Create a footer (`src/components/store/footer.tsx`) with copyright and links. Header is responsive with hamburger menu on mobile.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Store layout renders header with navigation, search, cart icon, and user menu
- [ ] Cart badge shows correct item count from cart state (0 when empty)
- [ ] Mobile hamburger menu opens navigation overlay on viewport < 768px

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-005, TASK-007
**Priority:** P1

---

### TASK-025: Product card component

Create a reusable product card component at `src/components/store/product-card.tsx` that displays: product image (first image with fallback placeholder), name, price (with strikethrough compare-at price if different), category badge, and an "Add to Cart" button. Card should have hover effects and link to the PDP. Optimize image loading with Next.js Image component and Gyazo image domain.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Card displays product image, name, price, and category badge
- [ ] Compare-at price shows as strikethrough with discount percentage when higher than price
- [ ] Card renders gracefully with a placeholder when product has no images

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-005
**Priority:** P1

---

### TASK-026: Home page — hero section and featured products

Create the store home page at `src/app/(store)/page.tsx` with a hero section (`src/components/store/hero-section.tsx`) displaying a configurable banner image/text from SiteSettings, and a featured products section (`src/components/store/featured-products.tsx`) that queries products with `isFeatured: true` and renders them as a horizontal scrollable grid of product cards. Use Server Components for data fetching.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Home page renders hero banner with text/image from SiteSettings (or defaults)
- [ ] Featured products section shows up to 8 featured products in a scrollable row
- [ ] Page renders correctly with zero featured products (shows "No featured products yet" message)

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-024, TASK-025, TASK-020
**Priority:** P1

---

### TASK-027: Home page — categories and brands sections

Add a categories section (`src/components/store/categories-section.tsx`) showing category cards with images in a grid, and a brands section (`src/components/store/brands-section.tsx`) showing brand logos in a scrollable row. Both sections link to the PLP filtered by the selected category/brand. Update the home page (`src/app/(store)/page.tsx`) to include these sections below the featured products.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Categories section displays active categories as clickable cards with images
- [ ] Clicking a category card navigates to `/products?category=<slug>`
- [ ] Both sections gracefully handle empty state (no categories or brands in DB)

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-026, TASK-012, TASK-014
**Priority:** P1

---

### TASK-028: PLP — product listing page with grid

Create the product listing page at `src/app/(store)/products/page.tsx` with a product grid (`src/components/store/product-grid.tsx`) that displays products in a responsive grid (4 columns desktop, 2 mobile). Use Server Components with URL search params for server-side filtering/pagination. Show total results count, current filters, and pagination controls (previous/next + page numbers). Support category and brand query params for pre-filtered views from the home page.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] `/products` shows all active products in a responsive grid with pagination
- [ ] `/products?category=electronics` shows only products in that category
- [ ] Empty result set shows "No products found" with a suggestion to adjust filters

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-024, TASK-025, TASK-020
**Priority:** P1

---

### TASK-029: PLP — search and filter sidebar

Add a filter sidebar (`src/components/store/filter-sidebar.tsx`) to the PLP with: text search input, category multi-select checkboxes, brand multi-select checkboxes, price range slider (min/max), and a "Clear filters" button. Add a search bar component (`src/components/store/search-bar.tsx`) that updates URL search params on submit (debounced). Filters sync with URL state for shareable/bookmarkable filter combinations.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Typing in search bar filters products by name with 300ms debounce
- [ ] Selecting multiple categories shows products matching any selected category
- [ ] Price range filter correctly bounds results; setting min > max shows validation hint

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-028
**Priority:** P1

---

### TASK-030: PDP — product detail page

Create the product detail page at `src/app/(store)/products/[slug]/page.tsx` with an image gallery (`src/components/store/product-gallery.tsx`) supporting thumbnails + main image switching, and a product info section (`src/components/store/product-info.tsx`) with: name, price, description (rendered from markdown), category, brand, stock status, and Add to Cart button with quantity selector. Use `generateMetadata` for SEO. Handle 404 for invalid slugs via `notFound()`.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] PDP displays product images in a gallery with clickable thumbnail navigation
- [ ] Markdown description renders headings, bold, lists, links, and code blocks correctly
- [ ] Visiting `/products/nonexistent-slug` returns a 404 page (not an error)

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-024, TASK-020
**Priority:** P1

---

### TASK-031: Cart API routes and state management

Create cart API routes at `src/app/api/cart/route.ts` (GET cart + POST add item) and `src/app/api/cart/[itemId]/route.ts` (PUT update quantity + DELETE remove item). Create a client-side cart store at `src/lib/cart-store.ts` using Zustand (install via `npm install zustand`) that syncs with the API for authenticated users and uses localStorage for guests. The store should expose: items, totalCount, totalPrice, addItem, updateQuantity, removeItem, clearCart.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] Authenticated user's cart persists in database and loads on subsequent visits
- [ ] Guest cart persists in localStorage and survives page refreshes
- [ ] Adding an item that already exists in cart increments quantity instead of duplicating

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-004, TASK-006
**Priority:** P1

---

### TASK-032: Add to Cart button component

Create a reusable Add to Cart button at `src/components/store/add-to-cart-button.tsx` that adds the product to the cart with a quantity of 1 (or specified quantity). Shows loading spinner during API call, success animation on completion, and disables when product is out of stock. Integrates with the cart store from TASK-031.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Clicking "Add to Cart" adds product and shows success feedback (toast or animation)
- [ ] Button shows "Out of Stock" (disabled) when product stock is 0
- [ ] Rapid double-clicks don't add the item twice (debounced or disabled during API call)

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-031, TASK-005
**Priority:** P1

---

### TASK-033: Cart page UI

Create the cart page at `src/app/(store)/cart/page.tsx` with a cart items list (`src/components/store/cart-items.tsx`) showing: product image, name, price, quantity adjuster (+/-), line total, and remove button. Create a cart summary sidebar (`src/components/store/cart-summary.tsx`) with subtotal, estimated tax, total, and "Proceed to Checkout" button. Empty cart shows a message with a link to browse products.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Cart page shows all items with correct prices and quantities
- [ ] Changing quantity updates the line total and cart summary in real-time
- [ ] Empty cart displays "Your cart is empty" with a "Continue Shopping" link

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-031, TASK-024
**Priority:** P1

---

### TASK-034: Checkout page and shipping form

Create the checkout page at `src/app/(store)/checkout/page.tsx` with a checkout form (`src/components/store/checkout-form.tsx`) for collecting: shipping address (name, address line 1/2, city, state, pincode, phone), billing address (same as shipping toggle), and order notes. Require authentication (redirect to sign-in if not logged in). Show cart summary on the right side. "Place Order" button triggers the Razorpay payment flow.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Checkout form validates all required shipping fields with Zod before submission
- [ ] "Same as shipping" toggle copies shipping address to billing address fields
- [ ] Unauthenticated user is redirected to sign-in with callbackUrl back to checkout

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-033, TASK-007, TASK-036
**Priority:** P1

---

### TASK-035: Razorpay server integration — order creation

Create the Razorpay service at `src/lib/razorpay.ts` that initializes the Razorpay SDK with key_id and key_secret. Create the order creation endpoint at `src/app/api/payments/create-order/route.ts` that: validates the cart total, creates a Razorpay order with amount (in paise), currency (INR), and receipt, and returns the order ID to the client. Require authentication.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] POST `/api/payments/create-order` creates a Razorpay order and returns `{ orderId, amount, currency }`
- [ ] Amount is correctly converted to paise (multiplied by 100)
- [ ] Returns 400 if cart is empty or total doesn't match calculated cart total

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-003, TASK-004
**Priority:** P1

---

### TASK-036: Razorpay client checkout component

Create a Razorpay checkout component at `src/components/store/razorpay-checkout.tsx` and a hook at `src/hooks/use-razorpay.ts` that: loads the Razorpay checkout.js script dynamically, opens the payment modal with the order details (key, amount, currency, order_id, prefill user email/name), and handles success/failure callbacks. On success, call the payment verification endpoint. On failure, show an error toast.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Razorpay payment modal opens with correct order amount and prefilled user details
- [ ] Successful payment triggers verification API call with payment_id, order_id, signature
- [ ] Payment modal close/failure shows error message without crashing the checkout page

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-035
**Priority:** P1

---

### TASK-037: Payment verification and Razorpay webhook

Create payment verification at `src/app/api/payments/verify/route.ts` that verifies the Razorpay payment signature using HMAC SHA256 (razorpay_order_id + "|" + razorpay_payment_id signed with key_secret). Create a webhook handler at `src/app/api/webhooks/razorpay/route.ts` that listens for `payment.captured` and `payment.failed` events, validates the webhook signature, and updates order status. On `payment.captured`, if the corresponding order doesn't exist yet (verify endpoint race condition), the webhook should call `createOrder` from the order service. On `payment.failed`, update order status to `failed`. If order creation fails after payment capture, initiate a Razorpay refund via the SDK and log the failure for admin review. Both endpoints are critical for security.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] Verify endpoint confirms valid payment signature and returns success
- [ ] Verify endpoint rejects tampered signature with 400 status
- [ ] Webhook handler validates Razorpay webhook signature and ignores requests with invalid signatures
- [ ] Webhook `payment.captured` creates the order if it doesn't exist yet (race condition recovery)
- [ ] Webhook initiates Razorpay refund if order creation fails after payment capture

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-035
**Priority:** P1

---

### TASK-038: Order creation service and API routes

Create an order service at `src/lib/order-service.ts` with a `createOrder` function that: creates an Order record with items (snapshot of product name, price, image at time of purchase), links to the Razorpay payment, clears the user's cart, and decrements product stock — all within a Prisma transaction. Create API routes at `src/app/api/orders/route.ts` (GET list for authenticated user) and `src/app/api/orders/[id]/route.ts` (GET single order). Orders have statuses: pending, confirmed, processing, shipped, delivered, cancelled, returned.

**Type:** feature
**Effort:** L

**Acceptance Criteria:**
- [ ] `createOrder` atomically creates order, order items, clears cart, and decrements stock
- [ ] GET `/api/orders` returns only orders belonging to the authenticated user
- [ ] `createOrder` rolls back transaction if stock is insufficient for any item

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-004, TASK-037
**Priority:** P1

---

### TASK-039: Order confirmation page

Create the order confirmation page at `src/app/(store)/checkout/success/page.tsx` that displays: "Thank you for your order!" message, order number, order summary (items, total), estimated delivery info, and a "View My Orders" link. Fetch order details using the order ID from query params. Handle invalid/missing order IDs gracefully.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Page displays order number, items, and total after successful payment
- [ ] Navigating to `/checkout/success` without valid order ID shows appropriate message
- [ ] Page includes a "Continue Shopping" link back to the store home

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-038, TASK-024
**Priority:** P1

---

### TASK-040: Customer orders list page

Create the orders page at `src/app/(store)/orders/page.tsx` with order cards (`src/components/store/order-card.tsx`) showing: order number, date, status badge (color-coded), item count, total amount, and a "View Details" link. Sorted by most recent first. Include status filter tabs (All, Active, Completed, Cancelled). Require authentication.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Orders page lists all orders for the authenticated user, most recent first
- [ ] Status badges are color-coded (green=delivered, yellow=processing, red=cancelled)
- [ ] Page shows "No orders yet" with a "Start Shopping" link when user has no orders

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-038, TASK-024
**Priority:** P1

---

### TASK-041: Customer order detail page

Create the order detail page at `src/app/(store)/orders/[id]/page.tsx` with order detail component (`src/components/store/order-detail.tsx`) showing: order status timeline, ordered items (image, name, quantity, price), shipping address, payment info (Razorpay payment ID), order total, and Cancel/Return buttons (when applicable). Verify order belongs to the authenticated user.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Order detail shows full status timeline with timestamps
- [ ] Cancel button appears only for orders with status "pending" or "confirmed"
- [ ] Accessing another user's order ID returns 404 (not 403, to prevent ID enumeration)
- [ ] Integration test: GET `/api/orders/:id` with user A's token on user B's order returns 404

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-038, TASK-024
**Priority:** P1

---

### TASK-042: Cancel and return order API routes

Create order cancellation at `src/app/api/orders/[id]/cancel/route.ts` (POST, requires auth, only for pending/confirmed orders) and return request at `src/app/api/orders/[id]/return/route.ts` (POST, requires auth, only for delivered orders within 7 days). Cancellation restores product stock. Return creates a return request and updates order status. Both initiate Razorpay refund via the SDK.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Cancelling a pending order restores stock and initiates Razorpay refund
- [ ] Return request fails for orders delivered more than 7 days ago with clear error message
- [ ] Cancelling an already-shipped order returns 400 with "Cannot cancel shipped orders" message

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-038
**Priority:** P2

---

### TASK-043: Admin order list page

Create the admin orders page at `src/app/admin/orders/page.tsx` with an orders table (`src/components/admin/order-table.tsx`) showing: order number, customer name/email, status, item count, total, date, and action buttons. Include filters by status, date range, and search by order number or customer email. Sortable columns.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can see all orders across all customers with pagination
- [ ] Filtering by status shows only orders matching the selected status
- [ ] Searching by customer email returns matching orders

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-038
**Priority:** P1

---

### TASK-044: Admin order detail and status management

Create the admin order detail page at `src/app/admin/orders/[id]/page.tsx` with a status updater component (`src/components/admin/order-status-updater.tsx`). Show complete order info: customer details, items, addresses, payment info, status timeline. Admin can update order status via a dropdown (confirmed → processing → shipped → delivered). Each status change is logged. Include a "Refund" button that triggers Razorpay refund.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can update order status through the allowed status flow
- [ ] Status cannot be moved backwards (e.g., delivered → processing is blocked)
- [ ] Refund button initiates Razorpay refund and updates order status to cancelled

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-043
**Priority:** P1

---

### TASK-045: Admin customer/user list page

Create the customer management page at `src/app/admin/customers/page.tsx` with a users table (`src/components/admin/customer-table.tsx`) showing: name, email, role, order count, total spent, join date, and actions. Use Better Auth's admin plugin `listUsers` API. Include search by name/email and filter by role (admin/user). Support ban/unban from the list.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can see all users with order count and total spent
- [ ] Search filters users by name or email in real-time
- [ ] Banning a user immediately prevents them from signing in
- [ ] Integration test: banned user receives 401 on sign-in attempt
- [ ] Integration test: unbanning a user restores sign-in ability

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-006
**Priority:** P1

---

### TASK-046: Admin user detail and role management

Create the user detail page at `src/app/admin/customers/[id]/page.tsx` with a role manager component (`src/components/admin/role-manager.tsx`). Show: user profile info, order history, account status (active/banned). Admin can: change user role (user ↔ admin), ban/unban user with optional expiry, and view all user sessions. Use Better Auth's admin plugin APIs.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can promote a user to admin role and the change takes effect immediately
- [ ] Admin cannot demote themselves (prevent accidental lockout)
- [ ] Banning a user with an expiry date automatically unbans after expiry
- [ ] Integration test: non-admin user cannot access admin routes after role is set to user
- [ ] Integration test: newly promoted admin can access admin routes immediately

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-045
**Priority:** P2

---

### TASK-047: Admin site settings and customization

Create the settings page at `src/app/admin/settings/page.tsx` with a settings form (`src/components/admin/site-settings-form.tsx`) and API route at `src/app/api/settings/route.ts`. Configurable settings: store name, hero banner text, hero banner image URL, featured section title, announcement bar text, footer text. Settings stored as key-value pairs in SiteSettings model. Public GET endpoint for storefront to fetch settings. Admin PUT requires auth.

**Type:** feature
**Effort:** M

**Acceptance Criteria:**
- [ ] Admin can update store name and see it reflected in the storefront header
- [ ] Saving settings persists to database and storefront reflects changes on next load
- [ ] GET `/api/settings` returns all settings without requiring authentication

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-010, TASK-004
**Priority:** P2

---

### TASK-048: Prisma seed script

Create a seed script at `prisma/seed.ts` that populates the database with: 1 admin user, 5 categories, 5 brands, 20 sample products (with placeholder Gyazo-style image URLs), and default SiteSettings values. Register the seed command in `package.json`. Use Prisma's `createMany` for efficiency.

**Type:** chore
**Effort:** S

**Acceptance Criteria:**
- [ ] `npx prisma db seed` populates all tables with sample data
- [ ] Seed script is idempotent — running twice doesn't create duplicate records
- [ ] All seeded products have at least one image and belong to a valid category and brand

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-004
**Priority:** P2

---

### TASK-049: Loading and error boundary pages

Create loading states at `src/app/(store)/loading.tsx` (store skeleton with product card placeholders), `src/app/(store)/error.tsx` (friendly error page with retry button), and `src/app/admin/error.tsx` (admin error page with error details). Use Shadcn Skeleton for loading states. Error boundaries should log errors and show user-friendly messages.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Navigating between store pages shows skeleton loading state
- [ ] Runtime error in a store page shows friendly error with "Try Again" button
- [ ] Error boundary catches and displays errors without crashing the entire app

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-024, TASK-010
**Priority:** P2

---

### TASK-050: SEO metadata and OpenGraph tags

Create a metadata utility at `src/lib/metadata.ts` with helper functions for generating page-specific metadata (title, description, OpenGraph image). Update the root layout at `src/app/layout.tsx` to set default metadata using SiteSettings (store name, description). Product detail pages should use `generateMetadata` with product name, description, and first image for rich social sharing.

**Type:** feature
**Effort:** S

**Acceptance Criteria:**
- [ ] Every page has a unique `<title>` tag (e.g., "Product Name | Zaid's Store")
- [ ] Product pages include OpenGraph tags with product image for social sharing
- [ ] Default metadata uses store name from SiteSettings (falls back to "Zaid's Store")

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-002
**Priority:** P2

---

### TASK-051: E2E tests — authentication flow

Set up Playwright and create E2E tests at `tests/e2e/auth.spec.ts` covering: sign up with email/password → redirect to home, sign in with existing credentials → redirect to home, sign in with wrong password → error message, access admin without auth → redirect to sign-in, sign out → redirect to sign-in. Configure `playwright.config.ts` with base URL and test setup.

**Type:** test
**Effort:** M

**Acceptance Criteria:**
- [ ] All 5 auth flow tests pass against a running dev server
- [ ] Tests clean up created users after each test run
- [ ] Tests run in CI-compatible headless mode via `npx playwright test`

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-008
**Priority:** P3

---

### TASK-052: E2E tests — product management

Create E2E tests at `tests/e2e/admin-products.spec.ts` covering: admin creates a new product with all fields → product appears in list, admin edits product name → change persists, admin deletes product → removed from list, creating product with duplicate SKU → shows error. Tests should sign in as admin before each test.

**Type:** test
**Effort:** M

**Acceptance Criteria:**
- [ ] All 4 product management tests pass
- [ ] Tests use a pre-seeded admin account for authentication
- [ ] Tests clean up created products after each run

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-021, TASK-022
**Priority:** P3

---

### TASK-053: E2E tests — checkout flow

Create E2E tests at `tests/e2e/checkout.spec.ts` covering: add product to cart → cart shows item, proceed to checkout → form displays, fill shipping info → form validates, empty cart → shows empty message. Note: Razorpay payment modal cannot be fully E2E tested (use mock for payment step).

**Type:** test
**Effort:** M

**Acceptance Criteria:**
- [ ] Cart and checkout flow tests pass with mocked Razorpay
- [ ] Tests verify cart item count updates correctly
- [ ] Tests verify checkout form validation for required shipping fields

**Agent:** nextjs-senior-engineer

**Depends on:** TASK-034, TASK-036
**Priority:** P3

---

### TASK-054: Google OAuth setup documentation

Create documentation at `docs/google-oauth-setup.md` with step-by-step instructions for setting up Google OAuth credentials: creating a Google Cloud project, enabling Google Identity API, configuring OAuth consent screen, creating OAuth 2.0 client ID, setting authorized redirect URIs (`<APP_URL>/api/auth/callback/google`), and copying client ID/secret to `.env`. Include screenshots placeholders and troubleshooting section for common errors.

**Type:** docs
**Effort:** S

**Acceptance Criteria:**
- [ ] Documentation covers complete setup from Google Cloud Console to working sign-in
- [ ] Includes the exact redirect URI format needed for Better Auth
- [ ] Troubleshooting section covers "redirect_uri_mismatch" and "access_denied" errors

**Agent:** general-purpose

**Depends on:** TASK-006
**Priority:** P3

---

## Failure Modes

| Risk | Affected Tasks | Mitigation |
|------|---------------|------------|
| Gyazo API rate limiting or downtime | TASK-016, TASK-017, TASK-018 | Implement retry with exponential backoff; queue uploads; show clear error to admin |
| @imgly/background-removal-node memory usage on large images | TASK-016, TASK-017 | Resize images to max 2048px before processing; add memory limit in Docker; timeout after 30s |
| Razorpay signature verification failure | TASK-037, TASK-038 | Use constant-time comparison for HMAC; log (but don't expose) verification failures for debugging |
| Cart race conditions (concurrent add/update) | TASK-031, TASK-032 | Use Prisma transactions with optimistic locking; upsert for cart items |
| Stock overselling on concurrent purchases | TASK-038 | Use Prisma transaction with `stock >= quantity` check; reject if insufficient |
| Better Auth session cookie not forwarded in Server Components | TASK-006, TASK-007 | Use `nextCookies()` plugin; pass `headers()` to server-side session calls |
| Docker PostgreSQL data loss | TASK-001 | Use named volume (not bind mount); document backup procedure |
| Next.js 16 middleware limitations (Edge runtime) | TASK-009 | Use `proxy.ts` pattern for full Node.js runtime if needed; fallback to API-level auth checks |
| WYSIWYG editor SSR issues | TASK-019 | Lazy-load editor with `dynamic(() => import(...), { ssr: false })` |
| Prisma connection pool exhaustion | TASK-004 | Use global singleton pattern; configure pool size in DATABASE_URL |
| Guest-to-authenticated cart merge | TASK-031 | Merge localStorage cart into DB cart on sign-in; if conflicts, keep higher quantity; clear localStorage after merge |
| Payment captured but order creation fails | TASK-037, TASK-038 | Webhook `payment.captured` retries order creation; if repeated failure, auto-refund via Razorpay SDK and notify admin |

## Test Coverage Map

| New Codepath | Covering Task | Test Type |
|-------------|--------------|-----------|
| Sign up / sign in / sign out flow | TASK-051 | e2e |
| Admin route protection | TASK-051 | e2e |
| Product CRUD (admin) | TASK-052 | e2e |
| Product form validation | TASK-052 | e2e |
| Add to cart / cart update | TASK-053 | e2e |
| Checkout form validation | TASK-053 | e2e |
| Razorpay payment signature verification | TASK-037 | unit (inline) |
| Order creation transaction | TASK-038 | integration (inline) |
| Cart race condition handling | TASK-031 | integration (inline) |
| Image upload + background removal pipeline | TASK-017 | integration (inline) |
| Category/Brand API validation | TASK-012, TASK-014 | unit (inline) |
| Environment variable validation | TASK-003 | unit (inline) |
| Order cancel/return + Razorpay refund | TASK-042 | integration (inline) |
| User ban/unban blocks sign-in | TASK-045 | integration (inline) |
| Role change affects route access | TASK-046 | integration (inline) |
| Order IDOR protection (cross-user access) | TASK-041 | integration (inline) |
| Payment capture + order creation failure → refund | TASK-037 | integration (inline) |

## Task Dependencies

```json
{
  "TASK-001": [],
  "TASK-002": [],
  "TASK-003": ["TASK-002"],
  "TASK-004": ["TASK-001", "TASK-002"],
  "TASK-005": ["TASK-002"],
  "TASK-006": ["TASK-003", "TASK-004"],
  "TASK-007": ["TASK-006"],
  "TASK-008": ["TASK-005", "TASK-007"],
  "TASK-009": ["TASK-006"],
  "TASK-010": ["TASK-005", "TASK-009"],
  "TASK-011": ["TASK-010"],
  "TASK-012": ["TASK-004", "TASK-006"],
  "TASK-013": ["TASK-010", "TASK-012"],
  "TASK-014": ["TASK-004", "TASK-006"],
  "TASK-015": ["TASK-010", "TASK-014"],
  "TASK-016": ["TASK-003"],
  "TASK-017": ["TASK-016", "TASK-006"],
  "TASK-018": ["TASK-017", "TASK-005"],
  "TASK-019": ["TASK-005"],
  "TASK-020": ["TASK-004", "TASK-006"],
  "TASK-021": ["TASK-010", "TASK-018", "TASK-019", "TASK-020"],
  "TASK-022": ["TASK-010", "TASK-020"],
  "TASK-023": ["TASK-021"],
  "TASK-024": ["TASK-005", "TASK-007"],
  "TASK-025": ["TASK-005"],
  "TASK-026": ["TASK-024", "TASK-025", "TASK-020"],
  "TASK-027": ["TASK-026", "TASK-012", "TASK-014"],
  "TASK-028": ["TASK-024", "TASK-025", "TASK-020"],
  "TASK-029": ["TASK-028"],
  "TASK-030": ["TASK-024", "TASK-020"],
  "TASK-031": ["TASK-004", "TASK-006"],
  "TASK-032": ["TASK-031", "TASK-005"],
  "TASK-033": ["TASK-031", "TASK-024"],
  "TASK-034": ["TASK-033", "TASK-007", "TASK-036"],
  "TASK-035": ["TASK-003", "TASK-004"],
  "TASK-036": ["TASK-035"],
  "TASK-037": ["TASK-035"],
  "TASK-038": ["TASK-004", "TASK-037"],
  "TASK-039": ["TASK-038", "TASK-024"],
  "TASK-040": ["TASK-038", "TASK-024"],
  "TASK-041": ["TASK-038", "TASK-024"],
  "TASK-042": ["TASK-038"],
  "TASK-043": ["TASK-010", "TASK-038"],
  "TASK-044": ["TASK-043"],
  "TASK-045": ["TASK-010", "TASK-006"],
  "TASK-046": ["TASK-045"],
  "TASK-047": ["TASK-010", "TASK-004"],
  "TASK-048": ["TASK-004"],
  "TASK-049": ["TASK-024", "TASK-010"],
  "TASK-050": ["TASK-002"],
  "TASK-051": ["TASK-008"],
  "TASK-052": ["TASK-021", "TASK-022"],
  "TASK-053": ["TASK-034", "TASK-036"],
  "TASK-054": ["TASK-006"]
}
```
