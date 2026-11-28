# Warmlist build spec

Warmlist is a personal CRM built from one person's LinkedIn data export. This file is its complete specification: the product, the design system, how the export is read, and how contacts are scored. To get a copy, a person gives this spec to Claude along with their export. Claude then builds Warmlist as a single artifact, and the person installs it as a desktop app.

The reference build has been used daily on a real export with thousands of connections and messages. Every number and rule below comes from that build.

---

## 1. What Warmlist is for

Warmlist answers three questions every morning:
- **Who is waiting on me?** The Inbox: conversations where the other person spoke last.
- **Who should I follow up with?** The Follow-ups list and the Reconnect list.
- **Who might buy?** Suggested leads, scored from what people actually wrote.

It feels like a calm, fast desktop tool. It is keyboard-friendly, instant with thousands of contacts, and quiet in colour. It has one owner and stays private to them.

---

## 2. How a build goes

1. **Read the export.** It is a `.zip` (or folder) named like `Basic_LinkedInDataExport_MM-DD-YYYY`. Read it in the code sandbox to learn the files present, the owner's name (from `Profile.csv`), rough counts, and which languages appear in `messages.csv`. This only tailors the build. None of the person's data goes into the artifact's source (see §3).
2. **Ask one question,** unless the person already answered it: *"What do you offer, and to whom?"* Turn the answer into a list of 8–20 interest keywords in every language found in the messages. Example: "leadership training for HR teams" gives training, workshop, coaching, course, program, pricing, quote, budget, proposal, plus the Arabic equivalents if the messages are partly Arabic. This keyword list is the only personal value that lives in the source.
3. **Build the artifact** as specified below: one page, with everything inline.
4. **Check the build against §8** by reading the code, and fix whatever fails. Pay most attention to the Inbox, which must show the selected conversation, and to the first row of every list, which must be fully visible.
5. **Publish it privately,** then tell the person three things in plain words:
   - Open it and click **Import LinkedIn export**, then choose the same zip.
   - To get a desktop app: open the artifact in the Claude app for Mac or Windows, then **Share → Install as app**.
   - Their data stays inside the app, and sharing the app's link never shares their contacts.
6. **Close with a short summary** of what was built and two or three ideas for changes they can ask for next, such as different lead keywords, a weekly digest, or a new column.

---

## 3. Privacy rules

These rules are what make Warmlist safe to share and safe to install:
- **The source holds no personal data.** No names, messages, emails, phone numbers, companies or counts from the export appear in the artifact's HTML or JS. If the owner shares the link, others see an empty Warmlist with an import screen. The lead keyword list from §2 is the one exception.
- **Data enters at runtime** through the in-app importer. The zip is read and parsed entirely inside the page.
- **Storage:**
  - Imported data (contacts, conversations, messages, invitations, signals) lives in the page's IndexedDB database `warmlist`. The page calls `navigator.storage.persist()` once after the first import.
  - The owner's own edits are kept separately, keyed by contact id. These are stage, follow-up date, tags, notes, manually added email or phone, and dismissals.
    - When the artifact's `db` capability is available, edits go in the owner's private subtree `data/users/<id>/…`. That way they survive a cleared browser and reach the installed app.
    - When `db` is not available, edits go in IndexedDB too.
  - A re-import replaces imported data and never touches edits (§7.8).
- **Claude features** (§5.10) run only when the owner clicks, and send only the one conversation or contact concerned.
- **No network requests** of its own: no CDNs, web fonts, analytics or remote images.

---

## 4. Platform

- **One artifact page.** It starts with `<meta charset="utf-8">`, so symbols like ⌘, · and → never turn into mojibake. CSS and JS are inline. Any framework the artifact platform provides built in is fine. Libraries are never fetched from a CDN at runtime.
- **Capabilities declared:** `db`, `user`, `sample`, `downloads`, `desktop`. Each one can resolve to `null` in some views, so the app works fully without any of them:
  - storage falls back to IndexedDB
  - AI buttons hide
  - downloads fall back to an `<a download>` link
  - `desktop` only makes "Install as app" available
  Nothing waits on a capability before first paint.
- **No desktop permissions are needed.** The app uses only what a browser can do, so installing it asks for nothing.
- **Unzipping uses the browser's built-in `DecompressionStream('deflate-raw')`.** Read the zip's central directory, then inflate each entry; method 8 is deflate and method 0 is stored. The import screen also accepts the individual CSV files, for people who already unzipped.
- **CSV parsing follows RFC 4180:** quoted fields, doubled quotes, newlines inside quotes, CRLF, and a leading BOM.
- **Scale:** it stays smooth at 10,000 contacts and 10,000 messages.
  - Long lists are virtualized: fixed row heights, only visible rows plus about 10 extra are rendered.
  - Column headers sit outside the scrolling element, or the first row is offset by the header's height. Either way, row 1 is fully visible when the list first appears.
  - Filtering and sorting happen in memory.
  - Import runs in chunks with a progress line ("Reading messages… 1,200 of 2,400") so the page never freezes.

---

## 5. Product

### 5.1 Layout
- **App shell:** a 248px sidebar on the `canvas` colour, and the main area flush beside it on `panel`, separated by a single 1px `border` hairline on the main area's left. The main area is not a floating card.
- **Sidebar, from top to bottom:**
  1. A 36px row with the owner's avatar (22px), their name (14px/500), and a `+` icon button for New contact (`C`).
  2. A **Search** button: full width, 32px, radius 8, `panel` background, `border` hairline, `shadow-xs`. It holds a search icon and "Search" in `faint`, with `⌘K` in a kbd at the right. It opens the command palette.
  3. **Nav items:** Inbox (count) and Follow-ups (count).
  4. A **Workspace** heading with Pipeline, Contacts and Companies.
  5. A **Discover** heading with Suggested leads (count) and Reconnect (count).
  6. A **Footer** with a top hairline: "1,240 contacts" (the import date goes in its tooltip), an Import/Backup menu button, and the theme toggle.
- **Nav items:** 32px tall, radius 8, `px-10`, icon-to-label gap 10px, 14px text. Labels are in `text` and icons in `muted` (dark labels, grey icons). Hover uses `hover` and the active item uses `selected`. Counts are 12px, `faint`, with tabular numbers.
- **Section headings:** 12px, weight 400, `faint`, with 20px space above.
- **Page header:** 48px tall with a bottom hairline and 16px side padding. It holds the view's icon (16px, `muted`), the title (14px/500), the count (13px, `faint`), and the actions at the right.
- **Toolbar** (Contacts only): 48px. Filter and Display ghost buttons sit on the left. On the right are a 240px search field and the view's one primary button, **New contact**.
- **Icons:** one outline icon set at 16px with a 1.5 stroke (Lucide-style). Never mix sets.

### 5.2 Contacts (the table)
- **Columns,** in order:
  - **Name** (280px): stage icon, a 20px avatar, then the name at 14px/400 in `text`.
  - **Title** (flexible).
  - **Tags** (220px; hidden below 1280px container width).
  - **Company** (176px; hidden below 900px, where it folds into the title cell as "title · company").
  - **Contact** (220px; hidden below 760px): the primary email, or the phone if there is no email.
  - **Connected** (112px; hidden below 1040px): month and year, with a small ↙ when they invited you.
  - **Activity** (96px): a strength icon plus the relative time of the last message.
  Title hides below 600px.
- **Grid:**
  - Every cell is a padded box (`0 12px`) with a right hairline, except the last.
  - Rows have a bottom hairline.
  - Header and rows share the same width definitions, so the dividers line up to the pixel.
- **Heights and text:**
  - The header is 36px, 13px, weight 400, `muted`.
  - Rows are 40px. Non-name cells are 13px `muted`.
  - Numbers are right-aligned and tabular.
