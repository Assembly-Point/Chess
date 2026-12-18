import { test } from "node:test";
import assert from "node:assert/strict";
import * as Q from "../queue.mjs";
import * as M from "../metrics.mjs";
import { proposeFrom } from "../proposals.mjs";

function failedQueue(notes) {
  const q = Q.emptyQueue();
  for (const note of notes) {
    Q.addTask(q, "task");
    Q.setStatus(q, q.tasks.at(-1).id, "failed", note);
  }
  return q;
}

test("tasks that fail for the same reason become one proposal naming every task", () => {
  const q = failedQueue(["npm run typecheck: TS2322", "npm run typecheck: TS2322", "npm run typecheck: TS2322", "unrelated"]);
  const list = proposeFrom(M.emptyMetrics(), { queue: q });
  const repeated = list.filter((p) => p.kind === "repeated-task-failure");
  assert.equal(repeated.length, 1);
  assert.equal(repeated[0].priority, "high");
  assert.match(repeated[0].text, /#1, #2, #3/);
});

test("a reason that appears once does not produce a proposal", () => {
  const list = proposeFrom(M.emptyMetrics(), { queue: failedQueue(["one-off"]) });
  assert.equal(list.length, 0);
});

test("reasons are matched without case or trailing spaces", () => {
  const q = failedQueue(["Missing Stockfish ", "missing stockfish"]);
  const list = proposeFrom(M.emptyMetrics(), { queue: q });
  assert.equal(list.filter((p) => p.kind === "repeated-task-failure").length, 1);
});

test("proposals still work without a queue", () => {
  const m = M.emptyMetrics();
  M.recordSignature(m, "boom");
  M.recordSignature(m, "boom");
  assert.equal(proposeFrom(m).filter((p) => p.kind === "recurring-failure").length, 1);
});
