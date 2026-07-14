#!/usr/bin/env node

import { readFile } from "node:fs/promises";

const [, , authorPath, reviewerPath] = process.argv;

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

if (!authorPath || !reviewerPath) {
  console.error(
    "Usage: node scripts/triage.mjs <author-position.json> <second-opinion-position.json>",
  );
  process.exitCode = 1;
} else {
  try {
    const [author, reviewer] = await Promise.all([
      readFile(authorPath, "utf8").then(JSON.parse),
      readFile(reviewerPath, "utf8").then(JSON.parse),
    ]);

    requireVerdict(reviewer, "reviewer", ["clear", "objection"]);

    if (reviewer.verdict === "clear") {
      requireVerdict(author, "author", ["not-needed"]);
      console.log("second-opinion: clear");
    } else {
      requirePosition(reviewer, "reviewer");
      requireVerdict(author, "author", ["concede", "stand"]);
      requirePosition(author, "author");
    }

    if (reviewer.verdict === "objection" && author.verdict === "concede") {
      console.log(`second-opinion: objection

Independent reviewer objection (verbatim, ${reviewer.reference}):
${reviewer.position}

Author response (verbatim, ${author.reference}):
${author.position}

Next: apply the fix and re-run gates.`);
    } else if (reviewer.verdict === "objection" && author.verdict === "stand") {
      if (
        typeof author.read !== "string" ||
        author.read.length === 0 ||
        /[\r\n]/.test(author.read)
      ) {
        throw new Error("author.read must be a non-empty, one-line string");
      }
      console.log(`second-opinion: standing disagreement

Independent reviewer position (verbatim, ${reviewer.reference}):
${reviewer.position}

Author position (verbatim, ${author.reference}):
${author.position}

Read: ${author.read}`);
    }
  } catch (error) {
    console.error(`triage: ${error.message}`);
    process.exitCode = 1;
  }
}
