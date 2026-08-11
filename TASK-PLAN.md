# Personal OS — Implementation Plan

## Phase 1: Fix Build Errors
- [x] Analyze all TypeScript errors from build
- [ ] Fix Select `onValueChange` type (null handling in select.tsx wrapper)
- [ ] Fix finance dialogs type conflicts (ExpenseInput/IncomeInput union)
- [ ] Fix studies dialogs type conflicts (create/update run)
- [ ] Fix studies-view import @/lib/i18n
- [ ] Fix onboarding-form Select handlers
- [ ] Fix login-form router.push typed route
- [ ] Fix typed routes for missing pages

## Phase 2: Create Missing Pages
- [ ] Create /home page (house tasks, maintenance, home bills)
- [ ] Create /shopping page (shopping lists, items)
- [ ] Create /trips page (trips, trip items)
- [ ] Create /notes page (notes CRUD)
- [ ] Create /settings page (preferences, theme, timezone, currency)

## Phase 3: PWA
- [ ] Create manifest.webmanifest
- [ ] Create icons (SVG + PNG)
- [ ] Create service worker / app config

## Phase 4: Seed Data
- [ ] Create supabase/seed.sql

## Phase 5: Documentation
- [ ] Write README.md
- [ ] Write ARCHITECTURE.md
- [ ] Write DATABASE.md
- [ ] Write AI.md
- [ ] Write SECURITY.md
- [ ] Write DEPLOYMENT.md
- [ ] Write .env.example

## Phase 6: Verification
- [ ] Run build and fix any remaining errors
- [ ] Run lint
- [ ] Verify all pages render correctly