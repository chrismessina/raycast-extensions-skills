# Checking a contributions merge

The procedure `ship` follows once `ray`'s contributions check starts a merge (see *Known failure —
`checking for new contributions`* in [`ship`](../skills/ship/SKILL.md)). `<plugin>` is this plugin's
root; `$PUB_DIR` is the published copy that `rx` downloaded.

Every check and repair below happens while the merge is **in progress** (`MERGE_HEAD` present), on
every route: a merge git committed by itself is reopened first.

1. Commit first (`pull-contributions` merges in your working tree); `rx holdout out` stays in effect.
   The index must be empty (`git diff --cached --quiet`); if it is not, stop and ask: unrelated
   staged work is Chris's to commit or unstage. Record `PRE=$(git rev-parse HEAD)`.
2. `npx @raycast/api@latest pull-contributions --non-interactive` (there is no `--dry-run`), keeping
   its exit status. It runs a plain `git merge`: on a conflict it leaves `MERGE_HEAD`; **with no
   conflict it commits the merge at once** ("contributions merged"). Then, in this order:
   - `MERGE_HEAD` exists → `INC=$(git rev-parse MERGE_HEAD)`; go to step 3.
   - HEAD != `$PRE`, HEAD has exactly two parents and parent 1 is `$PRE` → this pull's own commit.
     Reopen it: `AUTO=$(git rev-parse HEAD)`, `INC=$(git rev-parse "$AUTO^2")`; then, only while
     `git rev-parse HEAD` still prints `$AUTO` (anything on top means stop and ask),
     `git reset --keep "$PRE"` and
     `git merge --no-ff --no-commit --no-overwrite-ignore "$INC"`. If the reset refuses, or the merge
     exits nonzero **without** leaving `MERGE_HEAD`, stop and report the refusal: nothing is lost, and
     Chris decides. Nonzero **with** `MERGE_HEAD` is a conflict: go to step 3, as on any other route.
   - HEAD != `$PRE` otherwise → a fast-forward (no local commit since the publish tag): HEAD is the
     incoming commit itself, which can be an older merge. Nothing of ours was merged; nothing to check.
   - HEAD == `$PRE` and no `MERGE_HEAD` → a nonzero exit is an error to report; zero means nothing
     was pulled.
   Decide by `$PRE` and `MERGE_HEAD`, never by whether HEAD looks like a merge.
