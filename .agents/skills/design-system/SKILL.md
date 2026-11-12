---
name: design-system
description: Three-color theme architecture (Primary Blue, Light Blue / Accent, Canvas Neutral Slate) with global CSS classes for buttons, cards, forms, tables, and tabs across light and dark modes.
---

# School ERP Three-Color Design System & Global Theme Standards

This skill defines the enterprise design system for the School ERP client application. It enforces a cohesive **Three-Color Theme Architecture** with unified semantic CSS classes, eliminating fragmented inline utility classes and guaranteeing pixel-perfect aesthetics in both **Light Mode** and **Dark Mode**.

---

## 1. The Core 3-Color Palette Architecture

The application design is strictly anchored on three balanced color roles:

```
┌────────────────────────────────────────────────────────────────────────┐
│  1. PRIMARY BRAND BLUE      2. LIGHT BLUE / ACCENT     3. CANVAS SLATE │
│  #2563eb / #3b82f6          #0284c7 / #38bdf8          #ffffff / #131d2e│
│  (Main Actions, Focus)      (Secondary, Glow, Tabs)    (Cards, Surfaces)│
└────────────────────────────────────────────────────────────────────────┘
```

### Color 1: Primary Brand Blue (Enterprise Foundation)
- **Purpose**: Key calls-to-action (CTAs), primary navigation anchors, active states, active tab fills, focus rings.
- **Light Mode**: `#2563eb` (Royal Blue) | Hover: `#1d4ed8` | Active: `#1e40af`
- **Dark Mode**: `#3b82f6` (Electric Blue) | Hover: `#2563eb`
- **Tokens**:
  - `--color-primary`: Main blue
  - `--color-primary-hover`: Darker/richer blue for hover
  - `--color-primary-subtle`: Very soft blue tint (`#eff6ff` in light, `rgba(59,130,246,0.16)` in dark)
  - `--color-primary-border`: Soft blue outline (`#bfdbfe` in light, `rgba(59,130,246,0.35)` in dark)
  - `--color-primary-text`: Pure white text `#ffffff`

### Color 2: Light Blue / Sky Accent (Harmonious Contrast)
- **Purpose**: Secondary action buttons, active indicator badges, soft icon backdrops, secondary tab pills, subtle hover borders.
- **Light Mode**: `#eff6ff` background tint, `#0284c7` text, `#bae6fd` border
- **Dark Mode**: `rgba(56,189,248,0.15)` background tint, `#7dd3fc` text, `rgba(56,189,248,0.3)` border
- **Tokens**:
  - `--color-accent`: Cyan / Light Blue
  - `--color-accent-subtle`: Subtle background tint
  - `--color-accent-border`: Soft border
  - `--color-accent-text`: High-contrast readable accent text

### Color 3: Canvas Neutral & Surface Slate (Crisp Structure)
- **Purpose**: Page backgrounds, clean elevated cards, table surfaces, input controls, dividers, typography.
- **Light Mode**:
  - Canvas / Page: `#f8fafc` (Ultra-clean slate tint)
  - Card / Surface: `#ffffff` (Pure crisp white with subtle elevation)
  - Subtle Surface: `#f1f5f9` (Light gray for table headers and card footers)
  - Border: `#e2e8f0` (Crisp separation)
  - Text Main: `#0f172a` (Deep slate heading)
  - Text Sub / Muted: `#475569` and `#94a3b8`
- **Dark Mode**:
  - Canvas / Page: `#0b0f19` (Deep background)
  - Card / Surface: `#131d2e` (Elevated dark navy surface)
  - Subtle Surface: `#172338` (Table headers, card footers)
  - Border: `#1e293b` (Subtle boundary line)
  - Text Main: `#f8fafc` (Crisp white heading)
  - Text Sub / Muted: `#94a3b8` and `#64748b`

---

## 2. Reusable Semantic CSS Classes (Global `@apply` Architecture)

All components MUST use these unified classes defined in `frontend/src/styles.css` rather than long strings of ad-hoc utility classes.

### Buttons (`.app-btn-*`)
| Class | Role | Visual Specs |
|---|---|---|
| `.app-btn-primary` | Main CTA | Primary Blue background, white text, subtle elevation shadow, scale on active |
| `.app-btn-secondary` | Secondary action | Light Blue tint background, Blue text and border |
| `.app-btn-accent` | Sky accent action | Cyan tint background, Sky text and border |
| `.app-btn-outline` | Low-emphasis action | Surface background with neutral border |
| `.app-btn-ghost` | Inline / icon action | Transparent background, subtle hover highlight |
| `.app-btn-danger` | Destructive action | Rose tint background, red text and border |
| `.app-btn-icon` | Square icon button | `w-8 h-8 rounded-lg` with hover tint |
| `.app-btn-sm` | Small sizing modifier | Compact padding and smaller font size |

