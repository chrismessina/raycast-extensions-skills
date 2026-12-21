---
title: "Raycast widgets: what a click and ⌘K reach, and how to lay out a card's menu"
date: 2026-12-21
applies_to: ["develop"]
trigger: "when you are about to give a widget card or its items actions, or decide what a click on a widget does"
category: design-patterns
module: widgets
component: widget-actions
problem_type: design_pattern
severity: medium
applies_when:
  - "A widget item gets more than one action (open, reveal, copy)"
  - "A widget card gets its own ActionPanel"
  - "A widget card mixes actions on what it shows with commands that start something new"
  - "A click should do something different with a modifier key held"
  - "A gauge shows a finished or idle state instead of a live percentage"
related_components:
  - action-panel
  - widget-data-loading
tags:
  - widgets
  - actionpanel
  - sections
  - modifier-keys
  - gauges
  - copy
---

# Raycast widgets: what a click and ⌘K reach, and how to lay out a card's menu

## Context

Video Downloader's two widgets, Recent Downloads (`Widget.List`) and Downloads in Progress
(`Widget.Gauges`), took six rounds of Chris's screenshots on 2026-12-21 (raycast/extensions#35687,
a draft at the time of writing). Nearly every round was about the ⌘K menu or what a click did. The
code compiled and passed its tests every time, and on screen the menus still read wrong. The data
side of widgets is in
[`widget-cards-share-state-only-through-storage`](widget-cards-share-state-only-through-storage.md).

What `@raycast/api` 2.18.1 documents, in `node_modules/@raycast/api/types/index.d.ts`:

- **`WidgetProps.actions`:** "An ActionPanel for the whole widget. Its first action is the primary
  action."
- **`WidgetItemActionsProps.actions`:** an item's "first action runs on clicking the item, and on
  Enter when it's the only item on the visible page."
- **`GaugesItemProps.title`:** on a ring with an icon and a reading or subtitle beside it, the
  title moves to the tooltip.
- **`GaugesItemProps.value`:** without a value, the gauge shows "the fraction as a rounded
  percentage by default".

What the types don't say came from Chris's screenshots.

## Guidance

### 1. On a card with several items, ⌘K shows only the card's actions

With the pointer over the third row of Recent Downloads, ⌘K listed the card's actions, not the
row's. Chris: *"The primary action never changes. (I was hovering over Rick Astley here)."*

On Downloads in Progress, showing one ring, ⌘K listed the ring's actions first and the card's
after them. The types say only that Enter runs an item's first action when it is "the only item
on the visible page"; they don't describe ⌘K.

So on a list of several rows, **an item's second and later actions can't be reached from ⌘K.** A
click runs only the item's first action. Plan for that:

- Put everything a row needs into its click. A modifier key can change what the click does (§4).
- Give the card one primary action that serves the card as a whole. On Recent Downloads that is
  Open Latest Download, the newest row that has a file.
- Keep each item's later actions anyway, for when it is the only item on the page.

### 2. Leave the first section untitled: Raycast heads it with the widget's name

Raycast puts the widget's name above the ⌘K menu. A titled first section therefore sits under
two headings, and the name reads like an empty section. Chris: *"Looks like there's an empty
section in the Recent Downloads widget? Or the name of the widget above the section title?"*

- **First section:** untitled, holding only the primary action.
- **After it:** a section titled with the extension's name ("Video Downloader") for its commands.

See `CardActions` in `src/widget-data.tsx` in the PR.

### 3. Keep "start something new" apart from "act on what's shown"

Download Video and Download Batch, placed among the card's actions, read as re-downloading the
videos the card shows. Chris: *"It makes it look like I'd be re-downloading the videos listed in
the widget."* They go in the extension-named section.

