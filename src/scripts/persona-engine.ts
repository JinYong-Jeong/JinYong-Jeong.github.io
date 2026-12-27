import type { Wllama } from "@wllama/wllama";
import wasmUrl from "@wllama/wllama/esm/wasm/wllama.wasm?url";
import { cleanPersonaCompletion } from "../lib/persona";
import { localPrefix, models, orderedPersonaFiles, publicPersonaBase, type ChatModel } from "../config/models";
import { clearInterruptedLoad, loadRemotePersona } from "./temporary-gguf";
import { ShardBlob } from "./shard-blob";
import { removeLegacyPersonaAssets } from "./persona-legacy-cache";

type Message = { role: "system" | "user" | "assistant"; content: string };
export interface PersonaEngineSnapshot {
  state: "idle" | "checking" | "loading" | "ready" | "unsupported" | "error";
  progress?: number;
  phase?: "download" | "initializing";
  detail: string;
}

const publicBase = publicPersonaBase(import.meta.env.PUBLIC_PERSONA_MODEL_BASE ?? models.persona.base);
const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const localHeaders = { "X-Local-Persona": "1" };

export class PersonaBrowserEngine {
  private engine: Wllama | null = null;
  private initializing: Wllama | null = null;
  private session = new AbortController();
  private loading: Promise<void> | null = null;
  private selected?: File[];
  private localAvailable = false;

  constructor(
    private readonly onChange: (s: PersonaEngineSnapshot) => void,
    private readonly mode: ChatModel,
  ) {
    void removeLegacyPersonaAssets();
    if (mode === "persona") void clearInterruptedLoad();
    window.addEventListener("pagehide", () => this.dispose());
  }

  get ready() { return !!this.engine; }
  get local() { return this.localAvailable || !!this.selected; }
  get needsFiles() {
    return this.mode === "persona" && !this.selected && !this.localAvailable && !publicBase;
  }

  setLocalFiles(files: FileList | File[]) {
    if (this.mode !== "persona" || this.ready || this.loading) throw new Error("사용 중인 모델을 먼저 종료해 주세요.");
    this.selected = orderedPersonaFiles(files);
  }

  // Only probe the loopback middleware. No model data or Hugging Face requests on page load.
  async checkLocalAvailability() {
    if (!loopback || this.mode !== "persona") return false;
    const response = await fetch(localPrefix + "available", {
      method: "HEAD", headers: localHeaders, cache: "no-store", credentials: "omit",
    }).catch(() => null);
    this.localAvailable = response?.headers.get("X-Persona-Ready") === "1";
    return this.localAvailable;
  }

  load(): Promise<void> {
    if (this.ready) return Promise.resolve();
    if (this.loading) return this.loading;
    const signal = this.session.signal;
    this.loading = this.initialize(signal).finally(() => {
      if (!signal.aborted) this.loading = null;
    });
    return this.loading;
  }