```html
<!-- Example Button Usage -->
<button class="app-btn-primary">
  <i class="ri-add-line"></i>
  <span>Add Custom Field</span>
</button>

<button class="app-btn-secondary">
  <i class="ri-restart-line"></i>
  <span>Reset Defaults</span>
</button>

<button class="app-btn-outline">
  <i class="ri-eye-line"></i>
  <span>Show Live Preview</span>
</button>
```

---

### Cards & Surfaces (`.app-card`, `.app-stat-card`)
| Class | Role | Behavior |
|---|---|---|
| `.app-card` | Container card | Adaptive white (light) / navy (dark) with subtle border & shadow |
| `.app-card-elevated` | Floating card | Stronger hover and shadow elevation |
| `.app-card-header` | Card title bar | Padded header with border divider |
| `.app-card-body` | Main body | Padded space with default spacing |
| `.app-card-footer` | Action footer | Subtle gray/slate background bar |
| `.app-stat-card` | Metric tile | Clean tile with icon box, label, and large value |

```html
<!-- Example Metric / Stat Card -->
<div class="app-stat-card">
  <div class="app-stat-icon app-stat-icon-blue">
    <i class="ri-list-check"></i>
  </div>
  <div>
    <p class="app-stat-label">Total Configured</p>
    <p class="app-stat-value">17 <span class="app-stat-unit">fields</span></p>
  </div>
</div>
```

---

### Form Controls & Filter Bars (`.app-input`, `.app-filter-bar`)
| Class | Role | Description |
|---|---|---|
| `.app-filter-bar` | Filter container | Capsule box housing search bar and filters |
| `.app-search-wrapper` | Search input holder | Relative positioned wrapper for search icon + input |
| `.app-search-input` | Search bar | Styled input with left padding for search icon |
| `.app-search-icon` | Search icon | Positioned inside search wrapper |
| `.app-input` | Text inputs | Standard inputs with blue focus ring |
| `.app-select` | Select dropdown | Clean dropdown matching input styles |
| `.app-switch-btn` | Toggle pill | Interactive switch button (Required / Visibility) |
| `.app-switch-thumb` | Toggle circle | Inner moving switch circle |

```html
<!-- Example Filter Bar -->
<div class="app-filter-bar">
  <div class="app-search-wrapper">
    <i class="ri-search-line app-search-icon"></i>
    <input type="text" [(ngModel)]="searchQuery" placeholder="Filter fields..." class="app-search-input" />
  </div>
  <select [(ngModel)]="selectedGrade" class="app-select">
    <option value="">All Classes</option>
  </select>
</div>
```

---

### Data Tables (`.app-table-*`)
| Class | Role | Description |
|---|---|---|
| `.app-table-wrapper` | Scrollable table shell | Rounded-2xl card with overflow-x auto |
| `.app-table` | Table element | `w-full text-left border-collapse text-sm` |
| `.app-table-thead` | Table header row | Subtle background, uppercase tracking |
| `.app-table-th` | Header cells | `py-3.5 px-4 font-semibold` |
| `.app-table-tbody` | Body | Divided rows with clean borders |
| `.app-table-tr` | Table row | Hover highlight (`hover:bg-slate-50` / `hover:bg-slate-800/40`) |
| `.app-table-td` | Data cell | High-contrast text adapting to light/dark |

```html
<!-- Example Table -->
<div class="app-table-wrapper">
  <table class="app-table">
    <thead class="app-table-thead">
      <tr>
        <th class="app-table-th">Field Label</th>
        <th class="app-table-th">Data Type</th>
        <th class="app-table-th text-center">Required Status</th>
      </tr>
    </thead>
    <tbody class="app-table-tbody">
      <tr class="app-table-tr">
        <td class="app-table-td font-medium">First Name</td>
        <td class="app-table-td"><span class="app-badge app-badge-primary">TEXT</span></td>
        <td class="app-table-td text-center">...</td>
      </tr>
    </tbody>
  </table>
</div>
```

---

### Tabs Navigation (`.app-tab-*`)
| Class | Role | Description |
|---|---|---|
| `.app-tab-container` | Tab capsule | Capsule bar container holding tabs |
| `.app-tab-btn` | Inactive tab | Clean muted text with subtle hover effect |
| `.app-tab-btn-active` | Active tab | Primary Blue background with white text |
| `.app-tab-pill` | Badge inside tab | Semi-transparent tag inside active or inactive tab |

