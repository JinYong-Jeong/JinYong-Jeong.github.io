import { test } from "node:test";
import assert from "node:assert/strict";
import { models, personaFiles } from "../src/config/models.ts";
import { clearInterruptedLoad, loadRemotePersona } from "../src/scripts/temporary-gguf.ts";

test("the standalone chat uses only the pinned public browser release", () => {
  assert.match(models.persona.base, /^https:\/\/huggingface\.co\/wlsdyd5373\/jinyong-persona-qwen3\.5-4b-wllama\/resolve\/[a-f0-9]{40}\/$/);
  assert.equal(personaFiles.length, 7);
});

// Simulate OPFS with small writes. Report the original file size for valid
// entries so the same seven-file ordering and cleanup logic runs in Node.
function staging(t, { busy = false, broken = false, quota = 5_000_000_000 } = {}) {
  const storage = new Map([["unrelated", 12]]);
  const dir = {
    async removeEntry(name) {
      if (!storage.delete(name)) throw new DOMException("missing", "NotFoundError");
    },
    async getFileHandle(name) {
      const spec = personaFiles.find((shard) => shard.name === name);
      assert.ok(spec);
      return {
        async createWritable() {
          return new WritableStream({
            write(bytes) { storage.set(name, new Blob([bytes])); },
          });
        },
        async getFile() {
          const entry = storage.get(name);
          return { name, size: broken ? 1 : spec.bytes, slice: entry.slice.bind(entry) };
        },
      };
    },
  };
  const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {
    locks: { async request(_key, options, fn) { assert.equal(options.ifAvailable, true); return fn(busy ? null : {}); } },
    storage: {
      async getDirectory() { return { getDirectoryHandle: async () => dir }; },
      async estimate() { return { quota, usage: 0 }; },
    },
  } });
  t.after(() => { if (nav) Object.defineProperty(globalThis, "navigator", nav); else delete globalThis.navigator; });
  const calls = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.credentials, "omit");
    assert.equal(options.cache, "no-store");
    assert.ok(url.startsWith(models.persona.base));
    return new Response("GGUF");
  });
  return { storage, calls };
}

test("download each shard once, preserve order and remove only owned files", async (t) => {
  const { storage, calls } = staging(t);
  const abort = new AbortController();
  await loadRemotePersona(models.persona.base, abort.signal, () => {}, async (files) => {
    assert.equal(storage.size, 8);
    assert.deepEqual(files.map(f => f.name), personaFiles.map(f => f.name));
  });
  assert.equal(calls.mock.callCount(), 7);
  assert.deepEqual([...storage.keys()], ["unrelated"]);
});

test("interrupted downloads, invalid shards and engine failures cannot leave staged weights", async t => {
  for (const mode of ["abort", "broken", "engine"]) await t.test(mode, async t => {
    const { storage } = staging(t, { broken: mode === "broken" });
    const abort = new AbortController();
    await assert.rejects(loadRemotePersona(models.persona.base, abort.signal,
      () => { if (mode === "abort") abort.abort(); },
      async () => { throw new Error("engine"); }),
      mode === "abort" ? /abort/i : mode === "broken" ? /INCOMPLETE_GGUF/ : /engine/);
    assert.deepEqual([...storage.keys()], ["unrelated"]);
  });
});

test("do not download without capacity or interfere with another tab", async t => {
  for (const busy of [true, false]) await t.test(busy ? "busy" : "quota", async t => {
    const { storage, calls } = staging(t, { busy, quota: 100 });
    storage.set(personaFiles[0].name, new Blob(["unfinished"]));
    await clearInterruptedLoad();
    assert.equal(storage.has(personaFiles[0].name), busy);
    await assert.rejects(loadRemotePersona(models.persona.base, new AbortController().signal,
      () => {}, async () => {}), busy ? /MODEL_BUSY/ : /STORAGE_UNAVAILABLE/);
    assert.equal(calls.mock.callCount(), 0);
  });
});
