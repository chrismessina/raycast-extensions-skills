// Tests for sync-fork.mjs: the verdict comes from how far the fork is behind upstream, nothing is
// dispatched when it is already in sync, and the deadline bounds every gh call.

import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

process.env.SYNC_FORK_POLL_MS = "5";
const { failedRunSince, main, parseArgs } = await import("./sync-fork.mjs");

const at = (/** @type {string} */ iso) => new Date(iso);

test("failedRunSince finds a failed dispatch run at or after the dispatch time", () => {
  const runs = [
    { createdAt: "2026-12-08T19:00:05Z", event: "workflow_dispatch", status: "completed", conclusion: "failure", url: "u2" },
    { createdAt: "2026-12-08T18:00:00Z", event: "workflow_dispatch", status: "completed", conclusion: "failure", url: "u1" },
  ];
  assert.equal(failedRunSince(runs, at("2026-12-08T19:00:00Z"))?.url, "u2");
});

test("failedRunSince ignores successes, running, scheduled and older runs", () => {
  const runs = [
    { createdAt: "2026-12-08T19:00:05Z", event: "workflow_dispatch", status: "completed", conclusion: "success" },
    { createdAt: "2026-12-08T19:00:06Z", event: "workflow_dispatch", status: "in_progress", conclusion: "" },
    { createdAt: "2026-12-08T19:00:07Z", event: "schedule", status: "completed", conclusion: "failure" },
    { createdAt: "2026-12-08T03:01:21Z", event: "workflow_dispatch", status: "completed", conclusion: "failure" },
  ];
  assert.equal(failedRunSince(runs, at("2026-12-08T19:00:00Z")), undefined);
});

test("parseArgs applies defaults and rejects bad input", () => {
  assert.deepEqual(parseArgs([]), {
    repo: "chrismessina/extensions",
    upstream: "raycast/extensions",
    workflow: "sync-fork.yml",
    timeout: 300,
  });
  assert.equal(parseArgs(["--timeout", "60"]).timeout, 60);
  assert.throws(() => parseArgs(["--timeout", "0"]), /positive/);
  assert.throws(() => parseArgs(["--repo"]), /needs a value/);
  assert.throws(() => parseArgs(["--repo", "nope"]), /owner\/name/);
  assert.throws(() => parseArgs(["--force"]), /unknown argument/);
});

/**
 * Run main with a fake `gh` first on PATH. `behind` is the sequence of compare answers (the last one
 * repeats); `runs` is what `run list` returns; `dispatchFails` refuses `workflow run`; `stallMs`
 * makes every call sleep first. Returns the exit code, the output and the gh calls made.
 * @param {{ behind?: number[], runs?: object[], dispatchFails?: boolean, stallMs?: number }} fake
 * @param {string[]} args
 */
async function withFakeGh(fake, args = ["--timeout", "10"]) {
  const dir = mkdtempSync(join(tmpdir(), "sync-fork-test-"));
  const state = join(dir, "state.json");
  writeFileSync(state, JSON.stringify({ behind: fake.behind ?? [0], calls: [] }));
  const body = `
const fs = require("node:fs");
const state = JSON.parse(fs.readFileSync(${JSON.stringify(state)}, "utf8"));
const args = process.argv.slice(2);
state.calls.push(args.slice(0, 2).join(" "));
fs.writeFileSync(${JSON.stringify(state)}, JSON.stringify(state));
const answer = () => {
  if (args[0] === "api") {
    const value = state.behind.length > 1 ? state.behind.shift() : state.behind[0];
    fs.writeFileSync(${JSON.stringify(state)}, JSON.stringify(state));
    process.stdout.write(String(value) + "\\n");
    process.exit(0);
  }
  if (args[0] === "workflow") { ${fake.dispatchFails ? 'process.stderr.write("HTTP 403: Resource not accessible\\n"); process.exit(1);' : "process.exit(0);"} }
  if (args[0] === "run" && args[1] === "list") { process.stdout.write(${JSON.stringify(JSON.stringify(fake.runs ?? []))}); process.exit(0); }
  process.exit(3);
};
setTimeout(answer, ${fake.stallMs ?? 0});`;
  writeFileSync(join(dir, "gh"), `#!${process.execPath}\n${body}\n`);
  chmodSync(join(dir, "gh"), 0o755);
  const path = process.env.PATH;
  const log = console.log;
  /** @type {string[]} */
  const lines = [];
  process.env.PATH = `${dir}${delimiter}${path}`;
  console.log = (line) => lines.push(String(line));
  const started = Date.now();
  try {
    const code = await main(args);
    const { calls } = JSON.parse(readFileSync(state, "utf8"));
    return { code, out: lines.join("\n"), calls, ms: Date.now() - started };
  } finally {
    process.env.PATH = path;
    console.log = log;
    rmSync(dir, { recursive: true, force: true });
  }
}

test("main exits 0 without dispatching when the fork is already in sync", async () => {
  const { code, out, calls } = await withFakeGh({ behind: [0] });
  assert.equal(code, 0);
  assert.match(out, /^PASS\s+fork-sync\s+chrismessina\/extensions is in sync .*nothing to dispatch/m);
  assert.ok(!calls.includes("workflow run"), `dispatched anyway: ${calls.join(", ")}`);
});

test("main dispatches and exits 0 once the fork is no longer behind", async () => {
  const { code, out, calls } = await withFakeGh({ behind: [3, 3, 0] });
  assert.equal(code, 0);
  assert.match(out, /^PASS\s+fork-sync\s+chrismessina\/extensions is in sync with raycast\/extensions$/m);
  assert.ok(calls.includes("workflow run"));
});

test("main exits 1 when a sync run failed and the fork is still behind", async () => {
  const runs = [{ createdAt: new Date().toISOString(), event: "workflow_dispatch", status: "completed", conclusion: "failure", url: "https://example.test/runs/9" }];
  const { code, out } = await withFakeGh({ behind: [3], runs });
  assert.equal(code, 1);
  assert.match(out, /^FAIL\s+fork-sync\s+sync-fork\.yml concluded failure .*still 3 commit\(s\) behind/m);
});

test("main exits 0, not 1, when another sync finished while the failed run was being read", async () => {
  const runs = [{ createdAt: new Date().toISOString(), event: "workflow_dispatch", status: "completed", conclusion: "failure", url: "https://example.test/runs/9" }];
  // initial compare 3, poll compare 3, re-compare after finding the failed run 0
  const { code, out } = await withFakeGh({ behind: [3, 3, 0], runs });
  assert.equal(code, 0);
  assert.match(out, /^PASS\s+fork-sync/m);
});

test("main exits 2 when the dispatch is refused", async () => {
  const { code, out } = await withFakeGh({ behind: [3], dispatchFails: true });
  assert.equal(code, 2);
  assert.match(out, /^ERROR\s+fork-sync\s+could not dispatch .*HTTP 403/m);
});

test("main exits 2 by the deadline when a gh call stalls", async () => {
  const { code, out, ms } = await withFakeGh({ behind: [3], stallMs: 10_000 }, ["--timeout", "1"]);
  assert.equal(code, 2);
  assert.match(out, /^ERROR\s+fork-sync\s+could not compare .*timed out/m);
  assert.ok(ms < 4000, `took ${ms} ms against a 1 s deadline`);
});