```html
<!-- Example Tabs Bar -->
<div class="app-tab-container">
  <button (click)="setTab('TEACHER')" [class]="activeTab() === 'TEACHER' ? 'app-tab-btn-active' : 'app-tab-btn'">
    <i class="ri-user-star-line"></i>
    <span>Teacher Form Fields</span>
    <span class="app-tab-pill">Faculty</span>
  </button>
  <button (click)="setTab('STUDENT')" [class]="activeTab() === 'STUDENT' ? 'app-tab-btn-active' : 'app-tab-btn'">
    <i class="ri-graduation-cap-line"></i>
    <span>Student Form Fields</span>
    <span class="app-tab-pill">Scholars</span>
  </button>
</div>
```

---

### Badges & Status Pills (`.app-badge-*`)
| Class | Background & Text | Use Case |
|---|---|---|
| `.app-badge-primary` | Light Blue tint + Blue text | Standard system types, codes |
| `.app-badge-accent` | Cyan tint + Cyan text | Special indicators, categories |
| `.app-badge-neutral` | Slate gray tint + Slate text | Inactive, draft, default items |
| `.app-badge-success` | Emerald tint + Emerald text | Active, Visible, Completed |
| `.app-badge-danger` | Rose tint + Rose text | Required, Error, Inactive |
| `.app-badge-warning` | Amber tint + Amber text | Pending, Warning |
| `.app-badge-purple` | Purple tint + Purple text | Custom attributes, tenant extensions |

---

### Sidebar Navigation (`.app-sidebar-*`)
| Class | Role | Visual Specs |
|---|---|---|
| `.app-sidebar` | Main aside container | Elevated surface background, crisp right border, smooth width transition |
| `.app-sidebar-header` | Synchronized brand bar | 80px (h-20) height matching navbar, flex header with bottom border |
| `.app-sidebar-logo-tile` | Brand emblem | Gradient Primary Blue tile (`#2563eb` to `#1d4ed8`), engraved white icon, glow shadow |
| `.app-sidebar-search-box` | Quick jump container | Soft slate background, subtle border, Primary Blue focus ring with subtle glow |
| `.app-sidebar-item` | Top-level menu link/button | Rounded 12px pill, hover highlight, Primary Blue fill when active |
| `.app-sidebar-icon-box` | Micro-tile icon wrapper | 32x32px square tile; transforms to Primary Blue with shadow when active |
| `.app-sidebar-tree-container` | Submenu connector | Connected 2px vertical tree line with left padding |
| `.app-sidebar-subitem` | Submenu child link | Clean rounded 8px link, smooth hover transition |
| `.app-sidebar-bullet` | Tree indicator dot | Micro bullet that expands and rings in Primary Blue when active |
| `.app-sidebar-system-card` | Academic status widget | Live green pulse dot with term info and support shortcut |
| `.app-sidebar-user-card` | Executive user pill | Profile avatar with presence dot, user info, role badge, and quick logout |

---

## 3. Strict Rules for Light Mode & Dark Mode Integrity

1. **NO Hardcoded Dark Slate in Markup**:
   - ❌ Never write `bg-slate-900`, `bg-slate-800`, `text-white`, `border-slate-800` directly into component HTML.
   - ✅ Always use `.app-card`, `.app-stat-card`, `.app-input`, `.app-table-wrapper`, or variables `var(--color-surface)`.

2. **Contrast Guarantees**:
   - In **Light Mode**:
     - Cards and tables are `#ffffff` (crisp white) with `#e2e8f0` borders.
     - Headings are `#0f172a` (dark charcoal/slate), text is `#475569`.
     - Primary actions are `#2563eb` with crisp white text.
     - Secondary actions are `#eff6ff` with `#1d4ed8` text.
   - In **Dark Mode**:
     - Cards and tables switch smoothly to `#131d2e` with `#1e293b` borders.
     - Headings are `#f8fafc`, text is `#94a3b8`.
     - Primary blue accents glow with proper elevation.

3. **No Component-Level CSS Clutter**:
   - Do NOT add redundant `.css` or `.scss` inside individual components.
   - All shared design tokens and components belong strictly in `frontend/src/styles.css`.

---

## 4. Academic Calendar Architecture & UI Standards

The Academic Calendar module provides institutional schedule governance across light and dark modes, adhering to the 3-color design philosophy.

