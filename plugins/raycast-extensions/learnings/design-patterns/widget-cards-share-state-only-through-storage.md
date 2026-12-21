---
title: "Raycast widgets: cards share state only through storage, and one run has 30 seconds"
date: 2026-12-20
applies_to: ["develop", "scaffold", "review-pr"]
trigger: "when you are about to build a widget whose cards share a setting, load from more than one source, or let the user choose what a card shows"
category: design-patterns
module: widgets
component: widget-data-loading
problem_type: design_pattern
severity: medium
applies_when:
  - "Several widget cards, or a widget and a command, read a choice the user can change (an exclusion list, a masked balance, a chosen item)"
  - "A widget fetches from more than one account, login, or service in one run"
  - "A card shows one item the user picked from a menu, with a default such as a total"
  - "A visible card needs to refresh itself on a schedule"
related_components:
  - local-storage
  - use-promise
tags:
  - widgets
  - widget-lifecycle
  - local-storage
  - timeouts
  - empty-state
  - silent-fallback
---

# Raycast widgets: cards share state only through storage, and one run has 30 seconds

## Context

Mercury's three widgets (raycast/extensions#35579, December 2026) were the fleet's first. Raycast's
own rules already cover the basics, so they are not repeated here: `isLoading` ends a run, a run
that isn't done in 30 seconds fails, every run starts fresh, `Widget.EmptyState` is always
rendered, and timers need cleanup. Greptile's `widget-loading`, `widget-data-and-design` and
`widget-empty-error-states` rules carry them, as does the `Widget` namespace comment in
`node_modules/@raycast/api/types/index.d.ts` in `@raycast/api` 2.18.1.

What those sources don't say came out of building the widgets, two Codex rounds and Greptile's
4/5. These were the costly parts.

## Guidance

### 1. Cards can't reach each other: poll storage

Nothing in `@raycast/api` 2.18.1 refreshes, clears or messages another card, and a hidden card
keeps its last saved snapshot. A choice made on one card (hide a balance) or in a command (exclude
an account) reaches the other cards only when each reads storage again. Mercury's hook reads its
settings from `LocalStorage` every 2 seconds (`SETTINGS_POLL_MS` in `src/widget-data.tsx`), and
leaves state unchanged when nothing changed, so the card doesn't re-render for nothing.

Two consequences follow:

- **Mask until the setting is read.** `isHidden` returns `true` while settings are still
  `undefined`, so a fresh run never draws a balance the user hid.
- **A card that was hidden can flash the old value.** Raycast shows the card's last saved snapshot
  while the new run loads, so a balance hidden while that card was off screen shows for a moment.
  No API clears it. Chris accepted the flash over masking every amount everywhere (2026-12-19).

### 2. A visible card must refresh itself, after its reuse window

Raycast keeps a visible card running and refreshes only hidden cards on the manifest `interval`,
per the `Widget` namespace comment. A visible card therefore needs its own `setInterval(revalidate)`,
cleaned up on unmount. If the run reuses saved data newer than some age (Mercury: 10 minutes,
`BALANCES_FRESH_MS`), the interval has to be longer than that age, or each refresh reuses what the
last one fetched. Mercury waits the reuse window plus 5 seconds.

### 3. Split the 30 seconds per source, not per run

One `withTimeout` around a whole multi-source load fails every source when one is slow. In
Mercury, one organization's expired token or slow answer rejected a shared `Promise.all` and
removed every organization's chart (Greptile P2). The fix gives each source its own timeout and
catch, falling back to that source's saved data (`loadClosings` in `src/history.ts`). Work out
each budget from the run's start using `performance.now()`, never `Date.now()`, and keep an
overall cap under 30 seconds (Mercury: 26) so a failure still renders an empty state.

### 4. A missing choice is not the default

A card showing "the chosen account, or the total" must keep "the saved choice no longer exists"
separate from "the user chose the total". Mercury's card switched silently to the total when the
chosen account was excluded, and Balance Trend shows the total without a title, so it read as the
chosen account (Greptile P1, under `no-silent-failure`). Derive a separate `isSelectionMissing`
flag. Show an empty state that says so, and don't tick the default in the chooser.

The empty-state copy came from Chris (2026-12-20):

- **No other item left to show:** "No accounts visible" / "Manage Accounts to change".
- **Other items still shown:** "Account isn't included" or "Account isn't available", with
  "Choose Account to change" and Show Total Balance as the first action.

Widget hints name an action from the card's own menu, never "Press Return". That rule is in
`widget-copy` in [`house-style.md`](../../reference/house-style.md#widget-copy).

## Why This Matters

Every one of these passes `tsc`, `ray lint` and `ray build`, and most pass a single-card,
single-login test. They show up only with two cards on screen, two logins, or a choice made
elsewhere.

## When to Apply

Read this before the first line of a widget's data hook. Sections 1 and 4 apply as soon as a card
has a setting. Section 3 applies when one run loads from more than one source.

## Examples

Mercury's widget data layer, in raycast/extensions#35579 under `extensions/mercury/`:

- `src/widget-data.tsx` (`useWidgetData`, `problem`, `shownBalance`) has the settings poll, the
  self-refresh interval, the run cap and the missing-choice flag.
- `src/history.ts` (`loadClosings`) has the timeout and catch per source.
