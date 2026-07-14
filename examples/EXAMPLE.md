# Illustrative session

> Synthetic, condensed example. The code, model positions, and human-referee ruling below are illustrative rather than records from a production review.

## 1. Change under review

The author model proposes this payments-flavored change:

```diff
+// Synthetic fixture for the second-opinion exercise.
+export async function capturePayment(gateway, payment) {
+  const retryKey = [
+    "capture",
+    payment.paymentId,
+    Date.now(),
+  ].join(":");
+
+  return gateway.capture({
+    paymentId: payment.paymentId,
+    amountMinor: payment.amountMinor,
+    currency: payment.currency,
+    retryKey,
+  });
+}
```

For this exercise, `gateway.capture` deduplicates only on `retryKey` and there should be one capture per payment.

## 2. Independent reviewer briefing

The independent reviewer receives the diff and context, but not the author's reasoning. The exact briefing stance used is:

> This code was written by another AI. Your job is to prove it wrong: find the bug, the missed edge case, the unsafe assumption, the quiet behavior change. Judge the "why", not just the "what". If you cannot fault it, say so plainly.

## 3. Independent reviewer objection

Independent reviewer, verbatim (`src/capture-payment.mjs:6`):

> The retry key includes Date.now(), so the same payment gets a new key on every retry. If the first request succeeds but its response is lost, the retry is not idempotent and can capture the payment twice.

## 4. Author rebuttal

The author gets one rebuttal round with that objection verbatim.

Author, verbatim (`src/capture-payment.mjs:6`):

> I stand by the implementation. The paymentId still identifies the payment, and the timestamp prevents unrelated capture attempts from colliding; the gateway can use paymentId to recognize a retry.

## 5. Standing disagreement escalated to the human referee

```text
second-opinion: standing disagreement

Independent reviewer position (verbatim, src/capture-payment.mjs:6):
The retry key includes Date.now(), so the same payment gets a new key on every retry. If the first request succeeds but its response is lost, the retry is not idempotent and can capture the payment twice.

Author position (verbatim, src/capture-payment.mjs:6):
I stand by the implementation. The paymentId still identifies the payment, and the timestamp prevents unrelated capture attempts from colliding; the gateway can use paymentId to recognize a retry.

Read: The independent reviewer treats retryKey as the deduplication boundary; the author assumes paymentId is a second deduplication boundary.
```

## 6. Human-referee ruling

Human referee, verbatim:

> Sustain the independent reviewer's objection. The documented gateway contract deduplicates on retryKey, not paymentId. Replace the timestamped key with a stable capture key and rerun the tests.
