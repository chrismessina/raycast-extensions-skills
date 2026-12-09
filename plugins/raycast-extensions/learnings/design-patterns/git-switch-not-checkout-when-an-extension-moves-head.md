---
title: "Moving HEAD from an extension: git switch refuses mid-rebase, git checkout does not"
date: 2026-12-09
category: design-patterns
module: git-integration
component: execfile-git
problem_type: design_pattern
severity: medium
applies_to: ["develop"]
trigger: "when you are about to run a git command from an extension that moves HEAD (checkout, switch, reset) in the user's repository"
applies_when:
  - "An action checks out a branch, a pull request or a commit in a folder the user already works in"
  - "The repository may have a merge, rebase or cherry-pick in progress"
symptoms:
  - "After an extension action, `git rebase --continue` replays the user's work onto an unrelated commit"
  - "The extension reports success while the repository was mid-rebase"
root_cause: wrong_api
resolution_type: code_fix
tags:
  - git
  - execfile
  - rebase
  - detached-head
---

# Moving HEAD from an extension: `git switch` refuses mid-rebase, `git checkout` does not

## Context

An extension that checks something out in a repository the user already works in runs into
whatever state that repository is in. A paused interactive rebase (an `edit` stop) is ordinary: the
worktree is clean, so nothing looks wrong.

`git checkout --detach <commit>` succeeds there. HEAD moves to the commit, the rebase stays active,
and the next `git rebase --continue` replays the remaining work onto that commit and finally moves
the rebased branch to history the user never asked for. `git switch --detach <commit>` refuses:

```text
$ git switch --detach HEAD~1
fatal: cannot switch branch while rebasing
Consider "git rebase --quit" or "git worktree add".
$ git checkout --detach HEAD~1
HEAD is now at 457b856 c1
```

Measured 2026-12-08 in a throwaway repository paused at an `edit` stop (git 2.x, macOS), after Codex
raised it (R5-1) against GitHub's Check Out Pull Request form, raycast/extensions
[#34606](https://github.com/raycast/extensions/pull/34606).

## Guidance

- **Use `git switch` to move HEAD** (`switch --detach <commit>`, `switch <branch>`,
  `switch -c <branch> <start>`). Its operation-in-progress checks turn a silent corruption into an
  error the extension's failure toast can show.
- **Never `reset --hard` or `checkout -B` an existing branch** the user may have committed on; both
  move it without asking. The form above checks out detached, so no branch is created, moved or
  reset, and the result is always the fetched commit.
- **Fetch a pull request by `refs/pull/<number>/head` from the base repository's URL**, not by its
  branch name from a remote: a fork's `main` is not the base's `main`, and the first remote may be a
  fork whose PR numbers mean something else.
- **Pass git arguments as an `execFile` array**, never an interpolated shell string; branch names
  may contain `;`, `$`, `|` and backticks.

Reference: [`CheckoutPullRequestForm.tsx`](https://github.com/raycast/extensions/blob/main/extensions/github/src/components/CheckoutPullRequestForm.tsx).

## Applicability

Any extension action that runs git in a folder the user did not just create for it. In a fresh
clone the extension made itself, none of these states can exist yet.
