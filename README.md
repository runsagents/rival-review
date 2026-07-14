# rival-review

| | |
|---|---|
| **Problem** | The model that wrote a diff can approve a defect shaped by its own assumptions |
| **Theory** | An [LLM council](https://github.com/karpathy/llm-council) combines independent model judgments to reduce shared blind spots |
| **This tool** | A different model attacks each meaningful diff and sends standing disagreements to the human |

```mermaid
flowchart LR
  A[Meaningful diff] --> B[Different model attacks]
  B --> C[Rival verdict]
  C -->|Clear| D[Merge gate]
  C -->|Objection| E[One author rebuttal]
  E -->|Concede| D
  E -->|Stand| F[Human decides]
```

For production-stakes changes, use a rival model; for routine low-stakes changes, normal review may be enough.

Same model writing and reviewing is homework marking itself.

`rival-review` makes your agent send every meaningful diff to a **different model** with one instruction: *prove it wrong*. If the models agree, it merges without you. If they disagree, both arguments land on your desk with file references, and the disagreements are the only part worth your time.

## Install

```
npx skills add runsagents/rival-review
```

Then say **"rival review"** before merging agent-written changes. Requires a second model your agent can reach (a second CLI like `codex`, an API, or another agent session).

## Try the ritual in 2 minutes

The included exercise is synthetic and contains one planted payments defect. First, hand the exact briefing and patch to a rival. With Codex CLI as the rival:

```sh
(cat fixtures/rival-briefing.md; printf '\n\n## Patch\n\n'; cat fixtures/sample-diff.patch) | codex exec -
```

A defect-finding run returns this shape (the ready-made result is in `fixtures/rival-position.json`):

```json
{"verdict":"objection","position":"The retry key includes Date.now(), so the same payment gets a new key on every retry. If the first request succeeds but its response is lost, the retry is not idempotent and can capture the payment twice.","reference":"src/capture-payment.mjs:6"}
```

Give that objection verbatim to the author for its one rebuttal. Then render the included standing disagreement:

```sh
node scripts/triage.mjs fixtures/author-position.json fixtures/rival-position.json
```

```text
rival-review: standing disagreement

Rival position (verbatim, src/capture-payment.mjs:6):
The retry key includes Date.now(), so the same payment gets a new key on every retry. If the first request succeeds but its response is lost, the retry is not idempotent and can capture the payment twice.

Author position (verbatim, src/capture-payment.mjs:6):
I stand by the implementation. The paymentId still identifies the payment, and the timestamp prevents unrelated capture attempts from colliding; the gateway can use paymentId to recognize a retry.

Read: The rival treats retryKey as the deduplication boundary; the author assumes paymentId is a second deduplication boundary.
```

The zero-dependency triage schema is deliberately small. `rival-position.json` uses `verdict: "clear"` alone, or `verdict: "objection"` with verbatim `position` and `file:line` `reference`. For an objection, `author-position.json` uses `verdict: "concede"` or `"stand"` with its verbatim position and reference; `"stand"` also requires the orchestrator's one-line `read`. For a clear verdict, the author uses `{"verdict":"not-needed"}`.

Tested compatibility: Claude Code as author/orchestrator paired with Codex CLI as rival. Other model and CLI pairings are untested; feed them the same `fixtures/rival-briefing.md` and patch.

## Why it works

A model can't catch its own blind spots, it reviews with the same assumptions it wrote with. A rival model has *different* blind spots, so the overlap of "both approve" is much safer than either alone. In my fleet, agreement auto-merges; standing disagreements reach me verbatim. That queue is the best reading of my day.

## Limitations

Costs a second model call per review, route the rival at high reasoning only for changes that deserve it. Two models agreeing is strong evidence, not proof; keep your tests and gates. And never let the models resolve a disagreement between themselves: that's negotiation, not review.

License: CC0 · v1.1.0

## Terminology & prior art
This pattern is known in the field as an [LLM council](https://github.com/karpathy/llm-council), related to [LLM-as-a-judge](https://arxiv.org/abs/2306.05685).
This implementation adds adversarial code-diff review and human escalation when models disagree.