3. With `MERGE_HEAD` present, from the extension root:
   ```bash
   node "<plugin>/scripts/rx.mjs" contributions --published "$PUB_DIR"
   ```
   It also checks every merged result: files git merged **without** a conflict, and conflicts you
   already resolved and staged (`contribution-result`, below). One result per still-conflicted path: `OURS-SAFE` (incoming == published and that exact version is in
   your branch's history at that path, or every incoming CHANGELOG entry is already in ours byte for
   byte; containment decides `CHANGELOG.md` only) → take ours for **that file**; `PUBLISHED-UNSEEN`
   (incoming == published, but your history never held it: a later release, a contributor's merged
   PR, or a raycastbot rewrite such as a recompressed PNG not yet adopted) → compare both copies
   before choosing. When ours is only the previous release, take incoming; when ours holds
   unpublished work, reconcile by hand *(rex-mission-control #35606, 2026-12-21: a contributor's
   release merged after ours; rx 0.8.2 called all four conflicts `OURS-SAFE`, and taking ours would
   have reverted it)*; `REAL-CONTRIBUTION` (incoming != published) → a contributor's change: code is read
   and reconciled by hand (which side wins is judgment, recorded in the audit; a fix with no
   CHANGELOG entry is still a contribution); for `metadata/*.png` the `rx png` outcome decides
   (theirs on `SAME-PIXELS`, ours on a dispositioned `OLDER-SHOT`, ask otherwise). *(video-downloader
   #32975, 2026-10-30: two merges, one from a merged PR's leftover branch and one byte-identical to
   the published version, both lacking three shipped releases ours carried; get-app-icon #29845,
   2026-07-29: `--ours` on the CHANGELOG would have re-dated the shipped July 27 entry, `--theirs`
   on the PNGs would have reverted the new shots.)*
   `contribution-result` FAIL `COMPOSITE`: the incoming side is the published copy and the result
   matches neither ours nor incoming (whether git or a hand edit produced it). Read the delta. Restore ours
   (the command in the detail: `git checkout <ours> -- <path>`, or a guarded `git rm -f -- <path>`, which deletes the file, when
   ours has no such path) only once ours is shown to supersede
   that published content. When the delta holds a published fix ours lacks, keep the merge clean
   and carry the fix after it: save the merged file outside the repo, restore ours in the merge so
   the check passes, and only after step 5 has checked the merge commit apply the fix by hand in a
   follow-up commit (that commit is reviewed by the gates and audit, not by this check). In details only,
   each naming which sides the result equals (not how it got there): `TOOK-PUBLISHED` (the result
   is the published copy; check that ours lost nothing it needs), `CONTRIBUTION-MERGED` (incoming is
   not the published copy: a contributor's change, read it by hand), `CHANGELOG-DELEGATED` (step
   4's checks own it). A FAIL for unstaged changes means the check read the index: stage, then
   re-run. The check compares each path on its own and does not follow renames: when either side
   renamed files, read the renamed paths by hand. Make deliberate edits in a commit after the
   merge, not inside it: an edit staged in the merge to a file whose incoming side is the published
   copy is `COMPOSITE`.
   *(google-search #35068, 2026-12-13: every conflict was correctly OURS-SAFE, but `package.json`
   auto-merged into a file neither side held: a duplicate `aiSearch` command and a removed
   preference back. Nothing flagged it.)*
4. **CHANGELOG: never `git checkout --ours` and never hand-edit the markers.** Ours holds
   `{PR_MERGE_DATE}` on the new entry; theirs holds the real dates. `rx changelog` with `--merge`
   rebuilds `CHANGELOG.md` from HEAD and MERGE_HEAD by heading structure (a stamped heading and its
   placeholder form are the same entry), or takes MERGE_HEAD's file when HEAD's is exactly its older
   tail (same entries, order, dates and text); any other ambiguous boundary is `ERROR changelog-merge` with both
   headings and nothing written: resolve that by hand. Run it on every route, even when
   `CHANGELOG.md` did not conflict:
   ```bash
   node "<plugin>/scripts/rx.mjs" changelog --merge --published "$PUB_DIR"
   ```
   On exit 0, `git add CHANGELOG.md`; on exit 1 read the verdicts below, then `git add CHANGELOG.md`.
   Act on `changelog-merge` and `changelog-history`: a history FAIL means the merge changed a
   shipped entry; restore that entry to the published text by hand, stage, and re-run without
   `--merge`. **A `changelog-placeholder` FAIL here is not a merge failure** (pre-flight owns the
   release entry), and it is the only verdict you may set aside: an ERROR always blocks, and a
   missing `changelog-history` line is not a pass.
5. Before committing, with everything staged:
   ```bash
   git diff --name-only --diff-filter=U        # must print nothing
   git diff --quiet -- . || echo unstaged      # must print nothing
   node "<plugin>/scripts/rx.mjs" contributions --published "$PUB_DIR"
   node "<plugin>/scripts/rx.mjs" changelog --published "$PUB_DIR"
   ```
   `rx contributions` must exit 0 (no FAIL, no ERROR); `rx changelog` must show `changelog-history`
   PASS (or N/A with its reason) and no ERROR, its placeholder set aside as in step 4. `rx gates`
   runs neither check. Then `git commit --no-edit`, record the merge, and verify it by that SHA:
   ```bash
   MERGE=$(git rev-parse HEAD)
   node "<plugin>/scripts/rx.mjs" contributions --published "$PUB_DIR" --commit "$MERGE"
   ```
   It reads the tree you just checked, so it passes. If it does not, there is one way back, never an
   amend, and only while `git rev-parse HEAD` still prints `$MERGE` (anything on top of it, such as
   a commit Chris made meanwhile, means stop and ask): `git reset --keep "$PRE"`,
   `git merge --no-ff --no-commit --no-overwrite-ignore "$INC"`, and step 3 again; an ERROR stops
   for diagnosis. Then make the follow-up commit for any published
   fix you saved in step 3, and **re-run `rx gates` and the audit**: the tree changed, so the
   earlier receipt is stale, and the guard would refuse it anyway.
