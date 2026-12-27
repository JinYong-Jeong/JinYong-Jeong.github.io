import { test } from "node:test";
import assert from "node:assert/strict";
import { localPrefix, models, orderedPersonaFiles, publicPersonaBase } from "../src/config/models.ts";
import { ShardBlob } from "../src/scripts/shard-blob.ts";
import { localPersona } from "../scripts/persona-preview.mjs";
import { cleanPersonaCompletion } from "../src/lib/persona.ts";

test("the site uses stock Qwen3 and keeps the author's name in third person", () => {
  assert.match(models.site.base, /^https:\/\/huggingface.co\/unsloth\/Qwen3-1\.7B-GGUF\/resolve\/[a-f0-9]{40}\/$/);
  assert.equal(models.site.files[0].name, "Qwen3-1.7B-Q4_K_M.gguf");
  assert.equal(cleanPersonaCompletion("<think>검토</think>정진용은 학생입니다.", false), "정진용은 학생입니다.");
  assert.equal(cleanPersonaCompletion("정진용은 학생입니다."), "저는 학생입니다.");
});

test("persona selection rejects incomplete, duplicate, renamed or truncated shards", () => {
  const files = models.persona.files.map(({name, bytes}) => ({name, size: bytes}));
  assert.equal(files.reduce((sum, file) => sum + file.size, 0), 2492922464);
  assert.deepEqual(orderedPersonaFiles([...files].reverse()), files);
  for (const invalid of [
    files.slice(1), [files[1], ...files.slice(1)],
    [{...files[0], name:"other.gguf"}, ...files.slice(1)],
    [{...files[0], size:10}, ...files.slice(1)],
  ]) assert.throws(() => orderedPersonaFiles(invalid), /7개/);
});

test("the public model directory must be an explicit HTTPS URL without credentials", () => {
  for (const uri of [undefined, "", "/data", "http://example.org", "https://example.org/?token=1",
    "https://name:password@example.org/", "https://example.org/#token"]) {
    assert.equal(publicPersonaBase(uri), undefined);
  }
  assert.equal(publicPersonaBase("https://example.org/data"), "https://example.org/data/");
});

test("the private model endpoint accepts only same-origin loopback requests", () => {
  let middleware;
  localPersona("tests").configureServer({ middlewares: { use(handler) { middleware = handler; } } });
  function probe(addr, host, site, url = localPrefix + "available") {
    const req = {
      url, method:"HEAD", socket: {remoteAddress:addr},
      headers: {host, "sec-fetch-site":site, "x-local-persona":"1"},
    };
    const res = {
      setHeader() {},
      writeHead(status, headers) { this.status = status; this.headers = headers; return this; },
      end() {},
    };
    middleware(req, res, () => assert.fail("unexpected pass-through"));
    return res;
  }
  assert.equal(probe("127.0.0.1", "localhost:4321", "same-origin").headers["X-Persona-Ready"], "0");
  assert.equal(probe("127.0.0.1", "localhost:4321", "cross-site").status, 403);
  assert.equal(probe("127.0.0.1", "example.org:4321", "same-origin").status, 403);
  assert.equal(probe("192.0.2.1", "localhost:4321", "same-origin").status, 403);
  assert.equal(probe("::1", "[::1]:4321", "same-origin", localPrefix + "../foo").status, 404);
});

test("range reads honor nested offsets, cancellation and incomplete responses", async (t) => {
  const controller = new AbortController();
  let read = 0;
  const file = new ShardBlob({
    url: localPrefix + "one.gguf", signal: controller.signal, onRead: (n) => { read += n; },
  }, 1000);
  const fetchMock = t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.equal(options.headers.get("Range"), "bytes=105-107");
    assert.equal(options.headers.get("X-Local-Persona"), "1");
    assert.equal(options.credentials, "omit");
    return new Response("abc", { status:206, headers: { "Content-Range":"bytes 105-107/1000" } });
  });
  assert.equal(fetchMock.mock.callCount(), 0);
  const chunk = file.slice(100, 110).slice(5, -2);
  assert.equal(new TextDecoder().decode(await chunk.arrayBuffer()), "abc");
  assert.equal(read, 3);
  fetchMock.mock.mockImplementation(async () => new Response("a", { status:206 }));
  await assert.rejects(chunk.arrayBuffer(), /INCOMPLETE_GGUF/);
  fetchMock.mock.mockImplementation(async () => new Response("abc"));
  await assert.rejects(chunk.arrayBuffer(), /MODEL_RANGE_FAILED/);
  controller.abort();
  await assert.rejects(chunk.arrayBuffer(), /abort/i);
  assert.equal(fetchMock.mock.callCount(), 3);
  assert.equal(read, 3);
});