- **Contact cell:**
  - The value is in `accent-ink`, underlined on hover (offset 3px, decoration at 40%).
  - Clicking copies it and shows the toast "Email copied" or "Phone copied". A `+N` in `faint` means more details are on file, and its tooltip lists them.
- **Tags** use the `.tag` chip.
- **Sticky footer:** 36px with a top hairline, built from the same cells as the header. It shows "{n} contacts" under Name and "{m} reachable" under Contact, where m is the number with an email or phone. 13px `faint`, tabular.
- **Sorting:** Name, Connected and Activity sort when the header is clicked. The active sort is in `text`.
- **Filter** (a popover): stage, strength, has contact info, tags. Active filters show as removable 28px chips below the toolbar.
- **Display** (a popover):
  - Group by: none, stage, strength or company. Group headers are 28px, sticky, with a label and count.
  - Order by: last interaction, connected date, name or lead score.
  - Property toggles for each optional column.
- **Clicking a row opens the contact page.** Hovering selects a row only on real mouse movement, so scrolling under a still cursor never steals the selection.

### 5.3 Inbox
- **Layout:** two panes. The list is 380px wide and the thread fills the rest.
- **Who appears:** every contact whose last message came from them and isn't marked done after it. Newest first.
- **List rows:**
  - Inset cards: each row is 64px, with an inner box of `margin 0 8px`, radius 10 and padding `0 12px`. No dividers. The list has 6px of padding at the top and bottom.
  - Inside: a 32px avatar; the name (14px/500) with small icons when an email or phone is on file; the message preview (13px `muted`, one line); and the relative time (12px `faint`, top-aligned).
  - The selected row uses `selected`.
- **Thread header:** 48px.
  - The name (14px/500) sits above the title (13px `muted`).
  - At the right:
    1. The stage as an icon and `.status` label, omitted when there is no stage.
    2. **View contact** (secondary).
    3. **Open on LinkedIn** (ghost).
    4. **Done** (primary, with an `E` kbd).
- **Selection:** when the Inbox opens, its first row is selected and that conversation fills the right pane. Clicking a row, or `J`/`K`, changes the selection and the pane updates at once. The pane is never empty while the list has rows. `↵` opens the full contact page.
- **Done** (`E`) removes the contact from the Inbox until they write again, and selects the next row.

### 5.4 Thread (shared by the Inbox and the contact page)
- **Column:** the messages sit in a centred column, at most 760px wide with 24px side padding.
- **Grouping:** consecutive messages from the same sender, on the same day, less than 5 minutes apart, form a group. Gaps are 4px inside a group and 16px between groups.
- **Avatar and time:** the 28px avatar and the time (12px `faint`, tabular) appear only beside the group's last bubble. The other bubbles get a 28px spacer.
- **Inbound** bubbles sit on the left with the contact's avatar and use `bubble-in`. **Outbound** bubbles sit on the right with the owner's avatar and use `bubble-out`.
- **Bubble box:**
  - Radius 14, padding `8px 12px`, max width `min(560px, 75%)`.
  - Whitespace is preserved and long words break.
  - Each bubble has `dir="auto"` with `text-align: start`. Arabic text aligns right inside its bubble, but the bubble's side never changes.
- **Inside a bubble:**
  - An InMail subject sits on top at 12px, 70% opacity.
  - Links are underlined and inherit the colour.
  - Attachments are chips with a `currentColor` border at 25%.
  - An empty body reads "No text" in `faint`, never italic.
- **Day separators:** the date (12px `faint`) between hairlines, with 16px above and below.

### 5.5 Contact page
- **Header bar:** 48px, with the breadcrumb "Inbox › Name" (or the view the person came from) on the left. On the right are "14 / 87" with up and down buttons to step through that list (`J`/`K`).
- **Main column** (max 720px, centred):
  1. A 44px avatar and the name (22px/500). Below them, "title · company" in `muted` and a LinkedIn link.
  2. An **Activity** heading.
  3. **Event rows:** 32px tall, with a 16px icon, the actor in `text`, the action in `muted`, any stage as icon plus `.status` (old → arrow → new), and the relative time (12px `faint`) at the right. Events include invitation sent or received (with its message), connected on LinkedIn, stage changes, and follow-up set. A dashed hairline separates events from the conversation.
  4. **The thread** (§5.4).
  5. **Notes:** cards on `field` with radius 10 and padding `10px 12px`, and a muted "Note · date" line.
  6. A note composer: a textarea `field` where `⌘↵` saves. Below it sits "N messages in history".
- **Properties sidebar:** 280px on the right with a left hairline. Each section has a 12px `faint` heading. The rows follow the details-card pattern: at least 36px tall, with the label in a fixed 120px column so a long value never overlaps it. Values may wrap, for example a list of signal chips, and wrapped values stay right-aligned. Otherwise: with a 16px `muted` icon and a 13px `muted` label on the left and a 13px `text` value on the right. The sections are:
  - **Properties:** Stage, Strength (bars plus "Weak · 1 message"), Follow-up, and Tags. These values open pickers; the trigger is right-aligned with a radius-8 hover area.
  - **Contact:** emails and phones, each with a source label: LinkedIn, Found in messages, or Added by you. Each copies on click. Includes "Add email" and "Add phone".
  - **Details:** Company, Position, Connected, Invited by, Source, Messages ("12 · 5 sent"), and Signals (chips).

### 5.6 Pipeline
- **Board columns:** Lead, Contacted, In talks and Client. Each column is on `canvas` with radius 14 and 8px padding. Its 36px header shows the stage icon, the label (13px/500) and the count in `faint`.
- **Cards:** `elevated`, radius 10, a hairline border, `shadow-xs`, 12px padding. Each shows the name (14px) and title (13px `muted`). Cards can be dragged between columns, which sets the stage.
- **Toggle:** a segmented board/list toggle in the header, made of two icon buttons on a `field` track. The active one uses `panel`.
- **Empty state:** "Accept suggested leads (G then L) or press S on any contact."

### 5.7 Suggested leads, Follow-ups, Reconnect
- **Display:** simple lists with 40px rows (stage icon, avatar, name, title in `muted`, and the reason at the right in `faint`). Their rules are in §7.7.
- **Suggested leads** is a triage list:
  - **A** accepts: the stage becomes Lead and the next row is selected.
  - **Backspace** dismisses the contact, which stays dismissed until a new signal appears.
  - Each row shows its strongest signal, such as "Asked about pricing · Mar 2026".
- **Follow-ups** lists contacts whose follow-up date is today or earlier, overdue first.
- **Reconnect** lists strong past relationships that have gone quiet.

### 5.8 Companies
- **List:** companies grouped by name, with a contact count, sorted by count.
- **Expanded company:** clicking one shows its contacts as rows.

### 5.9 Command palette and keyboard
- **Palette:**
  - `⌘K` opens a palette 640px wide, 18vh from the top, with radius 14.
  - The search input is 48px tall at 15px. Items are 36px tall with radius 8, grouped under 12px `faint` headings.
  - It searches contacts (name, title, company) and lists views and actions.
  - It opens with no animation, because it is opened by keyboard.
- **Shortcuts:**
  - **Go to a view:** `G` then `I` (Inbox), `F` (Follow-ups), `P` (Pipeline), `C` (Contacts), `L` (Leads), `R` (Reconnect).
  - **Move and open:** `J`/`K` move the selection, `↵` opens, `Esc` goes back.
  - **On the selected contact:** `S` stage, `L` tags, `F` follow-up date, `N` new note.
  - **In specific views:** `E` marks done in the Inbox; `A` accepts and Backspace dismisses in Leads.
  - **Anywhere:** `C` new contact, `?` shows all shortcuts.
  - Shortcuts never fire while the person is typing in a field.

