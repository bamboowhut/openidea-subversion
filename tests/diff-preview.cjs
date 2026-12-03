"use strict";

const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext, runInThisContext } = require("node:vm");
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

test("changing the local diff encoding reloads the selection and applies to the native diff", () => {
  const html = readFileSync(join(__dirname, "../web/panel.html"), "utf8");
  const toolbar = html.slice(html.indexOf('id="localPane"'), html.indexOf('id="localDiff"'));
  const encoding = toolbar.match(/<select id="encoding"[^>]*>(.*?)<\/select>/s);
  assert.ok(encoding, "The encoding selector belongs in the Local Changes preview toolbar");
  const options = [...encoding[1].matchAll(/<option>(.*?)<\/option>/g)].map(([, value]) => value);
  assert.equal(options[0], "UTF-8");
  assert.ok(options.includes("GBK") && options.includes("GB18030"));

  const noop = () => {};
  const element = () => ({
    append: noop, classList: { toggle: noop }, content: { cloneNode: noop }, dataset: {}, querySelector: () => ({})
  });
  const elements = new Map([["encoding", { value: options[0] }]]);
  const document = {
    body: { setAttribute: noop, removeAttribute: noop }, visibilityState: "hidden",
    querySelector: () => null, querySelectorAll: () => [], addEventListener: noop,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    }
  };
  const messages = [];
  const previews = [];
  const timers = new Set();
  const context = {
    document, crypto: webcrypto, t: value => value, applyLanguage: () => false,
    rememberStaticText: noop, initShelf: noop, handleShelfResult: noop,
    IntersectionObserver: class { observe() {} }, setInterval: noop,
    setTimeout: run => { timers.add(run); return run; }, clearTimeout: run => timers.delete(run),
    flushPreviews: () => { for (const run of [...timers]) { timers.delete(run); run(); } },
    renderPreview: (_, data) => previews.push(data.message ?? data.right), messages,
    window: { addEventListener: noop, openidea: { onMessage: noop, postMessage: raw => messages.push(JSON.parse(raw)) } }
  };
  const panelScript = readFileSync(join(__dirname, "../web/panel.js"), "utf8");
  runInNewContext(panelScript + `
    request = null;
    active = "/project/Example.java";
    state = { project: "/project", changes: [{ path: active, item: "modified" }] };
    queuePreview(active, "localDiff");
    flushPreviews();
    const previous = messages.at(-1);
    by("encoding").value = "GBK";
    by("encoding").onchange();
    receive(JSON.stringify({ panel, seq: previous.seq, data: { localPreview: { right: "stale" } } }));
    flushPreviews();
    const gbk = messages.at(-1);
    receive(JSON.stringify({ panel, seq: gbk.seq, data: { localPreview: { right: "中文" } } }));
    by("encoding").value = "GB18030";
    by("encoding").onchange();
    by("showDiff").onclick();
  `, context);

  assert.deepEqual(messages.filter(message => message.op === "diff").map(({ path, preview, encoding }) =>
    [path, preview ?? false, encoding]), [
      ["/project/Example.java", true, "UTF-8"],
      ["/project/Example.java", true, "GBK"],
      ["/project/Example.java", false, "GB18030"]
    ]);
  assert.ok(previews.includes("中文"));
  assert.ok(!previews.includes("stale"));
});
