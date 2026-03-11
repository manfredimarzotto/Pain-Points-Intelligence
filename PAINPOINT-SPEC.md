# PainPoint — Customer Pain Point Intelligence Platform
## Product Spec for Claude Code Implementation

---

## Overview
Build a React web application called **PainPoint** — a pain point intelligence layer that sits between customer-facing teams (PMs, Customer Success) and engineering. It captures unstructured feedback from customer conversations, extracts and clusters pain points, and generates engineer-ready briefs.

**Target user context**: B2B SaaS / fintech company (alternative investments). Sample data should reflect this domain — think GP/LP operations, fund admin, client onboarding, reporting workflows, compliance.

---

## Users & Roles

| Role | Permissions |
|------|------------|
| **Product Manager** | Full access. Inputs pain points, orchestrates clusters, reviews AI groupings, overrides/refines, generates engineer briefs |
| **Customer Success** | Inputs pain points from client check-ins. Can view clusters but cannot edit them |
| **Engineer** | Read-only. Views finalised briefs only |

For the MVP, implement a simple role switcher in the top nav (dropdown: PM / CS / Engineer) that toggles what the user can see and do. No auth required.

---

## Core Workflow

```
CS/PM logs call notes or transcript
        ↓
AI extracts individual pain points (mocked)
        ↓
Pain points land in Kanban "New" column
        ↓
PM validates, tags severity
        ↓
AI auto-clusters by theme (mocked)
        ↓
PM reviews clusters — can rename, merge, split, reassign
        ↓
PM generates engineer brief per cluster
        ↓
Engineer views brief
```

---

## Input Methods

### Method 1: Paste Full Call Transcript
- Large textarea where user pastes a full call transcript
- On submit, the mock AI returns 3–5 extracted pain points with auto-assigned severity
- Each extracted pain point is shown in a review step where the PM/CS can edit, delete, or add more before confirming

### Method 2: Free-Text Call Notes
- Simpler textarea for pasting summarised call notes
- User manually enters individual pain points (add multiple via a repeating input field)

### Metadata captured on every submission:
- **Customer name** (text input, required)
- **Customer segment** (dropdown: Enterprise / Mid-Market / SMB)
- **ARR** (number input, optional — in $k)
- **Submitter name** (text input)
- **Submitter role** (auto-filled from role switcher: PM or CS)
- **Date** (auto-filled, editable)
- **Source type** (auto-detected: Transcript or Call Notes)

---

## PM Orchestration View — 3 Tabs

Tab labels should include live count badges, e.g. "Kanban (12)" · "Clusters (4)" · "Matrix"

### Tab 1: Kanban Board
Columns representing pain point lifecycle stages:
- **New** — freshly submitted, unreviewed
- **Validated** — PM has confirmed this is a real, actionable pain point
- **Clustered** — assigned to a theme cluster
- **Briefed** — included in a generated engineer brief
- **Shipped** — the feature addressing this pain point has been built

**Layout**: Flat layout with NO background fill on columns. Columns separated by subtle 1px vertical dividers only. Column headers are uppercase, 11px, letterspaced (+0.05em), secondary text colour. Each column header shows item count in parentheses.

Each card shows: pain point text (truncated to 2 lines), customer name, severity dot (no label, just colour), time ago (e.g. "3d ago").

Cards are draggable between columns. Clicking a card opens a detail side panel with full text, metadata, and cluster assignment.

### Tab 2: Cluster Dashboard
- Grid of cluster cards (2 columns on desktop), each showing:
  - Cluster theme name (editable inline by PM — click to edit)
  - Number of pain points in cluster
  - Frequency score (count of unique customers mentioning this theme)
  - Total ARR impacted (sum of ARR from affected customers)
  - Top 3 customer names as small avatar-like initials circles
  - Severity breakdown as a small horizontal stacked bar (red/amber/green proportional segments, no labels — just visual)
- PM actions: rename cluster, merge two clusters, split a cluster, reassign a pain point to a different cluster
- Button to "Generate Brief" per cluster

### Tab 3: Prioritisation Matrix
- Scatter/bubble plot:
  - X-axis: Frequency (number of unique customers)
  - Y-axis: Revenue impact (total ARR)
  - Bubble size: total number of individual pain points
  - Bubble label: cluster theme name
- **Visual treatment**: Strip ALL gridlines. Minimal axis labels in secondary text colour, positioned outside the plot area. Bubbles use the accent colour at 30% opacity with a solid 1.5px stroke. On hover: bubble scales up 1.1x with a soft glow (`filter: drop-shadow(0 0 8px rgba(0,0,0,0.12))`), tooltip appears with cluster name, count, and ARR.
- Clicking a bubble navigates to that cluster's detail view
- Implement using Recharts (ScatterChart) with heavy customisation to strip default styling

---

## Engineer Brief View