### 5.10 Claude inside Warmlist (the `sample` capability)
These features appear only when `sample` is available, and run only on a click.
- **Draft a reply** (thread header and contact page):
  - Sends the last 20 messages of this one conversation, plus the owner's offer from §2.
  - Asks for a short reply in the conversation's language and in the owner's tone.
  - Shows the draft in a card with **Copy** and **Open on LinkedIn**. Warmlist never sends messages itself.
- **Why is this a lead?** (Suggested leads): sends that contact's signals and the messages that triggered them, and shows a two-line answer that quotes the message.
- **Errors:** on `not_granted` or `sampling_disabled` the buttons hide for the visit. On `rate_limited` a quiet line says "Claude is busy. Try again in a minute."

### 5.11 Import, re-import and backup
- **Import screen:** when no data has been imported yet, the main area shows a centred card, max 480px wide.
  - **Title:** "Bring in your LinkedIn network".
  - **Three numbered steps:**
    1. Request your data at **linkedin.com/mypreferences/d/download-my-data**. Choose the option to pick specific files and tick Connections, Messages and Invitations. It usually arrives by email within minutes. The full archive can take a day.
    2. Download the zip.
    3. Drop it here.
  - **Drop zone:** a dashed `border-strong` box, radius 12, 160px tall, that also opens a file picker. It accepts `.zip` or the CSV files.
  - **Footnote:** "Your data stays in this app. Nothing is uploaded."
- **During import:** one progress line with the current file and counts.
- **After import:** a toast reads "Imported 1,240 contacts and 2,400 messages", and the app opens the Inbox.
- **Re-import** (footer menu): the same picker. It merges by contact id and never touches the owner's edits (§7.8).
- **Backup** (footer menu):
  - **Export backup** saves `warmlist-backup-YYYY-MM-DD.json` with all imported data and edits, through `downloads` (with a fallback).
  - **Restore** reads that file back.
  - A short line explains that the backup is the only copy outside this app.

### 5.12 States and copy
- **Every list has an empty state** that says why it is empty and what to do next. For example, the Inbox reads "No one is waiting on you. Nice." and Follow-ups reads "No follow-ups due. Press F on any contact to set one."
- **Loading** is a skeleton of rows, never a spinner over an empty page.
- **Copy:** sentence case and specific button labels ("Mark done", not "Submit"). No exclamation marks except in the Inbox-zero line.

---

## 6. Design system

The look is calm and precise: cool near-white surfaces, hairlines instead of boxes, one dark primary button per view, colour only where it carries meaning, and generous 14px type. The dark theme is equally finished, not an inversion. Theme choices are System, Light and Dark, and the choice is remembered.

### 6.1 Tokens
Every value below is in the sRGB gamut and every text pair passes WCAG AA.

```css
:root {
  color-scheme: light;
  --canvas: oklch(0.982 0.001 265);
  --panel: oklch(1 0 0);
  --elevated: oklch(1 0 0);
  --hover: oklch(0.968 0.002 265);
  --selected: oklch(0.948 0.003 265);
  --field: oklch(0.962 0.002 265);
  --border: oklch(0.2 0.01 265 / 0.08);
  --border-strong: oklch(0.2 0.01 265 / 0.13);
  --text: oklch(0.2 0.005 265);
  --muted: oklch(0.47 0.008 265);
  --faint: oklch(0.565 0.006 265);
  --accent: oklch(0.6 0.17 250);
  --accent-ink: oklch(0.53 0.15 252);
  --accent-soft: oklch(0.6 0.17 250 / 0.14);
  --primary-top: oklch(0.32 0.004 265);
  --primary-bottom: oklch(0.19 0.004 265);
  --primary-hover-top: oklch(0.38 0.004 265);
  --primary-text: oklch(0.99 0 0);
  --primary-ring: oklch(0.16 0.004 265);
  --bubble-in: oklch(0.962 0.002 265);
  --bubble-in-text: var(--text);
  --bubble-out: oklch(0.22 0.005 265);
  --bubble-out-text: oklch(0.98 0 0);
  --stage-contacted: oklch(0.76 0.14 80);
  --stage-talking: oklch(0.7 0.17 50);
  --stage-client: oklch(0.62 0.15 150);
  --stage-contacted-ink: oklch(0.55 0.12 75);
  --stage-talking-ink: oklch(0.56 0.15 50);
  --stage-client-ink: oklch(0.52 0.13 150);
  --av-bg-l: 0.93; --av-bg-c: 0.045; --av-fg-l: 0.45; --av-fg-c: 0.09;
  --tag-l: 0.55; --tag-cm: 1; --tag-border-l: 0.9; --tag-border-c: 0.04;
  --shadow-xs: 0 1px 2px oklch(0.2 0.01 265 / 0.05);
  --shadow-float: 0 0 0 1px oklch(0.2 0.01 265 / 0.06), 0 1px 2px oklch(0.2 0.01 265 / 0.04), 0 4px 12px oklch(0.2 0.01 265 / 0.06), 0 16px 40px oklch(0.2 0.01 265 / 0.08);
  --overlay: oklch(0.985 0.001 265 / 0.6);
  --font-sans: Inter, "Inter Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --canvas: oklch(0.165 0.003 265);
  --panel: oklch(0.185 0.003 265);
  --elevated: oklch(0.225 0.004 265);
  --hover: oklch(0.215 0.004 265);
  --selected: oklch(0.25 0.005 265);
  --field: oklch(0.225 0.004 265);
  --border: oklch(0.265 0.004 265);
  --border-strong: oklch(0.32 0.005 265);
  --text: oklch(0.945 0.003 265);
  --muted: oklch(0.72 0.006 265);
  --faint: oklch(0.6 0.006 265);
  --accent: oklch(0.7 0.13 250);
  --accent-ink: oklch(0.74 0.12 250);
  --accent-soft: oklch(0.7 0.13 250 / 0.18);
  --primary-top: oklch(0.97 0 0);
  --primary-bottom: oklch(0.87 0.003 265);
  --primary-hover-top: oklch(1 0 0);
  --primary-text: oklch(0.17 0.004 265);
  --primary-ring: oklch(0.8 0.003 265);
  --bubble-in: oklch(0.235 0.004 265);
  --bubble-out: oklch(0.33 0.008 265);
  --bubble-out-text: var(--text);
  --stage-contacted-ink: var(--stage-contacted);
  --stage-talking-ink: var(--stage-talking);
  --stage-client-ink: var(--stage-client);
  --av-bg-l: 0.32; --av-bg-c: 0.045; --av-fg-l: 0.86; --av-fg-c: 0.06;
  --tag-l: 0.79; --tag-cm: 0.65; --tag-border-l: 0.34; --tag-border-c: 0.05;
  --shadow-xs: 0 1px 2px oklch(0 0 0 / 0.3);
  --shadow-float: 0 0 0 1px oklch(1 0 0 / 0.06), 0 8px 28px oklch(0 0 0 / 0.5), 0 2px 6px oklch(0 0 0 / 0.4);
  --overlay: oklch(0.12 0.003 265 / 0.55);
}
```

### 6.2 Typography
- **Body:** 14px with a 20px line height, weight 400, and `-webkit-font-smoothing: antialiased`.
- **Weights:**
  - 500 only for page titles, Inbox names, board column titles, avatars and primary buttons.
  - 450 for secondary buttons.
  - Nothing heavier anywhere in the interface.
- **Sizes:**
  - 22px: the contact page name.
  - 14px: primary text.
  - 13px: secondary cells and labels.
  - 12px: meta (times, counts, headings).
  - 11px: kbd and `.status`.
