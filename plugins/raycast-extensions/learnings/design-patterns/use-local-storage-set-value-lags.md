---
title: "useLocalStorage: setValue keeps returning the old value, and its revalidation reloads"
date: 2026-12-13
applies_to: ["develop", "review-pr", "raycast-pr-loop"]
trigger: "when you are about to call `useLocalStorage`, derive UI state from its `value` or `isLoading`, or move a hand-rolled `LocalStorage` key onto it"
category: design-patterns
module: extension-caching
component: use-local-storage
problem_type: design_pattern
severity: medium
applies_when:
  - "Calling useLocalStorage from @raycast/utils anywhere in an extension"
  - "Gating rows, actions, or a loading state on the hook's `isLoading` or on `value === undefined`"
  - "Driving a controlled dropdown, toggle, or filter from the hook's `value`"
  - "Answering Greptile's `data-hooks` rule by replacing LocalStorage + useState + useEffect with useLocalStorage"
  - "Moving an existing LocalStorage key onto useLocalStorage"
symptoms:
  - "After choosing a new value, the control briefly shows the previous one before switching"
  - "Rows or actions disappear for a moment after every save, because the view treats isLoading as a first load"
  - "A Failed to fetch latest data toast on launch after moving a key onto useLocalStorage"
  - "tsc --noEmit, ray lint, and ray build are all green while every one of the above is live"
root_cause: integration_issue
resolution_type: code_fix
related_components:
  - raycast-utils
  - local-storage
tags:
  - raycast-utils
  - use-local-storage
  - use-promise
  - optimistic-update
  - loading-state
  - migration
  - greptile-data-hooks
---

# useLocalStorage: setValue keeps returning the old value, and its revalidation reloads

## Context

Greptile's `data-hooks` rule asks for `useLocalStorage` over hand-rolled `LocalStorage` +
`useState` + `useEffect`. Answering that finding on google-search
([#35068](https://github.com/raycast/extensions/pull/35068), 2026-12-13), the first version derived
the search mode straight from the hook's `value` and `isLoading`, and every gate passed. An
adversarial Codex pass read the library source and found three behaviors the hook's docs don't mention.

Line numbers are for `@raycast/utils/dist/module.js` at **2.3.3**, the latest release as of
2026-12-13. The file sits in whichever extension's `node_modules/` you are reading, and it is a
bundled build, so the numbers move between releases. Check that a line still says what is quoted
before relying on it.

## Guidance

### 1. `setValue` keeps returning the old value until a re-read finishes

```js
// module.js 2.3.3:3744-3750 (useLocalStorage)
async function setValue(value) {
  await mutate(LocalStorage.setItem(key, JSON.stringify(value, …)), {
    optimisticUpdate (value) { return value; }   // this `value` is mutate's previous data, not the new one
  });
}
```

`mutate` calls `optimisticUpdate(prevState.data)` (module.js:252-255). The inner parameter hides the
outer `value`, so the "optimistic" update writes back the **previous** value. The new value
appears only after the revalidation that follows `mutate` has read storage again. A controlled
`List.Dropdown` whose `value` is the hook's `value` shows the old choice for that moment. Anything
computed from `value` at the time of the change, such as a URL, an action or a placeholder, uses the old choice too.

### 2. Every `setValue` makes `isLoading` true again

`mutate`'s `finally` calls `revalidate()` (module.js:270-276), which re-runs the request callback,
and that callback starts with `set({ ...prevState, isLoading: true })` (module.js:122-125). A view
that hides its rows while `isLoading`, waiting for the first read, therefore hides them again on
every save. Combined with behavior 1, a view that waits on `value === undefined` can lose its rows
for good. That happens when the first read failed (`value` stays `undefined`, see 3), the user then
picks a value, and the revalidation sets `isLoading`, so the view looks like it is on its first load again.

### 3. The hook JSON-parses what it reads, and a failed read shows the default toast

The read is `JSON.parse(item, …)` when the key exists, else `initialValue` (module.js:3738-3741).
A key written earlier by `LocalStorage.setItem(key, "ai")` holds a raw string, so the parse throws.
`usePromise` then leaves `value` `undefined`, sets `isLoading` false, and, with no `onError`,
shows its own "Failed to fetch latest data" toast (behavior 4 in
[`use-cached-promise-caching-semantics`](use-cached-promise-caching-semantics.md)).

### The pattern that works

Let a value picked in this session win, so neither the old value nor the re-read can reach
the UI after the user acts. Read the stored value only to choose the starting state, and wait
only on the **first** read:

```tsx
const { value: storedMode, setValue: setStoredMode, isLoading } = useLocalStorage<string>(MODE_KEY, DEFAULT_MODE);
const [pickedMode, setPickedMode] = useState(initialMode); // an argument-provided mode seeds it and is never saved
const isFirstRead = isLoading && storedMode === undefined;
const mode = pickedMode ?? (isFirstRead ? undefined : isSearchMode(storedMode) ? storedMode : DEFAULT_MODE);

onChange={(value) => {
  if (mode === undefined || !isSearchMode(value)) return;
  setPickedMode(value);
  if (initialMode === undefined) setStoredMode(value);
}}
```

([`GoogleSearchList.tsx`](https://github.com/raycast/extensions/blob/main/extensions/google-search/src/GoogleSearchList.tsx)
once #35068 merges; until then it lives on the PR branch.)

**Moving a key that has already shipped:** a published key written with `LocalStorage.setItem`
holds raw strings, so every user hits behavior 3 on the first launch after the update. Either
migrate it by reading the old key once with `LocalStorage.getItem`, writing it through `setValue`
and removing the old key, or use a new key name and accept that everyone starts from the default.
google-search used a new key name (`searchMode` → `search-mode`) only because the old key had never
shipped.

## Why This Matters

No static gate sees any of the three, and the rewrite *looks* like the rule's own remedy. The
flicker comes back on every save, so anyone using the control sees it. The first-read-failure case
leaves the rows unmounted mid-session. Behavior 1 is a bug in the library (a parameter hiding the
value it should return), but it is present in the latest release, so build around it rather than
waiting for an upstream fix.

## When to Apply

- Any `useLocalStorage` whose `value` drives a control the user changes in the same session.
- Any view gated on the hook's `isLoading` or on `value === undefined`: gate on the first read only.
- Any change that moves an existing `LocalStorage` key onto the hook: check whether the key has
  shipped and holds raw strings.
- When a newer `@raycast/utils` is installed, re-read `setValue` before trusting it. If its
  `optimisticUpdate` returns the new value, behavior 1 is fixed, but behavior 2 stays as long as
  `mutate` revalidates.

## Examples

| Derivation | After a pick | After a failed first read, then a pick |
|---|---|---|
| `mode = isLoading ? undefined : value` | rows hidden during every re-read | rows hidden during the re-read |
| `mode = isLoading && value === undefined ? undefined : value ?? DEFAULT` | dropdown shows the old mode until the re-read ends | rows unmount, because `value` stays `undefined` while `isLoading` is true |
| `pickedMode ?? (first read ? undefined : value ?? DEFAULT)` | new mode at once | new mode at once |

## Related

- [`use-cached-promise-caching-semantics`](use-cached-promise-caching-semantics.md): the sibling
  hook built on the same `usePromise` internals. Its behavior 4 (the default failure toast) and
  behavior 5 (`isLoading` set inside the request callback) are the same mechanisms seen from
  `useCachedPromise`.
- [`verify-the-remedy-not-just-the-finding`](../workflow-issues/verify-the-remedy-not-just-the-finding.md):
  the Greptile finding was valid, and its implied remedy still needed checking against the library.
