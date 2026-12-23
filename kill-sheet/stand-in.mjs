// A stand-in for a browser, for the tests of the page: test.mjs drives it in English, zh.test.mjs in Chinese.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mount } from "./app.mjs";
import { EXAMPLE } from "./build.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), EX = read("example/aud-usd-best-of-100.csv"), NEXT = read("example/aud-usd-the-next-five-years.csv");

/** Enough of a document for app.mjs: elements, attributes, text, events and the few selectors it uses. It lays nothing out. `options` go to mount(). */
export function browser(t, options = {}, languages = ["en-US"]) {
  const camel = (k) => `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, seen = { copied: [], pictures: [], downloads: 0, shared: [], busy: [], events: [], sized: [] };
  // what a MutationObserver is told: in one go, when the code that changed the page is done
  const watchers = new Set(), told = (target, record) => { for (const w of watchers) for (let n = target; n; n = n.parentNode) if (n === w.root) { if (!w.list.length) queueMicrotask(() => { if (w.list.length) w.then(w.takeRecords()); }); w.list.push({ target, ...record }); break; } };
  class Observer { list = []; constructor(then) { this.then = then; } observe(root) { this.root = root; watchers.add(this); } disconnect() { watchers.delete(this); this.list = []; } takeRecords() { return this.list.splice(0); } }
  class Text { nodeType = 3; constructor(words) { this.words = String(words); } get textContent() { return this.words; } set textContent(v) { this.words = String(v); told(this, { type: "characterData" }); } remove() { this.parentNode?.drop(this); } }
  class El {
    nodeType = 1; childNodes = []; attrs = new Map(); on = {}; parentNode = null; clientWidth = 600; offsetWidth = 120; offsetHeight = 300;
    style = { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } }; classList = { add: (c) => this.setAttribute("class", `${this.className} ${c}`), remove: (...list) => this.setAttribute("class", this.className.split(" ").filter((q) => !list.includes(q)).join(" ")) };
    dataset = new Proxy({}, { get: (_, k) => this.attrs.get(camel(k)), set: (_, k, v) => (this.attrs.set(camel(k), String(v)), true), deleteProperty: (_, k) => (this.attrs.delete(camel(k)), true) });
    constructor(tag) { this.tag = tag; }
    get className() { return this.attrs.get("class") ?? ""; } get id() { return this.attrs.get("id") ?? ""; } get children() { return this.childNodes.filter((n) => n instanceof El); } get isConnected() { return this === body || !!this.parentNode?.isConnected; }
    get hidden() { return this.attrs.has("hidden"); } set hidden(v) { this.toggleAttribute("hidden", !!v); } get open() { return this.attrs.has("open"); } set open(v) { this.toggleAttribute("open", !!v); }
    get value() { return this.own ?? this.attrs.get("value") ?? ""; } set value(v) { this.own = String(v ?? ""); }
    get textContent() { return this.childNodes.map((n) => n.textContent).join(""); } set textContent(v) { this.replaceChildren(...(v === "" ? [] : [v])); if (this.className === "ks-busy") seen.busy.push(String(v)); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); told(this, { type: "attributes", attributeName: k }); } getAttribute(k) { return this.attrs.get(k) ?? null; } removeAttribute(k) { this.attrs.delete(k); } toggleAttribute(k, on = !this.attrs.has(k)) { if (on) this.attrs.set(k, ""); else this.attrs.delete(k); }
    drop(n) { this.childNodes = this.childNodes.filter((q) => q !== n); n.parentNode = null; } remove() { this.parentNode?.drop(this); }
    put(at, list) { for (const k of list) { const n = k instanceof El || k instanceof Text ? k : new Text(k); n.remove(); n.parentNode = this; this.childNodes.splice(at++, 0, n); told(this, { type: "childList", addedNodes: [n] }); } }
    append(...list) { this.put(this.childNodes.length, list); } after(...list) { this.parentNode.put(this.parentNode.childNodes.indexOf(this) + 1, list); } replaceChildren(...list) { for (const n of this.childNodes) n.parentNode = null; this.childNodes = []; this.append(...list); }
    contains(n) { return n === this || this.children.some((k) => k.contains(n)); } all() { return this.children.flatMap((k) => [k, ...k.all()]); }
    fits(one) { const [, tag, rest] = one.match(/^(\w*)(.*)$/s); return (!tag || this.tag === tag) && [...rest.matchAll(/([.#])([\w-]+)|\[([\w-]+)(?:=([^\]]+))?\]/g)].every(([, kind, name, key, v]) => (kind === "." ? this.className.split(" ").includes(name) : kind === "#" ? this.id === name : v === undefined ? this.attrs.has(key) : this.attrs.get(key) === v)); }
    querySelectorAll(sel) { const path = sel.split(" "); return this.all().filter((n) => { if (!n.fits(path.at(-1))) return false; let up = n.parentNode; for (const one of path.slice(0, -1).reverse()) { while (up && !up.fits(one)) up = up.parentNode; if (!up) return false; up = up.parentNode; } return true; }); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
    addEventListener(k, f, { signal } = {}) { (this.on[k] ??= []).push(f); signal?.addEventListener("abort", () => { this.on[k] = this.on[k].filter((q) => q !== f); }); } fire(k, e = {}) { for (const f of this.on[k] ?? []) f({ preventDefault() {}, ...e }); } click() { if (this.tag === "a") seen.downloads++; this.fire("click"); } focus() { document.activeElement = this; } select() {} setCustomValidity(words) { this.wrong = words; } reportValidity() {}
    getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0, height: 0 }; }
    getContext() { return { drawImage() {} }; } toBlob(then) { then(new Blob(["png"], { type: "image/png" })); }
  }
  const body = new El("body"), document = { createElement: (tag) => new El(tag), createElementNS: (_, tag) => new El(tag), activeElement: null, execCommand: () => true }, still = class { observe() {} disconnect() {} };
  const fakes = { document, MutationObserver: Observer, ResizeObserver: class extends still { constructor(then) { super(); seen.sized.push(then); } }, IntersectionObserver: still, matchMedia: () => ({ matches: true }), innerHeight: 844, requestAnimationFrame: (f) => setTimeout(() => f(performance.now())), cancelAnimationFrame: clearTimeout, getComputedStyle: () => ({ getPropertyValue: () => "#fff" }),
    navigator: { languages, language: languages[0], clipboard: { writeText: async (w) => { seen.copied.push(w); } }, canShare: (d) => d.files?.[0]?.type === "image/png", share: async (d) => { seen.shared.push(d); } }, Image: class { set src(v) { seen.pictures.push(decodeURIComponent(v)); setTimeout(() => this.onload()); } } };
  const was = Object.fromEntries(Object.keys(fakes).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, value] of Object.entries(fakes)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  const root = new El("main"), app = (body.append(root), mount(root, { example: { ...EXAMPLE, csv: EX, after: NEXT }, home: "home.example", onEvent: (k) => seen.events.push(k), ...options }));
  t.after(() => { app.destroy(); for (const k of Object.keys(fakes)) if (was[k]) Object.defineProperty(globalThis, k, was[k]); else delete globalThis[k]; });
  const words = (sel) => root.querySelector(sel)?.textContent.replaceAll("\u2060", "") ?? null, button = (re) => root.querySelectorAll("button").find((b) => re.test(b.textContent)), until = async (f, what) => { for (let i = 0; i < 2000; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 5)); } assert.fail(`never happened: ${what}`); };
  const open = async (text, name = "mine.csv") => { const i = root.querySelector("input[type=file]"), was = `${words(".ks-name")}|${words(".ks-err")}`; i.files = [{ name, size: text.length, arrayBuffer: async () => new TextEncoder().encode(text).buffer }]; root.querySelector(".ks-err").textContent = ""; i.fire("change"); await until(() => `${words(".ks-name")}|${words(".ks-err")}` !== was && (words(".ks-err") || root.querySelector(".ks-err").hidden) && root.querySelector(".ks-busy").hidden, `opening ${name}`); };
  return { app, root, words, button, until, open, seen, settled: () => until(() => /When to switch it off|made no profit|什么时候停掉它|没有赚钱/.test(root.textContent) && !/Drawing your trades again|重新抽取/.test(root.textContent) && root.querySelector(".ks-kills").style.visibility !== "hidden", "the kill line") };
}