- **Numbers:** counts, dates and times use `font-variant-numeric: tabular-nums`.
- **Arabic:** every element that shows imported text gets `dir="auto"`, and system fonts render it.
  - In list rows and table cells, imported text keeps `text-align: left`, so columns stay aligned.
  - Inside bubbles, notes and other paragraphs it uses `text-align: start`, so Arabic aligns right. Arabic-first names truncate from the left; that is correct, not a bug.
- **Status labels:** the mono uppercase label (`.status`) is always paired with a stage icon.

### 6.3 Components
```css
body { margin: 0; background: var(--canvas); color: var(--text); font: 14px/20px var(--font-sans); -webkit-font-smoothing: antialiased; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
::selection { background: var(--accent-soft); }
.tnum { font-variant-numeric: tabular-nums; }
.press { transition: transform 120ms cubic-bezier(0.23, 1, 0.32, 1), background-color 120ms; }
.press:active { transform: scale(0.97); }

.ibtn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 8px; color: var(--muted); flex: none; }
@media (hover: hover) { .ibtn:hover { background: var(--hover); color: var(--text); } }
.ibtn[data-active="true"] { background: var(--selected); color: var(--text); }

.btn { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 8px;
  border: 1px solid var(--border-strong); background: var(--elevated); box-shadow: var(--shadow-xs); font-weight: 450; white-space: nowrap; }
.btn svg { width: 16px; height: 16px; color: var(--muted); flex: none; }
@media (hover: hover) { .btn:hover { background: var(--hover); } }
.btn-primary { background: linear-gradient(180deg, var(--primary-top), var(--primary-bottom)); border-color: transparent;
  color: var(--primary-text); font-weight: 500;
  box-shadow: inset 0 1px 0 oklch(1 0 0 / 0.14), 0 0 0 1px var(--primary-ring), 0 1px 2px oklch(0 0 0 / 0.16); }
.btn-primary svg { color: inherit; }
.btn-primary .kbd { border-color: color-mix(in oklab, currentColor 30%, transparent); background: transparent; color: inherit; }
@media (hover: hover) { .btn-primary:hover { background: linear-gradient(180deg, var(--primary-hover-top), var(--primary-bottom)); } }
.btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
@media (hover: hover) { .btn-ghost:hover { background: var(--hover); } }
.btn:disabled { background: var(--selected); color: var(--faint); box-shadow: none; pointer-events: none; }

.field { height: 36px; padding: 0 12px; border-radius: 8px; background: var(--field); border: 1px solid transparent; font-size: 14px; outline: none;
  transition: background-color 120ms, border-color 120ms, box-shadow 120ms; }
.field::placeholder { color: var(--faint); }
.field:focus { background: var(--panel); border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }

kbd.kbd { font: 500 11px/16px var(--font-sans); min-width: 18px; height: 18px; padding: 0 4px; display: inline-flex; align-items: center;
  justify-content: center; border-radius: 5px; border: 1px solid var(--border-strong); color: var(--muted); background: var(--panel); }

.avatar { display: inline-flex; align-items: center; justify-content: center; flex: none; border-radius: 9999px; font-weight: 500; user-select: none;
  background: oklch(var(--av-bg-l) var(--av-bg-c) var(--h)); color: oklch(var(--av-fg-l) var(--av-fg-c) var(--h)); }
.chip { display: inline-flex; align-items: center; height: 22px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--border);
  color: var(--muted); font-size: 12px; white-space: nowrap; }
.tag { display: inline-flex; align-items: center; height: 22px; padding: 0 6px; border-radius: 6px; background: transparent;
  border: 1px solid oklch(var(--tag-border-l) var(--tag-border-c) var(--h));
  color: oklch(var(--tag-l) calc(var(--c) * var(--tag-cm)) var(--h)); font-size: 12px; line-height: 16px; white-space: nowrap; }
.status { font-family: var(--font-mono); font-size: 11px; line-height: 16px; letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap; }

.float { background: var(--elevated); border-radius: 12px; box-shadow: var(--shadow-float); }
.overlay { position: fixed; inset: 0; background: var(--overlay); backdrop-filter: blur(4px); }
.modal { border-radius: 14px; }
```

**Component rules:**
- **Avatars:**
  - Initials are the first letter of the first name plus the first letter of the last name. Credentials after a comma ("…, MBA, PMP") are stripped first.
  - Initials never mix scripts. If the name contains Latin letters, use the first letters of its first and last Latin words. Otherwise use the first letters of its first two words.
  - `--h` is a hash of the full name: `h = (h * 31 + charCode) >>> 0` over every character, then `% 360`.
  - Sizes are 20 (table), 22 (sidebar), 28 (bubbles), 32 (inbox) and 44 (contact header), with initials at 40% of the size.
- **Tags:**
  - The hue is picked from six `[hue, chroma]` pairs by the same hash: `[50, .135]`, `[190, .09]`, `[250, .15]`, `[295, .17]`, `[350, .17]` and `[150, .125]`.
  - The pair is set as `--h` and `--c` inline.
- **Stage icons** are 14×14 (viewBox `0 0 14 14`):
  - **No stage:** a dashed circle (r 5.75, stroke 1.5, dash 2 2) in `faint`.
  - **Lead:** a circle outline in `muted`.
  - **Contacted:** a circle outline plus a quarter-pie fill in `stage-contacted`.
  - **In talks:** a circle outline plus a three-quarter-pie fill in `stage-talking`.
  - **Client:** a filled circle in `stage-client` with a white check.
  - **Lost:** a filled circle in `faint` with a white ×.
  - Labels are "No stage", "Lead", "Contacted", "In talks", "Client" and "Lost". In `.status` form the text takes the stage's `-ink` colour; "No stage" and "Lead" use `muted`.
- **Strength icon:** three bars of rising height. Filled bars use `muted` and empty bars use `border-strong`. Labels are "No interaction", "Weak", "Medium" and "Strong".
- **Buttons:**
  - Each view has one `.btn-primary`. Everything else is `.btn` (secondary) or `.btn-ghost`.
  - Icon buttons have an `aria-label` and a tooltip that shows the shortcut.
- **Popovers and menus** use `.float`. Menu items are 32px tall with radius 8 and 10px horizontal padding. Tooltips use `.float` at radius 8, 12px, with a 400ms delay.
- **Dialogs** (New contact) use `.modal` over `.overlay`. Inputs are `.field` with a visible label above each. The footer has Cancel (`.btn`) and Create (`.btn-primary` with a `⌘↵` kbd).
- **Toasts:** at the bottom right, radius 10, `shadow-float`, 14px.

### 6.4 Motion
- **Popovers:** scale from 0.97 and fade in over 150ms with `cubic-bezier(0.23, 1, 0.32, 1)`, from their trigger. They close with a fade over 100ms.
- **Modals:** fade and scale from 0.97 over 200ms. The overlay fades over 200ms.
- **No animation:** keyboard-opened UI (the palette and the shortcuts dialog) and list rows.
- **Pressable elements** get `.press`.
- **Reduced motion:** `prefers-reduced-motion: reduce` turns every animation off.
- **No `transition: all`.**

---

## 7. The LinkedIn export, and how contacts are scored

How a LinkedIn data export becomes contacts, conversations, signals and scores. This was derived from a working importer and is written so the logic can be rebuilt inside a single-file browser app. Every rule here is a rule the working app follows. Lines starting with **Surprise:** flag behavior a rebuild could easily "fix" by accident. Copy those behaviors unless you mean to change them.

