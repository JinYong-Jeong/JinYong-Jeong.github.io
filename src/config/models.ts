// Unsloth quantized the original Qwen/Qwen3-1.7B. No persona adapter is applied.
const siteRelease = "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/";

// The owner's checkpoint-768 wllama edition has seven independent GGUF shards.
// The private repository and its credentials never need to enter a client bundle.
const shardBytes = [407117568, 390288352, 396576768, 399677376, 398052480, 381942496, 119267424];
export const personaFiles = shardBytes.map((bytes, i) => ({
  name: `qwen3.5-4b-jinyong-q4_k_m-wllama-${String(i + 1).padStart(5, "0")}-of-00007.gguf`,
  bytes,
}));

export const models = {
  site: {
    label: "Qwen3-1.7B",
    size: "1.11 GB",
    base: siteRelease,
    files: [{ name: "Qwen3-1.7B-Q4_K_M.gguf", bytes: 1107409472 }],
  },
  persona: {
    label: "Qwen3.5-4B",
    size: "2.49 GB",
    base: "https://huggingface.co/wlsdyd5373/jinyong-persona-qwen3.5-4b-wllama/resolve/f0eb755a87b2fe7e7607c9d43ed0c777b9df2d3d/",
    files: personaFiles,
  },
};
export type ChatModel = keyof typeof models;
export const localPrefix = "/__local_persona/";

// Optional owner-supplied, public, CORS-enabled directory. Never use an access token here.
export function publicPersonaBase(value?: string): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return;
    return url.href.endsWith("/") ? url.href : url.href + "/";
  } catch {
    return;
  }
}

export function orderedPersonaFiles(files: FileList | File[]): File[] {
  const selected = Array.from(files);
  const shards = personaFiles.map(({ name, bytes }) =>
    selected.find((file) => file.name === name && file.size === bytes),
  );
  if (selected.length !== shards.length || shards.some((file) => !file)) {
    throw new Error("진용 4B용 wllama GGUF 파일 7개를 모두 선택해 주세요. 파일 이름과 크기를 확인해 주세요.");
  }
  return shards as File[];
}
