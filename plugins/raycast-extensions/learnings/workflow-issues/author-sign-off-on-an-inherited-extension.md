---
title: Author sign-off on an inherited extension — say it in the body, answer it with facts, let Raycast decide
date: 2026-12-22
category: workflow-issues
module: publishing
component: development_workflow
problem_type: workflow_issue
severity: medium
applies_when:
  - "Shipping a significant update to a Store extension whose package.json author is someone else"
  - "Greptile raises a P1 asking whether the extension's author signed off on the change"
  - "The original author has been inactive for years and others have maintained the extension since"
tags:
  - greptile
  - store-pr
  - extension-overlap
  - fork
related_components:
  - development_workflow
applies_to: ["ship", "raycast-pr-loop"]
trigger: "ship a significant update to an extension someone else authored, or answer greptile's author sign-off finding"
---

# Author sign-off on an inherited extension — say it in the body, answer it with facts, let Raycast decide

## Context

Google Fonts 2.0 (raycast/extensions #35634, merged 2026-12-22) rewrote an extension whose
`package.json` `author` is GastroGeek. Greptile's first round raised a **P1, "Author sign-off is not
recorded"**: *"Has `GastroGeek` signed off on this rewrite?"* The rule behind it is
`extension-overlap` in `reference/greptile-rules.md` ("a significant update by someone other than the
`author`"), which already says to **put the answer in the PR body before Greptile asks**. The
body for #35634 never mentioned the author or the maintainers, so the question arrived as a P1.

Only Chris could answer it. The agent could not tell whether GastroGeek had been contacted, and it had
no way to see that GastroGeek's Raycast Slack account had been deactivated.

## Guidance

1. **Before the first publish, collect the maintainer history** from the PR list, not from memory:
   `gh pr list -R raycast/extensions --state merged --search "<extension> in:title" --json number,author,mergedAt`.
   For #35634: GastroGeek's last merged updates were #2380 and #2561 (August 2022). Later updates
   came from pernielsentikaer (#9254, November 2023) and xmok (#24968, January 2026).
2. **Write a short note in the PR body** naming the author, when they were last active, who has
   maintained the extension since, and that raycastbot notifies all of them on the PR. This is
   what `extension-overlap` asks for, and it is the step #35634 skipped.
3. **If Greptile asks anyway, the reply is Chris's to approve.** Draft it from the facts in step 1,
   show it to him, and post nothing until he says so. He may know something you can't see, as he did here.
   The reply that closed the thread, posted by Chris:
   > @greptile Not yet recorded. GastroGeek's last merged update was in August 2022 and his Slack
   > account has been deactivated. [screenshot] The updates since then came from the contributors,
   > @pernielsentikaer and @xmok. All three were notified on this PR, so this is for them to confirm in review.

   Greptile answered: *"I'll consider the concern addressed once that confirmation appears."*
4. **Don't wait for that confirmation.** Neither contributor commented. A Raycast org member
   (0xdhrv) approved #35634 about 17.5 hours after the reply, and raycastbot merged it. The finding did not hold the PR
   once a person had answered it. The approval from Raycast's own reviewer was what counted.

## Why This Matters

The finding needs facts only the human submitter has, so an agent that triages it like a code finding
gets stuck. It can't fix it, it can't decline it with a receipt, and a reply it posts on its own may
be wrong. Putting the note in the body ahead of time keeps the question from becoming a P1. When it
comes up anyway, the facts are ready and the reply waits for one decision from Chris.

## When to Apply

- Any update where you are not the `package.json` `author` and the change goes beyond a fix:
  a rewrite, new commands, a replaced data source.
- Not for a small fix to someone else's extension. `extension-overlap` asks only about
  significant updates.

## Examples

- #35634, Google Fonts 2.0: no note in the body → round-1 P1 → Chris's reply on the
  same day → Greptile's conditional acceptance → approved by a Raycast org member and merged the next day,
  with no word from the original author or either contributor.
