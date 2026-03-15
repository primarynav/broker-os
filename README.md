# Aetna BrokerPulse — Broker Performance & Journey Management

Interactive prototype for Broker Managers and Sales Leaders to visualize broker workflows, monitor performance, and take data-driven actions.

## Quick Start

```bash
npm install
npm run dev
```

Opens at http://localhost:5173 (or next available port).

## Stack

| Layer | Technology |
|-------|-----------|
| Build | Vite 7 |
| UI | React 19 + TypeScript 5.9 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) |
| Charts | Recharts |
| Icons | Lucide React |
| Routing | React Router DOM |

## Screens

| Route | Screen | Primary User |
|-------|--------|-------------|
| `/dashboard` | Portfolio Overview | BM (default) |
| `/journey` | Segmentation & Journey Map | BM / SL |
| `/broker/:id` | Broker Detail | BM / SL |
| `/allocation` | Lead & Event Allocation | BM / SL |
| `/coaching` | Coaching Workspace | BM |
| `/trips` | Trip Planner | BM |
| `/leadership` | Leadership Visibility | SL (default) |
| `/data-quality` | Data Quality & Integrity | BM / SL |

## Role Switching

Toggle **BM / SL** at the bottom of the sidebar. Navigation adapts per role.

## Project Structure

```
src/
├── components/        Reusable UI components
├── pages/             Route-level page components
├── data/mockData.ts   All mock data (48 brokers, 6 BMs, 3 SLs, leads, alerts)
├── types/index.ts     TypeScript type definitions
├── hooks/             App state context
├── App.tsx            Router setup
├── main.tsx           Entry point
└── index.css          Tailwind + Aetna brand tokens
```

## Design System

- **Primary**: Aetna purple `#6b21d6` with full palette
- **Surfaces**: White → `#f8f9fc` → `#f1f3f8` hierarchy
- **Status**: Success / Warning / Danger / Info with background variants
- **Typography**: Inter, 15px base, extrabold headings

## Mock Data

Edit `src/data/mockData.ts` to:
- Change broker count: modify `Array.from({ length: 48 })`
- Adjust segments/stages: edit `SEGMENT_CONFIG` / `JOURNEY_STAGE_CONFIG`
- Add alerts: append to `alerts` array
- Add leads/events: append to `leads` array

## Extending

**New screen**: Create in `src/pages/`, add route in `App.tsx`, add nav item in `AppShell.tsx`.

**New component**: Create in `src/components/`, import in target page.

**Real data**: Replace mock imports with API calls. Type definitions in `src/types/index.ts` serve as the data contract. Consider React Query for server state.

## Design Spec

See `DESIGN_SPEC.md` for full specification: IA, workflows, screen specs, component library, visualizations, microcopy, accessibility notes, and success metrics.
