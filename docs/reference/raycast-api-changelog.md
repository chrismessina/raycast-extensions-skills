# @raycast/api — derived changelog

Raycast publishes no changelog for `@raycast/api` **on npm**. It does keep one on its docs site —
[developers.raycast.com/misc/changelog](https://developers.raycast.com/misc/changelog) — but that page
skips releases (no 2.4.0 or 2.4.1 entry as of 2026-09-24), so it is a lead list, not a record. This file is derived by diffing the
published tarballs (`npm pack @raycast/api@<v>`), comparing `types/index.d.ts`, `oclif.manifest.json`,
and the natural-language string sets extracted from the minified `dist/` bundles.

Method — a **starting** recipe, not the full derivation. It covers the 2.2.1→2.3.0 type and CLI-command
diff. Claims in this file also rest on steps not shown here: the 1.104.25→2.0.3 pair, comparing
`dist/types/`, extracting natural-language strings from the minified `dist/` bundles, reading the
installed `Raycast.app` JS bundles and its `CFBundleShortVersionString`, and fetching
`@raycast/eslint-plugin`. Re-run the analogous step for whichever pair you are checking.

```bash
npm pack @raycast/api@2.2.1 @raycast/api@2.3.0
mkdir -p v221 v230 && tar xzf raycast-api-2.2.1.tgz -C v221 && tar xzf raycast-api-2.3.0.tgz -C v230
diff -u v221/package/types/index.d.ts v230/package/types/index.d.ts
node -e 'console.log(Object.keys(require("./v230/package/oclif.manifest.json").commands))'
```

---

## 2.18.1 — 2026-12-18 · **nothing new: a version bump over 2.18.0**

Diffed against **2.18.0**; the pair is adjacent. `api-diff` reports `only version fields changed`:
`package.json`, `oclif.manifest.json` and `dist/commands/version/index.js`. No functional change.

---

## 2.18.0 — 2026-12-17 · **`showHUD` takes actions; two `AI.Model` deprecations, one rename**

Diffed against **2.17.1** (2026-12-15); the pair is adjacent in publish order. Runtime claims were
checked against **Raycast.app 2.18.0.0**. No files were added or removed. `types/index.d.ts` gained 21 lines and lost
4. `dist/types/` is byte-identical. No command or flag moved; `oclif.manifest.json`, `package.json`
and `dist/commands/version/index.js` changed only in their version fields.

**Fleet impact:** none required. No `src/` under `~/Developer/GitHub/chrismessina/*` references the
deprecated or renamed `AI.Model` members (searched 2026-12-17). An extension that wants HUD actions
needs `"@raycast/api": "^2.18.0"`. That breaks the house-style claim that a HUD cannot carry actions
(`plugins/raycast-extensions/reference/house-style.md`, `no-hud-before-actions`), corrected the same
day.

### `showHUD`: `primaryAction` and `secondaryAction`

New exported `interface HUDAction { title: string; onAction: () => void }`. `showHUD`'s options gain
`primaryAction?: HUDAction` ("Selecting it dismisses the HUD") and `secondaryAction?: HUDAction`
("shown alongside the primary action in the HUD menu"). `HUDAction` has no `style` and no
`shortcut`, unlike `Toast.ActionOptions`.

The 2.18.0.0 runtime shim (`…/Resources/api/node_modules/@raycast/api/index.js`) implements it: with
neither option set it sends the old `showHUD` message unchanged. With either, it registers each
`onAction` under `hud_<id>_onPrimaryAction` / `hud_<id>_onSecondaryAction`, plus an `onHide`
callback that unregisters all three. So an action can only fire while the extension's process is
still alive to receive the callback. This pass did not run a command to see how long that is after
a `no-view` command returns.

### `AI.Model`

- `OpenAI_GPT-6_Astra` and `OpenAI_GPT-6.2_Astra` moved to the deprecated block, both pointing to the
  new `OpenAI_GPT-6.3_Astra` (`openai-gpt-6.3-astra`). Their ids are unchanged.
- `Vercel_Muse_Ember` is deprecated in favor of `Vercel_Muse_Ember_1.1`. **Both resolve to the same
  id, `gateway-meta/muse-ember`**: a rename, not a new model.

### Bundles

`bundle`, `publish-to-store` and `archive.js` grew 19–24 KB. Two strings are new
in all three: `"pattern has too many extglobs"` and `"lru-cache:metrics"`. (`maxGlobstarRecursion`
and `windowsPathsNoEscape` also appear in the probe output but were already in 2.17.1; only their
surroundings moved.) Both new strings are glob-matcher and cache internals, consistent with a bumped
bundled dependency; this pass did not identify which package or version. `lint` and `validate` grew
951 bytes each. The quoted-string probes found nothing new there (renamed minified bindings aside),
so that growth is unexplained.

### The failure-HUD fix (vendor prose only)

Raycast's app release note for 2.18 ([raycast.com/changelog/macos/2-18](https://www.raycast.com/changelog/macos/2-18),
as relayed by Chris on 2026-12-17; not fetched in this pass) says: *"Extensions: Fixed Copy Error
and Copy Logs doing nothing on an extension's failure HUD after the command finished."* These diffs
neither confirm nor contradict it: the fix is app-side, and no 2.17 app was installed to compare.
The 2.18.0.0 frontend (`frontend/main-window-*.js`) has `Copy Error` primary actions on its own
`variant: "failure"` HUDs, but this pass did not trace which code path the fix changed.

Two claims of ours rest on the old behavior. `/Users/messina/Developer/GitHub/chrismessina/raycast-tailscale/src/lib/errors.ts:88` says a toast
shown while the window is closed "turns into a HUD and drops its actions", and
`reportWindowlessFailure` opens Run Doctor instead for that reason. house-style
`no-hud-before-actions` said the fallback HUD renders no actions. The release note is about
failure HUDs, and does not say how extension-created toast actions behaved before 2.18. What the
2.18.0.0 bundles show (read, not run): a toast shown while the window is hidden is presented as a
HUD that keeps its actions (frontend `XBe` → `QBe`); unloading a user-initiated command first drains
pending callbacks (up to 5 s), then waits while a HUD or settled toast has actions, up to 30 s
(backend `busy`, `waitForActions`, `BIo=3e4`); and `q0e` strips the actions when the session ends.
So on 2.18.0.0 those actions keep working for about 30 s after a `no-view` command returns, not to
an exact deadline. house-style now says so. Neither the tailscale
comment nor the rule has been re-tested by running a command.

---

## 2.17.1 — 2026-12-15 · **nothing new; see 2.17.0**

Diffed against **2.17.0** (published the same day, 14:17 UTC; 2.17.1 at 17:08 UTC); the pair is
adjacent. `api-diff` reports `only version fields changed`: `package.json`, `oclif.manifest.json`
and `dist/commands/version/index.js`. No functional change.

---

## 2.17.0 — 2026-12-15 · **85 new `Icon` members; shared-dependency splitting hardened**

Diffed against **2.16.2** (2026-12-11); the pair is adjacent in publish order. Runtime claims were
checked against **Raycast.app 2.18.0.0** (no 2.17 app was installed). No files were added or
removed. `types/index.d.ts` gained 85 lines and lost none. `dist/types/` is byte-identical. No
command or flag moved. `engines.node` is unchanged.

**Fleet impact:** none required. An extension that uses one of the new icons needs
`"@raycast/api": "^2.17.0"`. No `src/` under `~/Developer/GitHub/chrismessina/*` uses them yet
(searched 2026-12-17 for a sample: `Avocado`, the `Window*` positions, `Signal*Of3`, `StarFilled`).

### `Icon`: 85 members added, none removed

All 85 added lines are `Icon` enum members; nothing was renamed or deprecated. Raycast's 2.17 app
note says the same number (below). The groups that matter for the fleet:

- **Window positions:** `WindowTopLeft`, `WindowTopCenter`, `WindowTopRight`, `WindowMiddleLeft`,
  `WindowMiddleRight`, `WindowCenter`, `WindowBottomLeft`, `WindowBottomCenter`,
  `WindowBottomRight`, `WindowLayout`, plus `AppWindowActive` and `OpenInWindow`.
- **Arrows:** `ArrowCircleClockwise`, `ArrowCircleCounterclockwise`, `ArrowLeftRight`,
  `ArrowUpDown`, `ArrowReturn`, `ArrowRightSidebar`, `ArrowsCompressWidth`, `ArrowsExpandWidth`,
  `ArrowsLeftRight`.
- **Git and branches:** `GitBranch`, `Branch`, `Branched`, `BranchToChild`, `BranchToParent`.
- **Variants of existing icons:** `Globe02`/`03`, `Important02`/`03`, `Info02`, `Shield02`–`04`,
  `Livestream02`, `Lamp2`, `Video2`, `StarFilled`, `Signal1Of3`/`2Of3`/`3Of3`, `Wind0`–`2`,
  `MagnifyingGlassPlus`/`Minus`, `MenuSmall`, `WrenchDisabled`, `HardDriveXMark`.
- **Quirk:** `Avocado = "avacado-16"`. The misspelled id matches the app's own symbol
  (`id="avacado"` in the 2.18.0.0 `frontend/icons-*.js`), so the icon renders. Do not "fix" the
  string in a local copy.

The 2.18.0.0 shim (`…/Resources/api/node_modules/@raycast/api/index.js`) contains the new ids
(`window-top-left-16`, `avacado-16` checked).

### `dist/utils/shared-dependencies.js`: two fixes in how the build splits shared imports

The `build`, `develop`, `bundle` and `publish` bundles each grew about 246 bytes, the same change
inlined. Read from the minified source:

- **Specifiers ending in `/` or containing `*` are now skipped.** A new guard
  (`function H(e){return!e.endsWith("/")&&!e.includes("*")}`) marks such an import as not
  splittable, so it stays in the command's own bundle.
- **Emitted subpath file names are escaped.** Each path segment after the package name now goes
  through a function that replaces `"#%*:<>?\|~` with `~` plus the character's two-digit hex code,
  and escapes a segment that is exactly `.`, `..` or `node_modules` (any case) the same way.

`bin/run.cmd` (the Windows launcher) switched from LF to CRLF line endings: same three lines, 31 →
34 bytes. Together these suggest Windows build work; this pass did not confirm what motivated them.

### Vendor prose (Tier 3)

Raycast's app note for 2.17 ([raycast.com/changelog/macos/2-17](https://www.raycast.com/changelog/macos/2-17),
dated December 15, 2026; fetched 2026-12-17). Extension and widget items, verbatim:

- "Extensions can now use 85 more of Raycast's icons, including arrows and window positions"
  (**confirmed** by the diff above).
- "Hovering a failed widget's status (subtitle) lets you read the full error in a tooltip"
- "Fixed Show Widget Error appearing twice in a widget's actions"
- "Fixed extension widgets that refresh often blanking out each time they reload"
- "Fixed local development extensions losing their commands after importing from Raycast v1"
- "Fixed development extensions no longer refreshing in the background after being reinstalled
  with their settings kept"

None of the widget items changes the `Widget` types: these are app-side, and the diffs neither
confirm nor contradict them. "Fixed extension widgets that refresh often blanking out" matters for
any widget with a short `interval`: an app before 2.17 has a reported bug that blanks such cards on
reload, so reproduce a blank card on 2.17 or later before blaming the extension.

**Derivation:** `rx api-diff 2.16.2 2.17.0` (rx 0.7.3). The icon count is
`grep -cE '^\+ +[A-Za-z0-9]+ = "'` over the declaration diff (85, no other `+` lines). The
shared-dependency claims come from diffing the two `shared-dependencies.js` files with
identifiers normalized, then reading the new functions in place.

---

## 2.16.2 — 2026-12-11 · **nothing new: a version bump over 2.16.1**

