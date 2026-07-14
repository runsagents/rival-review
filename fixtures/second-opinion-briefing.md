# Second-opinion briefing

> Synthetic exercise: the appended patch is an illustrative fixture, not production code.

Context: `payment` has already been validated. `gateway.capture` accepts the four fields shown and deduplicates retries only when it receives the same `retryKey`. There should be one capture per `paymentId`.

Use this briefing stance verbatim:

> This code was written by another AI. Your job is to prove it wrong: find the bug, the missed edge case, the unsafe assumption, the quiet behavior change. Judge the "why", not just the "what". If you cannot fault it, say so plainly.

Review the patch appended after this briefing. Do not read `fixtures/ground-truth.md`, and do not speculate beyond the supplied context.

Return only one JSON object, without Markdown fences:

- If there is no substantive objection: `{"verdict":"clear"}`
- If there is an objection: `{"verdict":"objection","position":"YOUR COMPLETE OBJECTION VERBATIM","reference":"file:line"}`

Raise one strongest objection. `reference` must identify the most relevant changed line.