Conventions used below:
- **Trimmed** means leading and trailing whitespace removed. **Trimmed or null** means an empty result is stored as null.
- **Slug** means the profile id taken from a LinkedIn profile URL (§7.3.1).
- Every timestamp is stored as a full ISO-8601 UTC string with milliseconds, such as `2026-01-31T09:05:00.000Z`. Dates without a time are `YYYY-MM-DD`. The app compares timestamps as **plain strings**, so every stored timestamp must use exactly this format.
- The contact list's "now" is the current clock time, read when the values are computed, never at import time.

---

### 7.1 Files in the export

#### 7.1.1 Reading rules for every CSV
- Files are found by **exact file name** at the root of the export. The names are case-sensitive, and subfolders are ignored.
- The text is UTF-8. A leading byte-order mark (U+FEFF) is stripped before anything else.
- The first row is the header. Header names are matched exactly: they are case-sensitive and not trimmed.
- Standard CSV quoting applies: a field may be wrapped in double quotes, a doubled `""` inside it is a literal quote, and quoted fields may span several lines (message bodies often do).
- **Relaxed quoting:** a stray `"` inside an unquoted field is kept as a literal character and is not an error.
- **Relaxed column count:** a row with fewer fields than the header is accepted, and the missing columns read as empty. Fields beyond the header's length are dropped.
- Completely blank lines are skipped.
- Every value is trimmed before use, unless a rule below says otherwise.
- **Missing files:** a missing file is treated as zero rows. No file is strictly required, and the import fails only if the export itself is missing. In practice, `Connections.csv` and `messages.csv` are what make the app useful.

#### 7.1.2 `Connections.csv` (practically required)
**Preamble:** LinkedIn puts a few lines before the header: a line reading `Notes:`, a quoted explanation, and a blank line. Search the text for the first occurrence of `First Name,Last Name,URL` and parse from there. If that string is not found, the file yields no connections.

| Header | Maps to | Rule |
|---|---|---|
| `First Name` | firstName | trimmed (may be empty) |
| `Last Name` | lastName | trimmed (may be empty) |
| `URL` | linkedinUrl, and the id | trimmed or null; the id is the slug (7.3.1), or `p-<hash>` when there is no slug (7.3.2) |
| `Email Address` | linkedinEmail | trimmed or null; case is kept |
| `Company` | company | cleaned (below) |
| `Position` | position | trimmed or null |
| `Connected On` | connectedOn | `D Mon YYYY` (such as `3 Feb 2025`) becomes `YYYY-MM-DD`; anything else becomes null |

`Connected On` parsing: 1 or 2 digits, whitespace, a month whose first three letters match jan through dec (case-insensitive, extra lowercase letters allowed, as in "November"), whitespace, then a 4-digit year. Pad the day and month to 2 digits.

Company cleanup, in order:
1. Collapse runs of whitespace to one space, then trim.
2. Repeat until nothing changes: if the value is at least 2 characters and starts and ends with a matching pair, remove that pair and trim. The pairs are `"…"`, `'…'`, `“…”`, `‘…’`, `(…)`, `[…]`, `{…}` and `<…>`.
3. Collapse whitespace again.
4. The result is null if it contains no letter (in any script) or if, lowercased, it is one of `n/a`, `na`, `none`, `null` or `--`.

**Surprise:** "(A) Group (B)" loses its outer brackets and becomes "A) Group (B". The check only looks at the first and last characters.

If two rows produce the same slug, the later row replaces the earlier one.

#### 7.1.3 `messages.csv` (practically required)
| Header | Used for |
|---|---|
| `CONVERSATION ID` | groups rows into conversations; rows with an empty id are dropped |
| `CONVERSATION TITLE` | conversation title, taken from the conversation's first row in file order (trimmed or null) |
| `FROM` | the message's senderName (trimmed), also used for name guessing (7.3.6) |
| `SENDER PROFILE URL` | sender slug: decides fromMe and who the partners are |
| `TO` | comma-separated recipient names, used only for name guessing |
| `RECIPIENT PROFILE URLS` | recipient slugs: split on runs of commas and/or whitespace, and keep pieces that yield a slug |
| `DATE` | sentAt; the row is **dropped** if this does not parse (7.1.7) |
| `SUBJECT` | subject (trimmed or null) |
| `CONTENT` | body, converted to plain text (7.6.1) |
| `FOLDER` | conversation folder, from the first row in file order (trimmed, may be empty); observed values are `INBOX` and `ARCHIVE` |
| `ATTACHMENTS` | split on runs of commas and/or whitespace, with empties dropped, into a list of URLs |

#### 7.1.4 `Invitations.csv` (optional)
Headers used: `Sent At`, `Message`, `Direction`, `inviterProfileUrl` and `inviteeProfileUrl`. `From` and `To` are ignored. See section 5.

#### 7.1.5 Owner files (optional)
| File | Header used | Purpose |
|---|---|---|
| `Profile.csv` | `First Name`, `Last Name`, `Headline` (first row only) | the owner's display name and headline; the headline is trimmed or null |
| `Email Addresses.csv` | `Email Address` | the owner's own emails, trimmed and lowercased |
| `PhoneNumbers.csv` | `Number` (`Extension` and `Type` ignored) | the owner's own phones |
| `Whatsapp Phone Numbers.csv` | `Number` | the owner's own phones |

#### 7.1.6 Other optional files
| File | Headers used | Rule |
|---|---|---|
| `Endorsement_Received_Info.csv` | `Endorser Public Url`, `Skill Name`, `Endorsement Date` | direction "received" |
| `Endorsement_Given_Info.csv` | `Endorsee Public Url`, `Skill Name`, `Endorsement Date` | direction "given" |
| `Notes.csv` | `Connection Profile URL`, `Note`, `Created On`, `Edited On` | LinkedIn's own notes on connections |

