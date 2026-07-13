# rival-review

Same model writing and reviewing is homework marking itself.

`rival-review` makes your agent send every meaningful diff to a **different model** with one instruction: *prove it wrong*. If the models agree, it merges without you. If they disagree, both arguments land on your desk with file references — and the disagreements are the only part worth your time.

## Install

```
npx skills add runsagents/rival-review
```

Then say **"rival review"** before merging agent-written changes. Requires a second model your agent can reach (a second CLI like `codex`, an API, or another agent session).

## Why it works

A model can't catch its own blind spots — it reviews with the same assumptions it wrote with. A rival model has *different* blind spots, so the overlap of "both approve" is much safer than either alone. In my fleet, agreement auto-merges; standing disagreements reach me verbatim. That queue is the best reading of my day.

## Limitations

Costs a second model call per review — route the rival at high reasoning only for changes that deserve it. Two models agreeing is strong evidence, not proof; keep your tests and gates. And never let the models resolve a disagreement between themselves: that's negotiation, not review.

License: CC0 · v1.0.0
