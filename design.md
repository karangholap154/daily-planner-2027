# Daymark design system

Source of truth for every Daymark page and component. It is based on the approved dashboard (desktop, mobile and style boards).
Stack: Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Supabase.

---

## 1. Principles

1. **Today first.** Every page answers "what needs me now?" before showing history or analytics.
2. **Calm, data-rich.** Use space and type size for hierarchy, not decoration. No gradients, glows or heavy shadows.
3. **Colour means something.** Never use a status colour as decoration.
4. **Honest numbers.** Every score, total or projection shows its period and what it is based on.
5. **Low friction.** Common records take one tap to open and as few fields as possible.
6. **Private by default.** Journal text and mood never appear outside the Journal.

The signature element is the **day line** (section 8.1). Keep other surfaces quiet around it.

---

## 2. Colour

### 2.1 Tokens

| Token | Name | Light | Dark | Use |
|---|---|---|---|---|
| `--bg` | Chart mist / Pure black | `#edf1f5` | `#000000` | Page ground, tag fill, active nav |
| `--card` | Surface / Charcoal | `#ffffff` | `#111111` | Sheets, sidebar, tab bar, dialogs |
| `--line` | Rule | `#d9e0e8` | `#262626` | Row dividers, progress tracks |
| `--ink` | Deep navy / Off-white | `#10233f` | `#f5f5f5` | Primary text |
| `--mut` | Slate / Neutral grey | `#56657a` | `#a3a3a3` | Secondary text |
| `--acc` | Cobalt | `#2447c8` | `#93aaff` | Actions, links, focus, main data series |
| `--on-acc` | | `#ffffff` | `#000000` | Text on cobalt |
| `--bad` | Signal red | `#b8321a` | `#ff9a84` | Overdue, errors, destructive |
| `--ok` | Channel green | `#137053` | `#66d0ac` | Completion, positive change |
| `--hero` | Fresh blue / Header black | `#1d4ed8` | `#161616` | Page header band |
| `--now` | Buoy yellow | `#f2b72e` | `#f2b72e` | "Now" marker, primary button on header band |

Header band values: text `#ffffff`; secondary `#e2ecff` (light) / `#b8b8b8` (dark); event block `#eef4ff` with `#10233f` text (light) / `#e8e8e8` with `#0a0a0a` text (dark).

### 2.2 Chart colours

Use in this order: cobalt `var(--acc)`, green `var(--ok)`, amber `#a86f00`, grey `#8593a8`.

The dashboard mockup uses a lighter amber (`#d99a14`). It is only 2.45:1 on white, so use `#a86f00` in code. Always pair a colour with a text label or value. Never use red for a category.

### 2.3 Rules

- Yellow is never text on a light surface. Text on yellow is always `#10233f`.
- One filled primary button per view region.
- Do not signal status by colour alone. "2 days late" is written out, not just red.

---

## 3. Typography

| Family | Role | Weights |
|---|---|---|
| **Bricolage Grotesque** | Page titles, section titles, key figures, wordmark | 500, 700 |
| **Instrument Sans** | Body, forms, tables, buttons, navigation | 400, 500, 600 |

### 3.1 Scale

| Style | Size / line height | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 34 / 1.1 (mobile 28) | 700 | -0.025em | Page title |
| `metric` | 34 / 1.0 | 700 | -0.03em | Key figure |
| `title` | 18 / 1.45 | 700 | -0.01em | Section title |
| `body` | 14 / 1.45 | 400 | 0 | Default |
| `button` | 13.5 | 600 | 0 | Buttons |
| `note` | 12.5 / 1.45 | 400 | 0 | Meta, help text |
| `tag` | 12 | 600 | 0 | Status tags |
| `tab` | 11 | 600 | 0 | Mobile tab labels |

- Use `font-variant-numeric: tabular-nums` across the app.
- Sentence case everywhere. No all-caps labels.
- Keep running text under 75 characters per line.

---

## 4. Space, shape and depth

**Spacing (px):** 6, 8, 12, 14, 18, 22, 28.

| Context | Value |
|---|---|
| Gap inside a section | 12 |
| Gap between sections | 18 desktop, 12 mobile |
| Section padding | 22 |
| Main padding | 22 desktop, 14 mobile |
| Header band padding | 26 × 28 desktop, 20 mobile |

| Radius | Value | Applies to |
|---|---|---|
| `xs` | 4 | Habit squares, bars |
| `sm` | 6 | Tags |
| `md` | 10 | Timeline blocks |
| `lg` | 12 | Buttons, inputs, nav items |
| `xl` | 20 | Sheets, dialogs |
| `2xl` | 24 | Header band |

**Depth:** surfaces separate by colour contrast, with no card borders or shadows. Only floating layers (menu, dialog, popover, toast) get a shadow: `0 12px 32px rgb(10 20 36 / 0.18)`.

---

## 5. Layout

### 5.1 App shell

| Width | Navigation | Content |
|---|---|---|
| ≥ 900px | Sidebar, 208px, `--card` | Fluid, max 1280px |
| < 900px | Bottom tab bar | Single column |

