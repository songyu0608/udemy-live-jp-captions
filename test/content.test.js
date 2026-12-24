const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { setImmediate: settle } = require("node:timers/promises");

const script = readFileSync(require.resolve("../content.js"), "utf8");

function element(tagName) {
  return {
    tagName, style: {}, textContent: "",
    append(...nodes) {
      for (const node of nodes) node.parentElement = this;
    },
    setAttribute() {},
    addEventListener(type, callback) { this[type] = callback; },
    getBoundingClientRect() {
      return { left: 0, top: 0, right: 640, bottom: 360, width: 640, height: 360 };
    }
  };
}

function player(translate, fullscreen = false) {
  const container = element("DIV");
  const video = element("VIDEO");
  const cue = element("SPAN");
  container.append(video, cue);
  cue.textContent = "Hello";
  let now = 0;
  let poll;
  let hidden = false;
  const calls = [];
  const document = {
    head: element("HEAD"), body: element("BODY"),
    fullscreenElement: fullscreen ? container : null,
    documentElement: {
      classList: { toggle(name, on) { hidden = on; } }
    },
    createElement(tag) {
      this[tag] = element(tag.toUpperCase());
      return this[tag];
    },
    addEventListener(type, callback) { this[type] = callback; },
    querySelectorAll(selector) {
      if (selector === "video") return [video];
      if (selector === '[data-purpose="captions-cue-text"]') return [cue];
      return [];
    }
  };
  const window = {};
  runInNewContext(script, {
    document, window, innerWidth: 900, innerHeight: 600,
    performance: { now: () => now },
    getComputedStyle: () => ({ fontSize: "20px" }),
    setInterval(fn) { poll = fn; },
    Translator: {
      async create() {
        return {
          translate(text) {
            calls.push(text);
            return translate(text);
          },
          destroy() {}
        };
      }
    }
  });

  return {
    container, video, cue, calls, body: document.body,
    button: document.button, overlay: document.div,
    get hidden() { return hidden; },
    fullscreen(node) {
      document.fullscreenElement = node;
      document.fullscreenchange();
    },
    async tick(ms = 150) {
      now += ms;
      poll();
      await settle();
    },
    async toggle() {
      this.button.click();
      await settle();
    }
  };
}

test("mounts inside an already fullscreen player and follows fullscreen changes", async () => {
  const p = player(async () => "こんにちは", true);
  assert.equal(p.button.parentElement, p.container);
  assert.equal(p.overlay.parentElement, p.container);
  await p.toggle();
  assert.equal(p.overlay.style.display, "block");
  assert.equal(p.hidden, true);
  p.fullscreen(p.video);
  assert.equal(p.overlay.style.display, "none");
  assert.equal(p.hidden, false);
  p.fullscreen(null);
  assert.equal(p.button.parentElement, p.body);
  assert.equal(p.overlay.parentElement, p.body);
  assert.equal(p.hidden, true);
  await p.toggle();
  assert.equal(p.hidden, false);
});

test("retries one transient failure after a delay, keeping English until success", async () => {
  const p = player(async () => {
    if (p.calls.length === 1) throw new Error("temporary");
    return "こんにちは";
  });
  await p.toggle();
  await p.tick(900);
  assert.equal(p.hidden, false);
  assert.equal(p.calls.length, 1);
  await p.tick();
  assert.deepEqual(p.calls, ["Hello", "Hello"]);
  assert.equal(p.overlay.textContent, "こんにちは");
  assert.equal(p.hidden, true);
});

test("whitespace keeps English visible until the retry produces a translation", async () => {
  const p = player(async () => p.calls.length === 1 ? " \t\n\u3000" : "こんにちは");
  await p.toggle();
  assert.equal(p.hidden, false);
  assert.equal(p.overlay.style.display, "none");
  await p.tick(900);
  assert.equal(p.calls.length, 1);
  await p.tick();
  assert.deepEqual(p.calls, ["Hello", "Hello"]);
  assert.equal(p.overlay.textContent, "こんにちは");
  assert.equal(p.hidden, true);
});

test("blank translations exhaust one retry without poisoning the cache", async () => {
  const p = player(async () => ["", " ", "こんにちは"][p.calls.length - 1]);
  await p.toggle();
  await p.tick(1050);
  await p.tick(60000);
  assert.equal(p.calls.length, 2);
  assert.equal(p.hidden, false);
  assert.equal(p.overlay.textContent, "");
  p.cue.textContent = "";
  await p.tick();
  p.cue.textContent = "Hello";
  await p.tick();
  assert.equal(p.calls.length, 3);
  assert.equal(p.overlay.textContent, "こんにちは");
  assert.equal(p.hidden, true);
});

test("bounds repeated failures and gives a returning cue a new chance", async () => {
  const p = player(async () => { throw new Error("unavailable"); });
  await p.toggle();
  await p.tick(1050);
  await p.tick(60000);
  assert.equal(p.calls.length, 2);
  assert.equal(p.hidden, false);
  p.cue.textContent = "";
  await p.tick();
  p.cue.textContent = "Hello";
  await p.tick();
  assert.equal(p.calls.length, 3);
  await p.toggle();
  await p.tick(1050);
  assert.equal(p.calls.length, 3);
});

test("a new cue bypasses the previous delay and cancels its retry", async () => {
  const p = player(async text => {
    if (text === "Hello") throw new Error("temporary");
    return "次";
  });
  await p.toggle();
  p.cue.textContent = "Next";
  await p.tick();
  assert.equal(p.overlay.textContent, "次");
  await p.tick(1050);
  assert.deepEqual(p.calls, ["Hello", "Next"]);
});

test("a result arriving between polls cannot replace the next cue", async () => {
  let finish;
  const p = player(text => text === "Hello"
    ? new Promise(resolve => { finish = resolve; })
    : Promise.resolve("次"));
  await p.toggle();
  p.cue.textContent = "Next";
  finish("こんにちは");
  await settle();
  assert.notEqual(p.overlay.textContent, "こんにちは");
  await p.tick();
  assert.equal(p.overlay.textContent, "次");
  p.cue.textContent = "Hello";
  await p.tick();
  assert.equal(p.overlay.textContent, "こんにちは");
  assert.deepEqual(p.calls, ["Hello", "Next"]);
});

test("a stopped translator cannot affect the next session", async () => {
  let finish;
  const p = player(() => p.calls.length === 1
    ? new Promise(resolve => { finish = resolve; })
    : Promise.resolve("再開"));
  await p.toggle();
  await p.toggle();
  await p.toggle();
  finish("古い訳");
  await settle();
  assert.equal(p.overlay.textContent, "再開");
});

test("requires Chrome 138 for the Translator API", () => {
  assert.equal(require("../manifest.json").minimum_chrome_version, "138");
});
