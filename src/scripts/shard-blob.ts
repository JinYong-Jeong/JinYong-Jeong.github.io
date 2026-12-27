import { localPrefix } from "../config/models.ts";

interface ShardSource {
  url: string;
  signal: AbortSignal;
  onRead: (bytes: number) => void;
}

// wllama's JSPI reader uses size and slice().arrayBuffer(). A network-backed
// slice avoids Chrome's Blob quota and a second 2.49 GB copy of the weights.
export class ShardBlob extends Blob {
  private readonly source: ShardSource;
  private readonly offset: number;
  private readonly length: number;

  constructor(source: ShardSource, length: number, offset = 0) {
    super();
    this.source = source;
    this.length = length;
    this.offset = offset;
  }

  override get size() { return this.length; }

  override slice(start = 0, end = this.size) {
    const clamp = (n: number) => n < 0 ? Math.max(0, n + this.size) : Math.min(n, this.size);
    const first = clamp(start);
    return new ShardBlob(this.source, Math.max(0, clamp(end) - first), this.offset + first);
  }

  override async arrayBuffer() {
    const { url, signal, onRead } = this.source;
    signal.throwIfAborted();
    if (!this.size) return new ArrayBuffer(0);
    const local = url.startsWith(localPrefix);
    const range = `${this.offset}-${this.offset + this.size - 1}`;
    const headers = new Headers({ Range: "bytes=" + range });
    if (local) headers.set("X-Local-Persona", "1");
    const response = await fetch(url, {
      headers, signal, cache: "no-store", credentials: "omit",
      redirect: local ? "error" : "follow",
    });
    const actual = response.headers.get("Content-Range");
    if (response.status !== 206 || (actual && !actual.startsWith("bytes " + range + "/"))) {
      await response.body?.cancel();
      throw new Error("MODEL_RANGE_FAILED");
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength !== this.size) throw new Error("INCOMPLETE_GGUF");
    onRead(this.size);
    return buffer;
  }
}
