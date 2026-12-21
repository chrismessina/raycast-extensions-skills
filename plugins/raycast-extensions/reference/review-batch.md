# The review sheet

Some things no script can check: whether an icon reads at menu-bar size, whether a verb is right, whether
the action order makes sense. Collect them on **one HTML sheet** and show it **once per hand-off that adds
or changes UI**, so Chris marks up everything in one pass. For a new flow or surface, wireframe the states
and show those before writing the code.

## What the sheet holds

1. **Copy.** Every user-visible string added or changed: command titles, action titles, toasts and HUDs,
   empty views, confirmations, preferences. One row each, with where it appears and its character count.
   Highlight strings `rx lint` warns about. Group the verbs used for one action, so "Remove" beside
   "Clean Up" is visible at a glance.
2. **Icons.** Each new or changed icon at 16 px and 32 px, on light and dark, beside its Raycast neighbor.
3. **Action panels.** For each row type, the panel in order: section titles, the primary action, shortcuts,
   destructive actions marked. One line per panel saying why the primary action is first.
4. **Rows with the detail pane open and closed**, at Raycast's real window width.
5. **States.** Loading, empty (before and after a search), error, first run.
6. **Defaults.** Sort order, default filter, what persists across launches, and what a search started from
   another command does to the filters.

## What stays off it

Anything a check decides (`rx lint`, `tsc`, `ray lint`), and anything Chris already confirmed this session.

## Don't interrupt

Don't ask about any of the above mid-task. Make a choice, put it on the sheet and keep working. The sheet
is where Chris overrides it.