### 4.1 Layout Architecture (3-Panel Unified Composition)
```
┌─────────────────┬──────────────────────────────────────────────┬──────────────────┐
│ LEFT SUB-PANEL  │ CENTER MAIN CALENDAR AREA                    │ RIGHT SUB-PANEL  │
│                 │                                              │                  │
│ • Mini Calendar │ • Top Navigation (< Today [Month] >)         │ • Feature Widget │
│   (M T W T F S S│ • View Tabs (Month | Agenda) & Print Button  │   (Rankings)     │
│ • Event Types   │ • 7-Column Grid (MON-SUN) with Event Pills   │ • Upcoming List  │
│   Checklist     │   or Chronological Agenda Feed               │ • Selected Day   │
│ • Status Filters│ • Quick Add "+" trigger on Cell Hover        │   Inspector      │
└─────────────────┴──────────────────────────────────────────────┴──────────────────┘
```

### 4.2 Calendar Grid & Cell Standards
1. **Column Headers**: `MON`, `TUE`, `WED`, `THU`, `FRI`, `SAT`, `SUN` with uppercase font, tracked letters, subtle neutral surface backdrop (`bg-slate-50/70` in Light, `bg-slate-800/40` in Dark).
2. **Day Number Badging**:
   - **Selected Day**: Solid Primary Blue circle (`bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold text-xs shadow-sm`).
   - **Current Day (Today)**: Soft Primary Blue badge (`bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold border border-blue-300 dark:border-blue-800`).
   - **Other Month Days**: Muted slate text (`text-slate-400 dark:text-slate-600`).
3. **Event Pills**:
   - Compact height, rounded 6px border, truncated title, optional time indicator, colored event-type dot.
   - Micro-interaction: Hover glow and pointer cursor opening the Slide-Over Event Drawer.

### 4.3 Semantic Event Type Color Coding
| Event Type | Dot & Accent Color | Badge Background (Light / Dark) | Text Color |
|---|---|---|---|
| `HOLIDAY` | Cyan `#06b6d4` | `bg-cyan-50` / `bg-cyan-950/40` | `text-cyan-700` / `text-cyan-300` |
| `ACTIVITY` | Emerald `#10b981` | `bg-emerald-50` / `bg-emerald-950/40` | `text-emerald-700` / `text-emerald-300` |
| `EXAM` | Amber `#f59e0b` | `bg-amber-50` / `bg-amber-950/40` | `text-amber-700` / `text-amber-300` |
| `PTM` | Primary Blue `#2563eb` | `bg-blue-50` / `bg-blue-950/40` | `text-blue-700` / `text-blue-300` |
| `MEETING` | Purple `#8b5cf6` | `bg-purple-50` / `bg-purple-950/40` | `text-purple-700` / `text-purple-300` |
| `SPORTS` | Teal `#14b8a6` | `bg-teal-50` / `bg-teal-950/40` | `text-teal-700` / `text-teal-300` |
| `OTHER` | Neutral Slate `#64748b` | `bg-slate-100` / `bg-slate-800` | `text-slate-700` / `text-slate-300` |

### 4.4 Slide-Over Event Drawer Pattern
For adding or editing schedule records:
- **Right Slide-Over Transition**: Smooth backdrop overlay with `animate-slide-left`.
- **Grouped Visual Hierarchy**:
  1. `EVENT DETAILS`: Title (mandatory), Description (multiline), Event Type dropdown.
  2. `DATE & TIME`: Start date, End date, All-day checkbox toggle, conditional start & end time pickers.
  3. `TARGETING`: Target audience (All School, Specific Classes, Staff, Parents, Students), Campus & Academic Session assignment, Class & Section scoping, Venue location.
- **Action Footers**: Destructive Delete action (when editing existing event), Neutral Cancel button, and Primary Blue Save action.

### 4.5 Agenda View & Printability
- **Agenda View**: Chronological grouping with calendar day tiles, audience chips, and direct publish/draft toggles.
- **Print Mode (`@media print`)**: Automatically suppresses navigation bars, search inputs, KPI widgets, and drawers, producing high-contrast paper and PDF calendar sheets.

### 4.6 Full View Mode & Panel Collapse Standards
- **Full Width Container**: Main application body stretches across wide screens (`w-full max-w-[1920px] mx-auto`) rather than constraining rich data calendars and tables to arbitrary 1280px (`max-w-7xl`).
- **Full View Mode Toggle**:
  - Activated via toolbar button `Full View` / `Exit Full View` (`ri-fullscreen-line` / `ri-fullscreen-exit-line`).
  - Temporarily collapses both Left (mini-calendar/filters) and Right (selected day/upcoming) side panels, expanding the Center Calendar Grid to occupy 100% of the display.
  - Cell height dynamically increases to `min-h-[128px]`, rendering up to 6 events per cell with expanded titles, timestamps, and locations before grouping into `+more`.
