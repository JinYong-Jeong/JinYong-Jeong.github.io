import { personaFiles } from "../config/models.ts";

// wllama seeks back and forth between shards. Stage each public file only once,
// without keeping a reusable cache or constructing a 2.49 GB in-memory Blob.
const scratch = "jinyong-4b-staging-v1";

async function clearFiles(dir: FileSystemDirectoryHandle) {
  await Promise.all(personaFiles.map(async ({ name }) => {
    try { await dir.removeEntry(name); }
    catch (e) { if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e; }
  }));
}

// Abrupt tab termination can interrupt finally. Never remove an active tab's files.
export async function clearInterruptedLoad() {
  if (!navigator.storage?.getDirectory || !navigator.locks) return;
  await navigator.locks.request(scratch, { ifAvailable: true }, async (lock) => {
    if (!lock) return;
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(scratch);
    await clearFiles(dir);
  }).catch(() => { /* The directory need not exist on first visit. */ });
}

export async function loadRemotePersona(
  base: string,
  signal: AbortSignal,
  report: (progress: number) => void,
  load: (files: File[]) => Promise<void>,
) {
  const total = personaFiles.reduce((sum, file) => sum + file.bytes, 0);
  if (!navigator.storage?.getDirectory || !navigator.locks) throw new Error("STORAGE_UNAVAILABLE");
  await navigator.locks.request(scratch, { ifAvailable: true }, async (lock) => {
    if (!lock) throw new Error("MODEL_BUSY");
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(scratch, { create: true });
    await clearFiles(dir);
    const { quota, usage } = await navigator.storage.estimate();
    if (quota && quota - (usage ?? 0) < total) throw new Error("STORAGE_UNAVAILABLE");
    const interrupted = new AbortController();
    const abort = AbortSignal.any([signal, interrupted.signal]);
    const results: File[] = [];
    let current = 0, received = 0, last = -1;
    async function download() {
      while (current < personaFiles.length) {
        abort.throwIfAborted();
        const index = current++;
        const { name, bytes } = personaFiles[index];
        const handle = await dir.getFileHandle(name, { create: true });
        const response = await fetch(base + name, { signal: abort, cache: "no-store", credentials: "omit" });
        if (!response.ok || !response.body) throw new Error("MODEL_DOWNLOAD_FAILED");
        let count = 0;
        const progress = new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            count += chunk.length;
            if (count > bytes) throw new Error("INVALID_GGUF");
            received += chunk.length;
            const percent = Math.floor(100 * received / total);
            if (percent !== last && !abort.aborted) report((last = percent) / 100);
            controller.enqueue(chunk);
          },
        });
        await response.body.pipeThrough(progress).pipeTo(await handle.createWritable(), { signal: abort });
        const file = await handle.getFile();
        if (file.size !== bytes || await file.slice(0,4).text() !== "GGUF") throw new Error("INCOMPLETE_GGUF");
        results[index] = file;
      }
    }
    const workers = [download(), download()];
    try {
      await Promise.all(workers);
      abort.throwIfAborted();
      await load(results);
    } finally {
      interrupted.abort();
      await Promise.allSettled(workers);
      await clearFiles(dir);
    }
  });
}
