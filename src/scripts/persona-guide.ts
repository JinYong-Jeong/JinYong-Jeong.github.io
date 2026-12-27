import {
  personaRecords,
  personaStarters,
  personaTopicAliases,
  type PersonaSource,
} from "../config/persona";
import {
  answerFromRecords,
  withProjectArchive,
  personaClosedUrl,
  personaEntryRequested,
  type PersonaAnswer,
  type PersonaContext,
} from "../lib/persona";
import {
  answerFromPage,
  readCurrentPage,
} from "../lib/persona-page";
import {
  PersonaBrowserEngine,
  type PersonaEngineSnapshot,
} from "./persona-engine";

import { instantChatReply, type ChatMessage } from "../lib/persona-chat";
import { generatePersonaReply } from "../lib/persona-reply";

import { models } from "../config/models";
import { siteChatMessages, siteNavigationAnswer, siteReplyText, validSiteReply } from "../lib/site-chat";

const maxAnswerCharacters = 1800;
type AskDetail = {
  question?: string;
  topic?: string;
};

const panel = document.querySelector<HTMLElement>("#persona-guide");
if (panel) initPersona(panel);

function initPersona(panel: HTMLElement) {
  const standalone = panel.dataset.chatMode === "general";
  const records = standalone ? [] : withProjectArchive(personaRecords, JSON.parse(panel.dataset.projectArchive ?? "[]"));
  const launcher = document.querySelector<HTMLButtonElement>(
    "[data-persona-expand]",
  );
  const collapseButton = panel.querySelector<HTMLButtonElement>("[data-persona-collapse]");
  const form = panel.querySelector<HTMLFormElement>("[data-persona-form]")!;
  const input = panel.querySelector<HTMLTextAreaElement>(
    "[data-persona-input]",
  )!;
  const scrollArea = panel.querySelector<HTMLElement>("[data-persona-scroll]")!;
  const thread = {
    transcript: panel.querySelector<HTMLOListElement>("[data-persona-transcript]")!,
    welcome: panel.querySelector<HTMLElement>("[data-persona-welcome]")!,
    followups: panel.querySelector<HTMLElement>("[data-persona-followups]")!,
  };
  const sendButton = panel.querySelector<HTMLButtonElement>(
    "[data-persona-send]",
  )!;
  const stopButton = panel.querySelector<HTMLButtonElement>(
    "[data-persona-stop]",
  )!;
  const status = panel.querySelector<HTMLElement>("[data-persona-status]")!;
  const mode = panel.querySelector<HTMLElement>("[data-persona-mode]")!;
  const modeLabel = panel.querySelector<HTMLElement>(
    "[data-persona-mode-label]",
  )!;
  const enginePanel = panel.querySelector<HTMLElement>("[data-persona-engine-panel]")!;
  const loadProgress = panel.querySelector<HTMLProgressElement>("[data-persona-load-progress]")!;
  const loadDetail = panel.querySelector<HTMLElement>("[data-persona-load-detail]")!;
  const engineStatus = panel.querySelector<HTMLElement>("[data-persona-engine-status]")!;
  const loadButton = panel.querySelector<HTMLButtonElement>("[data-persona-load]")!;
  const cancelLoadButton = panel.querySelector<HTMLButtonElement>("[data-persona-cancel-load]");
  const unloadButton = panel.querySelector<HTMLButtonElement>("[data-persona-unload]")!;
  const fileInput = panel.querySelector<HTMLInputElement>("[data-persona-files]");
  let context: PersonaContext = { recordIds: [] };
  let history: ChatMessage[] = [];
  let lastPageAnswer: PersonaAnswer | null = null;
  let conversationPage = location.pathname + location.search;
  let activeRequest: AbortController | null = null;
  let revision = 0;
  let busy = false;
  const modelKey = standalone ? "persona" : "site";
  const model = models[modelKey];
  const browserEngine = new PersonaBrowserEngine(renderEngine, modelKey);

  function updateControls() {
    const needsFiles = browserEngine.needsFiles;
    input.disabled = needsFiles;
    sendButton.disabled = busy || needsFiles;
    for (const button of panel.querySelectorAll<HTMLButtonElement>("[data-persona-question]"))
      button.disabled = busy || needsFiles;
  }

  function renderEngine(snapshot: PersonaEngineSnapshot) {
    const loading = snapshot.state === "checking" || snapshot.state === "loading";
    const ready = snapshot.state === "ready";
    const failed = snapshot.state === "error" || snapshot.state === "unsupported";
    const progress = snapshot.progress !== undefined && Number.isFinite(snapshot.progress)
      ? Math.max(0, Math.min(1, snapshot.progress))
      : undefined;
    const needsFiles = browserEngine.needsFiles;
    enginePanel.dataset.engineState = snapshot.state;
    unloadButton.hidden = !ready;
    loadButton.hidden = loading || ready;
    const manual = panel.querySelector<HTMLButtonElement>("[data-manual-gguf]");
    if (manual) manual.hidden = loading || ready || needsFiles;
    if (cancelLoadButton) cancelLoadButton.hidden = !loading;
    loadButton.textContent = needsFiles
      ? "GGUF 파일 선택"
      : standalone
        ? failed ? "다시 시도" : browserEngine.local ? "미리 불러오기" : "미리 받기"
        : (failed ? "다시 시도" : "AI 켜기") + " · " + model.size;
    mode.dataset.state = snapshot.state;
    modeLabel.textContent = loading
      ? (snapshot.phase === "initializing" ? "모델 불러오는 중" : "모델 준비 중") +
        (progress === undefined ? "" : " · " + Math.floor(progress * 100) + "%")
      : ready ? model.label + " · 사용 중"
        : needsFiles ? model.label + " · " + model.size
          : standalone
            ? browserEngine.local ? "이 기기의 모델 · " + model.size : "첫 AI 답변 전 " + model.size + " 다운로드"
            : model.label;
    loadProgress.hidden = !loading;
    if (progress === undefined) loadProgress.removeAttribute("value");
    else loadProgress.value = progress;
    const detail = failed ? snapshot.detail
      : needsFiles && !loading ? "4B 모델 파일 7개를 모두 선택해 주세요. 이 기기에서만 읽어요." : "";
    loadDetail.hidden = !detail;
    if (loadDetail.textContent !== detail) loadDetail.textContent = detail;
    const announcement = ready ? model.label + " 준비 완료" : loading ? "모델을 준비하고 있어요." : detail;
    if (engineStatus.textContent !== announcement) engineStatus.textContent = announcement;
    updateControls();
  }

  async function prepareModel() {
    if (busy || browserEngine.ready) return;
    if (browserEngine.needsFiles) {
      fileInput?.click();
      return;
    }
    status.textContent = "";
    if (!standalone) {
      // Visitors can continue asking the instant guide while its optional model downloads.
      await browserEngine.load();
      return;
    }
    const currentRevision = ++revision;
    setBusy(true);
    try {
      await browserEngine.load();
    } finally {
      if (currentRevision === revision) {
        setBusy(false);
        if (browserEngine.ready) input.focus({ preventScroll: true });
      }
    }
  }

  if (standalone) {
    renderEngine({ state: "checking", detail: "" });
    const showAvailability = () => {
      if (!busy && !browserEngine.ready) renderEngine({ state: "idle", detail: "" });
    };
    void browserEngine.checkLocalAvailability().then(showAvailability, showAvailability);
  } else renderEngine({ state: "idle", detail: "" });
  loadButton.addEventListener("click", prepareModel);
  cancelLoadButton?.addEventListener("click", () => {
    browserEngine.dispose();
    status.textContent = "모델 준비를 중지했어요.";
  });
  const manualFiles = panel.querySelector<HTMLButtonElement>("[data-manual-gguf]");
  manualFiles?.addEventListener("click", () => {
    if (!busy && !browserEngine.ready) fileInput?.click();
  });
  fileInput?.addEventListener("change", () => {
    if (!fileInput.files?.length || busy) return;
    try {
      browserEngine.setLocalFiles(fileInput.files);
      void prepareModel();
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "모델 파일을 다시 선택해 주세요.";
    } finally {
      fileInput.value = "";
    }
  });
  unloadButton.addEventListener("click", () => {
    cancelGeneration(false);
    browserEngine.dispose();
    status.textContent = "모델이 사용하던 메모리를 해제했어요.";
  });

  function resizeInput() {
    if (!input.getClientRects().length) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 115)}px`;
  }

  function setBusy(value: boolean) {
    busy = value;
    updateControls();
    sendButton.hidden = value;
    stopButton.hidden = !value;
    input.readOnly = value;
    form.setAttribute("aria-busy", String(value));
    thread.transcript.setAttribute("aria-busy", String(value));
    thread.followups.hidden = value || !thread.followups.childElementCount;
  }

  function showMessage(message: HTMLElement) {
    requestAnimationFrame(() => {
      if (!message.isConnected) return;
      scrollArea.scrollTo({
        top:
          scrollArea.scrollTop +
          message.getBoundingClientRect().top -
          scrollArea.getBoundingClientRect().top,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }

  function addMessage(role: "user" | "assistant", text: string) {
    const item = document.createElement("li");
    item.className = `persona-message persona-message--${role}`;
    const heading = document.createElement("p");
    heading.className = "persona-message-label";
    heading.textContent =
      role === "user" ? "나" : standalone ? "진용 AI" : "사이트 안내";
    const label = document.createElement("small");
    if (role === "assistant") heading.append(label);
    const body = document.createElement("div");
    body.className = "persona-message-body";
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    body.append(paragraph);
    item.append(heading, body);
    thread.transcript.append(item);
    return { item, label, body, paragraph };
  }

  function addSources(item: HTMLElement, sources: PersonaSource[]) {
    if (!sources.length) return;
    const group = document.createElement("nav");
    group.className = "persona-sources";
    group.setAttribute("aria-label", "답변 출처");
    for (const source of sources) {
      const link = document.createElement("a");
      link.className = "persona-source";
      link.href = source.href;
      link.dataset.personaSource = "true";
      if (source.href === "/chat/") link.dataset.astroReload = "";
      const text = document.createElement("span");
      const label = document.createElement("span");
      label.textContent = source.label;
      const detail = document.createElement("small");
      detail.textContent = source.detail;
      text.append(label, detail);
      link.append(text);
      if (source.href.startsWith("https://")) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      group.append(link);
    }
    item.append(group);
  }

  function showFollowups(answer: PersonaAnswer) {
    thread.followups.replaceChildren();
    for (const text of answer.suggestions.slice(0, 2)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.personaQuestion = text;
      button.textContent = text;
      thread.followups.append(button);
    }
    thread.followups.hidden = !thread.followups.childElementCount;
  }

  function cvAnswer(question: string, preferredRecordId?: string) {
    const core = answerFromRecords(question, records, context, preferredRecordId);
    const explicitPage = /(?:이|현재)\s*(?:글|페이지|본문)/.test(question);
    const aboutWork = core.records.some((record) => record.publication || record.project);
    if (preferredRecordId || ["private", "interview", "greeting"].includes(core.kind) ||
        (aboutWork && !explicitPage)) return core;
    const navigation = !explicitPage && siteNavigationAnswer(question);
    if (navigation) return navigation;
    return answerFromPage(question, readCurrentPage(document, location.href), {
      previous: lastPageAnswer, core,
    }) ?? core;
  }

  function showSiteReply(reply: ReturnType<typeof addMessage>, answer: PersonaAnswer, generated?: string) {
    reply.label.textContent = generated ? model.label : answer.kind === "page" ? "현재 페이지" : answer.sources.length ? "공개 기록" : "";
    reply.body.replaceChildren(...(generated ? [generated] : answer.paragraphs).map((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    }));
    addSources(reply.item, answer.sources);
    context = {recordIds: answer.recordIds};
    lastPageAnswer = answer.kind === "page" ? answer : null;
    showFollowups(answer);
  }

  async function submitQuestion(value: string, preferredRecordId?: string) {
    const question = value.trim().slice(0, 600);
    if (!question || busy || browserEngine.needsFiles) return;
    const currentRevision = ++revision;
    thread.welcome.hidden = true;
    input.value = "";
    status.textContent = "";
    resizeInput();
    addMessage("user", question);
    const reply = addMessage("assistant", "");
    showMessage(reply.item);

    const answer = standalone ? null : cvAnswer(question, preferredRecordId);
    const sitePrompt = answer && browserEngine.ready ? siteChatMessages(question, answer) : null;
    if (answer && !sitePrompt) {
      showSiteReply(reply, answer);
      return;
    }
    const quick = standalone ? instantChatReply(question, history) : null;
    if (quick) {
      reply.paragraph.textContent = quick;
      return;
    }

    const visibleText = (text: string) => answer ? siteReplyText(text, question, answer).slice(0, maxAnswerCharacters) : text;
    const controller = new AbortController();
    activeRequest = controller;
    const signal = controller.signal;
    let streamed = false;
    let timeout: number | undefined;
    const startAttempt = () => {
      clearTimeout(timeout);
      timeout = window.setTimeout(() => controller.abort("timeout"), 120000);
    };
    const cancel = () => {
      if (signal.reason !== "cancelled") return;
      if (answer) showSiteReply(reply, answer);
      else if (streamed) reply.label.textContent = "중지됨";
      else reply.item.remove();
    };
    signal.addEventListener("abort", cancel, { once: true });
    setBusy(true);
    reply.item.classList.add("persona-message--pending");
    try {
      if (!browserEngine.ready) {
        reply.paragraph.textContent = "모델을 준비하고 있어요.";
        await browserEngine.load();
      }
      if (signal.aborted || currentRevision !== revision) return;
      if (!browserEngine.ready) throw new Error("MODEL_NOT_READY");
      startAttempt();
      reply.label.textContent = model.label;
      reply.paragraph.textContent = answer ? "자료를 읽고 있어요." : "답변을 쓰고 있어요.";
      const stream = (partial: string) => {
        if (signal.aborted || currentRevision !== revision || !partial) return;
        const atBottom = scrollArea.scrollHeight - scrollArea.clientHeight - scrollArea.scrollTop <= 24;
        streamed = true;
        reply.item.classList.remove("persona-message--pending");
        reply.paragraph.textContent = visibleText(partial);
        if (atBottom) scrollArea.scrollTo({ top: scrollArea.scrollHeight, behavior: "instant" });
      };
      if (answer && sitePrompt) {
        const { text } = await browserEngine.generate(sitePrompt, signal, stream);
        if (signal.aborted || !text) throw new Error("INCOMPLETE");
        if (currentRevision !== revision) return;
        const visible = visibleText(text);
        showSiteReply(reply, answer, validSiteReply(visible, question, answer) ? visible : undefined);
      } else {
        const result = await generatePersonaReply(browserEngine, question, history, signal, stream, () => {
          startAttempt();
          streamed = false;
          reply.item.classList.add("persona-message--pending");
          reply.paragraph.textContent = "답변을 다시 쓰고 있어요.";
        });
        if (currentRevision !== revision || signal.aborted) return;
        reply.paragraph.textContent = result.text;
        history = result.history;
      }
    } catch {
      if (signal.reason === "cancelled" || currentRevision !== revision) return;
      if (answer) {
        showSiteReply(reply, answer);
        status.textContent = "AI가 답하지 못해 공개 기록을 보여 드려요.";
      } else {
        reply.label.textContent = "안내";
        reply.paragraph.textContent = browserEngine.ready
          ? "답변을 마치지 못했어요. 다시 보내 주세요."
          : "모델을 불러오지 못했어요. 아래 안내를 확인해 주세요.";
        if (!input.value) input.value = question;
        resizeInput();
      }
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      reply.item.classList.remove("persona-message--pending");
      if (currentRevision === revision) {
        activeRequest = null;
        setBusy(false);
      }
    }
  }

  function cancelGeneration(focusInput = true) {
    if (!busy) return;
    revision++;
    activeRequest?.abort("cancelled");
    if (!browserEngine.ready) browserEngine.dispose();
    activeRequest = null;
    setBusy(false);
    status.textContent = "중지했어요.";
    if (focusInput) input.focus({ preventScroll: true });
  }

  function askPersona(detail: AskDetail) {
    setView("expanded");
    const topic = detail.topic
      ? (personaTopicAliases[detail.topic] ?? detail.topic)
      : undefined;
    const record = records.find(
      (item) => item.id === topic || item.title === topic,
    );
    scrollArea.focus({ preventScroll: true });
    if (detail.question) void submitQuestion(detail.question, record?.id);
    else if (detail.topic) {
      void submitQuestion(
        `${record?.title ?? detail.topic}에 대해 알려 줘`,
        record?.id,
      );
    } else input.focus({ preventScroll: true });
  }

  function resetConversation() {
    cancelGeneration();
    if (!standalone) {
      context = { recordIds: [] };
      lastPageAnswer = null;
    } else history = [];
    thread.transcript.replaceChildren();
    thread.followups.replaceChildren();
    thread.followups.hidden = true;
    thread.welcome.hidden = false;
    input.value = "";
    status.textContent = "새 대화를 시작했어요.";
    scrollArea.scrollTop = 0;
    resizeInput();
    input.focus({ preventScroll: true });
  }

  function setView(view: "expanded" | "collapsed") {
    panel.dataset.view = view;
    const expanded = view === "expanded";
    launcher?.setAttribute("aria-expanded", String(expanded));
    collapseButton?.setAttribute("aria-expanded", String(expanded));
    if (expanded) resizeInput();
  }

  function collapse() {
    setView("collapsed");
    if (personaEntryRequested(location.href)) {
      window.history.replaceState(window.history.state, "", personaClosedUrl(location.href));
    }
    launcher?.focus({ preventScroll: true });
  }

  launcher?.addEventListener("click", () => {
    setView("expanded");
    panel.querySelector<HTMLElement>("#persona-title")?.focus({ preventScroll: true });
  });
  collapseButton?.addEventListener("click", collapse);
  panel.addEventListener("keydown", (event) => {
    if (!standalone && event.key === "Escape" && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      collapse();
    }
  });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("[data-persona-focus]"))
      return;
    event.preventDefault();
    setView("expanded");
    input.focus({ preventScroll: true });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void submitQuestion(input.value);
  });
  input.addEventListener("input", resizeInput);
  window.addEventListener("resize", resizeInput);
  // Some mobile keyboards shrink only the visual viewport and cover fixed controls.
  const viewport = window.visualViewport;
  if (viewport) {
    const fitKeyboard = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      if (covered > 1 && Math.abs(viewport.scale - 1) < 0.01) {
        panel.style.setProperty("--persona-keyboard-inset", `${covered}px`);
        panel.style.setProperty("--persona-visible-height", `${viewport.height}px`);
      } else {
        panel.style.removeProperty("--persona-keyboard-inset");
        panel.style.removeProperty("--persona-visible-height");
      }
    };
    viewport.addEventListener("resize", fitKeyboard);
    viewport.addEventListener("scroll", fitKeyboard);
    fitKeyboard();
  }
  function showCurrentPage() {
    const path = location.pathname.replace(/\/+$/, "");
    const article =
      document
        .querySelector('meta[property="og:type"]')
        ?.getAttribute("content") === "article";
    const title = path
      ? document
          .querySelector("main h1")
          ?.textContent?.replace(/\s+/g, " ")
          .trim() || document.title
      : "정진용의 CV";
    const caption = panel.querySelector<HTMLElement>(
      "[data-persona-current-page]",
    );
    if (caption) {
      caption.textContent = `현재 ${article ? "글" : "페이지"} · ${title}`;
      caption.title = title;
    }
    const starter = panel.querySelector<HTMLButtonElement>(
      "[data-page-starter]",
    );
    const label = starter?.querySelector("span");
    if (starter && label) {
      const question = article
        ? "이 글 요약해 줘"
        : path === "/projects"
          ? "여기에 어떤 프로젝트가 있어?"
          : path
            ? "이 페이지에는 어떤 내용이 있어?"
            : personaStarters[0];
      starter.dataset.personaQuestion = question;
      label.textContent = question;
    }
  }
  document.addEventListener("astro:page-load", () => {
    showCurrentPage();
    const nextPage = location.pathname + location.search;
    if (nextPage !== conversationPage) {
      if (!standalone) cancelGeneration(false);
      if (context.recordIds.some((id) => id.startsWith("page:"))) {
        context = { recordIds: [] };
      }
      lastPageAnswer = null;
      conversationPage = nextPage;
    }
    focusFromUrl();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void submitQuestion(input.value);
    }
  });
  stopButton.addEventListener("click", () => cancelGeneration());
  window.addEventListener("pagehide", () => {
    cancelGeneration(false);
  });
  panel
    .querySelector("[data-persona-reset]")
    ?.addEventListener("click", resetConversation);
  panel.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const question = event.target.closest<HTMLElement>(
      "[data-persona-question]",
    )?.dataset.personaQuestion;
    if (question) void submitQuestion(question);
    const source = event.target.closest<HTMLAnchorElement>(
      "[data-persona-source]",
    );
    if (
      !source ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const url = new URL(source.href);
    if (url.origin !== location.origin) return;
    if (!standalone) collapse();
    if (url.pathname !== location.pathname || !url.hash) return;
    const target = document.getElementById(
      decodeURIComponent(url.hash.slice(1)),
    );
    if (!target) return;
    event.preventDefault();
    historyReplaceHash(url.hash);
    target
      .querySelectorAll<HTMLDetailsElement>("details")
      .forEach((details) => {
        details.open = true;
      });
    target.hidden = false;
    target.classList.add("persona-record-highlight");
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
    const previousTabIndex = target.getAttribute("tabindex");
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    window.setTimeout(() => {
      target.classList.remove("persona-record-highlight");
      if (previousTabIndex === null) target.removeAttribute("tabindex");
      else target.setAttribute("tabindex", previousTabIndex);
    }, 2400);
  });

  function historyReplaceHash(hash: string) {
    const oldURL = location.href;
    const url = new URL(location.href);
    url.hash = hash;
    url.searchParams.delete("ask");
    window.history.replaceState(window.history.state, "", url);
    // CV file panels react to hash changes. replaceState alone does not dispatch one.
    window.dispatchEvent(
      new HashChangeEvent("hashchange", { oldURL, newURL: url.href }),
    );
  }

  if (!standalone) window.addEventListener("cv:ask", (event) =>
    askPersona((event as CustomEvent<AskDetail>).detail ?? {}),
  );
  function focusFromUrl() {
    if (standalone || !personaEntryRequested(location.href)) return;
    setView("expanded");
    input.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", focusFromUrl);
  showCurrentPage();
  resizeInput();
  focusFromUrl();
}