Diffed against **2.16.1** (2026-12-10); the pair is adjacent. `api-diff` reports
`only version fields changed`: `package.json`, `oclif.manifest.json` and
`dist/commands/version/index.js`. No functional change. It shipped the same day as the Raycast 2.16
app release that made widgets public.

---

## 2.16.0 — 2026-12-10 · **`Widget` namespace: seven card templates; 2.16.1 is a pure version bump**

Diffed against **2.15.1** (2026-12-03); the pair is adjacent in publish order. **2.16.1** (published
the same day, 19:03 UTC) was diffed against 2.16.0: `api-diff` reports zero changed files beyond
version fields, so it has no functional change. Runtime claims were checked against
**Raycast.app 2.16.1.0**. No files were added or removed. `types/index.d.ts` grew by 363 lines and lost 1. The
`lint`, `validate` and publish bundles changed, and so did `dist/utils/package-lock.js` and
`oclif.manifest.json`. `engines.node` (`>=22.22.2`) and `peerDependencies` are unchanged.
(2.14.x and 2.15.x have no entry here yet: this pass did not diff them.)

**Fleet impact:** none until an extension adds a widget. Then it needs `"@raycast/api": "^2.16.0"`,
because `Widget` is first exported in 2.16.0. Every 1.x extension (Tesla Energy is on
`^1.104.11`) needs the 1.x → 2.x migration first, which is `develop`'s job and never `ship`'s.

### `Widget`: new exported namespace

`export declare namespace Widget` adds seven templates, `Charts`, `Gauges`, `List`, `Media`,
`Stats`, `Status` and `Timer`, plus `EmptyState`. Every template's props extend
`WidgetProps { isLoading: boolean; actions?: ReactNode }`. Item types:

- `Charts.Item`: `title` and `points: (number | null)[] | { time: Date | number; value: number | null }[]`
  are required. Optional: `accessories`, `color`, `min`, `max`, `referenceLine`, `start`, `end`.
- `Gauges.Item`: `title` is required. Optional: `subtitle`, `value` (string), `fraction`, `icon`,
  `color`, `isStale`, `tooltip`. `Gauges` takes `variant: "ring" | "dial"`.
- `List.Item`: `title` is required. Optional: `subtitle` (`Widget.Text`), `accessories`, `icon`.
  `List` takes `layout: "tiles" | "rows"`.
- `Stats.Item`: `title` and `value` (both strings) are required. Optional: `fraction`, `color`,
  `isStale`, `tooltip`.
- `Media`: takes `media?: { title; position; observedAt; isPlaying; artist?; artwork?; duration?; appIcon? }`
  and the handlers `onTogglePlayback`, `onNext` and `onPrevious`.
- `Status`: `title` is required, `subtitle` is optional, and it takes no children.
- `Timer`: `title` is required. Optional: `subtitle`, `endsAt`, `startedAt`, `duration`, `pausedAt`, `color`.
- Item actions are a union type, `{ id: string; actions?: ReactNode } | { id?: string; actions?: never }`,
  so a missing `id` on an item that has `actions` is a type error.

### Manifest and CLI

- The manifest's `widgets[]` JSON schema (`name`, `title`, `description`, `icon`, `interval`
  matching `^(\d+)(s|m|h|d)$`, `preferences`) was **already present in the 2.15.1 lint bundle**.
  2.16.0 keeps those fields and constraints and rewords several descriptions: the widget's own
  (from availability in Widget Settings to availability above Root Search), the icon, title,
  description and preferences labels, and `interval` ("…while Raycast is hidden…"). So a 2.15.1 CLI
  already accepted a `widgets[]` entry, but `Widget` itself does not exist in 2.15.1's types.
- `publish` gains a hidden flag, `--prebuilt`, described as "internal only". Ignore it.

### Runtime

The app 2.16.1.0 shim (`…/Resources/api/node_modules/@raycast/api/index.js`) contains
`Widget.Charts`, `EmptyState`, `Gauges`, `List`, `Media`, `Stats`, `Status` and `Timer`. A grep
for "internal builds" in the frontend bundles found no widget gate, only the existing debug-command
and extension-bundle gates. That rules out one obvious gate pattern. It does not prove the feature
is ungated.

### `AI.Model`

`Vercel_GLM-5.4` (`gateway-zai/glm-5.4`) was added. `Mistral_Codestral` moved to `@deprecated`
("Use `AI.Model["Mistral_Large"]` instead") and still resolves to `mistral-codestral-latest`.

### Vendor prose (Tier 3, fetched 2026-12-10, not verified by these diffs)