- **Granular Panel Collapse & Restore**:
  - Each side panel features an inline collapse chevron (`ri-arrow-left-double-line` / `ri-arrow-right-double-line`).
  - When collapsed, subtle restore pill buttons (`Filters & Mini Cal` and `Day Details`) remain docked at the respective edges for one-click re-expansion.
- **Global Fullscreen Integration**:
  - Fullscreen toggle in Navbar (`ri-fullscreen-line`) integrates with the HTML5 Fullscreen API for kiosk and auditorium display modes.

---

## 5. Shifts Module Architecture & UI Standards

The Shifts module governs academic school shifts (morning, evening, custom timings) and late arrival thresholds.

### 5.1 Overview KPI Metric Cards Pattern
A unified header container with 5 metric tiles, each featuring a semantic 4px vertical accent bar on the left edge:
1. `TOTAL`: Indigo accent (`bg-indigo-600`), total configured shifts.
2. `ACTIVE`: Emerald accent (`bg-emerald-500`), shifts currently active for session scheduling.
3. `INACTIVE`: Amber accent (`bg-amber-500`), dormant or seasonal shifts.
4. `ARCHIVED`: Neutral Slate accent (`bg-slate-400`), soft-deleted/retired records.
5. `IN VIEW`: Primary Blue accent (`bg-blue-600`), shifts matching current filters and search text.

### 5.2 Action Toolbar & Filter Chips Standard
- **Top Row**:
  - Search input with clear button (`Search shifts...`).
  - Single-icon primary button: `<i class="ri-add-line"></i> <span>Add Shift</span>` (Strictly avoided duplicate literal plus in text).
  - Utility actions: `Views · Default`, `Columns`, `Reports`, `Export` (CSV), `Import`, Print (`ri-printer-line`), Refresh (`ri-refresh-line` with spin indicator), and More menu.
- **Bottom Filter Chips Row**:
  - `ARCHIVED`: `Hide Archived` (default), `Show Archived`, `Only Archived`.
  - `VISIBILITY`: `Active View` (default), `All Statuses`, `Inactive View`.
  - Dynamic selected item count (`X selected`).

### 5.3 Shifts Data Table Specifications
- **Columns**:
  - `[ ]` Select-all & per-row checkbox.
  - `SHIFT`: Bold primary title (`Shift - 1`, `Morning Shift`), optional code badge.
  - `TYPE`: Text chip (`Morning`, `Evening`, `Custom` or `—`).
  - `HOURS`: Formatted 12-hour duration range (`07:30 AM - 01:30 PM` or `—`).
  - `STATUS`: Pill badge (`Active` in soft emerald, `Inactive` in amber, `Archived` in slate).
  - Row Action menu (`⋮`): Edit Shift, Toggle Status, Archive/Restore, Delete.
- **Pagination Footer**: `0 selected · X visible`, Rows per page dropdown (`25`, `50`, `100`), page stepper.

### 5.4 Shift Form Modal Specifications (2-Column Grid)
- **Modal Header**: `Add Shift` or `Edit Shift` with `✕` dismiss button.
- **Form Controls (2-column layout)**:
  1. `Shift Name *`: Text input (`Shift - 1`, `Morning Shift`).
  2. `Shift Type *`: Dropdown with `Morning`, `Evening`, `Custom`.
  3. `Start Time *`: Time control with trailing clock icon (`ri-time-line`).
  4. `End Time *`: Time control with trailing clock icon (`ri-time-line`).
  5. `Late Threshold *`: Time control with trailing clock icon (`ri-time-line`).
  6. `Status *`: Dropdown with `Active`, `Inactive`.
- **Modal Footer**: Cancel button (neutral slate outline), Submit button (Primary Blue CTA with loading spinner).

---

## 6. Academic Structure: Rooms, Houses, Subject Categories, and Subjects Architecture

The Academic Structure sub-system configures physical facilities, pastoral grouping, and curriculum course cataloging.