**One exception:** on an empty card the primary action is the one its hint names, so Download
Video moves up into the first section. The hint copy rule is `widget-copy` in
[`house-style.md`](../../reference/house-style.md#widget-copy).

### 4. A widget isn't told how it was clicked: ask macOS for the modifier keys

No click event reaches the action, so a handler can't tell an Option-click from a plain one.
Reading the modifier flags at the start of the handler works. Chris confirmed in Raycast that
Option-click showed the file in Finder:

```ts
const flags = await runAppleScript('ObjC.import("AppKit"); Number($.NSEvent.modifierFlags)', {
  language: "JavaScript",
  timeout: 1000,
});
const optionDown = (Number(flags) & (1 << 19)) !== 0; // NSEventModifierFlagOption
```

- Use `runAppleScript` from `@raycast/utils`. The `script-utils` preflight check fails a direct
  `osascript` run through execa.
- Return `false` off macOS and on any error, so the click falls back to its plain action.
- Video Downloader's version is `isOptionKeyDown` and `openDownloadedFile` in `src/utils.ts`.

### 5. Don't offer the same action twice when the item's menu and the card's merge

On a one-item card, ⌘K shows the item's actions and then the card's, so duplicates show up there.
Two came up:

- **Duplicate entries:** "Open Download History" appeared on both the item and the card. Items
  without a file instead got an action scoped to themselves, "Show in Download History" (or "Show
  Batch in Download History"), which opens History filtered to the row's batch when it has one.
- **Same action, two names:** on Downloads in Progress, "Open Latest Download" opened the same file
  as the ring's own first action, so it came off that card.

### 6. Gauges: set the value for a finished state, and put the name where it shows

- **A finished gauge needs a value:** left out, the value is the rounded percentage, so a finished
  download read "100%". Chris: *"The Download Status widget isn't useful after a download completes
  without the video/audio title."* Give it a word ("Downloaded", "Failed", "Canceled") and put the
  title in `subtitle`.
- **With an icon and a reading, the title moves to the tooltip.** The check or ✕ inside a finished
  ring is an icon, and the ring has a value, so the name has to go in `subtitle` to stay on the card.

### 7. Marks beat words in narrow rows

Rows had no room for "Missing" or "Failed". An accessory icon with a tooltip carries the state and
leaves the title room:

- **Missing:** orange `Icon.QuestionMarkCircle`, tooltip "File not found".
- **Failed:** red `Icon.XMarkCircle`, tooltip with the error.
- **Audio:** gray `Icon.Music`.
- **Video:** gray `Icon.Video2`, which 2.16.2 lacks and 2.18.1 has.
- **Age:** moved into the tooltip.

Mark only the exception against the extension's default. A video downloader marks audio files, and
a video icon also appears so every finished row lines up. Decide "audio" from what was
downloaded (`meta.medium`) as well as the file extension (`isAudioDownload` checks both): `.webm`
can hold either, so the extension alone can't tell. A WebM audio download was
labeled a video until Codex caught it.

## Why This Matters

`tsc`, lint, tests and two Codex passes saw none of this, because each item is about how Raycast
draws or merges the menu. Each one cost a screenshot round. Read before writing the card's
`ActionPanel`, then put the menus on screen early: open ⌘K on a card with several items, on a card
with one item, and on an empty card.

## When to Apply

Read this before writing a widget's `actions`, for an item or the card:

- §1 and §4 apply to any list card with more than one action per row.
- §2 and §3 apply to any card whose `ActionPanel` has more than one section.
- §6 applies to a gauge that keeps showing something when idle.

## Examples

All in raycast/extensions#35687, under `extensions/video-downloader/`:

- `src/widget-data.tsx`: `CardActions` (untitled primary section, then the extension's section),
  `DownloadActions` (item actions, "Show in Download History" for rows without a file) and
  `MARK_ICONS`.
- `src/widgets/downloads-in-progress.tsx`: `toGauge` sets `value` and `subtitle` for finished
  rings.
- `src/lib/widget-labels.ts`: `statusGauges` and `recentText` (pure, unit-tested).
- `src/utils.ts`: `isOptionKeyDown` and `openDownloadedFile`.
