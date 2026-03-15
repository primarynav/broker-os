# BrokerPulse — Design Specification

## 1. Information Architecture

### Decision: One Product, Role-Based Views

A **single application with role-based navigation** rather than two surfaces.

- **Shared data model** — BMs and SLs operate on the same broker/performance data.
- **Upward visibility** — SLs drill into the same broker detail a BM sees.
- **Simpler maintenance** — One codebase, one deployment, one design system.
- **Role switching** — Some users wear both hats; toggle in sidebar footer.

### Sitemap

```
ROOT
├── Portfolio Overview  /dashboard    (BM default)
├── Journey Map         /journey
├── Broker Detail       /broker/:id
├── Lead & Event Alloc  /allocation
├── Coaching Workspace  /coaching     (BM only)
├── Trip Planner        /trips        (BM only)
├── Leadership View     /leadership   (SL default)
└── Data Quality        /data-quality
```

### Role-Based Nav

| Screen             | BM | SL |
|--------------------|----|----|
| Portfolio Overview | ✅ default | ✅ read-only |
| Journey Map        | ✅ | ✅ |
| Broker Detail      | ✅ | ✅ |
| Allocation         | ✅ | ✅ governance |
| Coaching Workspace | ✅ | — |
| Trip Planner       | ✅ | — |
| Leadership View    | — | ✅ default |
| Data Quality       | ✅ | ✅ |

---

## 2. Core Workflows

### W1 — Start-of-Week Portfolio Triage
Portfolio Overview → KPI cards → scan Alerts → Scatterplot clusters → drill Broker Detail → Coaching Workspace (pre-populated "Who to Call") → Trip Planner.

### W2 — Sales Lag Alert
Alert fires → Broker Detail → KPI trends → Drivers panel → Recommended Actions with reason codes → Schedule Coaching → Log action.

### W3 — Retention Risk Shift
Alert fires → Broker Detail → Risk Signals (lapse, grievance, book) → Recommended Actions → Coaching prep → 2-week follow-up.

### W4 — Lead/Event Allocation
Allocation page → eligibility rules → decision + reason codes → Fairness distribution chart → SL override if disputed → outcome tracking.

### W5 — Coaching Prep
Coaching Workspace → "Who to Call" ranked list → select broker → Talking Points (praise/concern/action) → Conversation Framework → log notes → set follow-up.

### W6 — Trip Planning
Trip Planner → geo cluster map → select cluster → broker list → visit agenda → schedule visits → export itinerary.

---

## 3. Screen Specifications

### S1 — Portfolio Overview (BM)
**Goal**: Under 60 seconds, know portfolio health and where to focus.
**Components**: KPI Header (6 cards), Alerts Center, Filter Bar (chips), Prioritized Broker Table (sortable, sparklines, risk badges), Segmentation Scatterplot.
**States**: Loading skeleton, empty filters, data quality warning banner.
**Actions**: Filter, sort, click broker → detail, dismiss alert, export CSV.

### S2 — Segmentation & Journey Map
**Goal**: Understand journey stage distribution and benchmark performance.
**Components**: Journey Stage Funnel (clickable stages), Stage vs Benchmark bar chart, Segment cards, Scatterplot (filtered).
**States**: Loading, empty stage, selected stage detail panel.
**Actions**: Click stage/segment to filter, compare benchmarks, drill to broker.

### S3 — Broker Detail
**Goal**: Full broker picture — performance, risk, what to do next.
**Components**: Header card (name, segment, stage, health score), KPI Trend Small Multiples (6x sparkline charts), Risk Signals & Drivers panel, Recommended Actions (with reason codes + complete), Coaching Prompts (sentiment-coded), Activity Log + Notes.
**States**: Broker not found, data quality warnings on KPIs.
**Actions**: Complete action, save note, navigate to coaching.

### S4 — Lead & Event Allocation
**Goal**: Transparency in allocation decisions and fair distribution.
**Components**: Status summary cards (4), Allocation Queue (expandable), Eligibility Rules, Reason Codes, Fairness Distribution chart, Outcome Tracker.
**States**: No pending, stale data warning.
**Actions**: Filter by status, expand decision detail, SL override.

### S5 — Coaching Workspace
**Goal**: Efficient coaching prep with data-driven talking points.
**Components**: "Who to Call" ranked list, Broker Context Card, Talking Points (sentiment-coded), Conversation Framework (praise → concern → action), Conversation Logger.
**States**: All caught up, broker selected.
**Actions**: Select broker, view full detail, log conversation, mark complete.

### S6 — Trip Planner
**Goal**: Cluster high-impact brokers for efficient travel.
**Components**: Geo Cluster Map (clickable pins), Cluster Ranking, Broker list per cluster, Visit Agenda.
**States**: No high-priority brokers, cluster selected.
**Actions**: Select cluster, view broker, schedule visits, export itinerary.