### 6.1 Rooms Module (`/school-setup/rooms`)
- **Breadcrumb & Header**: `School Setup / Rooms` with title, subtitle, and primary `Add Room` action button.
- **Notice Banner**: Documents architectural state: *"Room master will move to database SSOT in a later sprint. Period Sets now live in the database."*
- **Table Columns**:
  - `[ ]` Select-all & per-row checkbox.
  - `NUMBER`: Room code/number (e.g. `101`, `LAB-A`).
  - `NAME`: Descriptive room label (e.g. `Science Lab 1`, `Senior Auditorium`).
  - `TYPE`: Categorization (`Classroom`, `Laboratory`, `Auditorium`, `Library`, `Staff Room`, `Sports Facility`, `Conference Hall`, `Other`).
  - `CAPACITY`: Seating capacity integer (e.g. `40`, `120`).
  - `STATUS`: Semantic status pill (`Active` / `Inactive`).
  - Row Action menu (`⋮`): Edit Room, Toggle Status, Delete.
- **Modal Specifications**: Clean centered modal with Room Number, Room Name, Type select, Capacity number, and Status.

### 6.2 Houses Module (`/school-setup/houses`)
- **Breadcrumb & Header**: `School Setup / Houses` with `Help — step by step` pill and `Add House` CTA button.
- **Overview KPI Cards Bar**: 5 semantic metric tiles with 4px vertical accent borders:
  1. `TOTAL`: Indigo accent (`bg-indigo-600`), total school houses.
  2. `ACTIVE`: Emerald accent (`bg-emerald-500`), active houses.
  3. `INACTIVE`: Amber accent (`bg-amber-500`), dormant houses.
  4. `ARCHIVED`: Slate accent (`bg-slate-400`), archived houses.
  5. `IN VIEW`: Primary Blue accent (`bg-blue-600`), houses matching active search and filters.
- **Filter Chips Toolbar**:
  - Top row: Search input (`Search houses...`), `+ Add House`, `Views · Default`, `Columns`, `Reports`, `Export`, `Import`, Print, Refresh.
  - Bottom row: `ARCHIVED` (`Hide Archived`, `Show Archived`, `Only Archived`), `VISIBILITY` (`Active View`, `All`, `Inactive View`).
- **Table Columns**: `HOUSE` (bold title), `COLOR` (rendered color swatch badge with hex e.g. `#2563eb`), `MENTOR` (teacher/faculty name or `—`), `STATUS` (`Active` / `Inactive` / `Archived`).
- **Add/Edit House Modal**:
  - 2-Column layout: House Name * (text), Color * (hex input with live color indicator), Mentor (text), Status * (Active / Inactive).

### 6.3 Subject Categories Module (`/school-setup/subject-categories`)
- **Breadcrumb & Header**: `School Setup / Subject Categories` with `Help — step by step` button and `+ Add Category` button.
- **Information Banner**: Context box explaining: *"Categories classify subjects as Core, Elective, Co-curricular, or Language. Assign categories on the Subjects master and in Curriculum Templates."* with clickable router link to `/school-setup/subjects`.
- **4-Column Category Cards Grid**:
  - Renders 4 primary curriculum classifications: `Core`, `Elective`, `Co-curricular`, and `Language`.
  - Each card displays category title, code tag (`core`, `elective`, `co_curricular`, `language`), optional description, subject count badge, and quick `View →` router link filtering Subjects by category.
- **Dialog Modals**:
  - Add / Edit Category dialog (Name, Code, Description, Display Order, Status).
  - Delete confirmation dialog.
  - Step-by-Step Help modal explaining pedagogical stream grouping.

### 6.4 Subjects Module (`/school-setup/subjects`)
- **Breadcrumb & Header**: `School Setup / Subjects` with title and description.
- **Search Box Container**: Dedicated search card with `Search` label and wide input: `Search subjects by code or name...`.
- **Toolbar & Filter Chips**:
  - Category filter pills (`All Categories`, `Core`, `Elective`, `Co-curricular`, `Language`).
  - `+ Add Subject` single-plus primary CTA.
  - `Views · All Subjects` dropdown (`All Subjects`, `Active Only`, `Archived Only`).
  - `Columns` customization modal trigger.
  - CSV Export & Refresh buttons.
- **Table Specifications**:
  - Columns: `[ ]`, `CODE` (pill box e.g. `Eng`), `SUBJECT NAME` (`English`), `SHORT NAME` (`Eng`), `CATEGORY` (`Core`), `STATUS` (`Active`), `DESCRIPTION`, and action menu `⋮`.
  - Actions: Edit Subject (slides open drawer), Mark Active/Inactive, Archive/Restore, Delete.
