---
title: "A toast shown right before the window closes is never seen: confirm with showHUD"
date: 2026-12-09
category: design-patterns
module: feedback-surfaces
component: toast
problem_type: design_pattern
severity: medium
applies_to: ["develop"]
trigger: "when you are about to show a success message and then call `closeMainWindow()` or `popToRoot()`"
applies_when:
  - "A Form or List action finishes its work, shows a success toast, then closes the Raycast window"
  - "The success message carries information the user needs, not just 'Done'"
symptoms:
  - "The user reports never seeing a success message that the code clearly shows"
  - "Only the animated progress toast was ever visible; the terminal success toast was not"
root_cause: wrong_api
resolution_type: code_fix
tags:
  - toast
  - showhud
  - close-main-window
  - feedback
---

# A toast shown right before the window closes is never seen

## Context

A common ending for an action that opens something outside Raycast:

```ts
await showToast({ style: Toast.Style.Success, title: "Checked out PR #2", message: "…" });
await open(targetDir);
await popToRoot();
await closeMainWindow();
```

The toast lives in the Raycast window, and the window closes a moment later, so the user never reads
it. Every gate passes, and code review sees a success toast and approves it. In GitHub's Check Out
Pull Request form (raycast/extensions [#34606](https://github.com/raycast/extensions/pull/34606),
2026-12-08) the success toast carried the one thing the user had to know, that the checkout was on
a detached HEAD, and Chris only ever saw the animated progress toast that preceded it.

This is the reverse of house-style `no-hud-before-actions` (`../../reference/house-style.md`): there
an early `showHUD` closes the window, so a later toast becomes a HUD whose actions stay live only
for the app's unload wait, about 30 s after the command returns (Raycast.app 2.18.0.0, read from
the bundles); here the window closes
under a toast that was already shown.

## Guidance

When the action ends by closing the window, confirm with a HUD and let it do the closing:

```ts
await open(targetDir);
await popToRoot();
await showHUD(`Checked out PR #${pullRequest.number} (detached HEAD)`); // closes the window itself
```

- **Keep the HUD to one short line.** It truncates; the first version here ("…on a detached HEAD
  (git switch -c <name> to keep work)") cut off mid-sentence. Move the how-to into the form's `info`
  tooltip, where it can be read before acting.
- **A HUD carried no actions before `@raycast/api` 2.18.0**, which added `primaryAction` and
  `secondaryAction` to `showHUD`. On `^2.18.0`, on a user-initiated launch, the closing HUD may
  carry a quick follow-up (Copy Error, Open, Undo); it works for about 30 s after the command
  returns. Below 2.18.0, or with progress to show, keep the window open and use a toast; a
  background launch gets neither (both throw). See `no-hud-before-actions`.
- Failure paths are unaffected when they return before the window closes: the failure toast stays.

Reference: [`CheckoutPullRequestForm.tsx`](https://github.com/raycast/extensions/blob/main/extensions/github/src/components/CheckoutPullRequestForm.tsx).

## Applicability

Read any success path that ends in `closeMainWindow()` (or a `popToRoot()` that leaves Raycast)
and ask whether the message before it is ever on screen. Only running the command shows it; see
[`rendered-output-is-invisible-to-code-review`](../workflow-issues/rendered-output-is-invisible-to-code-review.md).
