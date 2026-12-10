---
title: "raycast:// deeplinks open from a Metadata.Link, not from a markdown link"
date: 2026-12-09
category: design-patterns
module: navigation
component: detail-metadata
problem_type: design_pattern
severity: medium
applies_to: ["develop"]
trigger: "when you are about to link from a Detail or List.Item.Detail to another record inside the same extension"
applies_when:
  - "You want a name in a detail view to open that record inside the extension, not in the browser"
  - "You are about to put a raycast:// URL (createDeeplink) in markdown"
---

# raycast:// deeplinks open from a Metadata.Link, not from a markdown link

A detail view often names other records (a company's founders, a post's author) that the extension
could open itself. `createDeeplink({ command, context })` from `@raycast/utils` builds a
`raycast://extensions/<owner>/<extension>/<command>?context=…` URL for that. Where you put the URL
decides whether a click does anything.

## What Chris tested (bookface, Raycast 2.15.1, 2026-12-09)

| Where the `raycast://` link sits | Click result |
|---|---|
| `Detail.Metadata.Link` / `List.Item.Detail.Metadata.Link` `target` | **Works**: the command launches with the context ("Partner: Gustaf" opened the partner's profile) |
| A markdown link `[Name](raycast://…)` in a pushed `Detail` | **Nothing happens** |
| The same markdown link in a `List.Item.Detail` sidebar | Nothing happens. Untested whether an `https://` link there is clickable |

## Pattern

- Put in-extension links in **metadata rows** (`Metadata.Link`), and give the record a
  **"View <Name>" `Action.Push`** in the ActionPanel too. The push keeps the back stack; the
  metadata deeplink launches the command fresh, so Esc does not return to the record you came from.
- In **markdown**, link names to the web page (`https://…`), or leave them as text.
- The receiving command reads `props.launchContext` and routes before any hooks run: a wrapper
  `Command` that returns `<RecordScreen …/>` for a context and the list component otherwise, so the
  list's hooks are never called conditionally.

## Escaping, if you do build a deeplink by hand

`createDeeplink` percent-encodes its JSON context with `encodeURIComponent`, which leaves `(` and
`)` alone. In a markdown link destination, a `)` from a name like "Aviate (acq. Yahoo)" ends the
link early. Moot for markdown given the table above, but it matters anywhere a deeplink is
embedded in a format that treats parentheses as delimiters.

Reference implementation: `raycast-bookface` `src/lib/records.tsx` (`recordDeeplink`,
`partnerMeta`, `RelatedActions`) and `src/search.tsx` (`Command` routing on `launchContext`).