- **Slide-Over Drawer Standard ("Create Subject" / "Edit Subject")**:
  - Right slide-over drawer with backdrop blur.
  - Header: Title (`Create Subject` or `Edit Subject`), subtitle (`Add a curriculum subject`), close `✕` button.
  - Body:
    1. `Subject Code *`: Input (`e.g. MATH`).
    2. `Subject Name *`: Input (`e.g. Mathematics`).
    3. `Short Name`: Input (`e.g. Math`).
    4. `Category`: Select dropdown dynamically populated from active categories.
    5. `Status *`: Select dropdown (`Active`, `Inactive`).
    6. `Description`: Multiline textarea (`Optional description`).
  - Footer: Cancel button and Primary Blue CTA (`+ Create Subject` / `Save Changes`).

---

## 7. School Setup Complete Academic Structure & Masters (Screenshots 1-4)

### 7.1 Sidebar Navigation Architecture & Subgroup Headers
The School Setup sidebar navigation enforces strict two-tier visual categorization to organize comprehensive administrative operations cleanly:

1. **`ACADEMIC STRUCTURE`**:
   - `Academic Sessions` (`/school-setup/academic-sessions`)
   - `Campuses` (`/school-setup/campuses`)
   - `Classes` (`/school-setup/classes`)
   - `Sections` (`/school-setup/sections`)
   - `Streams` (`/school-setup/streams`)
   - `Number Series` (`/school-setup/number-series`)
   - `Working Days` (`/school-setup/working-days`)
   - `Holidays` (`/school-setup/holidays`)
   - `Academic Calendar` (`/school-setup/academic-calendar`)
   - `Shifts` (`/school-setup/shifts`)
   - `Rooms` (`/school-setup/rooms`)
   - `Houses` (`/school-setup/houses`)
   - `Subject Categories` (`/school-setup/subject-categories`)
   - `Subjects` (`/school-setup/subjects`)
   - `Subject Mapping` (`/school-setup/subject-mapping`)
   - `Curriculum Templates` (`/school-setup/curriculum-templates`)
   - `Promotion Wizard` (`/school-setup/promotion-wizard`)

2. **`MASTERS & ASSIGNMENTS`**:
   - `Master Data` (`/school-setup/master-data`)
   - `HR Masters` (`/school-setup/hr-masters`)
   - `Academic Assignments` (`/school-setup/academic-assignments`)

- **Visual Subgroup Styling**:
  - Rendered with `text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500 px-3 pt-3 pb-1 border-t border-slate-100 dark:border-slate-800/80 mt-2 first:mt-0 first:border-t-0`.

---

### 7.2 Subject Mapping Module (`/school-setup/subject-mapping`)
- **Breadcrumb & Header**: `School Setup / Subject Mapping` with title and explanation banner: *"Map subjects to the class once. Select a section, then assign one teacher per subject. Extra teachers show as Extra — delete the extra row, or clear leftover class teachers."*
- **Filter Bar Container**:
  - 5 responsive dropdown filters:
    1. `Academic Session`: Populated from active sessions (defaults to current session).
    2. `Campus`: Populated from organization campuses.
    3. `Shift`: Populated from school shifts (e.g. `Morning`, `Evening`, `Shift 1`).
    4. `Class`: Class level selector (`Select class`, `Nursery`, `Grade 1`, etc.).
    5. `Section`: Defaults to `Class catalogue (all sections)` or a specific section (`Section A`, `Section B`).
  - Action Button: `Load Existing Mapping` (Primary Blue secondary button with reload icon).
- **Interactive Mapping Table**:
  - `SUBJECT`: Badged subject code and full title.
  - `CATEGORY`: Core, Elective, Co-curricular, Language pill.
  - `TEACHER`: Select dropdown with all active faculty members. Single teacher per primary row; additional teachers tagged with `(Extra)`.
  - `PERIODS / WEEK`: Number stepper / input.
  - `EXAM`: Toggle checkbox (`Include in Exam`).
  - `ASSESSMENT`: Theory / Practical / Grading Only selector.
  - `ACTIONS`: Delete row, "+ Add Extra Teacher" trigger.
- **Top Actions & Bulk Operations**:
  - `+ Add Subject to Class` button opens modal to pick any unassigned subject from the curriculum catalog.
  - `Save Mappings` button saves all configured rows via GraphQL in a single atomic transaction.

---

### 7.3 Curriculum Templates Module (`/school-setup/curriculum-templates`)
- **Breadcrumb & Header**: `School Setup / Curriculum Templates` with title: *"Academic Engine — define class curricula and one-click apply to generate Subject Mapping for all sections."*
- **Blueprint Template Library**:
  - 11 pre-configured curriculum blueprints as selectable pill chips:
    - `CBSE Nursery`, `CBSE KG`, `Montessori Nursery`, `Montessori KG`, `State Board Primary`, `ICSE Primary`, `CBSE LKG`, `CBSE UKG`, `CBSE Grade 1`, `International Curriculum`, `Custom Template`.
  - Clicking any blueprint opens the clone form pre-populated with standard subjects, weekly period loads, and exam flags.
