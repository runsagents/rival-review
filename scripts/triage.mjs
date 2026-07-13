#!/usr/bin/env node

import { readFile } from "node:fs/promises";

const [, , authorPath, rivalPath] = process.argv;

function requireVerdict(record, label, allowed) {
  if (!record || !allowed.includes(record.verdict)) {
    const choices = allowed.map((value) => `"${value}"`).join(" or ");
    throw new Error(`${label}.verdict must be ${choices}`);
  }
}

function requirePosition(record, label) {
  if (typeof record.position !== "string" || record.position.length === 0) {
    throw new Error(`${label}.position must be a non-empty string`);
  }
  if (
    typeof record.reference !== "string" ||
    !/^.+:\d+$/.test(record.reference)
  ) {
    throw new Error(`${label}.reference must be a file:line string`);
  }
}

if (!authorPath || !rivalPath) {
  console.error(
    "Usage: node scripts/triage.mjs <author-position.json> <rival-position.json>",
  );
  process.exitCode = 1;
} else {
  try {
    const [author, rival] = await Promise.all([
      readFile(authorPath, "utf8").then(JSON.parse),
      readFile(rivalPath, "utf8").then(JSON.parse),
    ]);

    requireVerdict(rival, "rival", ["clear", "objection"]);

    if (rival.verdict === "clear") {
      requireVerdict(author, "author", ["not-needed"]);
      console.log("rival-review: clear");
    } else {
      requirePosition(rival, "rival");
      requireVerdict(author, "author", ["concede", "stand"]);
      requirePosition(author, "author");
    }

    if (rival.verdict === "objection" && author.verdict === "concede") {
      console.log(`rival-review: objection

Rival objection (verbatim, ${rival.reference}):
${rival.position}

Author response (verbatim, ${author.reference}):
${author.position}

Next: apply the fix and re-run gates.`);
    } else if (rival.verdict === "objection" && author.verdict === "stand") {
      if (
        typeof author.read !== "string" ||
        author.read.length === 0 ||
        /[\r\n]/.test(author.read)
      ) {
        throw new Error("author.read must be a non-empty, one-line string");
      }
      console.log(`rival-review: standing disagreement

Rival position (verbatim, ${rival.reference}):
${rival.position}

Author position (verbatim, ${author.reference}):
${author.position}

Read: ${author.read}`);
    }
  } catch (error) {
    console.error(`triage: ${error.message}`);
    process.exitCode = 1;
  }
}
