# House style examples

Before and after pairs for the rules agents miss most. The policy is in
[`house-style.md`](house-style.md); each section names its rule.

## Toasts and HUDs (`toast-copy`)

A HUD that explains git (github, 2026-12-08):

```ts
// Before: 72 characters, wraps in the HUD
await showHUD(`Checked out PR #${pr.number} on a detached HEAD (git switch -c <name> to keep work)`);
// After: the `git switch -c` advice moved to the form field's `info`, read before acting
successMessage = `Checked out PR #${pullRequest.number} (detached HEAD)`;
```

A failure toast with a path in it (otty, 2026-11-13):

```ts
// Before: four lines on screen
`Otty CLI not found or not executable at “${path}”. Install Otty or update the Otty CLI Path preference.`
// After, as house style wants it: the result, one sentence to act on, the path under Copy Error
title: "Otty CLI not found",
message: "Check the Otty CLI Path preference.",
primaryAction: { title: "Copy Error", onAction: () => Clipboard.copy(fullError) },
```

A count that misleads (cosign, 2026-11-02): the success toast says "Showing 10 of 290 companies", not
"10 companies", and the row says "Load 10 More", not "Load More Results (280 more)", which reads as if all
280 load.

## Accessories beside an open detail pane (`toggle-sidebar`)

```tsx
// Before: the title truncates to "Instrum…" with the pane open
accessories={[{ tag: item.kind }, { date: item.updatedAt }]}
// After
accessories={showDetail ? undefined : [{ tag: item.kind }, { date: item.updatedAt }]}
```

When one fact matters with the pane open (a count, a status), keep only that one:
`showDetail ? [{ icon: statusIcon }] : full`. Show whatever the pane hides in the detail itself, or a search
that matched it looks like it found nothing.

## One verb per action (`verb-consistency`)

- brew, 2026-12-18: "Remove" and "Clean up" named the same action. Pick one: "Clean Up t3-code…" → "Clean up
  cached downloads of t3-code?" → "Cleaned up t3-code".
- google-fonts, 2026-12-20: a font you installed is uninstalled, a download is deleted, a cache is cleaned up.

Say what the user sees, not the mechanism (brew, 2026-11-17):

> Before: These installed formulae stay installed, but Homebrew stops listing and upgrading them, so they
> leave Installed until you trust them again:
>
> After: Homebrew won't load this tap's packages until you trust them again. These formulae stay installed,
> but won't appear in Show Installed or Show Upgrades:

## Hands-on steps (`pre-handoff` step 7)

Each step names where, the real input, and what a pass looks like. The commands and results here are
illustrations.

> Before: Preview Install shows no size row as a package.
>
> After: In `npm run dev` in `<absolute path to the extension>`, open Search, type `wget`, ⌘K → Preview
> Install. Pass: `wget` and its dependencies, each with a version, and no row titled with a size such as `1.2MB`.

> Before: Optionally run one real download.
>
> After: `cd <absolute path>`, then `npm test -- --test-name-pattern "real yt-dlp"`. Pass: the summary reads
> `# fail 0`. If a line starts with `not ok`, paste only that test's block.

A test subject has to be cheap to run: a small public repository for a clone test, not `raycast/extensions`.