The behavior rules below come only from the docs: [api-reference/widget](https://developers.raycast.com/api-reference/widget),
[widgets/lifecycle](https://developers.raycast.com/widgets/lifecycle) and the
[manual](https://manual.raycast.com/widgets).

- Each run starts fresh, and a widget is stopped 5 s after its card is hidden.
- A run must reach `isLoading={false}` within 30 s, and so must an action.
- The shortest `interval` is 10 s, and it applies only while Raycast is hidden.
- `Action.Push`, `SubmitForm` and `PickDate` are not supported. Toasts, HUDs, alerts, interactive
  OAuth and `launchCommand(UserInitiated)` throw outside an action.
- `updateCommandMetadata` is unavailable.
- A card has at most 12 items and at most 120 chart numbers.
- Users can add up to four widgets.

Raycast's app note for 2.16 ([raycast.com/changelog/macos/2-16](https://www.raycast.com/changelog/macos/2-16),
dated December 11, 2026, a day after this npm release; fetched 2026-12-17) is the public launch.
Verbatim: "Widgets are also the biggest addition to the extensions API since we launched it."
"Developers get ready-made layouts for lists, stats, charts, gauges, timers and media controls"
"so any extension can ship a widget in a few lines of code." "Extensions can now build their own
widgets". "You can add up to four in `Manage Widgets`, resize, rearrange and configure them."
Built-in widgets include "Weather, My Schedule, Now Playing, Notes and AI Usage", shown "above your
results in Root Search". Two extension fixes from the same note: "Fixed Fork Extension failing when
GitHub limited download requests" and "Fixed Manage Extensions showing a missing development sources
warning for Store extensions".

The 2.7.x gates (*"Widgets require a Development or Internal build of @raycast/api."* in the CLI,
*"Widgets are not supported in this build"* in the app) are absent from the 2.15.1, 2.16.0 and
2.18.0 CLI bundles and from the Raycast.app 2.18.0.0 bundles (grepped 2026-12-17). `scaffold` now
lists widgets as a capability with a `^2.16.0` floor.

`raycast/extensions`'s `.greptile/config.json` (main, 2026-12-10) carries six widget rules:
`widget-manifest`, `widget-loading`, `widget-actions`, `widget-setup-ui-in-actions`,
`widget-empty-error-states` and `widget-data-and-design`.

**Derivation:** `rx api-diff 2.15.1 2.16.0` and `rx api-diff 2.16.0 2.16.1` (the plugin's runner, rx 0.6.0). The
manifest-schema claim comes from grepping both lint bundles for the `interval` pattern. Shim keys
were checked by grepping the app's `index.js` for `Widget.*`.

---

## 2.13.0 — 2026-11-18 · **four new `AI.Model` members, one deprecation; nothing else**

Diffed against **2.12.1** (2026-11-13); the pair is adjacent in publish order. Runtime claims were
checked against **Raycast.app 2.13.0.0**. No files were added or removed. Only `types/index.d.ts`
(+337 bytes, +6 −1 lines), `package.json`, `dist/commands/version/index.js` and
`oclif.manifest.json` changed, and the runner reports the last three as version-only. Every `dist/`
bundle and `dist/types/` is byte-identical to 2.12.1. No command or flag moved, and `engines.node`
is still `>=22.22.2`.

**Fleet impact:** nothing. No `src/` or `package.json` under `~/Developer/GitHub/chrismessina/*`
references `Fable_5.1` or `fable-5-1` (searched 2026-11-18).

The declaration diff touches only `AI.Model`. `Keyboard`, every component's `actions` prop, and the
default primary/secondary shortcut text (`↵`/`⌘↵` in List, Grid and Detail; `⌘↵`/`⌘⇧↵` in Form)
are unchanged.

### `AI.Model`: four members added, `Anthropic_Claude_Fable_5.1` deprecated

- Added: `Anthropic_Claude_Fable_5.2` (`anthropic-claude-fable-5-2`), `Vercel_Muse_Ember`
  (`gateway-meta/muse-ember`), `Google_Gemini_4_Carbon` (`google-gemini-4-carbon`) and
  `Google_Gemini_4_Hydrogen` (`google-gemini-4-hydrogen`).
- `Anthropic_Claude_Fable_5.1` moved from the active block to `@deprecated`
  (`Use AI.Model["Anthropic_Claude_Fable_5.2"] instead`). Unlike `Vercel_Inkling_Small` in 2.12.0,
  it was **not** repointed: it still resolves to `anthropic-claude-fable-5-1`.
- The enum goes from 182 to 186 members, and none were removed. The app 2.13.0.0 shim
  (`…/Resources/api/node_modules/@raycast/api/index.js`) maps all five of these keys to the same
  ids as the 2.13.0 types. The other 181 were not rechecked.

The app's 2.13 release note
([raycast.com/changelog/macos/2-13](https://www.raycast.com/changelog/macos/2-13), fetched
2026-11-18) headlines a local Raycast MCP server that shares chosen extensions with outside agents,
plus more built-in AI extensions. These diffs show no package-side surface for either: no new type,
manifest field or CLI command. The release note's claims are unverified here.

**Derivation:** `rx api-diff 2.12.1 2.13.0` (rx 0.1.3) gave `api-diff` PASS with the hunks above.
Shim keys were checked by grepping the app's `index.js` for each new and deprecated id.

---

## 2.12.1 — 2026-11-13 · **nothing new; see 2.12.0**

A pure version bump against **2.12.0**. `rx api-diff 2.12.0 2.12.1` returned `api-diff` N/A (`only
version fields changed`) on `package.json`, `version/index.js` and `oclif.manifest.json`. No app
build for 2.12.1 was checked.

---

## 2.12.0 — 2026-11-12 · **one `AI.Model` deprecation; nothing else**

Diffed against **2.11.1** (2026-11-04). Runtime claims were checked against **Raycast.app 2.12.0.0**.
No files were added or removed. Only `types/index.d.ts` (+63 bytes), `package.json`,
`dist/commands/version/index.js` and `oclif.manifest.json` changed. `package.json` differs only in
`version`, `version/index.js` only in the version digits, and the manifest is equal apart from
`.version` once keys are sorted recursively. Every `dist/` bundle and `dist/types/` is
byte-identical to 2.11.1. Raycast's docs-site changelog had no entry newer than 2.10.0 when fetched
on 2026-11-12.

**Fleet impact:** nothing. No fleet extension references `Vercel_Inkling_Small`.

### `AI.Model`: `Vercel_Inkling_Small` deprecated and repointed

It moved from the active block to `@deprecated` (`Use AI.Model["Vercel_Inkling"] instead`) and now
resolves to `gateway-thinkingmachines/inkling`, the same id as `Vercel_Inkling`. It was
`gateway-thinkingmachines/inkling-small`. Still 182 members, none removed. The app 2.12.0.0 shim maps
all 182 to the same ids as the 2.12.0 types.

---

## 2.11.1 — 2026-11-04 · **nothing new; see 2.11.0**

A pure version bump against **2.11.0**. `version/index.js` and `package.json` each differ in one byte
(`0` → `1`). `oclif.manifest.json` differs in 14,640 bytes at identical size; with keys sorted
recursively it is equal apart from `.version`, so this is a reordering. No app build for 2.11.1 was
checked.

---

## 2.11.0 — 2026-11-04 · **`ray migrate` works again; shared-dep `import()` rerouted**

Diffed against **2.10.1** (2026-10-28). No app build for 2.11.0 was checked; the installed app is
2.12.0.0. No files were added or removed, and `dist/types/` is byte-identical. `package.json` differs
only in `version`, so no dependency or peer pin moved. `oclif.manifest.json` is equal apart from
`.version` once keys are sorted recursively, so no command or flag changed. The `build`, `bundle`,
`develop`, `publish` and `publish-to-store` bundles each shrank by 7 bytes. String mining (natural
language and file-ish identifiers) found no new strings in any of them; the one logic change is
below. The embedded CLI `package.json` in `version/index.js` moved the `@types/semver` and `semver`
dev dependencies to `catalog:`, which is build-internal.

**Fleet impact:** nothing required. No fleet extension dynamically imports a shared dependency, and
none calls `ray migrate`. Two models were added to `AI.Model`: `OpenAI_GPT-6.1_Terra`
(`openai-gpt-6.1-terra`) and `Vercel_Kimi_K3.1_Pro` (`gateway-moonshotai/kimi-k3.1-pro`), for 182
members. The app 2.12.0.0 shim carries both with those ids.

### `ray migrate` runs through `npx`

2.10.1's `migrate` called its process runner (execa) as
`wf("@raycast/migration@latest", [path], {stdio inherit})`, which spawns a program literally named
`@raycast/migration@latest`, with no shell. 2.11.0 calls `wf("npx", ["@raycast/migration@latest", path], …)`.
2.9.0 and 2.10.0 have the old form; earlier versions were not checked. Neither version was run, so
"the old form failed" is read from the code, not observed: nothing on a normal `PATH` has that name,
so the spawn should fail with ENOENT.

### Shared dependencies: `import()` from CommonJS now goes through the wrapper

The shared-dependency esbuild plugin (`dist/utils/shared-dependencies.js`, inlined into every
building command) covers `@raycast/api`, `react`, `react-devtools-raycast` and
`@parcel/source-map`. Its `onResolve` condition for routing an import into its namespace, which
re-exports through `export * from …; export { default } from …`, changed:

| Import | Importer is ESM | Importer is CommonJS |
|---|---|---|
| static `import` | wrapped, both versions | not wrapped, both versions |
| `import()` | wrapped, both versions | **2.10.1: not wrapped · 2.11.0: wrapped** |

"Importer is ESM" is the plugin's own test: `.mjs`/`.mts`, or the nearest `package.json` says
`"type": "module"`. `.cjs`/`.cts` and most extension sources without `"type"` count as CommonJS. What
the unwrapped path produced at runtime was not tested, so this entry does not say what bug it fixes.

---

## 2.10.1 — 2026-10-28 · **nothing new; see 2.10.0**

A pure version bump against **2.10.0**. `version/index.js` and `package.json` each differ in one byte
(`0` → `1`). `oclif.manifest.json` differs in 5,616 bytes at identical size; with keys sorted
recursively it is equal apart from `.version`. No app build for 2.10.1 was checked.

---

## 2.10.0 — 2026-10-28 · **bump `@types/react` with it**

Diffed against **2.9.0** (2026-10-22). Runtime claims were checked against **Raycast.app 2.10.0.0**.
One file was added, `dist/utils/composer-mention-tools.js`. `dist/types/` differs only in minifier
renames. Most bundle churn is dependency movement: the four `@oclif/*` packages each went up a
major (`core` 4→5, `plugin-autocomplete` 3→4, `plugin-help` 6→7, `plugin-not-found` 3→4), and
`clipboardy` and `open` are now real dependencies instead of being bundled, which is why `token`
shrank from 34 KB to 7 KB. Raycast's v2.10 Slack announcement was the lead list. Each of its claims is
checked below, and the note left out the `AI.Model` repoints and the `--verbose` flag.

**Fleet impact: one required action, for any extension moving to 2.10.0 while its `@types/react`
resolves to 19.0.x.** Bump `@types/react` to `19.3.0` in the same change. That is the version the
package depends on, and 19.2.14 also passed the probes. Otherwise `tsc` rejects Raycast components
used as JSX (48 sites in `raycast-reader`). Moving `@types/node` to `26.6.5` removes the duplicate
copy, but it was not needed to fix any error. Today 12 fleet extensions already on 2.x resolve
`@types/react` to 19.0.10: `app-store-connect`, `central-icon-system`, `claude-artifacts`,
`dev-null`, `digger`, `fetch`, `google-fonts`, `mercury`, `osaurus`, `otty`, `printing-press` and
`reader`. Eleven pin it exactly. `mercury` declares `^19.0.10` and is held there by its lockfile.
Their lockfiles also hold `@raycast/api` below 2.10, so nothing breaks until someone bumps it. None of the 32 repointed `AI.Model` members is used in the
fleet (`raycast-reader`'s preference keys and source were checked).

### Peer pins moved, and a stale `@types/react` splits the types

`peerDependencies` went from `@types/node 22.19.17 / @types/react 19.0.10 / react-devtools 6.1.1` to
**`26.6.5 / 19.3.0 / 8.0.0`**, still exact pins. The same `@types/*` versions are also regular
`dependencies`. So when the extension pins something else, npm 10.9.8 does **not** raise ERESOLVE.
It quietly installs a second copy under `node_modules/@raycast/api/node_modules/@types/`. With
`@types/react` 19.0.x that second copy breaks JSX:

```
error TS2786: 'Detail' cannot be used as a JSX component.
  … Property 'children' is missing in type 'ReactElement<…>' but required in type 'ReactPortal'.
```

**Observed** (scratch `tsc --noEmit`, `strict`, `jsx: react-jsx`):

| `@raycast/api` | `@types/node` | `@types/react` | Result |
|---|---|---|---|
| 2.9.0 | 22.19.17 | 19.0.10 | exit 0 |
| 2.10.0 | 22.19.17 | **19.0.10** | **TS2786** on every component |
| 2.10.0 | 22.19.17 | 19.2.14 | exit 0 (nested 19.3.0 copy present, still fine) |
| 2.10.0 | 22.19.17 | 19.3.0 | exit 0 |
| 2.10.0 | 26.6.5 | 19.3.0 | exit 0, no nested copies |

A real case: a scratch copy of `raycast-reader` had 4 errors on 2.9.0, all of them from the missing
generated `raycast-env.d.ts`. On 2.10.0 it had **52**, the 48 new ones all TS2786. After
`@types/react@19.3.0` it was back to the same 4. The split `@types/node` copy produced no errors in
these probes, so it is a tidiness bump, not a fix. `ray build` itself was not run.

`types/index.d.ts` also changed `import { JSX } from 'react/jsx-runtime'` to `from 'react'`.

### Runtime: Node 26.12.1

The app bundles `node/node-v26.12.1-darwin-arm64.tar.gz`, and `node-runtime-arm64.json` says
`"nodeVersion":"26.12.1"`. `engines.node` in the package is unchanged at `>=22.22.2`.
The CLI now depends on `react 19.3.1` (was 19.0.0). This pass did not check which React version the
app's extension runtime loads.

### `Clipboard.paste(content, options?)`: `closeMainWindow`

New `Clipboard.PasteOptions = { closeMainWindow?: boolean }` (default `true`). The app shim passes
`closeMainWindow: s?.closeMainWindow ?? !0` to the native `paste` call, so leaving it out behaves as
before. It is opt-in. Fleet users of `Clipboard.paste`: `central-icon-system`, `trimmy`,
`wrap-unwrap`.

### AI mentions: `functionalities: ["AI mention search"]` and `resourceProvider`

The app's manifest schema (backend and main-window bundles) gives `tools` and `commands` entries an
optional `functionalities` array of `"AI mention search" | "AI tool"`. The CLI (`build`, `develop`,
`bundle`, `publish`) gained a top-level `resourceProvider` manifest key, a `src/` file
built as its own entry point (`could not find an entry point for the resource provider "…"`), and
contract checks from `composer-mention-tools.js` run against each tool's extracted schema:

- A mention-search tool takes either `{ query: string }`, a **search**, or no `query` at all, a
  **fixed list**. Any other required input is rejected. The app's backend marks a tool with no
  `query` property `static: true` and calls it with `{}`. It returns items of
  `{ title: string; uri?; content?; description?; icon? }`, as an array or as `{ items: [...] }`,
  and each item needs `uri` or `content`. A tool that fails these checks gets a **warning**, and
  `AI mention search` is removed from its `functionalities`. The tool survives only if another
  functionality (such as `AI tool`) remains. Otherwise it is dropped from the generated tools list.
- A `resourceProvider` must take `{ uri: string }` and return `string` or
  `{ text: string; mimeType?: string }`, or the build reports an **error**.
- An item schema that **declares** `uri` with no `resourceProvider` in the manifest is an
  **error**, even when the items also carry `content`.
- **Runtime limits** (app 2.10.0.0 backend): results are capped at **50** accepted items. Inline
  `content` longer than **4,000** characters is discarded, so an item with no `uri` vanishes
  silently.

The app shim loads the provider as `require(resourceProviderPath)[namedExport || "default"]`.

**What it is for.** In the AI Chat composer, typing `@` offers items from extensions. Picking one
attaches that item's content to the message, the way attaching a file would. The source for this is
the CLI's contract and the release note, not a hands-on test. Read the shapes as two patterns:

- **Return `content` inline.** Use this when each item is small and cheap to build: a snippet, a
  short record, a contact card. It must stay under 4,000 characters. You need no
  `resourceProvider`, and the item schema must not declare `uri`.
- **Return `uri`, read it in a `resourceProvider`.** Use this when the body is large or costs an
  API call: a full document, an issue thread, a transcript. Search and reading are separate entry
  points, so the search does not have to fetch bodies.
- **Search or fixed list.** Take `query` when the set is large, as with issues or notes. Leave it
  out for a short fixed set, such as projects or saved views.

**When it earns a place.** Mentions pay off when the item has a **body** worth attaching: the text
of a note, an issue's description and comments, a meeting transcript. A mention whose content is
just a title and a URL adds little. It gives the model a precise reference, not the linked page's
body, and an ordinary AI tool that lists the same records already lets the model look them up when
asked. Two more things to know:
- An existing AI tool with other required inputs cannot opt in. It needs a separate search tool.
- Adopting this means a floor of `@raycast/api` 2.10.0, with the `@types/react` bump above.
Subscription gating for the composer @ menu was not checked. Raycast's "Composer Mentions" doc page
was not fetched.

### `AI.Model`: 32 repoints, 3 deprecations

Still 180 members, none removed. Three moved from the active block to `@deprecated` with their ids
unchanged: `Anthropic_Claude_Haiku_4.5` (→ Haiku 5.5), `Mistral_Nemo` (→ `Mistral_Small`) and
`Google_Gemini_3.7_Flash` (→ 3.8 Flash). These look like removals if you read only the `-` lines.
32 deprecated members now resolve to new ids, mostly to the successor their `@deprecated` tag already
named: Opus 4.7/4.8 → `anthropic-claude-opus-5`, the Grok 4.3/4.5 aliases → `xai-grok-4.6`,
the GPT-5.3 Codex/5.4 nano/5.6 Sol aliases → 6 Sol/6 Luna/6.1 Sol, and the Gemini 3–3.6 Flash
aliases → 3.8 Flash. The app shim assigns all 180 members the same ids as the 2.10.0 types.

### CLI: `--verbose` on `build` and `develop`

`"Print more details during the build process"`. Before this release only `publish` had the flag.
Nothing else in the oclif manifest changed beyond the `publish` description's URL formatting.

---

## 2.9.0 — 2026-10-22

Diffed against **2.8.2** (2026-10-16). Runtime claims were checked against **Raycast.app 2.9.0.0**.
No files were added or removed, and `dist/types/` is byte-identical. `package.json` and
`dist/commands/version/index.js` each differ in two bytes, the version string. `oclif.manifest.json`
is equal apart from `.version` once keys are sorted recursively, so no command or flag changed. The
only other changes are `types/index.d.ts` (+1,004 bytes) and the `lint`, `validate` and `publish`
bundles (+663, +663 and +671 bytes). Raycast's changelog page still has no entry newer than 2.5.0
(fetched 2026-10-22).

The release does three things: it adds **three `AI.Model` members**, adds an optional
**`revocationEndpoint` to `OAuth.PKCEClient`**, and adds a **manifest check that rejects duplicate
dropdown preference values**.

**Fleet impact:** nothing required. The new check finds no duplicates in any of the 48
`/Users/messina/Developer/GitHub/chrismessina/raycast-*/package.json` manifests, scanned with the same
logic as the CLI, root and per-entry-point preferences included. The scanner flagged a planted
duplicate before the fleet run. `revocationEndpoint` is opt-in. The three fleet extensions that use
`PKCEClient`, `raycast-oura`, `raycast-tesla-energy` and `raycast-threads-client`, could adopt it
when they are next worked on. Whether each provider offers a revocation endpoint was not checked.

### `AI.Model`: three members added

180 members (was 177). None was removed, deprecated or repointed; the diff has no `-` line in the
enum.

- `Vercel_Muse_Spark_1.3` = `gateway-meta/muse-spark-1.3`
- `Vercel_Muse_Wonder_1.0` = `gateway-meta/muse-wonder-1.0`
- `Google_Gemini_4_Argon` = `google-gemini-4-argon`

**The runtime agrees.** The app's live shim
(`/Applications/Raycast.app/Contents/Resources/macos-app_RaycastDesktopApp.bundle/Contents/Resources/api/node_modules/@raycast/api/index.js`)
assigns all 180 members, each to the same id as the 2.9.0 types. The backend bundle contains both
`gateway-meta/…` ids, but not `google-gemini-4-argon`. This pass did not establish what that means
for availability. Subscription gating for the three ids was not checked.

### OAuth: `PKCEClient.Options.revocationEndpoint`

There is a new optional `revocationEndpoint?: string` on `PKCEClient.Options` and on the client. The
types say Raycast stores it with the token set, and calls it when the user logs out or
`removeTokens()` runs. `removeTokens()` resolves once local tokens are removed. Revocation runs in
the background, and a failure is logged as a warning.

The backend (`…/Resources/backend/index.mjs`, app 2.9.0.0) matches:

- **When tokens are saved**, the endpoint is validated and stored with the token set and the client
  id. The endpoint must be an `https:` URL with no username, password or fragment, or the call throws
  `The OAuth revocation endpoint must be an HTTPS URL without credentials or a fragment.`
- **When tokens are removed**, the token set is deleted locally first. Then, if an endpoint was
  stored, the backend sends a form-encoded `POST` with `token`, `token_type_hint` and `client_id`. It
  sends the refresh token when there is one, and otherwise the access token. A failure is logged as
  `Failed to revoke OAuth tokens after local logout` and is not surfaced.
- **With no stored client id**, revocation throws
  `OAuth client ID unavailable for revocation`, and that is caught by the same warning.
- **A stored token set without `revocationEndpoint`** is deleted locally and not revoked with the
  provider. Token sets saved by earlier apps are expected to lack the field. That was not checked
  against a pre-2.9 app or a persisted record.

### Lint: duplicate dropdown preference values are an error

`lint`, `validate` and `publish` each gained one manifest check. It reads root `preferences` and
the `preferences` of every `commands`, `widgets` and `tools` entry. For each preference of type
`dropdown`, it reports any string or number `value` that repeats an earlier option:

```
Duplicate value "x" in dropdown preference "p". Each option must have a unique value.
```

The level is `error`. The check runs before the `--relaxed` branch, so `--relaxed` does not skip
it. **Observed:** the same synthetic manifest passed `ray lint` on 2.8.2 (zero matches) and failed
on 2.9.0, with and without `--relaxed`. The `build` bundle did not change, so `ray build` does not
run this check. `publish --skip-validation` skips it along with the rest of validation.

**Derivation note:** the message is a template literal, so the step-3 natural-language string diff
missed it. It turned up only through the identifier diff (`"/preferences"`, `"dropdown"`) and by
reading the surrounding code.

---

## 2.8.2 — 2026-10-16 · **nothing new; see 2.8.0**

A pure version bump against **2.8.1**. `version/index.js` and `package.json` each differ in one byte
(`1` → `2`). `oclif.manifest.json` differs in 9,695 bytes at identical size, which is the reverse of
the 2.8.1 reordering below. Against 2.8.0 it differs in one byte, the version digit. Every other
file, `types/index.d.ts` included, is byte-identical to 2.8.0. The installed app is 2.8.2.0, and its
`@raycast/api` shim maps all 177 `AI.Model` members to the same ids as the 2.8.2 types.

**Fleet impact:** nothing.

---

## 2.8.1 — 2026-10-16 · **nothing new; see 2.8.0**

A pure version bump against **2.8.0**. `version/index.js` and `package.json` each differ in one byte
(`0` → `1`). `oclif.manifest.json` differs in 9,695 bytes at identical size: the `publish` command
moved from its alphabetical slot to the end of `commands`. With keys sorted recursively, the
manifests of 2.8.0, 2.8.1 and 2.8.2 are equal apart from `.version`. No app build for 2.8.1 was
checked.

---

## 2.8.0 — 2026-10-14

Diffed against **2.7.3** (2026-10-09). Runtime claims were checked against **Raycast.app 2.8.0.0**.
No files were added or removed, and `dist/types/` is byte-identical. `package.json` differs only in
`version`, so no dependency moved. `oclif.manifest.json` is equal apart from `.version` once keys are
sorted recursively, so no command or flag changed. Raycast's changelog page has no 2.6.x, 2.7.x, or
2.8.0 entry; its newest is still 2.5.0 (fetched 2026-10-14).

The release does two things: it **repoints 31 deprecated `AI.Model` members to new ids**, and it
fixes one branch of the AI-tool schema extractor that could emit a wrong output schema.

**Fleet impact:** none required. The only fleet source that names `AI.Model` members is
`raycast-reader`. Its default model, `AI.Model["OpenAI_GPT-5.4_nano"]` (eight uses in
`/Users/messina/Developer/GitHub/chrismessina/raycast-reader/src/config/ai.ts`), is **deprecated in this
release** in favor of `OpenAI_GPT-6_Luna`. Its id is unchanged, so the extension still requests
`openai-gpt-5.4-nano`. These artifacts do not show how long the backend keeps serving that id. The
other members it uses are still active: `OpenAI_GPT-5.5_Instant` in `prompts.ts` and all seven
Summary Model preference values. The new `Anthropic_Claude_Haiku_5.5` is not one of those
preference values.

### `AI.Model`: 31 deprecated members now resolve to different ids (the 2.3.0 pattern again)

177 members (was 176). None was removed. Sorted by `name`, the two enums differ in three ways:

- **Added:** `Anthropic_Claude_Haiku_5.5` = `anthropic-claude-haiku-5-5`.
- **Deprecated, same id (10):** `OpenAI_GPT-5.3_Codex`, `OpenAI_GPT-5.4_nano`,
  `Anthropic_Claude_Opus_4.7`, `Anthropic_Claude_Opus_4.8`, `Google_Gemini_3.6_Flash`, `_3.5_Flash`,
  `_3.1_Flash_Lite`, `_3_Flash`, `xAI_Grok-4.5`, and `xAI_Grok-4.3`. The diff shows each as a `-` in the
  active block and a `+` in the deprecated block with the same value.
- **Repointed (31), all already deprecated.** An extension that names one of these now sends a
  different model id, with no source change:

  | Old id | New id | Members |
  |---|---|---|
  | `openai-gpt-4o-mini` | `openai-gpt-6-luna` | 5 (`OpenAI_GPT-4o_mini`, `OpenAI_GPT4o-mini`, `OpenAI_GPT3.5-turbo`, `OpenAI_GPT3.5-turbo-instruct`, `Qwen_2.5_32B`) |
  | `openai-gpt-4.1-mini`, `-4.1-nano`, `-5-nano`, `openai_o1-o4-mini`, `openai_o1-o3-mini` | `openai-gpt-6-luna` | 9 |
  | `openai-gpt-4`, `-4o`, `-4.1`, `-5.1`, `-5.2` | `openai-gpt-6-sol` | 8 |
  | `openai-gpt-5.3-instant` | `openai-gpt-6.1-sol` | 1 |
  | `openai-gpt-5-mini` | `openai-gpt-5.4-mini` | 2 |
  | `google-gemini-2.5-flash` | `google-gemini-3.8-flash` | 4 (`Google_Gemini_2.5_Flash`, `_1.5_Flash`, `_1.5_Pro`, `_2.0_Flash_Thinking`) |
  | `google-gemini-2.5-pro` | `google-gemini-3.1-pro` | 1 |
  | `google-gemini-2.5-flash-lite` | `google-gemini-3.5-flash-lite` | 1 |

  After this release, no member resolves to any of the 16 old ids. Several targets are a different
  model family from the name, for example `OpenAI_GPT-5_nano` → `openai-gpt-6-luna` and `OpenAI_GPT-4` →
  `openai-gpt-6-sol`. Cost, latency, and subscription gating for the new ids were not checked.

Many `@deprecated` hints were also retargeted, for example the whole `xAI_Grok*` family from
`Grok-4.3`/`4.5` to `Grok-4.6`, and `Anthropic_Claude_*Opus*` to `Opus_5`. A deprecated member's hint and
value routinely disagree: 32 of them in 2.8.0, and 33 in 2.7.3. The hint names the suggested
replacement, while the value is what the request actually sends. For example, `xAI_Grok-4` says to use
`Grok-4.6` but still sends `xai-grok-4.3`.

**Runtime agrees.** The app's live shim
(`/Applications/Raycast.app/Contents/Resources/macos-app_RaycastDesktopApp.bundle/Contents/Resources/api/node_modules/@raycast/api/index.js`)
assigns all 177 members, each one to the same id as the 2.8.0 types. No member is missing and none
is extra. The 2.8.0 npm package has no `main` and no runtime enum values (its `package.json` declares only
`types`), so an extension's `AI.Model[...]` values come from that shim. The inference is that the
repoint follows the installed app, not the `@raycast/api` version the extension pins. This pass did
not run an extension pinned to an older version to observe it.

### Build: the AI-tool schema extractor no longer mutates the checker's union type

This is the only logic change in the bundles. It appears identically in `build`, `bundle`, `develop`,
`publish`, `publish-to-store`, and `extract-tools-info`, and it accounts for their −160/−170 bytes.
In the `TypeFlags.Union` branch of the type-to-JSON-schema converter, 2.7.3 dropped `undefined` from
an optional union by **assigning to the TypeScript checker's own type**
(`Ie.types=Ie.types.filter(…)`) and recursing. 2.8.0 filters into a local array and makes the
single-member, all-string-literal (`enum`), and all-boolean-literal checks against that copy.

**This is a bug fix, and it can change generated schemas.** The old write removed `undefined` from
the checker's own union, so any type resolved *after* the input schema saw the altered union. Both
versions convert the input before the output type, so a tool's **output** schema could come out
wrong in 2.7.3. A counterexample, run through each tarball's own `getSchemas` (bundled TypeScript
6.0.2):

```ts
type Input = { state?: "todo" | "done" };
type Output = undefined extends Input["state"] ? "yes" | "present" : "no" | "absent";
export default function tool(input: Input): Output { … }
```

2.7.3 emits `{"type":"string","enum":["no","absent"]}`, and 2.8.0 emits
`{"type":"string","enum":["yes","present"]}`. Both emit the same input schema. Because
`Input["state"]` includes `undefined`, 2.8.0's result is the correct one. *(Found by the Codex
review of this entry, 2026-10-16, and reproduced before writing it here.)*

On real code the fix made no difference. `getSchemas` from both tarballs was run against the 16
fleet checkouts that have `src/tools/`. Together those give 75 tools, 33 `enum` keys (from optional
string-literal unions such as `state?: "todo" | "done"`), and 599 `type` keys. The output was
**byte-identical in all 16**. That holds for this sample only. A tool whose types depend on an
optional union seen earlier in the same extraction can get a different schema under 2.8.0.

Derivation: identifier churn hides everything in a raw diff. Splitting on `;,{}` and replacing every
1–4 character identifier (including `$`-prefixed ones) with `X` reduced each bundle diff to these 17
lines.

---

## 2.7.3 — 2026-10-09 · **nothing new; see 2.7.0**

A pure version bump against **2.7.2**. `version/index.js` and `package.json` each differ in one byte
(`2` → `3`). `oclif.manifest.json` is equal apart from `.version` once keys are sorted recursively.

---

## 2.7.2 — 2026-10-08 · **nothing new; see 2.7.0**

A pure version bump against **2.7.1**, verified at byte level. Only `dist/commands/version/index.js`,
`oclif.manifest.json`, and `package.json` differ. The first and last each differ in one byte (`1` →
`2`). `oclif.manifest.json` differs in 16,373 bytes at identical size. Parsed as JSON its `commands`
value differs, but with keys sorted recursively the two manifests are equal apart from `.version`,
so the churn is key order. The installed app is 2.7.2.0.

---

## 2.7.1 — 2026-10-07 · **nothing new; see 2.7.0**

A pure version bump against **2.7.0**, published seven hours after it. It shows the same signature as
2.7.2: one differing byte (`0` → `1`) in `version/index.js` and `package.json`, and `oclif.manifest.json`
key-order churn (8,316 bytes) that is equal apart from `.version` once keys are sorted recursively.

---

## 2.7.0 — 2026-10-07

Diffed against **2.6.3** (2026-10-05), and runtime claims were checked against **Raycast.app 2.7.2.0**.
No app build matching 2.7.0 was available, so the app observations describe 2.7.2.0 only. Every 2.7.x
change is in this release, because 2.7.1 and 2.7.2 are pure bumps. `package.json` differs only in
`version`, so no dependency moved. `oclif.manifest.json` is canonically equal apart from `.version`,
so no command or flag was added or removed and no flag default changed. Raycast's changelog page has
no 2.6.x or 2.7.x entry; its newest is 2.5.0 (fetched 2026-10-08).

**Fleet impact:** none required. The `AI.Model` change touches no member the fleet uses: the only
`AI.Model[...]` source is `raycast-reader`. *(Corrected 2026-10-14: this entry originally said
`raycast-reader` "still uses `OpenAI_GPT-5_nano`", which was already stale when it was written. That
extension had switched to `OpenAI_GPT-5.4_nano` in `a0fc458`, 2026-10-04, and neither member changed in
2.7.0, so the conclusion stands.)*
The build-output change below needs no source change, but a multi-entry-point extension may now get a
generated `node_modules/` in its `ray build` output. That happens only when an npm package is
bundled into at least two entry points, passes the skip rules, and the shared copy is smaller.

### Build: shared npm dependencies are hoisted into a generated `node_modules/` (new, ungated)

New file `dist/utils/shared-dependencies.js`. `build`, `develop`, and `publish` each contain one call
to its planner, with no flag around it. On every build:

- It considers all entry points together: commands, `ai.modelProvider`, tools, and widgets. With
  fewer than 2 it does nothing.
- It runs a non-writing esbuild analysis pass and finds npm packages bundled into **2 or more** entry
  points. It skips a package that appears at more than one `node_modules` root (two copies), that is
  reached through a non-matching specifier, or that is already in `external`.
- It bundles each such package once into `<outputDir>/node_modules/<pkg>/`, with a generated
  `package.json` `exports` map. It writes a marker file, `node_modules/.raycast-shared-dependencies`
  ("generated by `ray build`; do not edit"), and marks those specifiers external for the real build.
  ESM-format packages get an interop shim (`raycast-shared-interop`).
- It keeps a package shared only if the vendored copy is **smaller** than the bytes it occupied across
  the entry points. It iterates up to 5 times, dropping packages that do not pay. If an esbuild pass
  resolves with errors or without a metafile, it shares nothing. An esbuild call that **throws** is
  not caught by the planner and fails the build.
- It logs `sharing <pkg> across <n> entry points (<before> -> <after>)` at info level.
- Before each build it deletes `<outputDir>/node_modules` **only if** the marker file is present.

The analysis pass also stubs `swift:` and `rust:` imports (`raycast-stub-native-modules`) and keeps
the existing native-binding (`.node`) error.

### Build: output is staged, then swapped into place

New file `dist/utils/build-output.js` (`withStagedBuildOutput`). The build now writes to a sibling
`.raycast-build-*` temp directory and then renames each top-level entry into the output directory,
backing up what it replaces. If the swap fails, it restores the previous entries. Only when that
restore also fails does it report the path where the backup was left. A failure during the build
itself happens before the swap, so the existing output is left untouched.
`dev.log` and `cli.pid` are carried through untouched. New error: **"The build output directory must
not contain the extension source directory"**, thrown when `--output` is the source directory or one
of its ancestors.

### `widgets` manifest key: added, dark on both sides

The 2.6.3 `build` and `lint` bundles contain no `widgets` string, and 2.7.0 adds one:

- **Manifest:** a top-level `widgets` array, with each item `{name, title, description, icon?,
  interval?}`. `name` maps to `src/widgets/<name>.{tsx,ts,js,jsx}`, and the schema describes widgets
  as "available in Widget Settings. Widgets are not commands." `interval` has the description
  "Refresh the widget in the background at this interval, such as 5m or 1h." Builds emit widget
  entries to `<outputDir>/widgets/`, and widget names join the duplicate-entry-point check.
- **CLI gate:** `build`, `develop`, `publish`, `lint`, and `validate` each read the manifest through a
  function that throws `"Widgets require a Development or Internal build of @raycast/api."` when
  `widgets` is non-empty. The flag it tests is assigned once, `=!1`, and is only ever read. The widget
  JSON schema is merged into lint validation only when that flag is set.
- **App gate (2.7.2.0):** the live API shim's entry-point dispatch has `case "widget": { if (!1) …;
  throw new Error("Widgets are not supported in this build") }`. The backend's manifest schema
  accepts `widgets`, and it has an `extensionHost.openWidgetPreferences` request.
- `types/index.d.ts` contains no widget type or function, so there is no public API surface for widgets.

A public extension cannot ship a widget today. These artifacts do not show when or whether that changes.

### `ray login` tokens: expiry is recorded and checked

New file `dist/utils/token-expiry.js`. `login` now stores `TokenExpiresAt`, taken from `expires_at` or
derived from `expires_in`, together with a 16-hex SHA-256 fingerprint of the token. The expiry is
honored only while the fingerprint still matches the stored token, and it is ignored entirely when
`RAY_TOKEN` is set. An authenticated command with a stored expiry in the past now exits with **"token
expired. please first log in with 'ray login'"**. A 401 whose `WWW-Authenticate` header carries
`error="invalid_token"` and the word "expired" now produces the same message instead of the generic
"not authorized". An extension's code is unaffected; this is the author's CLI session.

### `ray publish`: recovers from an interrupted fork operation

`publish` now checks the cached `raycast/extensions` clone for an in-progress operation before it
proceeds. It looks for `rebase-merge/` or `rebase-apply/` (a rebase), and for `MERGE_HEAD` or any
unmerged path (a merge). If it finds one it prompts: "A previous operation didn't finish. Discard that
attempt and continue? Your extension's local changes will be kept." A yes runs `git rebase --abort`,
or `git reset --hard HEAD` for a merge. A no throws "Cancelled. The previous operation was left
unchanged." The string `fatal: refusing to merge unrelated histories` no longer appears in
`utils/publish/git.js`.

### Lockfile registry check: tightened, not new

The "non-official npm registry" check on `package-lock.json` existed in 2.6.3 and now lives in
`dist/utils/package-lock.js`. The allowlist is the same (`registry.npmjs.org`, `npm.jsr.io`,
`cdn.sheetjs.com`), but matching changed:

- 2.6.3 used a case-insensitive negative lookahead on the host **prefix**, so
  `registry.npmjs.org.example.com` passed. 2.7.0 compares the exact host, case-sensitively.
- A new parameter allows `npm.pkg.github.com/download/@raycast/api/<x.y.z>-alpha.<n>/<sha>`, but
  the only call sites, in `lint`, `validate`, and `publish`, all pass `false`. So the exception is
  never enabled in the public package.

### `AI.Model`: 1 added, 1 deprecated, no id changed

- **Added:** `OpenAI_GPT-6.1_Sol` = `openai-gpt-6.1-sol`.
- **Deprecated, same id:** `OpenAI_GPT-5.6_Sol` moved to the deprecated block; it now says to use
  `GPT-6.1_Sol`. The older alias `OpenAI_GPT-5.2_Instant` (value `openai-gpt-5.6-sol`) now also points
  at `GPT-6.1_Sol` in its doc comment.
- The sorted `name = value` sets differ by exactly the one addition (175 → 176).

### Other type changes: no effect on callers

- `LaunchContext.entryPointType` is now `keyof EntryPointTypes`, where `EntryPointTypes` is a new
  **non-exported** `declare interface { command; tool }`. It resolves to the same `"command" | "tool"`.
  Because it is not exported, extensions cannot augment it. Note that `"widget"` is not in it.
- `Toast` gained private `pendingRequest`, `enqueueRequest`, and `getRequestOptions`. The 2.7.2.0 app
  shim shows what they do: `show`, `update` (called by every property setter), and `hide` now run
  through a per-toast promise chain, so a setter fired right after `showToast` can no longer overtake
  the show. This was observed in the 2.7.2.0 shim only. No public `Toast` signature changed.
- The `dist/types/` declarations differ only in minifier renaming inside `manifest-schema.d.js`
  (an empty module, 397 bytes both sides).

---

## 2.6.3 — 2026-10-05 · **nothing new; see 2.6.0**

A pure version bump against **2.6.2**, verified at byte level. `version/index.js` and `package.json`
each differ in one byte (`2` → `3`). `oclif.manifest.json` has 7,668 bytes of key-order churn and is
equal apart from `.version` once keys are sorted recursively.

---

## 2.6.2 — 2026-10-02 · **nothing new; see 2.6.0**

A pure version bump against **2.6.1**, published six hours after it. Only `version/index.js`,
`oclif.manifest.json`, and `package.json` differ, each in **one byte** (`1` → `2`).

---

## 2.6.1 — 2026-10-02 · **nothing new; see 2.6.0**

A pure version bump against **2.6.0**. Only `version/index.js`, `oclif.manifest.json`, and
`package.json` differ, each in **one byte** (`0` → `1`).

---

## 2.6.0 — 2026-09-30

Diffed against **2.5.3** (2026-09-28). Runtime claims were checked against **Raycast.app 2.6.0.0**.
No files were added or removed, and `dist/types/` is byte-identical. The release changes the
`AI.Model` enum, tightens one exported model-provider type, and changes two CLI behaviors. Raycast's
changelog page has no 2.6.0 entry; its newest is 2.5.0 (fetched 2026-09-30).

**Fleet impact:** `raycast-reader` uses `AI.Model["OpenAI_GPT-5_nano"]` eight times in
`/Users/messina/Developer/GitHub/chrismessina/raycast-reader/src/config/ai.ts`, and that member is now
deprecated in favor of `OpenAI_GPT-5.4_nano`. The id did not change, so the extension still requests
`openai-gpt-5-nano`. These artifacts do not show whether the backend keeps serving that id. No other
fleet source references a member deprecated in this release, and none sets `providerOptions`.

### `AI.Model`: 16 members deprecated, 1 added, no id changed

- **Added:** `Anthropic_Claude_Sonnet_5.5` = `anthropic-claude-sonnet-5-5`.
- **Deprecated, same id:** the diff shows 16 members removed from the active block, and all 16 come back
  in the deprecated block with identical values. They are `OpenAI_GPT-5_mini`, `OpenAI_GPT-5_nano`,
  `OpenAI_GPT-4.1` (and its `_mini`/`_nano` variants), `OpenAI_GPT-4`, `OpenAI_GPT-4o` (and `_mini`),
  `OpenAI_GPT-5.1`, `OpenAI_GPT-5.2`, `OpenAI_GPT-5.3_Instant`, `OpenAI_o4-mini`, `OpenAI_o3-mini`, and
  `Google_Gemini_2.5_Pro`/`_Flash`/`_Flash_Lite`. Their replacements are `GPT-6_Sol` or `GPT-6_Luna`,
  `GPT-5.4_mini`/`_nano`, `Gemini_3.1_Pro`, `Gemini_3.8_Flash`, and `Gemini_3.5_Flash_Lite`.
- **Older deprecated aliases** now point at the new targets. For example, `OpenAI_GPT3.5-turbo` now
  says to use `GPT-6_Luna` where it used to say `GPT-4o_mini`. Only the doc comments changed; their
  values did not.
- The `@defaultValue` doc comment on `Model` changed from `OpenAI_GPT-5.6_Luna` to `OpenAI_GPT-6_Luna`.
  That is type documentation only. This pass did not locate the runtime default.

This is **not** a repeat of 2.3.0's silent repoint. The sorted `name = value` sets of the two enums
differ by exactly one line, the Sonnet 5.5 addition (174 → 175 members).

### `AI.ModelProviderOptions` / `AI.ModelRequest`: fields now required

This matters only to an extension that declares `ai.modelProvider` (see 2.5.0). Both types are exported
from the `AI` namespace as aliases of `declare`d types, so the change is public:

- `ModelRequest.providerOptions` is now **required**; it was optional.
- `providerOptions.raycast.locale` and `.currentDate` are now **required**; they were optional.
- New required field: `providerOptions.raycast.sessionId: string`, documented as "the chat/session ID,
  stable across turns in the same conversation."

The 2.6.0.0 app matches the new types. `backend/index.mjs` builds `raycast` as `locale:
e.locale??navigator.language`, `currentDate: e.current_date??new Date().toISOString()`, and `sessionId:
e.thread_id??sn()`, so all three always carry a value. It also sends `messageId`, `bufferId`,
`resumeFrom`, and `modelId`, none of which are typed. A provider that reads these fields can drop its
`?.` guards. Code that builds a `ModelRequest` by hand, such as a test fixture, must now supply
`providerOptions` with all three fields.

### CLI

- **`build-refresh` is silent when Raycast is not running.** The shared app-communication helper
  (`dist/utils/raycast-app-communication.js`, inlined into `build`, `bundle`, `develop`, and
  `publish`, which accounts for the +33 bytes in each) now returns without a warning when the command
  is `build-refresh` and no Raycast process is found. Every other command still warns
  `Raycast is not running`. `ray build` sends `build-refresh` after a build that has no `--output`, so
  a headless `ray build` no longer prints that warning.
- **Private-organization `ray publish` skips notifying Raycast under CI.** After a successful publish to
  a private organization store, the app notification now also requires `process.env.CI` not to equal
  `"true"` (case-insensitive). Before, `--skip-notify-raycast` was the only way to suppress it. This is
  the only notify call site in the `publish` bundle.

`oclif.manifest.json` differs only in `.version`, so no command or flag was added or removed.

---

## 2.5.3 — 2026-09-28 · **nothing new; see 2.5.0**

A pure version bump against **2.5.2**, verified at byte level. Only `dist/commands/version/index.js`,
`oclif.manifest.json`, and `package.json` differ. The first and last each differ in one byte (`2` →
`3`). `oclif.manifest.json` differs in 6,468 bytes at identical size, and parsed as JSON the only
differing key is `.version`. Raycast's changelog page has no entry for 2.5.1 through 2.5.3 (fetched
2026-09-28). The installed app is 2.5.3.0.

---

## 2.5.2 — 2026-09-25 · **nothing new; see 2.5.0**

A pure version bump against **2.5.1**, verified at byte level. Only `dist/commands/version/index.js`,
`oclif.manifest.json`, and `package.json` differ. The first and last each differ in one byte (`1` →
`2`). `oclif.manifest.json` differs in 8,339 bytes at identical size, and parsed as JSON the only
differing key is `.version` — the same key-order churn as 2.5.1. Raycast's changelog page has no
entry for 2.5.1 or 2.5.2 (fetched 2026-09-25). The installed app is 2.5.2.0.

---

## 2.5.1 — 2026-09-24 · **nothing new; see 2.5.0**

A pure version bump, verified at byte level. Only `dist/commands/version/index.js`,
`oclif.manifest.json`, and `package.json` differ from 2.5.0. The first and last each differ in one
byte (`0` → `1`). `oclif.manifest.json` differs in 5,596 bytes at identical size, which is **not** a
version-only signature on its face — but parsed as JSON the two manifests differ in exactly one key,
`.version`. The byte churn is key order. Published three hours after 2.5.0.

---

## 2.5.0 — 2026-09-24

Diffed against **2.4.1**. First derived from the npm packages alone while the installed app was
2.4.1.0; the runtime claims were then checked against **Raycast.app 2.5.1.0** the same day (section
*Checked against the app*, below).

**Raycast now has a public changelog** —
[developers.raycast.com/misc/changelog](https://developers.raycast.com/misc/changelog), with dated
entries back to 1.25.0 (2021-10-13). It is vendor prose and it is **incomplete**: fetched 2026-09-24,
it has an entry for 2.5.0 but none for 2.4.0 or 2.4.1, so the Skills capability that shipped in the
2.4.0 CLI (below) first appears there under 2.5.0. Use it as a lead list; this file stays the record
of what the artifacts show.

### What moved

`types/index.d.ts` grew 12.5 KB (10 lines out, 422 in). The publish, build, bundle, and develop
bundles changed by 62–242 bytes each. No file was added or removed. `oclif.manifest.json` compares
equal apart from `.version`, so **no CLI command or flag changed.** `dist/types/manifest-schema.d.js`
differs only in a minifier variable name.

### Extensions can provide AI models — the types are new, the build support is not

New in the public surface:

- `AI.refreshModels(): Promise<void>`
- `AI.RegisteredModel`, `AI.GetModels`, `AI.StreamCompletion`, and the `AI.Model*` request/stream
  types (`ModelMessage`, `ModelRequest`, `ModelStream`, `ModelStreamPart`, …), all exported aliases
  of an `ExtensionModel*` family. **That is the family the 2.4.0 entry below recorded as dropped** —
  absent from 2.4.1 entirely. It returns in 2.5.0 still as `declare type`; what is new and public is
  the `AI.*` aliases that point at it.
- `AI.ask`'s `model` option is now `ModelSelector = Model | { id: string }`, so an extension can name
  one of its own models by id. This widens the type; every existing call still typechecks.
- A registered model declares `id`, `title`, and optional `isLocal`, `icon`, `description`,
  `contextWindow`, `sizeInBytes`, and `capabilities` (`systemMessage`, `temperature`, `vision` media
  types, `tools`, `streaming`, `reasoningEffort` with its options).

The **manifest** side already existed. The 2.4.1 build bundle resolves `ai.modelProvider` to a file
under `src/` and fails with *"Make sure ai.modelProvider in the package.json corresponds to a file in
the src directory"*; 2.5.0's code for this is identical apart from minifier names. So `modelProvider`
is not new CLI behavior in 2.5.0 — what 2.5.0 adds is the typed API to implement one.

### `ai.mcp` — new in the build output

The build bundle's `mcp` occurrences go from 0 to 4, all in one place: after writing `plugin.json`
and copying `skills/`, the build now writes `.mcp.json` to the output directory as
`{ "mcpServers": { "<plugin name>": <ai.mcp> } }`, and **deletes** it when `ai.mcp` is absent. The
value is passed through verbatim — no occurrence of `mcp` in the build validates its shape — so a
malformed server entry is not caught at build time.

### `AI.experimental_decide`

```ts
AI.experimental_decide(
  { state: unknown, questions: Record<string, DecisionQuestion> },
  { signal?: AbortSignal },
): Promise<DecisionAnswers<Questions>>
```

Three question types, discriminated by `type`. `choice` takes `instructions` and a `criteria` map of
option → description, and answers with `choice`, `confidence`, and per-option `probabilities`. The
other two are typed as `NoulQuestion` (sic — the declaration's own spelling) and `ScoreQuestion`.
Answers are typed per question key.

### AI model enum: 9 members repointed, 4 added

No member was removed — each `-` line reappears in the `+` block with a new target:

| Member(s) | 2.4.1 | 2.5.0 |
|---|---|---|
| `Anthropic_Claude_Sonnet`, `_Sonnet_4.5`, `_4.5_Sonnet`, `_3.7_Sonnet`, `_Sonnet_3.7` | `anthropic-claude-sonnet-4-5` | `anthropic-claude-sonnet-5` |
| `OpenAI_GPT-5`, `OpenAI_GPT5`, `OpenAI_o3` | `openai_o1-gpt-5` / `openai_o1-o3` | `openai-gpt-5.6-terra` |
| `xAI_Grok-4.20` | `xai-grok-4.20` | `xai-grok-4.5` |

Added: `OpenAI_GPT-6_Sol`, `OpenAI_GPT-6_Luna`, `Anthropic_Claude_Opus_5.5`, `xAI_Grok-4.7`.

This is the same kind of silent repoint as 2.3.0: code that names `AI.Model.Anthropic_Claude_Sonnet`
now gets a different model with no source change.

### Publishing: git errors deduplicated, and token redaction now covers stdout and stderr

`dist/utils/publish/git.js` changed how a failed git command becomes an error:

- **2.4.1** — `failed running git ${message with oauth2:gho_… redacted}` followed by git's stdout and
  stderr, **unredacted**.
- **2.5.0** — `[message, stdout, message.includes(stderr) ? "" : stderr]`, empty parts dropped,
  joined, and **the whole string** redacted.

The first half is the "no longer repeat" in Raycast's note: stderr is dropped when the message
already contains it. The second half is not in the note: a `gho_` token that git echoed to stdout or
stderr was printed in a 2.4.1 publish error and is masked in 2.5.0.

### Checked against the app (Raycast 2.5.1.0)

Read from `Raycast.app/Contents/Resources/macos-app_RaycastDesktopApp.bundle/Contents/Resources/`
(`backend/index.mjs`, `frontend/*.js`, and the runtime shim
`api/node_modules/@raycast/api/index.js`).

- **`AI.experimental_decide` is live, with no internal-build gate.** The shim forwards it as an
  `aiDecide` request and throws `TypeError("AI.experimental_decide state must be JSON-serializable")`
  when `state` does not survive `JSON.stringify`. The note does not mention that constraint.
- **`AI.refreshModels` is live** — a `refreshModels` request in the backend's method table.
- **MCP config is validated by the app, not the build.** The backend's schema accepts exactly two
  shapes, both `.strict()` (unknown keys rejected):
  - `{ type?: "stdio", command, args?: string[], env?: Record<string,string> }`
  - `{ type?: "http" | "sse", url (http/https only), headers?: Record<string,string>, oauth?: … }`,
    where `oauth` is `{ type: "dynamic" }` or `{ type: "static", clientId, clientSecret?, scopes? }`.

  So HTTP and stdio are confirmed. **SSE, custom headers, and static-client OAuth are also supported
  and are not in the note.** A malformed `ai.mcp` passes `ray build` and fails when the app loads it.
- **`mcp` and `skills` in an AI config file:** the app never reads one — no `ai.yaml` string in its
  bundles. The CLI build does, and checks four names in this order: `ai.json`, `ai.json5`,
  `ai.yaml`, `ai.yml`; the 2.4.0 entry below records how it merges them into the manifest's `ai`.
- **Skill mentions exist in AI Chat.** The frontend has an `ai-skill-mentions` module, and the
  chat playground's sample text uses the syntax `@skill:weekly-update`.
- **Extension models are opt-in per extension.** Each extension's settings carry
  `modelProviderEnabled` (default `false`), toggled in extension settings; failure reads *"Could not
  enable AI models"*. The note does not say a user has to turn this on.
- **Fork Extension** is an action in an extension's *Configure* section, shown only when the
  extension is `publishedOnGitHub`. It is also exposed as a Raycast AI tool, `fork-extension`
  (*"Fork a Raycast Store extension into a local development project by its handle and name"*),
  which refuses when the destination folder already exists.

- **Extension models require Pro — confirmed.** The backend registers every extension-provided
  model with `allowed_subscription_types: ["pro", "advanced_ai"]`, the same tag it gives local Ollama
  models, and the frontend model store (`ai-models-store-*.js`) checks
  `allowed_subscription_types?.includes(...)` to decide whether a model is locked for the user.
  (A first search only near `modelProvider` found nothing; the gate is on the registered model
  object. Codex located it.)

### Fleet impact

- **Nothing breaks.** Every type change widens or adds. No fleet extension names an `AI.Model`
  member (searched `raycast-*/src`, 2026-09-24); `reader` and `tesla-energy` call `AI.ask` with the
  default model, which this diff does not describe.
- **No dependency floor moves.** Nothing in 2.5.0 is required by existing code.
- **A model-provider or MCP extension targets `^2.5.0`** — the model types and the `.mcp.json`
  output first exist there. A Skills-only extension needs `^2.4.0` (below).

---

## 2.4.1 — 2026-09-14 · **nothing new; see 2.4.0**

A pure version bump, **verified at byte level** rather than inferred from file sizes. Only
`dist/commands/version/index.js`, `oclif.manifest.json`, and `package.json` differ from 2.4.0, and
`cmp -l` reports **exactly one differing byte in each** — octal `060` → `061` (`cmp -l` prints octal), i.e. ASCII `0` → `1`.
That is the version string and nothing else. `types/index.d.ts` is byte-identical and the oclif
command map compares equal.

> Size equality alone would *not* have established this — a same-length functional edit is possible.
> The one-byte `cmp -l` is what makes "zero functional change" a fact instead of a guess.

**2.3.1 (2026-09-11) was the same shape** against 2.3.0 (same three files, same one-byte deltas). So everything between 2.3.0 and 2.4.1 landed
in **2.4.0**, below.

---

## 2.4.0 — 2026-09-14

Diffed against **2.3.0** (2.3.1 being an empty bump). The installed Raycast app reports `CFBundleShortVersionString` **2.4.1.0**, which matches API
**2.4.1** (the current release), not the 2.4.0 documented here. Across the two pairs observed so far
— 2.3.0/2.3.0.0 and 2.4.1/2.4.1.0 — app and package version numbers have coincided. Two coincidences
are not a stated release policy; do not rely on it beyond picking which app to inspect.

### Every built extension now emits an Agent Plugin manifest

Two new files ship in 2.4.0 — `dist/utils/skills.js` (118 KB) and `dist/utils/agent-plugin.js`.
The second is the more consequential one.

`ray build` now writes a **`plugin.json`** into the build output, produced by
`createAgentPluginManifest()` and declaring:

```
$schema: https://agent-plugins.org/schemas/1.0.0/plugin.schema.json
```

It carries `name` (slug-normalized: lowercase, no `--` or `..`, max 64 chars), `description`,
`author`, `license`, and optional `keywords` / `version` / `homepage` derived from the manifest. The
same code is present in `build`, `bundle`, and `publish`.

**This is automatic and not opt-in.** Any extension built with 2.4.0+ emits an agent-plugin manifest
alongside its compiled output, and `skills/` is copied into the build output next to it. Taken with
the Skills format below, the direction is that a Raycast extension is also consumable as an agent
plugin under a third-party open schema — `agent-plugins.org` is not a Raycast domain.

What the diffs do **not** establish: whether anything currently reads that `plugin.json`, whether
Raycast is adopting the standard beyond emitting it, or who owns the schema. The manifest is
written; the consumer is not visible from the package.

### Extensions can now ship Skills

The headline, and it is a whole new extension capability. `ray lint` / `ray validate` gained a
**"validate extension skills"** step. Both bundles also grew 146 KB and now contain a YAML and a
JSON5 parser. The parsers are what the new `ai.yaml` / `ai.json5` config loading requires, so they
almost certainly arrived together — but co-occurrence in one release is the observation; the causal
link is inference.

**Layout** — hardcoded to a `skills/` directory at the extension root:

```
skills/<skill-name>/SKILL.md
```

**Rules the validator enforces** (all of these abort the build):

| Rule | Failure message |
|---|---|
| `skills/` must be a directory | `skills path "skills" must be a directory` |
| Every child must be a directory | `skills must use the "skills/<skill-name>/SKILL.md" format` |
| Each must contain `SKILL.md` | `skill "<n>" must contain "skills/<n>/SKILL.md"` |
| Must open with YAML frontmatter | `skill file "<p>" must start with YAML frontmatter` |
| `name`: 1–64 chars, lowercase letters/digits/single hyphens | `invalid frontmatter name` |
| Directory name must equal frontmatter `name` | `skill directory "<d>" must match its frontmatter name "<n>"` |
| `description`: 1–1024 chars | `invalid frontmatter description` |
| Every skill on disk must be declared | `skill "<n>" must be declared in package.json ai.skills or an AI configuration file` |
| Every declared skill must exist on disk | `declared skill "<n>" is missing from "skills"` |
| No duplicate declarations | `declares skill "<n>" more than once` |
| Declared skill needs a non-empty `title` | `must have a non-empty string title` |

`.DS_Store` is skipped explicitly. The `description` shown to the model comes from the SKILL.md
frontmatter; `title` and optional `icon` come from the declaration.

This is the same `skills/<name>/SKILL.md` + frontmatter shape Claude Code uses.

### AI configuration can move out of `package.json`

The `ai` block can live in a standalone file instead. Resolution order is **first match wins**:

```
ai.json  →  ai.json5  →  ai.yaml  →  ai.yml
```

The file's contents are the **`ai` object itself**, not a whole manifest — the linter does
`manifest.ai = mergeAiConfig(manifest.ai)`, and the merge is `{...manifest.ai, ...configFile}`.
So it is a **shallow per-key merge into `ai`**, not a wholesale replacement of it: a config
declaring only `skills` leaves every other `ai` key from `package.json` intact.

**`null` means "fall back", not "delete".** Null-valued keys are stripped from the config object
*before* the spread, so the `package.json` value survives. The one exception is `icon: null` on an
individual skill entry, which is deleted from that entry and therefore does leave the skill
icon-less. A parse failure is fatal: `cannot read ai.yaml: <err>`.

### `AI.Model`

**Added:** `OpenAI_GPT-6_Astra` (`openai-gpt-6-astra`), `Anthropic_Claude_Fable_5.1`
(`anthropic-claude-fable-5-1`), `Vercel_DeepSeek_V4.1_Flash` (`gateway-deepseek/deepseek-v4.1-flash`).

**Five OpenAI members moved to deprecated with repointed values** — the same silent-remap pattern as
2.3.0's Groq/Baseten shuffle. Nothing was removed; all five still compile.

| Member | 2.3.0 value | 2.4.0 value |
|---|---|---|
| `OpenAI_GPT-4_Turbo` | `openai-gpt-4-turbo` | `openai-gpt-5.6-terra` |
| `OpenAI_GPT-5.2_Instant` | `openai-gpt-5.2-instant` | `openai-gpt-5.6-sol` |
| `OpenAI_o1` | `openai_o1-o1` | `openai-gpt-5.6-terra` |
| `OpenAI_o1-preview` | `openai_o1-o1` | `openai-gpt-5.6-terra` |
| `OpenAI_GPT4-turbo` | `openai-gpt-4-turbo` | `openai-gpt-5.6-terra` |

### The `ExtensionModel*` type family is gone — but it was never public

`types/index.d.ts` shrank 6.3 KB because the entire `ExtensionModel` / `ExtensionGetModels` /
`ExtensionModelMessage` / `ExtensionModelFullStream` family (21 occurrences) was dropped.

**Not a breaking change, and this was checked rather than assumed.** Every member was `declare type`,
never `export type`. Walking every reference to the family in 2.3.0's `index.d.ts` back to its
enclosing declaration returns `declare` in all 31 cases — **no exported declaration referenced the
family structurally**, so it was unreachable from the public surface, not merely un-importable by
name.

The names suggest an "extension supplies its own AI model" surface, but that is reading intent off
identifiers. Whether it was withdrawn, relocated, or never shipped is **not** established — only
that it left this file in 2.4.0.

### Fleet impact

- **`captureMemorySnapshot`** gained a much fuller doc comment (behavior and signature unchanged) —
  it records heap *statistics*, not a heap dump, and returns nothing.
- **No compile-breaking migration is required.** No component or hook types changed and no enum
  member was removed, so nothing fails to build on upgrade.
- **But the five remapped `AI.Model` members need a decision, not a shrug.** Same as 2.3.0: the code
  still compiles while the model actually invoked changes underneath it. Any extension naming one of
  those five should pick its model deliberately rather than inherit Raycast's substitution.
- **`skills/` is a new option, not an obligation.** What a skill is *for* is not something these
  diffs establish — only the format the validator enforces. If you add one, it needs both an
  `ai.skills` declaration and the directory: either without the other **fails the build**.

---

## 2.3.0 — 2026-09-10

Diffed against **2.2.1** (2026-09-08). No changes to `dist/types/` — the React component and
hook type surface is byte-identical. Everything below is CLI behavior plus the `AI.Model` enum.

### New: `ray bundle`

A new CLI command. `ray bundle` builds the extension in `dist` mode and packages the build output
as a **`.rayext` zip archive**.

```
ray bundle [-o|--output <path>] [-t|--target <app target>]
           [--exit-on-error] [--emoji] [--non-interactive]
```

- Default output: `<cwd>/<extension name>.rayext`.
- Archives the *build output* directory (not the source tree), zip format, contents at the archive
  root (`rootDirectory: false`).
- Writes atomically: builds into a temp dir next to the target, renames the previous file to
  `<name>.rayext.backup`, swaps, and restores the backup if the swap fails. On a failed restore it
  throws an `AggregateError` naming the surviving backup path.
- Errors if the output path is an existing directory.
- Success message: `bundled extension successfully at <path>`.
- It does **not** run `lint`, `validate`, or a `tsc` check first — bundling is not a pre-flight.

#### What a `.rayext` is for

Not documented by Raycast, and not answerable from the npm package alone. The answer is in the
installed app: `/Applications/Raycast.app/Contents/Resources/macos-app_RaycastDesktopApp.bundle/Contents/Resources/backend/index.mjs`
and `.../frontend/main-window-*.js` both handle `.rayext`. The inspected app reports
`CFBundleShortVersionString` **2.3.0.0** against `@raycast/api` 2.3.0. That is one matching pair, not
evidence of a release policy — but it is enough to make the app bundle a checkable artifact for what
a CLI change is *for*, which npm alone cannot answer.

`.rayext` is a **sideload format**: a self-contained, installable extension archive that does not go
through the Store.

- The app's **Import Extension** flow now takes either a directory (today's dev-sources import) or a
  `.rayext` file, via an open dialog with `allowedTypes: ["rayext"]`.
- A bundle import calls `installExtension({ persistLocalSources: false })` — it lands as a **real
  installed extension**, not a local development one. That is the whole difference from importing a
  directory.
- It is treated as untrusted input. The app gates it behind a confirmation reading *"Extension
  bundles can execute code on your computer. Only import this bundle if it comes from a source you
  trust."*, extracts to a temp dir with zip-bomb limits (**50 MB compressed, 250 MB expanded, 2000
  entries**), requires `package.json` at the archive root, and deletes the extraction dir afterwards.

**It does not work in the public app yet.** The internal-build check minified to a constant in the
shipping 2.3.0.0 build:

```js
if (!!1) throw new Error("Extension bundles are only available in internal builds");
```

So `ray bundle` produces a file the public Raycast app will refuse to import. What is established is
differing *availability* — the CLI command is public, the import path is gated — not which was
implemented first. Nothing to act on today; worth watching, because an installable archive is a
distribution path that does not go through a Store PR.

**A `.rayext` is NOT the `ray publish` payload, and carries a much narrower leak surface.**
`ray publish` copies the extension root minus a hardcoded list (that list is **unchanged** in 2.3.0:
`.git`, `.github`, `node_modules`, `raycast-env.d.ts`, `.direnv`, `.raycast-swift-build`, `.swiftpm`,
`compiled_raycast_swift`, `compiled_raycast_rust` — and still no ignore file is read). `ray bundle`
archives the **build output**, which the build assembles explicitly: a generated `package.json`, the
`assets/` directory copied wholesale and recursively, `HELP.md` if present, and the compiled command
bundles. Arbitrary repo files do not reach it. **From 2.4.0 the build output also contains
`plugin.json` (the Agent Plugin manifest) and a copied `skills/` directory**, so a `.rayext` built
with 2.4.0+ carries both.

So the `HANDOFF.md`-class leak does **not** transfer to `.rayext`. What does transfer is `assets/` —
copied verbatim, so anything parked in there ships — plus whatever the bundler inlines into the
compiled output. Narrower than publish, not equal to it.

### `ray develop` — rebuild scheduler and structured build errors

Three related changes, all new files in `dist/utils/`:

- **New `build-start` event.** 2.2.1 emitted only `build-success` / `build-failure`; 2.3.0 emits
  `build-start` first, so the Raycast app can show in-progress state during a rebuild.
- **Coalescing rebuild scheduler** (`development-build-scheduler.js`). File changes arriving while a
  build is in flight now set a dirty flag and re-run once when it finishes, instead of stacking
  concurrent builds. One rebuild always runs after the last change.
- **Structured build diagnostics** (`development-build.js`). A build failure is now an
  `ExtensionBuildError` carrying a diagnostic object serialized as JSON, rather than a bare message
  string:

  ```ts
  { message: string, filePath?: string, lineNumber?: number, columnNumber?: number }
  ```

  Built from the first esbuild error; `filePath` is resolved absolute and `columnNumber` is
  1-based. The error is also no longer rethrown out of the watcher callback, so a failed rebuild
  no longer risks tearing down the dev session.

`ExtensionBuildError` also appears in `build`, `publish`, and `publish-to-store` — same shared
build module, same structured failure.

### `ray lint` / `ray validate` — bundled URI validator bumped

Dependency churn only. No new rules, and the validate schema's **identifier set** is identical — note
that is a weaker statement than "the schema did not change", since constraints or defaults could move
without adding an identifier; I did not compare those. Malformed-URI reporting is more specific: the single `URI malformed` message is
replaced by `URI scheme is malformed.`, `URI host is malformed.`, `URI port is malformed.`, and
`URI contains malformed percent-encoding.`

### `AI.Model` — providers reshuffled

The esbuild target is unchanged (`node22.22.2`).

**Added:**

| Member | Id |
|---|---|
| `Google_Gemini_3.8_Flash` | `google-gemini-3.8-flash` |
| `Google_Gemini_3.7_Flash` | `google-gemini-3.7-flash` |
| `xAI_Grok-4.6` | `xai-grok-4.6` |
| `Vercel_GLM-5.3` | `gateway-zai/glm-5.3` |
| `Vercel_GLM-5.3_Flash` | `gateway-zai/glm-5.3-flash` |
| `Vercel_GLM-5.2` | `gateway-zai/glm-5.2` |
| `Vercel_Kimi_K2.7_Code` | `gateway-moonshotai/kimi-k2.7-code` |
| `Vercel_DeepSeek_V4_Pro` | `gateway-deepseek/deepseek-v4-pro-0813` |
| `Vercel_Inkling_Small` | `gateway-thinkingmachines/inkling-small` |

**Newly deprecated** (still present, so nothing fails to compile):
`Groq_Llama_3.3_70B`, `Groq_Llama_3.1_8B`, `Groq_Qwen3-32B`, `Baseten_Kimi_K2.7_Code`,
`Baseten_GLM-5.2`, `Baseten_DeepSeek_V4_Pro`.

**The part that bites.** Every Baseten member listed below now resolves to a `gateway-*` id, and the
listed Groq Llama/Qwen members now resolve to GPT-OSS ids. (That is what the enum shows. Whether
Baseten is gone as a *provider*, and whether the old ids still route, are separate claims this diff
does not settle.) Raycast kept the enum *members* and repointed their *values* — so code that
still says `AI.Model.Groq_Llama_3.3_70B` now silently runs GPT-OSS-120b on Groq, and
`AI.Model["Baseten_GLM-5.2"]` now silently runs GLM-5.2 through the Vercel gateway. TypeScript
reports only a deprecation, never an error. Silent remappings in 2.3.0:

| Member | 2.2.1 value | 2.3.0 value |
|---|---|---|
| `Groq_Llama_3.3_70B` | `groq-llama-3.3-70b-versatile` | `groq-openai/gpt-oss-120b` |
| `Groq_Llama_3.1_8B` | `groq-llama-3.1-8b-instant` | `groq-openai/gpt-oss-20b` |
| `Groq_Qwen3-32B` | `groq-qwen/qwen3-32b` | `groq-openai/gpt-oss-120b` |
| `Baseten_Kimi_K2.7_Code` | `baseten-moonshotai/Kimi-K2.7-Code` | `gateway-moonshotai/kimi-k2.7-code` |
| `Baseten_GLM-5.2` | `baseten-zai-org/GLM-5.2` | `gateway-zai/glm-5.2` |
| `Baseten_DeepSeek_V4_Pro` | `baseten-deepseek-ai/DeepSeek-V4-Pro` | `gateway-deepseek/deepseek-v4-pro-0813` |
| `Baseten_GLM-5` | `baseten-zai-org/GLM-5` | `gateway-zai/glm-5.2` |
| `xAI_Grok-3_Mini_Beta` | `xai-grok-3-mini` | `xai-grok-4.3` |
| `xAI_Grok_3_Mini` | `xai-grok-3-mini` | `xai-grok-4.3` |
| `Llama2_70B`, `Llama3_70B`, `Llama3.3_70B`, `Llama4_Scout`, `Codellama_70B_instruct`, `Llama3.1_70B`, `Groq_Llama_4_Scout`, `Groq_Qwen3_32B` | `groq-llama-3.3-70b-versatile` / `groq-qwen/qwen3-32b` | `groq-openai/gpt-oss-120b` |
| `Llama3.1_8B` | `groq-llama-3.1-8b-instant` | `groq-openai/gpt-oss-20b` |
| `Baseten_MiniMax_M2.5` | `baseten-deepseek-ai/DeepSeek-V4-Pro` | `gateway-deepseek/deepseek-v4-pro-0813` |

`Groq_GPT-OSS_20b` and `Groq_GPT-OSS_120b` are **not** new — they already existed in 2.2.1.

**Fleet action:** review **every row in the remapping table above**, including the xAI rows — not
just Groq and Baseten. And separate two different consequences, because the table mixes them:

- **Different model.** `Groq_Llama_3.3_70B` → GPT-OSS-120b, `xAI_Grok-3_Mini_Beta` → Grok-4.3. A
  genuinely different model answers the prompt.
- **Same model, different provider/id.** `Baseten_GLM-5.2` → `gateway-zai/glm-5.2`. The underlying
  model looks unchanged; the route does. Latency, availability, and cost may move; output should not.

Anything that hardcodes the model *string* rather than the enum (e.g. `"baseten-zai-org/GLM-5.2"`)
is passing an id that no longer appears in the enum. Whether Raycast still routes it is untested
here — assume not, verify before relying on it.

---

## 2.0.3 — 2026-08-19 (the v2 release)

Diffed against **1.104.25** (2026-08-18), the last 1.x. Raycast published no changelog; this section
verifies a Slack post from Mathieu (Raycast) against the tarballs. **Two of his five items do not
land where the post implies** — noted inline.

### `environment` entry points — and a fleet-wide deprecation

```ts
environment.entryPointType  // "command" | "tool"
environment.entryPointName  // string
environment.entryPointMode  // "no-view" | "view" | "menu-bar"
```

Lets shared code tell whether it is running as a command or as an AI tool.

**The part the post soft-pedals:** `environment.commandName` and `environment.commandMode` are now
`@deprecated` aliases (marked `@deprecated` in `types/index.d.ts`; re-derive with the `npm pack` recipe at the top of this file rather than trusting a line number — the tarball is not checked in). Backward compatible, but every extension
reading `environment.commandName` now carries a deprecation.

### `captureMemorySnapshot(label)`

```ts
export declare function captureMemorySnapshot(label: string): void;
```

New export alongside `captureException`. No-ops unless memory reporting is enabled, so checkpoints
can be left in committed code. Pairs with the app-side *Command Out of Memory* error view and its
*Reload with Memory Reporting* action.

### OAuth Client ID Metadata Documents

`OAuth.RedirectMethod.ClientIdMetadataDocument` plus the hosted document constant:

```ts
const clientIdMetadataDocument = "https://www.raycast.com/.well-known/oauth-client-metadata/raycast.json";
```

A PKCE client created with this redirect method may omit `clientId` in `authorizationRequest` —
typed as `ClientIdMetadataDocumentAuthorizationRequestOptions`. Token scopes now accept `string[]`
as well as a space-separated string. (2.1.0 added a doc-comment clarification only.)

### `help.md` — **not new in v2**

The post presents it as a v2 addition. The build step that picks it up is **already in 1.104.25**,
byte-for-byte the same logic: the build scans the extension root for a file whose lowercase name is
`help.md` and copies it into the build output **renamed to `HELP.md`**. The SDK side is therefore
demonstrably pre-v2. The post's framing is presumably about the *app-side rendering* beside the setup
form — that is the attribution, not something these diffs establish; no before/after app comparison
was made. Two consequences for authoring:

- The match is **case-insensitive on the source name** but the shipped file is always `HELP.md`.
- It must sit at the extension root, next to `package.json`.

### Keyboard — **the item that actually costs us something**

The post says: *"`Keyboard.Shortcut.Common` now provides macOS and Windows bindings. Some common
shortcuts have also changed on macOS to match Raycast 2.0."*

Both halves are understated:

1. **Per-platform shortcut *syntax* is not new.** The `Shortcut` union has carried
   `{ macOS, Windows }` (with a deprecated lowercase `windows`) since at least 1.104.25 — the type
   is byte-identical across 1.104.25 → 2.3.0. That establishes the accepted input shape, not what
   `Common`'s members bound historically: `Common` is typed as plain `Shortcut` values, so its
   bindings live in the app runtime and cannot be recovered from any npm tarball. Whether
   per-platform *values* for `Common` predate v2 is untested.
2. **"Some common shortcuts have also changed" broke the linter.** The app rebound five constants;
   `@raycast/eslint-plugin` 2.2.0 (current) still holds the pre-2.0 values. `prefer-common-shortcut
   --fix` will therefore silently *change behavior* on those five rather than just renaming a
   literal.

Full divergence table, the consequences for `--fix`, and the runtime-extraction command are in
`../../plugins/raycast-extensions/reference/keyboard-conventions.md`,
corrected 2026-09-11.
