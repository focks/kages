import { test } from "node:test";
import assert from "node:assert/strict";
import { stageTimer } from "./server-timing.ts";

test("each stage is the time since the previous mark", () => {
  const times = [0, 2, 2.25, 10];
  const t = stageTimer(() => times.shift()!);
  t.mark("auth"); t.mark("parse"); t.mark("query");
  assert.equal(t.header(), "auth;dur=2.0, parse;dur=0.3, query;dur=7.8");
});