- **Sidebar:** wordmark, then Dashboard, Calendar, Tasks, Habits, Goals, Finance, Career, Learning, Health, Journal, Weekly review. Settings sits at the bottom (not yet drawn in the mockup).
- **Tab bar:** Today, Calendar, Add, Tasks, More. "More" holds every other destination.
- Search and notifications live at the top right of the header band (not yet drawn).

### 5.2 Grid

- Cards: `repeat(auto-fit, minmax(290px, 1fr))`, gap 18.
- Primary with side rail: `minmax(0, 1.7fr) minmax(0, 1fr)`.
- Left-align text. Right-align numbers and row meta.

### 5.3 Page templates

| Template | Structure | Pages |
|---|---|---|
| **Overview** | Header band, primary + rail, summary grid | Dashboard, Finance, Career, Learning, Health |
| **List** | Compact header, filter bar, one sheet of rows | Tasks, Habits, Goals, Expenses, Applications |
| **Calendar** | Compact header, Day / Week / Month switch, full-width sheet | Calendar, Journal calendar |
| **Detail** | Compact header, main sheet + facts rail | Goal, Application, Technology |
| **Editor** | Single column, max 680px | Journal entry, Settings |
| **Report** | Header band with score, category sheets | Weekly review |

**Compact header:** the same navy band with title, one line of context and at most two buttons. No day line.

---

## 6. Components

### 6.1 Sheet (section container)

`--card` fill, radius 20, padding 22, column with gap 12. Header row: title on the left, period or count on the right in `note` style. Do not nest sheets.

### 6.2 Row

Minimum height 44, top border `1px var(--line)`, space between. Left: control and title, with an optional `note` underneath. Right: meta or tag.

### 6.3 Buttons

| Variant | Style | Use |
|---|---|---|
| Primary | `--acc` fill, `--on-acc` text | Main action on light surfaces |
| Primary on navy | `--now` fill, navy text | Main action in the header |
| Secondary | Transparent, `1px var(--line)` | Other actions |
| Secondary on navy | Transparent, `1px rgb(255 255 255 / .25)` | Header secondary |
| Destructive | `--bad` text and border | Delete; always confirm |
| Ghost | No border | Tabs, icon actions |

Height 44, padding 0 16, radius 12. Label with verb and object: "Add task", "Log weight".

### 6.4 Tags

Padding 3 × 9, radius 6, `--bg` fill, 12/600. Red text for overdue only; otherwise ink.

### 6.5 Checkbox task

20px box, `--acc` when checked, 12px gap. The whole label is clickable. Done: line-through and `--mut`. Offer "Undo" in the toast.

### 6.6 Progress

- **Bar:** 8px high, radius 4, `--line` track. Label above with value on the right.
- **Split bar:** 2px gaps, legend with amounts below.
- **Habit week:** 14px squares, radius 4, 6px gap. Done is `--ok`, not done is `--line`. A skipped day needs its own look: a 2px `--ok` outline with no fill.
- **Score ring:** 96px, 9px stroke, `--acc`, figure centred. Always list the category breakdown beside it.

### 6.7 Metric

`metric` figure, then unit or context in `note`, then change in `--ok` or `--bad`. Judge the colour by the user's goal, not the sign: weight going down is not always good. With no goal set, use `--mut`.

### 6.8 Navigation item

Height 42, 18px icon, 12px gap, radius 12. Default `--mut` 500. Active: `--bg` fill, `--ink` 600, `aria-current="page"`.

### 6.9 Forms

- Label above the field. Height 44, radius 12, `1px var(--mut)` (the `input` token), `--card` fill.
- Help and error text below in `note`. Errors use `--bad` and say how to fix the problem.
- Quick add opens a dialog on desktop and a bottom sheet on mobile.
- Show only required fields first; put the rest under "More details".

### 6.10 Tables

Header in `note` style, 44px rows, `--line` dividers, numbers right-aligned. On mobile, turn each row into a two-line list item.

### 6.11 Icons

24px viewBox, 1.8 stroke, no fill, `currentColor`, shown at 18px. In code use `lucide-react` with `strokeWidth={1.8}`. No emoji.

---

## 7. States

| State | Pattern |
|---|---|
| Loading | Skeleton rows in `--line`, same height as real rows |
| Empty | One sentence plus one button: "No expenses this month. Add expense" |
| Error | What failed, then "Try again". Keep typed input |
| Success | Toast using the action's verb: "Task added" |
| Not enough data | Say so and explain the effect, as the score sheet does |
| Session expired | Dialog with "Sign in again"; keep unsaved text |
| Hover | Rows and nav get `--bg` fill |
| Focus | `2px solid var(--acc)`, offset 2px. On navy use `--now` |
| Disabled | 45% opacity, not clickable |

---

## 8. Data display

### 8.1 Day line

- Range 06:00 to 23:00. Position = `(minutes - 360) / 1020 × 100%`.
- Block width follows duration, with a minimum of about 110px so the label fits. The mockup draws blocks wider than true scale.
- Stack overlapping blocks in two lanes.
- "Now" is a 2px `--now` rule, updated each minute in the user's timezone.
- Items outside the range appear as "Earlier" or "Later" counts.
- Below 900px, replace it with an agenda list.

