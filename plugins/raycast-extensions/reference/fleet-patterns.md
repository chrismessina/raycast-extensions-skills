# Fleet patterns

Read this before writing a helper, hook or view pattern. It points to the extension that already does the
job, so you copy a working version instead of writing a new one.

## Order of search

1. **Chris's packages:** `@chrismessina/raycast-kit` (toasts, Copy Error, counts) and
   `@chrismessina/raycast-logger`; house style `kit` and `logger` say when each applies.
2. **`@raycast/utils`:** `getFavicon` (never a third-party favicon service), `useCachedState`,
   `useCachedPromise`, `usePromise`, `useFetch`, `useSQL`, `runAppleScript`, `useLocalStorage`.
3. **The fleet**, below.
4. **A maintained package** over a hand-written parser.
5. **A reference implementation Chris named:** read it before writing anything, and copy what works.

## Index

| Need | Look at |
|---|---|
| Recent searches | [ios-apps `use-recent-searches.ts`](https://github.com/chrismessina/raycast-ios-apps/blob/main/src/hooks/use-recent-searches.ts), [bookface `use-recent-searches.ts`](https://github.com/chrismessina/raycast-bookface/blob/main/src/hooks/use-recent-searches.ts), [cosign `recents.ts`](https://github.com/chrismessina/raycast-cosign/blob/main/src/lib/recents.ts) |
| Doctor / diagnostics view | [tailscale `doctor.tsx`](https://github.com/raycast/extensions/blob/main/extensions/tailscale/src/doctor.tsx) with [`ErrorEmptyView.tsx`](https://github.com/raycast/extensions/blob/main/extensions/tailscale/src/components/ErrorEmptyView.tsx), [ballu-heater `doctor.ts`](https://github.com/chrismessina/raycast-ballu-heater/blob/main/src/lib/doctor.ts) |
| Batch action over many items | [fetch `download-batch.tsx`](https://github.com/chrismessina/raycast-fetch/blob/main/src/download-batch.tsx) |
| Dropdown that remembers between launches | [brew `filter.tsx`](https://github.com/chrismessina/raycast-brew/blob/main/src/components/filter.tsx) (`storeValue`) |
| Show / Hide Description with the detail pane | [cosign `view-actions.tsx`](https://github.com/chrismessina/raycast-cosign/blob/main/src/components/view-actions.tsx); [`list-detail-description-toggle`](../learnings/design-patterns/list-detail-description-toggle.md) |
| Sections by year or by team | [cosign `entities.tsx`](https://github.com/chrismessina/raycast-cosign/blob/main/src/components/entities.tsx) |
| "Showing N of M" and "Load N More" | [cosign `SearchList.tsx`](https://github.com/chrismessina/raycast-cosign/blob/main/src/components/SearchList.tsx) |
| Reading media from the browser tab | [`reading-instagram-media-from-the-browser-tab-in-2026`](../learnings/tooling-decisions/reading-instagram-media-from-the-browser-tab-in-2026.md) |

When Chris calls a pattern useful across the fleet, add a row in the same turn, once the file is public.
