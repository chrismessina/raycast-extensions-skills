#!/usr/bin/env node
// Bring the Store fork up to date before submitting an update: `node scripts/sync-fork.mjs`.
//
// `ray` syncs the fork itself before it pushes, through Raycast's OAuth app. GitHub refuses that app
// any merge that touches `.github/workflows/*` (HTTP 422, "without `workflow` scope"), so whenever
// raycast/extensions changes its CI between the fork's daily sync and a submission, the submission
// stops and Chris has to press Sync fork in the browser (twice in the week of 2026-12-03). The
// fork's own `sync-fork.yml` merges with a PAT that can take workflow changes.
//
// The verdict comes from the fork's state, not from a workflow run: GitHub's compare API says how
// many upstream commits the fork lacks. Already 0 → PASS without dispatching. Otherwise this
// dispatches `sync-fork.yml` and polls until the fork is 0 behind. Which run did the merge does not
// matter: PASS always rests on a fresh compare, and FAIL is re-checked against one before it is
// reported, so another session syncing at the same moment cannot turn into a wrong verdict.
//
// Prints `VERDICT  fork-sync  message` lines and exits 0 (the fork is in sync), 1 (a sync run since
// the dispatch failed and the fork is still behind) or 2 (it could not dispatch or check, or the
// fork was still behind at the deadline). Every `gh` call is bounded by the time left. Flags:
// --repo (default chrismessina/extensions), --upstream (default raycast/extensions), --workflow
// (default sync-fork.yml), --timeout seconds (default 300). Needs `gh`, signed in with access to
// dispatch workflows on the fork.

import { execFile } from "node:child_process";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);

export const DEFAULTS = {
  repo: "chrismessina/extensions",
  upstream: "raycast/extensions",
  workflow: "sync-fork.yml",
  timeout: 300,
};
const POLL_MS = Number(process.env.SYNC_FORK_POLL_MS ?? 5000);
// A run's createdAt comes from GitHub's clock, not ours; allow this much skew either way.
const CLOCK_SKEW_MS = 30_000;

/**
 * A completed, unsuccessful workflow_dispatch run created at or after `since`. Used only to explain a
 * fork that is still behind; the verdict itself comes from the compare API.
 * @param {{ createdAt: string, event?: string, status?: string, conclusion?: string, url?: string }[]} runs
 * @param {Date} since
 */
export function failedRunSince(runs, since) {
  const floor = since.getTime() - CLOCK_SKEW_MS;
  return runs.find(
    (r) =>
      (r.event === undefined || r.event === "workflow_dispatch") &&
      Date.parse(r.createdAt) >= floor &&
      r.status === "completed" &&
      r.conclusion !== "success",
  );
}

/** @param {string[]} argv */
export function parseArgs(argv) {
  const opts = { ...DEFAULTS };
  const flags = { "--repo": "repo", "--upstream": "upstream", "--workflow": "workflow", "--timeout": "timeout" };
  for (let i = 0; i < argv.length; i++) {
    const [flag, value] = [argv[i], argv[i + 1]];
    if (!(flag in flags)) throw new Error(`unknown argument "${flag}"`);
    if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value`);
    const key = flags[/** @type {keyof typeof flags} */ (flag)];
    if (key === "timeout") opts.timeout = Number(value);
    else opts[key] = value;
    i++;
  }
  if (!Number.isFinite(opts.timeout) || opts.timeout <= 0) throw new Error("--timeout must be a positive number of seconds");
  if (!/^[^/\s]+\/[^/\s]+$/.test(opts.repo) || !/^[^/\s]+\/[^/\s]+$/.test(opts.upstream)) {
    throw new Error("--repo and --upstream must be owner/name");
  }
  return opts;
}

const sleep = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
const say = (/** @type {string} */ verdict, /** @type {string} */ message) =>
  console.log(`${verdict.padEnd(6)} fork-sync  ${message}`);

/** @param {unknown} e */
function firstLine(e) {
  if (e && typeof e === "object" && "killed" in e && e.killed) return "timed out";
  const text = e && typeof e === "object" && "stderr" in e && e.stderr ? String(e.stderr) : String(e);
  return text.trim().split("\n")[0];
}

/** @param {string[]} argv @returns {Promise<number>} the exit code */
export async function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    say("ERROR", e instanceof Error ? e.message : String(e));
    return 2;
  }
  const deadline = Date.now() + opts.timeout * 1000;
  const left = () => deadline - Date.now();
  /** Run gh, killed when the deadline passes. @param {string[]} args */
  const gh = async (args) => {
    if (left() <= 0) throw Object.assign(new Error("deadline passed"), { killed: true });
    return (await run("gh", args, { maxBuffer: 4 * 1024 * 1024, timeout: left() })).stdout;
  };
  const [forkOwner] = opts.repo.split("/");
  const behindBy = async () =>
    Number((await gh(["api", `repos/${opts.upstream}/compare/main...${forkOwner}:main`, "--jq", ".behind_by"])).trim());

  let behind;
  try {
    behind = await behindBy();
  } catch (e) {
    say("ERROR", `could not compare ${opts.repo} with ${opts.upstream}: ${firstLine(e)}`);
    return 2;
  }
  if (behind === 0) {
    say("PASS", `${opts.repo} is in sync with ${opts.upstream}; nothing to dispatch`);
    return 0;
  }

  const since = new Date();
  try {
    await gh(["workflow", "run", opts.workflow, "--repo", opts.repo, "--ref", "main"]);
  } catch (e) {
    say("ERROR", `could not dispatch ${opts.workflow} on ${opts.repo}: ${firstLine(e)}`);
    return 2;
  }

  while (left() > 0) {
    await sleep(Math.min(POLL_MS, Math.max(0, left())));
    if (left() <= 0) break;
    try {
      behind = await behindBy();
      if (behind === 0) {
        say("PASS", `${opts.repo} is in sync with ${opts.upstream}`);
        return 0;
      }
      const runs = JSON.parse(
        await gh(["run", "list", "--repo", opts.repo, "--workflow", opts.workflow, "--event", "workflow_dispatch",
          "--limit", "20", "--json", "createdAt,event,status,conclusion,url"]),
      );
      const failed = failedRunSince(runs, since);
      if (failed) {
        // Compare again: another session's sync may have finished while the run list loaded.
        behind = await behindBy();
        if (behind === 0) {
          say("PASS", `${opts.repo} is in sync with ${opts.upstream}`);
          return 0;
        }
        say("FAIL", `${opts.workflow} concluded ${failed.conclusion} and ${opts.repo} is still ${behind} commit(s) behind; read its log before submitting: ${failed.url}`);
        return 1;
      }
    } catch (e) {
      if (left() <= 0) break;
      say("ERROR", `could not check ${opts.repo}: ${firstLine(e)}`);
      return 2;
    }
  }
  say("ERROR", `${opts.repo} was still ${behind} commit(s) behind ${opts.upstream} after ${opts.timeout}s; check its Actions tab`);
  return 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = await main(process.argv.slice(2));
}