### 8.2 Charts (Recharts)

2px line, 12% area fill, no 3D. Label axes and units, show the date range, and provide a text summary for screen readers.

### 8.3 Formats

- Money: `₹18,400` with `Intl.NumberFormat('en-IN')`; read currency from user preferences.
- Dates: "Mon 28" in rows, "Friday, 25 December" in headers.
- Time: 24-hour, `19:00`.

---

## 9. Accessibility and motion

- Text contrast at least 4.5:1; graphics and controls at least 3:1. Check new colour pairs in both themes.
- `--line` is for decoration only. Use `--mut` for input and secondary button borders where the edge is needed to identify the control.
- Touch targets at least 44 × 44.
- Full keyboard support; icon-only buttons need `aria-label`.
- Motion only in response to an action, 150 to 200ms, ease-out. Respect `prefers-reduced-motion`.

---

## 10. Implementation

### 10.1 Fonts (`app/layout.tsx`)

```tsx
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="bg-background font-sans text-foreground tabular-nums">{children}</body>
    </html>
  );
}
```

### 10.2 Theme (`app/globals.css`, Tailwind v4)

```css
@import "tailwindcss";
@custom-variant dark (&:is(.dark *));

:root {
  --background: #edf1f5;
  --foreground: #10233f;
  --card: #ffffff;
  --card-foreground: #10233f;
  --popover: #ffffff;
  --popover-foreground: #10233f;
  --primary: #2447c8;
  --primary-foreground: #ffffff;
  --secondary: #edf1f5;
  --secondary-foreground: #10233f;
  --muted: #edf1f5;
  --muted-foreground: #56657a;
  --accent: #edf1f5;            /* shadcn hover surface, not cobalt */
  --accent-foreground: #10233f;
  --destructive: #b8321a;
  --success: #137053;
  --border: #d9e0e8;
  --input: #56657a;
  --ring: #2447c8;
  --hero: #1d4ed8;
  --hero-foreground: #ffffff;
  --hero-muted: #e2ecff;
  --hero-event: #eef4ff;
  --hero-event-foreground: #10233f;
  --now: #f2b72e;
  --now-foreground: #10233f;
  --chart-1: #2447c8;
  --chart-2: #137053;
  --chart-3: #a86f00;
  --chart-4: #8593a8;
}

.dark {
  --background: #000000;
  --foreground: #f5f5f5;
  --card: #111111;
  --card-foreground: #f5f5f5;
  --popover: #111111;
  --popover-foreground: #f5f5f5;
  --primary: #93aaff;
  --primary-foreground: #000000;
  --secondary: #1c1c1c;
  --secondary-foreground: #f5f5f5;
  --muted: #1c1c1c;
  --muted-foreground: #a3a3a3;
  --accent: #1c1c1c;
  --accent-foreground: #f5f5f5;
  --destructive: #ff9a84;
  --success: #66d0ac;
  --border: #262626;
  --input: #8c8c8c;
  --ring: #93aaff;
  --hero: #161616;
  --hero-foreground: #ffffff;
  --hero-muted: #b8b8b8;
  --hero-event: #e8e8e8;
  --hero-event-foreground: #0a0a0a;
  --now: #f2b72e;
  --now-foreground: #0a0a0a;
  --chart-1: #93aaff;
  --chart-2: #66d0ac;
  --chart-3: #a86f00;
  --chart-4: #8c8c8c;
}

@theme inline {
  --font-sans: var(--font-instrument);
  --font-display: var(--font-bricolage);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-success: var(--success);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-hero: var(--hero);
  --color-hero-foreground: var(--hero-foreground);
  --color-hero-muted: var(--hero-muted);
  --color-hero-event: var(--hero-event);
  --color-hero-event-foreground: var(--hero-event-foreground);
  --color-now: var(--now);
  --color-now-foreground: var(--now-foreground);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 12px;
  --radius-xl: 20px;
  --radius-2xl: 24px;
}
```

### 10.3 Base component

```tsx
export function Sheet({ title, meta, children }: {
  title: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-[22px]">
      <header className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
        {meta && <span className="text-[12.5px] text-muted-foreground">{meta}</span>}
      </header>
      {children}
    </section>
  );
}
```

shadcn/ui already has a component named `Sheet` (a slide-over panel). Put this one in `components/daymark/` and rename it `Panel` if you install both.

### 10.4 Suggested structure

```text
components/
  ui/          shadcn primitives, themed by the tokens
  daymark/     panel, row, page-header, day-line, metric,
               progress-bar, habit-week, score-ring, empty-state
  shell/       sidebar, tab-bar, quick-add
```

---

## 11. Checklist for every new page

- [ ] Uses one template from 5.3
- [ ] Uses tokens only, no one-off hex values
- [ ] Works in light and dark
- [ ] Works at 390px and 1440px
- [ ] Has loading, empty, error and success states
- [ ] Keyboard and focus checked
- [ ] Journal content does not leak into it