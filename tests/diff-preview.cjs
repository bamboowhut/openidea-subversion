"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInThisContext } = require("node:vm");
const { test } = require("node:test");

const script = readFileSync(join(__dirname, "../web/diff-preview.js"), "utf8");
const alignLines = runInThisContext(`(() => { ${script}\n return alignLines; })()`);

test("distant edits leave the lines between them aligned in a long file", () => {
  const common = Array.from({ length: 800 }, (_, i) => i % 4 ? `    item(${i});` : "");
  const left = ["package example;", "", ...common, "    run(oldValue);", "}", ""].join("\n");
  const right = ["package example;", "", "import example.Helper;", ...common, "    run(newValue);", "}", ""].join("\r\n");

  const { pairs, hunks } = alignLines(left, right);
  assert.deepEqual(hunks, [
    { row: 2, leftStart: 2, leftLength: 0, rightStart: 2, rightLength: 1 },
    { row: 803, leftStart: 802, leftLength: 1, rightStart: 803, rightLength: 1 }
  ]);
  assert.deepEqual(pairs.slice(3, 803), common.map((_, i) => [i + 2, i + 3, false]));
});

test("a complete replacement remains a single difference", () => {
  const left = Array.from({ length: 3000 }, (_, i) => `old line ${i}`).join("\n");
  const right = Array.from({ length: 3000 }, (_, i) => `new line ${i}`).join("\n");

  assert.deepEqual(alignLines(left, right).hunks, [
    { row: 0, leftStart: 0, leftLength: 3000, rightStart: 0, rightLength: 3000 }
  ]);
});

test("an exhausted alignment does not produce a misleading editable hunk", () => {
  const lines = Array.from({ length: 2000 }, (_, i) => `line ${i}`);

  assert.equal(alignLines(lines.join("\n"), lines.reverse().join("\n")), null);
});
