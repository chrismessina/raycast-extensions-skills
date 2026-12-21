---
name: pre-handoff
description: Run before telling Chris a Raycast extension change is ready to try, done, or ready to ship, and before asking him to test anything by hand. Covers the steps he otherwise has to ask for one at a time (running the command for real, simplify, noslop, rx lint, Codex) and the hand-off message he can act on. Not for a mid-task checkpoint. A one-line fix he asked for by name can be handed over without it, but the branch still needs it before `ship`.
metadata:
  stage: "4b — between develop and the hands-on test, and before ship"
---

# pre-handoff

Most corrections arrive after an agent says "done": the feature fails on its first real run, the finishing
passes were skipped, or the test steps don't say what to try or what a pass looks like. This skill runs
those steps first.

Run them in order. Each leaves one line of evidence for the hand-off message. When a step changes code,
step 6 says what to run again.

Steps 2 and 3 use the `compound-engineering` plugin and step 5 uses Codex. If one isn't installed, name that
pass as **not run** in the hand-off. Don't stand in for it and call it done.

## Learnings to read first

<!-- learnings:start -->
| When you are about to… | Read |
|---|---|
| change a numeric constant on a directional argument, choose between two explanations, or ask which evidence a green check is missing | [`self-review-does-not-catch-diagnostic-errors`](../../learnings/workflow-issues/self-review-does-not-catch-diagnostic-errors.md) |
| fix something whose correctness is on screen: a toast, an icon, a color | [`rendered-output-is-invisible-to-code-review`](../../learnings/workflow-issues/rendered-output-is-invisible-to-code-review.md) |
| start a third review pass that is finding defects in the previous pass's fixes | [`count-the-review-layers-not-the-findings`](../../learnings/workflow-issues/count-the-review-layers-not-the-findings.md) |
<!-- learnings:end -->

## 1. Run it the way Chris will

`develop` § "After the change" owns how to launch and which states to walk. Do that for **every command
you touched**, and also:

- Run the library code once against **real** data: the real CLI, the real API, a real file on disk.
  Fixtures prove the parser; only real input proves the feature.
- Read the dev console. Where house style `logger` applies (self-authored, makes web requests), turn on
  debug logging, and treat a new request path that logs nothing as a finding.

Evidence: the commands you launched and the one thing you saw in each. If something can only be judged by
eye (layout, color, icon), say so and put it first in the hands-on list. Don't write a test that appears
to cover it.

## 2. Simplify

Run `/compound-engineering:ce-simplify-code`: over the whole extension the first time on a branch, over the
branch diff after that. Apply your judgment and list what you declined.

## 3. Noslop

Run `/compound-engineering:ce-noslop` on every user-visible string you added or changed (titles, toasts,
HUDs, empty views, preferences), and on README, CHANGELOG and PR text. Compare the strings with
[`../../reference/house-style-examples.md`](../../reference/house-style-examples.md).

## 4. Mechanical checks

```bash
node "<plugin>/scripts/rx.mjs" lint --extension-eslint   # <plugin> = two levels above this skill's base directory
```

- **Exit 0 or 1:** fix each WARN and FAIL, or name it in the hand-off with the reason it stands.
- **Exit 2 (an ERROR):** quote the line. `tooling` means the extension has no eslint 9 or parser; report the
  check as not run, and leave the eslint upgrade to `develop` (Intent 2) rather than doing it here. `input`
  names a file that does not parse; fix it and run again.

The flag lets rx run the
extension's own installed eslint, as `npm run lint` does. Then run build, tsc and lint as `develop` lists them.

## 5. Codex

Have Codex review the whole branch diff. Before fixing a finding, state how it would happen to one user on
one Mac inside Raycast. List a finding that needs an unlikely sequence as a known residual instead of
fixing it. If a round finds new edge cases instead of fewer, stop and reconsider the design rather than
patching. In the hand-off, say for each fixed finding how a user would have reached it.

## 6. Run it again

If steps 2–5 changed code, repeat step 1 for the commands those changes touch, and step 4.

## 7. The hand-off message

One message, in this order:

1. **What changed**, in Chris's words for the feature, not the code's.
2. **Passes run**: one line each for steps 1–5 with the receipt (command and result). This is the evidence
   for the `finishing-passes` audit entry.
3. **Hands-on steps**, eyes-only items first. Each step names **where** (absolute path or command), the
   **real input** (a package, URL, account or file) and **what a pass looks like**.
4. **Review sheet**, if this hand-off adds or changes UI: one link, built as
   [`../../reference/review-batch.md`](../../reference/review-batch.md) describes.
5. **Lessons written down**: when Chris corrected a convention this session, the file that now encodes it.
6. **Open decisions**: lettered options with trade-offs, or none.

Don't say "done" or "should work". Chris says done.
