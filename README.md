# Roscoe's Pet Tracker

A small, single-pet care tracker built around one question every dog owner
has asked at 9 p.m.: *"Did he already get his dose — and when is the next
one due?"*

Roscoe's Pet Tracker keeps the whole care picture for one dog on a single
scrollable page, with due-date math done for you instead of living in your
head, on sticky notes, or buried in a clinic receipt.

> **Sample data only.** This repository ships with invented demo content — a
> fictional dog named Buddy, a "Sample Animal Clinic," and a made-up
> "SampleMed 10mg" — in `seed/sample-data.sql`. No real pet-care records,
> medication histories, or vet details are included.

## What it tracks

- **Doses & treatments** — medications plus flea, tick, and worming cycles.
  Each entry carries a dosage, a frequency note, and an interval in days.
  Tap **Mark Given** and the tracker stamps today and auto-advances the
  next due date by the cycle — no manual date math.
- **Care schedule** — vaccinations with date given and next due, sorted by
  what's coming up first. Every dated item gets a live badge: overdue,
  due soon (within 14 days), due today, or a plain day count.
- **Adherence at a glance** — because `lastGiven` and `nextDue` are stored
  per treatment and the list is sorted by next due, a missed or late dose
  surfaces at the top in red instead of hiding in a calendar.
- **Health timeline** — dated log entries for allergies, conditions,
  symptoms, vet visits, and free notes, each with severity and status
  (ongoing / monitoring / resolved).
- **Vet card** — practice name, vet, phone, email, address, hours, and
  emergency info in one place for the moment you actually need it fast.
- **Food & reorder watch** — food, treats, and supplements with quantity
  on hand, a reorder-when threshold, and a reorder-by date.
- **Profile** — breed, date of birth (with a computed age label), sex,
  weight, microchip, and notes.

## Stack

- **Client:** React 19 + TypeScript, TanStack React Query, Tailwind CSS 4,
  Recharts — a warm, mobile-first single page with light/dark themes.
- **Server:** TypeScript actions on the Hatch Space SDK
  (`@hatch/space-sdk`), validated with Zod.
- **Data:** SQLite via Drizzle ORM — six tables (`profile`, `vet_info`,
  `vaccinations`, `medications`, `health_logs`, `food_items`) defined in
  `server/src/schema.ts`, with SQL migrations in `drizzle/`.
- **Runtime/tooling:** Bun (see `package.json`); the app is structured as a
  TypeScript Space app (`space.json`).

## Project layout

```
client/src/    React UI (App.tsx), typed RPC client (api.ts), theme
server/src/    schema.ts (Drizzle tables) + actions.ts (all CRUD actions)
drizzle/       SQL migrations (0001, 0002 create the tracker tables)
seed/          sample-data.sql — invented demo data (Buddy, SampleMed…)
space.json     Space app manifest
```

## How to run

This is a Hatch TypeScript Space app. In a Space runtime:

1. Install dependencies with Bun: `bun install`
2. Apply the migrations in `drizzle/` (the runtime does this for Space
   apps; `0002` seeds an empty profile row).
3. Optionally load the demo content: apply `seed/sample-data.sql` to the
   app's SQLite database to explore with Buddy's fictional records.
4. Type-check with `bun run typecheck`; build with `bun run build`.

Server actions (`getState`, `updateProfile`, `updateVet`,
`saveVaccination`, `saveMedication`, `markMedicationGiven`,
`saveHealthLog`, `saveFoodItem`, `markFoodOrdered`, and matching deletes)
are defined in `server/src/actions.ts` and consumed through the typed
client in `client/src/api.ts`.

## License

MIT — see `LICENSE`. Copyright (c) 2026-2027 Nathan Beitelman.