Endorsements: take the slug of the public URL (a missing `https://` doesn't matter). Keep the row only if a contact with **exactly that id** already exists, with no name fallback. The skill is trimmed, and endorsedAt is a parsed timestamp or null. `Endorsement Status` is ignored, so every row counts.

LinkedIn notes: keep a row only if its slug is an existing contact id and the trimmed `Note` is not empty. Its key is `<slug>|<trimmed Created On text>`. createdAt is the parsed `Created On`, or the import time if that fails. updatedAt is the parsed `Edited On`, or createdAt if that fails.

All other files in the export (positions, skills, education, guide and coach messages, and so on) are ignored.

#### 7.1.7 Date formats
| Where | Format in the file | Rule |
|---|---|---|
| messages `DATE`, endorsements, notes | `YYYY-MM-DD HH:MM:SS UTC` or `YYYY/MM/DD HH:MM:SS UTC` | read the six numbers as UTC, a `T` may replace the space, and anything after the seconds is ignored; other text falls back to the engine's native date parsing, and null if that fails |
| invitations `Sent At` | `M/D/YY, h:mm AM` (the comma is optional and the year may have 2 or 4 digits) | 2-digit years mean 20YY, 12 AM is hour 0 and 12 PM is hour 12, read as UTC; other text falls back to the rule above |
| connections `Connected On` | `D Mon YYYY` | becomes `YYYY-MM-DD`, with no time |

---

### 7.2 Data model

#### 7.2.1 Contact: imported fields (owned by the import)
| Field | Type | Meaning |
|---|---|---|
| id | string | the slug, `p-<hash>` or `m-<random>` (section 3) |
| firstName, lastName | string | may be empty strings |
| linkedinUrl | string or null | the profile URL |
| linkedinEmail | string or null | the email from Connections.csv |
| company, position | string or null | from Connections.csv, or typed in for manual contacts |
| connectedOn | `YYYY-MM-DD` or null | when the connection was made |
| source | `connection`, `message` or `manual` | how the contact entered the app |
| signals | Signal list | lead signals, recomputed on every import |
| invitation | Invitation or null | the latest matching invitation |
| foundInfo | list of {kind `email` or `phone`, value, foundAt} | contact details found in their messages, newest first |
| createdAt, updatedAt | timestamp | updatedAt changes on user edits only |

#### 7.2.2 Contact: user-owned fields (never written by the import)
| Field | Type | Default | Meaning |
|---|---|---|---|
| stage | Stage | `none` | pipeline stage |
| followUpOn | `YYYY-MM-DD` or null | null | the follow-up date, a local calendar date |
| tags | string list | empty | each tag trimmed, empties dropped, duplicates removed, order kept |
| leadDismissed | boolean | false | the user declined this suggested lead |
| replyDismissedAt | timestamp or null | null | when the user marked the inbox item done |
| userEmail | string or null | null | a manual email; it must look like `something@something.something` with no spaces |
| userPhone | string or null | null | a manual phone: only digits, spaces, `+`, `(`, `)` and `-`, 6 to 24 characters, 6 to 15 digits |

Stages:

| Value | Label | In pipeline |
|---|---|---|
| `none` | No stage | no |
| `lead` | Lead | yes |
| `contacted` | Contacted | yes |
| `talking` | In talks | yes |
| `client` | Client | yes |
| `lost` | Not a fit | no |

#### 7.2.3 Contact: derived at read time
| Field | Meaning |
|---|---|
| fullName | firstName, a space and lastName, trimmed |
| messageCount, sentCount, receivedCount | counted across every conversation the contact is in (7.6.2) |
| firstMessageAt, lastMessageAt | the earliest and latest sentAt across those conversations |
| lastMessageFrom | `me`, `them`, or null when there are no messages |
| lastMessageSnippet | a one-line preview (7.6.1) |
| endorsementCount | given and received endorsements combined |
| strength | 0 to 3 (7.6.3) |
| leadScore | 0 to 10 (7.6.6) |
| needsReply | boolean (7.6.4) |
| contactInfo | a list of {kind, value, source `manual`, `linkedin` or `message`, foundAt}, in this order: userEmail, userPhone, linkedinEmail, then foundInfo (newest first) |
| email, phone | the first email and the first phone in contactInfo, so a manual value wins over LinkedIn, which wins over the newest one found in messages |

#### 7.2.4 Other records
| Record | Fields |
|---|---|
| Conversation | id (string), title (string or null), folder (string), participants (contact ids), messages (sorted by sentAt, then by import order) |
| Message | id (a sequential number in import order), conversationId, fromMe (boolean), senderName (string), sentAt (timestamp), subject (string or null), body (plain text with newlines), attachments (URL list) |
| Invitation | direction (`incoming` or `outgoing`), sentAt (timestamp), message (string or null) |
| Signal | type (`interest`, `decision_maker` or `inbound`), label (a short reason, such as "Asked about pricing") |
| Note | id, contactId, body (must not be blank), source (`user` or `linkedin`), externalKey (linkedin notes only), createdAt, updatedAt |
| Endorsement | id, contactId, direction (`given` or `received`), skill, endorsedAt (timestamp or null) |
| Activity | kind (`stage`, `follow_up`, `tags` or `created`), from, to, at. Logged when stage, follow-up or tags actually change (tags are logged as comma-joined lists) and when a contact is created by hand. |
| Meta | me {firstName, lastName, headline}, importedAt, exportName, counts of contacts, conversations and messages |

---

### 7.3 Identity and matching

#### 7.3.1 Slug from a profile URL
Find `/in/` (case-insensitive) anywhere in the trimmed text, and take the characters after it up to the first `/`, `?`, `#` or whitespace. URL-decode them, keeping the raw text if decoding fails. Trim, lowercase, and return null if empty. A scheme is optional, so `www.linkedin.com/in/x/` works. A trailing slash or a query string doesn't change the slug. Percent-encoded slugs, such as Arabic ones, decode to the same slug as their decoded form.

#### 7.3.2 Connection ids
- If `URL` yields a slug, the id is the slug.
- Otherwise (a private profile, about 2% of rows): the id is `p-` followed by the first 10 hex characters of the SHA-1 of the UTF-8 text formed by the trimmed raw `First Name`, `Last Name`, `Company` and `Connected On`, joined by `|`. Use the raw company and date text, not the cleaned values. If that id is already taken in this import, try `-2`, `-3` and so on.
- **Surprise:** a `p-` id depends on the company and connection date, so if a private connection changes company, the next import gives them a new id. Their stage, tags and notes stay on the old contact.
- A vanity-URL change works the same way: the new slug is a new contact.

#### 7.3.3 Manual contact ids
`m-` followed by 8 random lowercase letters and digits, regenerated until unused. The source is `manual`. A manual email or phone goes into userEmail or userPhone. A manual contact's LinkedIn URL is stored but **never used for matching**, so messages never attach to manual contacts.

#### 7.3.4 Who the owner is
The owner is found from `messages.csv`, not from `Profile.csv`, which contains no profile URL.
- For each conversation, collect the distinct slugs of every sender and every recipient across all of its rows, including conversations that will be skipped later.
- Count, for each slug, the number of conversations it appears in. The owner is the slug with the highest count.
- Ties go to the slug seen first (conversations in order of first appearance, and within one, the sender then the recipients of row 1, then row 2, and so on).
- With no messages at all, the owner can't be inferred, and none is needed.
- `Profile.csv` only supplies the owner's display name and headline.
- A message is **fromMe** when its sender slug equals the owner slug. A message with no sender URL is never fromMe.

#### 7.3.5 Conversation partners
The partners of a conversation are every distinct slug among its senders and recipients except the owner's. A conversation with **no partner slug** is skipped completely: it is not stored, not counted and not scanned. One partner makes a 1:1 conversation, and several make a group chat.

#### 7.3.6 Guessing a partner's display name
For each partner, look at each row of the conversation in file order:
- If the row's sender is this partner and `FROM` is not empty, use `FROM`. A later row that matches this way overwrites the earlier name.
- Otherwise, only if the partner has no name yet:
  - If the row has exactly one recipient slug and `TO` is not empty, use the whole `TO`.
  - Otherwise, if the partner's slug is in the recipient list and splitting `TO` on commas gives the same number of names as there are recipient slugs, use the name at the same position.
- If nothing is found, the display name is the slug itself.

The name that counts is the one known when a slug is first resolved, which is in the first conversation where it appears.

**Surprise:** the one-recipient rule takes `TO` even when that single recipient is not this partner, so in group chats a partner can pick up the owner's name. Consider checking that the recipient is the partner.

#### 7.3.7 Matching a partner slug to a contact
Resolve each partner slug once, the first time it is seen:
1. **By slug:** if a connection in this export has that id, use it.
2. **By name:** normalize the guessed display name. If **exactly one** connection in this export has that normalized full name ("first last"), use that connection's id. This is how private (`p-`) connections and people whose slug changed get their messages.
3. **Otherwise create a contact:** the id is the slug, the source is `message`, the URL is `https://www.linkedin.com/in/<slug>`, and the name is split from the display name (below). Company, position, email and connectedOn are left empty.

Name normalization, used only for matching: apply Unicode NFKC, cut everything from the first comma (which drops credentials such as ", MBA"), remove emoji (Extended_Pictographic characters, U+FE0F and U+200D), lowercase, collapse whitespace and trim.

Name splitting for created contacts: drop everything from the first comma, trim, and split on whitespace. With two or more words, the last word is lastName and the rest is firstName. With one word, firstName is that word and lastName is empty. Emoji are kept here.

Participants are the resolved contact ids, with duplicates removed. Two slugs that resolve to the same contact count as one participant.

#### 7.3.8 Non-connections who messaged
In the source export, about 123 contacts had no slug or unique name match. They were people who messaged or InMailed the owner without connecting, former connections, and group-chat members. These become `message` contacts. They have no position, so they never get a decision-maker signal. They do get interest and inbound signals, strength and lists like everyone else.

**Surprise:** group members who never wrote a single message still become contacts, because recipients are partners too.

#### 7.3.9 Excluding the owner's own emails and phones
The owner's emails are those in `Email Addresses.csv` plus **every email found in any message the owner sent** in a kept conversation, including group chats. The owner's phones are the phone keys (7.6.7) from `PhoneNumbers.csv`, `Whatsapp Phone Numbers.csv` and every phone found in an owner-sent message.

A found phone belongs to the owner when its key equals an owner key, or when both keys have at least 9 digits and their **last 9 digits** match, which catches local and international forms of the same number.

**Surprise:** if the owner typed a contact's email back to them ("I'll write to you at …"), that email is treated as the owner's and is not stored for the contact.

---

### 7.4 Skipped or special content

| Case | Exact rule |
|---|---|
| "LinkedIn Member" senders | No name check exists. These rows have an empty sender URL, so they give no partner slug. If a conversation has no other non-owner slug, it is skipped (7.3.5). If it does have a real partner, the row is kept as a message from "them" and counts in that contact's counts and needs-reply. It is not used for the interest or inbound signals, but **is** scanned for contact info in a 1:1 chat. |
| Sponsored InMail | No folder or subject check exists. These rows also have an empty sender URL and only the owner as recipient, so the conversation has no partner and is skipped. In the source export, skipped conversations were about 23% of the total. |
| Folders | Stored for display only. `ARCHIVE` conversations are treated exactly like `INBOX`, including in needs-reply. |
| Group chats | All partners become participants, and each participant's counts include **every** message in the chat. Contact-info extraction is skipped whenever a conversation has more than one participant. Interest and inbound still use group messages, attributed by sender slug. |
| Empty messages | Kept. They count toward messageCount, sent and received counts, lastMessageAt and needs-reply. The snippet becomes "Attachment" or "No text" (7.6.1). |
| Unparseable `DATE` | The row is dropped from everything. A conversation whose rows are all dropped has no messages and is hidden. |
| Attachments | The URL list is stored per message. Attachment-only messages are normal messages with an empty body. |
| HTML bodies | Converted to text (7.6.1). Plain-text bodies are left alone, apart from line-ending and blank-line cleanup. |

---

### 7.5 Invitations
- **Direction:** `incoming` if the trimmed, uppercased `Direction` is `INCOMING`. Anything else is `outgoing`.
- **Whose slug:** `inviterProfileUrl` for incoming, `inviteeProfileUrl` for outgoing.
- **Matching:** first, a contact with exactly that id (any contact already stored, including earlier imports). Second, if the slug was a message partner that resolved by name (7.3.7), that contact. Otherwise the row is skipped. Invitations never create contacts.
- A row is also skipped if `Sent At` does not parse.
- **Keep only the latest** per contact: a later sentAt replaces an earlier one, and on a tie the first row wins. Store {direction, sentAt, message (the trimmed `Message`, or null)}.
- All invitations are cleared and rebuilt on each import. LinkedIn keeps only recent invitations, so older ones disappear.
- **Display only:** invitations do not feed signals, the lead score, strength, needs-reply or any list.

**Surprise:** an incoming invitation does **not** count as "Reached out first", and invitation messages are not scanned for keywords or contact info.

---

### 7.6 Derived values

#### 7.6.1 Message text
- **Body:** turn CRLF and lone CR into LF. If the text contains anything shaped like an HTML tag (`<`, an optional `/`, a letter, then anything up to `>`), then turn `<br>`, `<br/>` and `<br />` into newlines, turn `</p>` and `</div>` into newlines, delete every other tag, and decode HTML entities. Entities are decoded **only** when tags were present. Then collapse 3 or more consecutive newlines to 2, and trim.
- **Snippet** (from the contact's latest message): collapse all whitespace to single spaces and trim. If the result is longer than 140 characters, keep the first 139, trim trailing space, and add "…". If it is empty, the snippet is "Attachment" when that message has attachments and "No text" otherwise. A contact with no messages has a null snippet.

#### 7.6.2 Message aggregates per contact
These are computed over every message in every conversation where the contact is a participant.
- **messageCount:** all of those messages.
- **sentCount:** the messages that are fromMe.
- **receivedCount:** messageCount minus sentCount. In group chats this includes other members' messages.
- **lastMessageAt:** the latest sentAt.
- **lastMessageFrom:** from the latest message, ordered by sentAt and then by import order, so on a timestamp tie the later row in the file is the latest.

#### 7.6.3 Relationship strength (0 to 3)
"Days since" is (now minus timestamp) divided by 86,400,000 ms, kept as a fraction. A missing timestamp counts as infinitely long ago.
1. If messageCount is 0: strength is 1 if endorsementCount is above 0, otherwise 0. Stop here.
2. Otherwise start at **1**. Call the contact two-way when sentCount and receivedCount are both above 0.
3. If two-way and messageCount is at least **6**: strength is **2**.
4. If two-way and messageCount is at least **25**: strength is **3**.
5. If lastMessageAt was more than **730** days ago: lower the strength by 1, but never below 1.

Labels: 0 No interaction, 1 Weak, 2 Medium, 3 Strong.

#### 7.6.4 Needs reply
True when lastMessageFrom is `them` **and** one of these holds: replyDismissedAt is null, lastMessageAt is null, or replyDismissedAt is earlier than lastMessageAt (as a string comparison). "Mark done" sets replyDismissedAt to the current time, so the contact comes back when a newer message from them arrives.

**Surprise:** in a group chat, if anyone other than the owner wrote last, every participant whose latest message is in that chat needs a reply.

#### 7.6.5 Lead signals (computed at import, stored on the contact)
A contact gets at most one signal of each type, emitted in the order interest, decision_maker, inbound.

**Interest:** this is the one signal tailored to the owner. It scans every message the contact sent: messages whose sender slug resolves to this contact, in any conversation including group chats, after HTML-to-text conversion. The match is case-insensitive. Groups are checked **in order**, and the first group with any match in any message decides the label, so a contact has at most one interest signal.

| Order | Label | Keywords |
|---|---|---|
| 1 | Asked about {offer}, e.g. "Asked about training" | the owner's own keywords from §2 |
| 2 | Asked about pricing | price, pricing, cost, quote, budget, rate |
| 3 | Discussed a project | proposal, collaborat, consult, freelance, hire, project, service |

- Group 1 comes from the owner's answer in §2. {offer} is the one or two words that best name what they sell. Groups 2 and 3 are generic buying signals and ship as listed. In the reference build, group 1 was training, workshop, course and bootcamp.
- Every group also gets the same keywords in each other language found in the messages. Arabic examples from the reference build: training تدريب، ورشة، دورة; pricing سعر، تكلفة، أسعار; project مشروع، خدمة، تعاون، استشارة.
- English keywords must **start a word**: the character before them is not an ASCII letter, digit or underscore (an Arabic letter counts as a boundary). They may continue, though, so "course" matches "courses", "rate" matches "rated", "cost" matches "costume", "hire" matches "hired", "consult" matches "consultant" and "collaborat" matches "collaboration". "accurate" does not match "rate".
- Keywords in scripts like Arabic match **anywhere**, including inside longer words and after attached prefixes such as ال or و.
- All keyword lists live in one clearly named constant near the top of the script, so the owner can later ask Claude to change them.

**Decision maker:** this signal is **generic**. It is matched only against `position`, case-insensitively, as a whole word or phrase, in English only. The keywords are founder, co-founder, cofounder, ceo, cto, coo, cfo, cmo, owner, director, head of, vp, vice president, chief, partner, managing director, general manager and president. The label comes from the **leftmost** match in the position:

| Matched | Label |
|---|---|
| ceo, cto, coo, cfo, cmo, vp | uppercased, such as CEO |
| vice president | VP |
| head of | Head of |
| co-founder or cofounder | Co-Founder |
| chief | if the position contains "chief executive / technology / technical / operating / financial / marketing officer", then CEO / CTO / CTO / COO / CFO / CMO; otherwise C-level |
| anything else | each word capitalized: Founder, Owner, Director, Partner, Managing Director, General Manager, President |

**Surprise:** the match is loose on purpose. "Product Owner", "Art Director" and "Partner Manager" all count.

**Inbound ("Reached out first"):** this signal is **generic**. For each kept conversation, find its earliest message by sentAt (ties go to file order). If that message is not fromMe and its sender slug resolves to a contact, that contact gets the inbound signal.

Signals are recomputed for **every** stored contact on each import, using its current position. **Surprise:** a manual contact created between imports has no signals until the next import.

#### 7.6.6 Lead score (0 to 10)
The score is computed at read time.

| Part | Points |
|---|---|
| has an interest signal | +3 |
| has a decision_maker signal | +2 |
| has an inbound signal | +1 |
| strength | +0 to 3 |
| lastMessageAt within the last 180 days (at most 180 days ago) | +1 |

#### 7.6.7 Contact info found in messages
- **Scope: 1:1 only.** Extraction runs only on conversations with exactly one participant, and only on messages that are not fromMe.
- **Email pattern:** one or more of letters, digits, `.`, `_`, `%`, `+` and `-`, then `@`, then one or more of letters, digits, `.` and `-`, then `.` and 2 or more letters, case-insensitive. Lowercase it and strip any trailing `.` or `-`. Drop it if the domain is linkedin.com or any subdomain of it, or if the address contains "noreply" or "no-reply" anywhere. Remove duplicates.
- **Phone pattern:** there are two alternatives.
  - (a) **International:** not preceded by a digit. Then `+` or `00`, a digit, 7 or more characters from {digits, space, tab, `(`, `)`, `.`, `-`}, and finally a digit. The match is greedy.
  - (b) **Local mobile:** the owner's own country's mobile format, written without the country code. Infer the country from the owner's number in `PhoneNumbers.csv`, or from the most common country code among the international matches. If the country can't be inferred, skip (b). The reference build (Jordan) used: a word boundary, then `07`, then 7, 8 or 9, an optional space, tab or hyphen, 3 digits, an optional separator, 4 digits, and a word boundary.
- Keep a phone match only if it has 9 to 15 digits. The display value is the trimmed match. Remove duplicates by phone key, keeping the first display value.
- **Phone key:** keep only the digits, then remove a leading `00`, so `+44…` and `0044…` share a key.
- **Surprise:** the international pattern is greedy across spaces, so a number followed by more digits (such as "… 4567 2026") can grow past 15 digits and be dropped entirely.
- **For each candidate:** skip it if it belongs to the owner (7.3.9). Skip an email that equals the contact's linkedinEmail, compared in lowercase. The dedupe key is "email:" plus the address or "phone:" plus the phone key. The first time a key is seen, store {kind, value, foundAt = message sentAt}. When it is seen again in a newer message, update foundAt to the newer time but **keep the first-seen display value**. Messages are read in file order.
- Store each contact's list sorted by foundAt, newest first. Found info is cleared and rebuilt on each import.

---

### 7.7 The lists
Today is the **local** calendar date (`YYYY-MM-DD`). Sorts are stable, so ties keep the underlying contact order.

| List | Filter | Sort |
|---|---|---|
| **Inbox** | needsReply is true | lastMessageAt, newest first |
| **Follow-ups** | followUpOn is set | followUpOn ascending, then grouped (below) |
| **Suggested leads** | stage is `none`, **and** leadDismissed is false, **and** (it has an interest signal, **or** it has a decision_maker signal and messageCount above 0) | leadScore, highest first |
| **Reconnect** | strength at least 2, **and** lastMessageAt more than 120 days ago, **and** stage is not `lost` | strength descending, then messageCount descending |
| **Pipeline** | stage is lead, contacted, talking or client | (board columns in that stage order) |

- **Follow-up groups**, in this order, with empty groups hidden: **Overdue** (before today), **Today**, **This week** (after today up to and including today plus 7 days), and **Later**. The sidebar badge counts follow-ups on or before today.
- **Suggested leads:** an inbound signal alone never qualifies a contact. Accepting a lead sets stage to `lead`, and declining it sets leadDismissed to true.
- **Contacts, default order ("Last interaction"):** contacts with a lastMessageAt come first, newest first. Contacts without one follow, by connectedOn newest first, with a missing connectedOn last. The other orders are: connected date (newest first, missing last), name (A to Z by locale), and lead score (highest first, then connected date). Contacts are not grouped by default.

---

### 7.8 Re-import and merge
A re-import runs as one transaction over the existing data. Contacts are **never deleted**.

**Owned by the import (overwritten every time):**
- For connections in the new export, these fields are inserted or overwritten: firstName, lastName, linkedinUrl, linkedinEmail, company, position, connectedOn, and source (set to `connection`). A blank in the new export overwrites the old value with null. A `message` contact who has since connected becomes `connection` with the same id.
- `message` contacts are inserted only if their id is new. **Surprise:** they are never refreshed, so a name guessed once is kept forever.
- All conversations, participants and messages are deleted and rebuilt, so message ids change on every import.
- Endorsements are deleted and rebuilt.
- invitation is cleared on every contact, then set again.
- foundInfo is cleared on every contact, then set again.
- signals are recomputed for every contact, including manual ones and ones missing from the new export.
- Meta: importedAt (now), exportName (the export's file or folder name), and me (from Profile.csv).
- LinkedIn notes are upserted by their key, updating body and updatedAt and keeping the original createdAt. They are never deleted. **Surprise:** if the user edits a LinkedIn note, the next import overwrites the edit. If the user deletes one, it comes back.

**Owned by the user (the import must never write them):** stage, followUpOn, tags, leadDismissed, replyDismissedAt, userEmail, userPhone, every note with source `user`, the activity log, manual contacts' own fields, and createdAt and updatedAt of existing contacts.

Consequences to keep:
- replyDismissedAt survives a re-import because it is compared to timestamps, not message ids.
- A contact missing from the new Connections.csv is kept with its old imported fields. If its slug still appears in messages, step 3 of 7.3.7 runs, finds the existing id, and the messages reattach to it. Only a contact whose id changed (7.3.2) is left without messages.
- Stable ids (7.3.2) are what carry user data across imports, so the id rules must be reproduced exactly.

---

## 8. Done means

- Importing a real export produces the same counts that §7 predicts, and the first screen after import is a useful Inbox.
- Searching the artifact's source for any name from the export finds nothing.
- Light and dark both look finished. The theme follows the system until it is changed.
- Scrolling 3,000+ contacts stays smooth, and switching views is instant.
- Arabic and mixed-language names, titles and messages render right-to-left where they should, inside left-to-right layouts.
- Without `db`, `sample` or `downloads`, every feature that doesn't need them still works and nothing shows an error.
- Edits (stage, tags, notes, follow-ups) survive a reload and a re-import.
- Keyboard: `⌘K`, `G` sequences, `J`/`K`, `E`, `A` and `S` work, and never fire while typing.
- The Inbox shows the selected conversation as soon as it opens, and after every click or `J`/`K`.
- The first row of every list and table is fully visible under its header.
- ⌘, ·, → and Arabic text render correctly, with no mojibake.
- Property rows on the contact page never overlap their labels.
- Avatars show initials in one script.
