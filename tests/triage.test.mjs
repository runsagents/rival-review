import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const script = new URL("../scripts/triage.mjs", import.meta.url);

function runTriage(author, reviewer) {
  const directory = mkdtempSync(join(tmpdir(), "second-opinion-"));
  const authorPath = join(directory, "author-position.json");
  const reviewerPath = join(directory, "second-opinion-position.json");

  writeFileSync(authorPath, `${JSON.stringify(author)}\n`);
  writeFileSync(reviewerPath, `${JSON.stringify(reviewer)}\n`);

  try {
    return spawnSync(process.execPath, [script.pathname, authorPath, reviewerPath], {
      encoding: "utf8",
    });
  } finally {
    rmSync(directory, { recursive: true });
  }
}

test("records a clear second-opinion verdict in one line", () => {
  const result = runTriage(
    { verdict: "not-needed" },
    { verdict: "clear" },
  );

  assert.equal(result.status, 0);
  assert.equal(result.stdout, "second-opinion: clear\n");
  assert.equal(result.stderr, "");
});

test("records an objection when the author concedes", () => {
  const result = runTriage(
    {
      verdict: "concede",
      position: "I concede. The retry key is unstable and must be fixed.",
      reference: "src/capture-payment.mjs:8",
    },
    {
      verdict: "objection",
      position:
        "The idempotency key includes Date.now(), so each retry can create a new charge.",
      reference: "src/capture-payment.mjs:8",
    },
  );

  assert.equal(result.status, 0);
  assert.equal(
    result.stdout,
    [
      "second-opinion: objection",
      "",
      "Independent reviewer objection (verbatim, src/capture-payment.mjs:8):",
      "The idempotency key includes Date.now(), so each retry can create a new charge.",
      "",
      "Author response (verbatim, src/capture-payment.mjs:8):",
      "I concede. The retry key is unstable and must be fixed.",
      "",
      "Next: apply the fix and re-run gates.",
      "",
    ].join("\n"),
  );
  assert.equal(result.stderr, "");
});

test("escalates a standing disagreement with both positions verbatim", () => {
  const result = runTriage(
    {
      verdict: "stand",
      position:
        "I stand by this key.\nThe payment ID makes the operation unique.",
      reference: "src/capture-payment.mjs:8",
      read: "The models disagree about whether a time-varying retry key is stable.",
    },
    {
      verdict: "objection",
      position:
        "Date.now() changes the key on retry.\nThe provider can create a second charge.",
      reference: "src/capture-payment.mjs:8",
    },
  );

  assert.equal(result.status, 0);
  assert.equal(
    result.stdout,
    [
      "second-opinion: standing disagreement",
      "",
      "Independent reviewer position (verbatim, src/capture-payment.mjs:8):",
      "Date.now() changes the key on retry.",
      "The provider can create a second charge.",
      "",
      "Author position (verbatim, src/capture-payment.mjs:8):",
      "I stand by this key.",
      "The payment ID makes the operation unique.",
      "",
      "Read: The models disagree about whether a time-varying retry key is stable.",
      "",
    ].join("\n"),
  );
  assert.equal(result.stderr, "");
});

test("rejects verdicts outside the documented schema", () => {
  const result = runTriage(
    { verdict: "not-needed" },
    { verdict: "maybe" },
  );

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(
    result.stderr,
    'triage: reviewer.verdict must be "clear" or "objection"\n',
  );
});