When a PM clicks "Generate Brief" on a cluster, produce a structured document containing:

1. **Theme Title** — the cluster name, displayed as a large heading
2. **Pain Point Summary** — a synthesised 2–3 sentence narrative describing the core problem (mocked)
3. **Customer Quotes** — 2–4 verbatim excerpts pulled from the original pain point text submissions, displayed in a blockquote style with a left border accent
4. **Suggested User Stories** — 2–3 user stories in standard format: "As a [persona], I want [goal], so that [benefit]" with bullet-point acceptance criteria (mocked). Each story in its own card.
5. **Affected Customer Segments** — clean minimal table showing segment breakdown + total ARR at stake. No heavy table borders — use only bottom-border on rows.
6. **Sources** — list of original submissions with customer name, date, submitter, and the original text

The brief should be viewable as a clean, printable page with generous whitespace and clear visual hierarchy. Include a "Copy to Clipboard" button that copies the brief as formatted markdown.

Engineers (when role is set to Engineer) see ONLY the list of generated briefs — they cannot access the Kanban, clusters, or raw pain points. The brief list view should show cards with: theme title, date generated, number of pain points, total ARR impacted. Clicking opens the full brief.

---

## Mock AI Behaviour

Since we are not wiring up the Anthropic API for the MVP, implement mock functions that return realistic, deterministic data. All mock data should be themed around **alternative investments / fintech** (Vega's domain).

### Mock: Extract Pain Points from Transcript
When a user pastes any text into the transcript input, return these sample extracted pain points:

```json
[
  {
    "text": "Capital call notices are sent as PDFs via email and there's no way to track which LPs have actually acknowledged receipt",
    "severity": "high"
  },
  {
    "text": "The quarterly reporting process takes 3 weeks because data has to be manually pulled from 4 different systems",
    "severity": "high"
  },
  {
    "text": "LP onboarding requires filling out the same KYC information multiple times across different fund subscriptions",
    "severity": "medium"
  },
  {
    "text": "There's no centralised view of investor commitments across funds — the IR team maintains separate spreadsheets per fund",
    "severity": "medium"
  },
  {
    "text": "Distribution waterfall calculations are done in Excel and take days to verify before sending to investors",
    "severity": "high"
  }
]
```

### Mock: Auto-Cluster Pain Points
When PM triggers clustering, group existing pain points into themes. Use these sample clusters:

```json
[
  {
    "name": "LP Communication & Notices",
    "description": "Pain points related to investor communications, capital call notices, and distribution notices"
  },
  {
    "name": "Reporting & Data Aggregation",
    "description": "Issues with quarterly reporting, data silos, and manual data reconciliation across systems"
  },
  {
    "name": "Investor Onboarding & KYC",
    "description": "Friction in LP onboarding, subscription documents, and repeated KYC/AML processes"
  },
  {
    "name": "Portfolio Analytics & Calculations",
    "description": "Challenges with waterfall calculations, NAV computations, and performance reporting"
  }
]
```

### Mock: Generate Brief Summary
For any cluster, return a realistic synthesised narrative. Example for "Reporting & Data Aggregation":

```
"Asset managers are spending 2–3 weeks per quarter manually aggregating data across fund admin platforms, custodians, and internal systems to produce investor reports. The lack of a unified data layer means IR teams resort to spreadsheet-based workflows that are error-prone and don't scale as fund count grows. Multiple GPs cited this as the primary bottleneck preventing them from launching new fund products."
```

### Mock: Generate User Stories
Example for "Reporting & Data Aggregation":

```json
[
  {
    "story": "As an IR manager, I want a single dashboard showing consolidated fund performance across all vehicles, so that I can generate quarterly reports without manually merging data from multiple sources",
    "acceptance": [
      "Dashboard pulls data from at least 3 connected source systems",
      "Quarterly report template auto-populates with latest data",
      "Export to PDF and Excel supported"
    ]
  },
  {
    "story": "As a fund controller, I want automated data reconciliation between our fund admin and internal records, so that I can identify discrepancies before they reach investor reports",
    "acceptance": [
      "Daily automated reconciliation runs",
      "Discrepancies flagged with severity level",
      "Audit trail of all reconciliation actions"
    ]
  }
]
```

---

## Design System

**Aesthetic**: Precision minimal — Linear, Notion, Vercel. Every pixel intentional. Monochrome-dominant with colour used sparingly and purposefully. Should feel like a designer built it, not a developer.

### Typography
- **Font**: Import Geist from `https://cdn.jsdelivr.net/npm/geist@1.0.0/dist/fonts/geist-sans/Geist-Variable.woff2` — or fall back to `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` if loading fails
- **Headings**: Geist, 500 weight, tight letter-spacing (-0.025em), `#0A0A0A`
- **Body**: Geist, 400 weight, `#171717`, 14px base, line-height 1.6
- **Labels & metadata**: 400 weight, `#737373`, 12px, uppercase where used for column headers with letterspacing +0.05em
- **Monospace** (for ARR values, counts): `'Geist Mono', 'SF Mono', 'Menlo', monospace`, 13px

### Colour Palette — Monochrome-First
- **Background**: `#FAFAFA`
- **Surface/Cards**: `#FFFFFF`
- **Borders**: `rgba(0, 0, 0, 0.06)` — barely visible, structural only
- **Text primary**: `#0A0A0A`
- **Text secondary**: `#6B6B6B`
- **Text tertiary/disabled**: `#A3A3A3`
- **Accent** (used sparingly — active tab underline, primary CTA, focus rings only): `#171717` (near-black). The app is essentially monochrome.
- **Severity High**: `#E5484D`
- **Severity Medium**: `#F5A623`
- **Severity Low**: `#46A758`
- **Hover surfaces**: `rgba(0, 0, 0, 0.03)`
- **Active/selected surfaces**: `rgba(0, 0, 0, 0.05)`

Colour is reserved ONLY for: severity indicators, the primary CTA button, and data visualisation in the matrix. Everything else is greyscale.

### Card Treatment
- **No visible borders by default**. Cards use shadow only: `0 0 0 1px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.04)`
- **Hover**: `0 0 0 1px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.06)` + `translateY(-1px)`
- Border-radius: `10px`
- Padding: `16px 20px`
- No coloured borders, no left-stripe accents

### Buttons
- **Primary**: `#171717` background, white text, 7px border-radius, 13px font, 500 weight, padding `8px 16px`. Hover: `#2a2a2a`.
- **Secondary**: Transparent background, `1px solid rgba(0,0,0,0.1)` border, `#171717` text. Hover: `rgba(0,0,0,0.03)` background.
- **Ghost**: No border, no background, `#6B6B6B` text. Hover: `rgba(0,0,0,0.03)` background.
- All buttons: `transition: all 120ms ease`

### Badges (Severity)
- Small dot indicator (8px circle) beside text, not a pill. Colour-coded by severity.
- Where a text label is needed: 11px, 500 weight, severity colour for text, `rgba(severityColour, 0.08)` for background, 4px border-radius, padding `2px 8px`.

### Tabs
- **Underline style only**. No box, no background, no pill.
- Inactive: `#6B6B6B` text, no underline
- Active: `#0A0A0A` text, `2px solid #0A0A0A` underline (not accent colour — monochrome)
- Count badges next to tab labels: `#A3A3A3` text, 12px, inside parentheses
- Tab transitions: underline slides (not snaps) between tabs using a `transform: translateX()` on a pseudo-element

### Side Panel
- Slides in from right, `440px` wide
- Semi-transparent backdrop: `rgba(0, 0, 0, 0.2)` with `backdrop-filter: blur(2px)`
- Panel background: `#FFFFFF`
- Close button: ghost style, top-right
- Content has `32px` padding
- Transition: `transform 200ms cubic-bezier(0.16, 1, 0.3, 1)` (fast spring feel)

### Inputs
- Clean with `1px solid rgba(0,0,0,0.1)` border
- Border-radius: `8px`
- Padding: `10px 12px`
- Focus: `outline: none`, border becomes `1px solid #171717`, add `box-shadow: 0 0 0 3px rgba(0,0,0,0.06)`
- Placeholder text: `#A3A3A3`
- Textareas: same styling, min-height `120px`, resize vertical only

### Layout
- **Left sidebar**: `52px` wide, icon-only, tooltip labels on hover. Icons in `#6B6B6B`, active icon in `#0A0A0A` with a `rgba(0,0,0,0.05)` background circle. Sidebar has a `1px solid rgba(0,0,0,0.06)` right border.
- **Top bar**: `56px` height, app name "PainPoint" in 15px 600 weight, role switcher as a minimal dropdown, "+ New" button (primary style). Top bar has a `1px solid rgba(0,0,0,0.06)` bottom border.
- **Main content**: `max-width: 1200px`, centered with `auto` margins, padding `32px`

### Empty States
- Centered in content area
- Light illustration or icon (use lucide-react, rendered at 48px in `#D4D4D4`)
- Heading: 16px, 500 weight, `#171717`
- Subtext: 14px, `#6B6B6B`
- CTA button if applicable
- No lorem ipsum — write real copy relevant to the context (e.g. "No pain points yet. Submit your first customer call to get started.")

### Loading & Skeleton States
- Use skeleton pulse animations instead of spinners
- Skeleton blocks: `#F0F0F0` background with a shimmer animation (`@keyframes shimmer` — a left-to-right gradient sweep)
- Apply to cards, text lines, and charts while data loads from storage

### Micro-interactions & Polish
- **Keyboard shortcut**: `⌘K` (or `Ctrl+K`) opens a quick-action command palette (simple: "New Submission", "View Clusters", "View Briefs" as options). Display the `⌘K` hint subtly in the top bar.
- **Toast notifications**: Slide in from bottom-right for confirmations ("Pain point added", "Brief generated"). Auto-dismiss after 3s. Minimal: white background, small shadow, 13px text, no icon unless error.
- **Card drag feedback**: Dragged card reduces to 95% scale, 60% opacity. Drop target column gets a subtle `rgba(0,0,0,0.02)` background tint.
- **Number animations**: When ARR totals or counts update, animate the number change (count up/down over 300ms).
- **Scroll behaviour**: Kanban columns scroll independently (overflow-y auto with hidden scrollbar styling).
- **Tooltips**: Small, dark (`#171717` background, white text, 12px), 4px border-radius, appear after 400ms hover delay, 120ms fade-in.

---

## Data Model

```typescript
interface PainPoint {
  id: string;                    // UUID
  text: string;                  // The pain point description
  customerName: string;
  customerSegment: 'Enterprise' | 'Mid-Market' | 'SMB';
  arr: number | null;            // Annual revenue in $k
  submitterName: string;
  submitterRole: 'PM' | 'CS';
  sourceType: 'transcript' | 'call_notes';
  sourceText: string;            // Original pasted text
  severity: 'high' | 'medium' | 'low';
  status: 'new' | 'validated' | 'clustered' | 'briefed' | 'shipped';
  clusterId: string | null;
  createdAt: string;             // ISO date
}

interface Cluster {
  id: string;
  name: string;
  description: string;
  painPointIds: string[];
  createdAt: string;
}

interface Brief {
  id: string;
  clusterId: string;
  clusterName: string;
  summary: string;               // Synthesised narrative
  customerQuotes: string[];
  userStories: {
    story: string;
    acceptance: string[];
  }[];
  affectedSegments: {
    segment: string;
    customerCount: number;
    totalArr: number;
  }[];
  sources: {
    customerName: string;
    date: string;
    submitter: string;
    text: string;
  }[];
  createdAt: string;
}
```

---

## Persistent Storage

Use `window.storage` API for persistence across sessions:

```javascript
// Storage keys — batch into single keys to minimise calls:
await window.storage.set('painpoint-data', JSON.stringify({
  painPoints,
  clusters,
  briefs
}));

// Load on mount:
try {
  const result = await window.storage.get('painpoint-data');
  const data = result ? JSON.parse(result.value) : null;
} catch (error) {
  // Key doesn't exist — load sample data
}
```

Include a "Reset All Data" option accessible from a small gear icon in the sidebar. Confirm with a modal before clearing.

---

## Pre-loaded Sample Data

On first load (when storage is empty), populate with sample data so the app feels alive. Include:

- **10 sample pain points** across 4 customers:
  - "Meridian Capital Partners" (Enterprise, $2.4M ARR)
  - "Northstar Private Equity" (Enterprise, $1.8M ARR)
  - "Atlas Infrastructure Group" (Mid-Market, $680k ARR)
  - "Beacon Credit Fund" (SMB, $240k ARR)
- **4 sample clusters** already formed (matching the mock cluster themes)
- **1 sample brief** already generated (for "Reporting & Data Aggregation")
- Pain points distributed across Kanban stages: 3 in New, 2 in Validated, 3 in Clustered, 1 in Briefed, 1 in Shipped
- Mix of severities: 4 High, 4 Medium, 2 Low
- Mix of submitter roles: 6 from PM, 4 from CS

---

## File Structure

Build as a **single .jsx React artifact file**. All components, state management, mock data, and styles should be self-contained in one file.

Use only:
- React (useState, useEffect, useCallback, useRef)
- Recharts (for the prioritisation matrix scatter plot)
- Tailwind core utility classes supplemented by inline styles where Tailwind lacks specificity (e.g. custom shadows, backdrop-filter)
- lucide-react for icons (suggested icons: `MessageSquare`, `LayoutGrid`, `ScatterChart`, `FileText`, `Plus`, `X`, `ChevronDown`, `Search`, `Command`, `Settings`, `GripVertical`, `Copy`, `Check`, `AlertCircle`)

---

## Implementation Priority

Build in this order:
1. Data model + storage layer + sample data loader
2. Layout shell: sidebar, top bar, role switcher, tab navigation
3. Submission modal (both transcript and call notes modes with mock AI extraction)
4. Kanban board with drag-and-drop + card detail side panel
5. Cluster dashboard with PM editing actions (rename, merge, reassign)
6. Prioritisation matrix (Recharts scatter plot, heavily restyled)
7. Brief generation + brief detail view + copy-to-clipboard
8. Engineer role view (briefs list only)
9. Command palette (⌘K)
10. Polish: skeleton loading, toasts, empty states, transitions, number animations