### S7 — Leadership View (SL)
**Goal**: Normalized BM performance comparison and intervention identification.
**Components**: Intervention Flags banner, Performance Heatmap (BMs × KPIs), BM Comparison bar chart, Performance Radar (per BM).
**States**: No selection, BM selected.
**Actions**: Click BM row → radar, drill to portfolio.

### S8 — Data Quality & Integrity
**Goal**: Understand data reliability, gaps, and impact.
**Components**: Confidence Scores (overall + per category), Severity filters, Issues list (expandable), Flagged Brokers list.
**States**: All clean, filtered empty.
**Actions**: Filter, expand issue detail, acknowledge.

---

## 4. Design System

### Brand
- **Primary**: Aetna purple (`#6b21d6` core, `#f5f0ff` surface)
- **Accent**: Warm orange (`#f08000`) for highlights
- **Surfaces**: White / `#f8f9fc` / `#f1f3f8`
- **Borders**: `#e8ecf2` subtle, `#d0d6e1` default
- **Text**: `#1a1e2e` primary, `#4a5068` secondary, `#6e7590` tertiary, `#9ca3b8` placeholder
- **Status**: Success `#0d8a4a`, Warning `#c27800`, Danger `#c9233a`, Info `#1a6dcc`

### Typography
- Font: Inter (system-ui fallback)
- Base: 15px
- Weight: 400 body, 600 semibold, 800 extrabold headings

### Component Library
| Component | Purpose |
|-----------|---------|
| `AppShell` | Sidebar nav + main content area |
| `FilterBar` | Chip-based multi-select filters |
| `KPIHeader` | Row of metric cards with trends |
| `AlertsCenter` | Expandable alert list with severity |
| `SegmentationScatterplot` | Interactive scatter (navigation aid) |
| `JourneyStagePanel` | Funnel with clickable stages |
| `TrendSparkline` | Inline mini line chart |
| `RiskBadge` | Color + icon risk indicator |
| `DataQualityBadges` | Confidence + flag indicators |

---

## 5. Visualizations

1. **Segmentation Scatterplot** — Sales × Lapse, size = book, color = segment. Quadrant labels. Click to drill.
2. **Journey Stage Funnel** — Horizontal bar stages with counts, clickable, benchmark comparison.
3. **KPI Trend Small Multiples** — 12-week sparklines per KPI with benchmark reference.
4. **Leadership Heatmap** — BMs × KPIs color-coded matrix.
5. **Performance Radar** — Per-BM polygon chart vs benchmark.
6. **Alert Center** — Severity-coded expandable list with reason codes.

---

## 6. Microcopy

**Alerts**: "Sarah Anderson's new sales are down 35% MoM. Lead conversion and CTM activity have both declined."
**Recommendations**: "Schedule a coaching call — lead conversion has dropped and there's been no outreach in 6 weeks."
**Empty states**: "No brokers match your current filters. Try broadening your criteria." / "All caught up! No urgent coaching needed this week."
**Explainability tooltips**: "Risk scoring: lapse trend (40%) · grievance (20%) · production decline (25%) · activity gap (15%)"

---

## 7. Accessibility

- WCAG 2.1 AA target
- Color never sole indicator (icons + patterns + labels)
- 4.5:1 contrast minimum for text
- `focus-ring` class on all interactive elements
- Skip-to-content link
- ARIA landmarks, labels, live regions for alerts
- `prefers-reduced-motion` respected
- Charts have keyboard navigation + tooltips
- Tables use semantic `<th>` / `<td>` with scope

---

## 8. Success Metrics

| Pain Point | Metric | Target |
|---|---|---|
| No prioritization | Time from login to first action | < 90s |
| Diagnosis across dashboards | Screens to diagnose sales lag | ≤ 2 |
| No journey framework | BMs using journey stages | > 70% in 3mo |
| Multi-geo opacity | SL time to find underperformer | < 2 min |
| Allocation disputes | Dispute rate reduction | 50% |
| Unstructured coaching | Sessions with structured prep | > 80% |
| Admin burden | BM admin time per week | -40% |
| Recommendation adoption | Actions taken within 48h | > 60% |

---

## 9. Open Questions

1. Sub-role permissions (regional BM, senior BM)?
2. Notification channels beyond in-app (email, Slack)?
3. Journey stage assignment — rule-based or BM judgment?
4. AI/ML infrastructure for V1 recommendations?
5. CRM sync for coaching notes?
6. Trip planner scope — full route optimization or cluster view?
7. Data refresh cadence (real-time, daily, weekly)?
8. Mobile/field use priority for V1?
