"use strict";

const { webcrypto } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const input = JSON.parse(readFileSync(0, "utf8"));
const noop = () => {};
const elements = new Map();
const element = () => ({
  dataset: {}, classList: { toggle: noop }, content: { cloneNode: noop }, querySelector: () => ({}), querySelectorAll: () => [],
  append: noop, focus: noop, select: noop, replaceChildren: noop, setAttribute: noop
});
const document = {
  body: element(), visibilityState: "hidden", createElement: element, addEventListener: noop,
  querySelector: () => null, querySelectorAll: () => [],
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
};
const messages = [];
const context = {
  input, document, crypto: webcrypto, t: value => value, rememberStaticText: noop, initShelf: noop,
  activeShelfGroups: new Map(), shelfComments: new Map(), setInterval: noop,
  IntersectionObserver: class { observe() {} },
  window: { addEventListener: noop, openidea: { onMessage: noop, postMessage: raw => messages.push(JSON.parse(raw)) } }
};

const script = readFileSync(join(__dirname, "../web/panel.js"), "utf8");
// Skip DOM rendering and previews while retaining dialog selection and the
// production click handler and message sent to the plugin.
runInNewContext(script + `
  request = null;
  state = input.state;
  redrawCommit = updateCommit;
  localNavigation = () => {};
  queuePreview = () => {};
  if (input.changelistTarget) {
    menuAt = (left, top, actions) => {
      const action = actions.find(item => item?.[0] === "Commit Changelist…")[1];
      if (action) action();
    };
    changelistMenu(0, 0, input.changelistTarget);
  } else if (input.selection) {
    for (const path of input.selection) changeSelection.add(path);
    visibleChangeRows = () => (input.visible ?? input.selection).map(path => ({ dataset: { path } }));
    if (input.contextTarget) {
      menuAt = (left, top, actions) => {
        const entries = input.submenu ? actions.find(item => item?.[0] === "Subversion")[2].submenu : actions;
        const action = entries.find(item => item?.[0] === "Commit File…")[1];
        if (action) action();
      };
      changeMenu(0, 0, state.changes.find(change => change.path === input.contextTarget));
    } else by("openCommit").onclick();
  } else openAction("commit", [input.target]);
  if (input.filterGroup !== undefined) {
    by("commitGroup").value = input.filterGroup;
    by("commitGroup").onchange();
  }
  by("note").value = input.note;
  by("note").oninput();
  by("commit").onclick();
`, context);
process.stdout.write(JSON.stringify(messages.find(message => message.op === "commit") ?? null));