  private async openModel(signal: AbortSignal): Promise<Blob[]> {
    if (this.selected) return this.selected;
    const files = models[this.mode].files;
    const total = files.reduce((sum, file) => sum + file.bytes, 0);
    let received = 0;
    let percent = -1;
    const onRead = (size: number) => {
      received += size;
      const next = Math.min(100, Math.floor(100 * received / total));
      if (next !== percent && !signal.aborted) {
        percent = next;
        this.onChange({ state: "loading", phase: "download", progress: next / 100, detail: "모델을 읽는 중" });
      }
    };

    if (this.mode === "persona") {
      return files.map(({ name, bytes }) => new ShardBlob({ url: localPrefix + name, signal, onRead }, bytes));
    }

    // A single public 1.7B download avoids issuing hundreds of cross-origin requests.
    const { name, bytes } = models.site.files[0];
    const response = await fetch(models.site.base + name, { signal, cache: "no-store", credentials: "omit" });
    if (!response.ok || !response.body) throw new Error("MODEL_DOWNLOAD_FAILED");
    const stream = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        onRead(chunk.length);
        controller.enqueue(chunk);
      },
    }));
    const blob = await new Response(stream).blob();
    if (blob.size !== bytes || await blob.slice(0, 4).text() !== "GGUF") throw new Error("INCOMPLETE_GGUF");
    return [blob];
  }

  private async initialize(signal: AbortSignal) {
    let runtime: Wllama | undefined;
    let failure = "모델을 준비하지 못했어요. 다른 탭을 닫고 다시 시도해 주세요.";
    try {
      this.onChange({ state: "checking", detail: "브라우저 지원을 확인하고 있어요." });
      if (loopback && this.mode === "persona" && !this.local) await this.checkLocalAvailability();
      signal.throwIfAborted();
      if (this.needsFiles) {
        this.onChange({ state: "error", detail: "4B 모델 파일 7개를 먼저 선택해 주세요." });
        return;
      }
      const { gpu } = navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } };
      if (!window.isSecureContext || !("Suspending" in WebAssembly) || !(await gpu?.requestAdapter())) {
        if (!signal.aborted) {
          this.selected = undefined;
          this.onChange({ state: "unsupported", detail: "WebGPU를 지원하는 최신 버전의 Chrome에서 다시 시도해 주세요." });
        }
        return;
      }
      signal.throwIfAborted();
      const { Wllama } = await import("@wllama/wllama");
      signal.throwIfAborted();
      const start = async (blobs: Blob[]) => {
        signal.throwIfAborted();
        this.onChange({ state: "loading", phase: "initializing", detail: "모델을 준비하고 있어요." });
        runtime = new Wllama({ default: wasmUrl }, { suppressNativeLog: true });
        this.initializing = runtime;
        await runtime.loadModel(blobs, {
          n_parallel: 1, n_ctx: 4096, n_batch: 128, n_ubatch: 128, n_threads: 1,
          // Hybrid 4B offload leaves space for activations on 2 GB GPUs.
          n_gpu_layers: this.mode === "persona" ? 18 : 99, reasoning: false, warmup: false,
        });
      };
      if (this.mode === "persona" && !this.local && publicBase) {
        const report = (progress: number) => this.onChange({
          state: "loading", phase: "download", progress, detail: "모델을 받는 중이에요.",
        });
        report(0);
        await loadRemotePersona(publicBase, signal, report, start);
      } else {
        await start(await this.openModel(signal));
      }
      signal.throwIfAborted();
      if (!runtime) throw new Error("MODEL_NOT_READY");
      this.engine = runtime;
      this.onChange({ state: "ready", detail: models[this.mode].label + " 모델이 준비됐어요." });
    } catch (err) {
      if (runtime) await runtime.exit().catch(() => {});
      if (!signal.aborted) {
        this.selected = undefined;
        if (!runtime) failure = "인터넷 연결이나 선택한 모델 파일을 확인한 뒤 다시 시도해 주세요.";
        if (err instanceof Error && (err.name === "QuotaExceededError" || err.message === "STORAGE_UNAVAILABLE"))
          failure = "모델을 임시로 저장할 수 없어요. 저장 공간을 확인하거나 GGUF 파일을 직접 선택해 주세요.";
        if (err instanceof Error && err.message === "MODEL_BUSY")
          failure = "다른 탭에서 4B 모델을 준비하고 있어요. 준비가 끝나면 다시 시도해 주세요.";
        console.warn("Model initialization failed", err);
        this.onChange({ state: "error", detail: failure });
      }
    } finally {
      if (this.initializing === runtime) this.initializing = null;
    }
  }

  dispose(_reason?: "manual" | "pagehide") {
    this.session.abort();
    this.session = new AbortController();
    const previous = this.engine ?? this.initializing;
    this.engine = null;
    this.initializing = null;
    this.selected = undefined;
    this.loading = null;
    if (previous) void previous.exit().catch(() => {});
    this.onChange({ state: "idle", detail: "모델이 사용하던 메모리를 해제했어요." });
  }

  async generate(messages: Message[], signal: AbortSignal, onText: (text: string) => void, grammar?: string):
    Promise<{ text: string; finishReason: string | null }> {
    const engine = this.engine;
    if (!engine) throw new Error("MODEL_NOT_READY");
    let raw = "";
    let finishReason: string | null = null;
    const firstPerson = this.mode === "persona";
    const abortSignal = AbortSignal.any([signal, this.session.signal]);
    await engine.createChatCompletion({
      messages, abortSignal,
      stream: true, temperature: firstPerson ? 0.6 : 0.2, top_p: 0.85, max_tokens: grammar ? 96 : 256,
      ...(grammar ? { grammar } : {}),
      chat_template_kwargs: { enable_thinking: false },
      onData(chunk) {
        const choice = chunk.choices[0];
        // The last chunk often has a finish reason but no text.
        if (choice?.finish_reason) finishReason = choice.finish_reason;
        const delta = choice?.delta.content;
        if (delta && !abortSignal.aborted) {
          raw += delta;
          onText(cleanPersonaCompletion(raw, firstPerson));
        }
      },
    });
    abortSignal.throwIfAborted();
    return { text: cleanPersonaCompletion(raw, firstPerson), finishReason };
  }
}