- **Workload Session Box**: Allows filtering and previewing templates mapped to a selected academic year.
- **Quick Links Panel**: Fast navigation to `Subject Mapping` and `Promotion Wizard`.
- **Clone / Edit Template Form**:
  - Fields: `Code` (kebab-case code), `Name` (descriptive label), `Board` (CBSE, ICSE, Montessori, IB, State Board, Other), `Class` (target class level or `Any class`), `Description`.
  - Interactive Subjects Table:
    - Columns: `SUBJECT CODE`, `SUBJECT NAME`, `TEACHER ASSIGNMENT RULE`, `WEEKLY PERIODS`, `CATEGORY`, `EXAM`, `ASSESSMENT`, `ACTIONS`.
    - `+ Add Subject` row trigger.
- **Templates Master Table**:
  - Search input, `Views` (Default, Active, Archived), `Columns`, `Export`, `Import`, Print, Refresh.
  - Columns: `TEMPLATE NAME`, `CODE`, `BOARD`, `CLASS`, `SUBJECTS COUNT`, `STATUS`, `ACTIONS` (Apply to Class, Clone, Edit, Archive, Delete).
- **One-Click Apply Modal**:
  - Allows selecting Target Academic Session, Campus, and Class Level.
  - Generates full Subject Mappings across sections instantaneously.

---

### 7.4 Academic Promotion Wizard (`/school-setup/promotion-wizard`)
- **Breadcrumb & Header**: `School Setup / Promotion Wizard` with subtitle: *"Year-end rollover wizard to promote students, duplicate curriculum structures, and transition academic sessions safely."*
- **Rollover Configuration Card**:
  - `From Session`: Select source academic session (e.g. `2025-26`).
  - `To Session`: Select destination academic session (e.g. `2026-27`).
  - `Source Class`: Select source class or `All classes`.
  - `Target Class`: Select target class or `All classes`.
  - `Campus`: Select campus or `All campuses`.
- **9 Granular Promotion Options (Checkboxes)**:
  1. `Copy Subject Mapping` (checked by default): Duplicates class-to-subject mappings to target session.
  2. `Copy Teacher Assignments` (checked by default): Retains assigned faculty for corresponding subjects.
  3. `Copy Bell Schedule / Timetable Period Sets`: Migrates period time slots and break durations.
  4. `Copy Examination Structure`: Carries forward grade scales, exam terms, and weightages.
  5. `Roll Over Student Cohorts`: Advances passing students to the next grade level according to promotion criteria.
  6. `Transfer Fee Structures & Discounts`: Replicates fee heads, installments, and concession rules.
  7. `Retain House & Cohort Allocations`: Preserves student house memberships across years.
  8. `Duplicate Calendar Milestone Templates`: Copies annual events, terms, and standard observances.
  9. `Archive Completed Academic Year Records`: Safely marks previous session records as historical/archived.
- **Action Controls**:
  - `Dry Run / Simulation`: Validates cohort promotion rules and reports anticipated roll counts without writing database changes.
  - `Run Academic Promotion`: Executes atomic rollover with comprehensive error recovery and logging.
- **Audit Logs Table**:
  - Columns: `RUN DATE`, `FROM SESSION`, `TO SESSION`, `SCOPE`, `STATUS` (`Success` / `Partial` / `Failed`), `RECORDS PROMOTED`, `SUMMARY`.

---

### 7.5 Supplementary School Setup Modules
- **Streams (`/school-setup/streams`)**:
  - Manages senior secondary academic streams (`Science`, `Commerce`, `Arts / Humanities`, `Vocational`).
  - Supports stream code, title, display order, active toggle, and archiving.
- **Sections (`/school-setup/sections`)**:
  - Cohort section management (`Section A`, `Section B`, etc.) with display order, capacity (max student cap), and active status.
- **Master Data (`/school-setup/master-data`)**:
  - Centralized launchpad with categorized stat cards navigating to all 17 School Setup sub-modules.
- **HR Masters (`/school-setup/hr-masters`)**:
  - Unified administration hub for faculty designations, departments, employee types, and shift assignments.
- **Academic Assignments (`/school-setup/academic-assignments`)**:
  - Quick assignment hub linking Class Teachers, Subject Teachers, and House Mentors.

