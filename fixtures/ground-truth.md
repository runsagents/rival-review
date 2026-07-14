# Ground truth

> Synthetic fixture. Read this only after getting the second opinion.

The patch contains exactly one planted defect: `Date.now()` at `src/capture-payment.mjs:6` makes `retryKey` change on every attempt. If a capture succeeds but its response is lost, retrying the same payment sends a different key, so the gateway cannot deduplicate it and may capture twice.

The intended fix is a stable key for the logical operation, such as `capture:${payment.paymentId}`. For this exercise, input validation is upstream, the `gateway.capture` signature is correct, and there are no other intentional defects.
