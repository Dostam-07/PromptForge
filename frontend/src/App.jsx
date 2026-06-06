import { useState, useCallback, useEffect, useRef } from "react";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import ChatArea from "./components/ChatArea";
import InputBar from "./components/InputBar";
import PromptLibrary from "./components/PromptLibrary";
import VariantPicker from "./components/VariantPicker";
import Toast from "./components/Toast";
import { useModels } from "./hooks/useModels";
import useNotification from "./hooks/useNotification";
import {
  brainstorm,
  brainstormStream,
  enhancePrompt,
  generatePromptVariants,
  needsClarification,
  generateClarifyingQuestions,
  enhanceWithAnswers,
  generatePrdStream,
  pickModelForMode,
  ollamaChat,
} from "./lib/ollama";
import { searchWeb } from "./lib/search";
import { MODES } from "./constants/modes";
import { parseProviderIntent, platformToMode } from "./lib/providerIntent";
import { getPlatform } from "./constants/platforms";

const LAST_MODEL_KEY = "promptforge-last-model";

export default function App() {
  const { models, model, setModel, mode, setMode, clearMode, ollamaOk } = useModels();
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [targetPlatform, setTargetPlatform] = useState(null);
  const [brainstormMode, setBrainstormModeState] = useState(false);
  const [prevMode, setPrevMode] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [variantState, setVariantState] = useState(null);
  const [contextLoaded, setContextLoaded] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const contextTimer = useRef(null);
  const toastTimer = useRef(null);
  const { notify, requestPermission } = useNotification();

  // Request notification permission on first user click (required by browsers)
  useEffect(() => {
    const handler = () => {
      requestPermission();
      document.removeEventListener("click", handler);
    };
    document.addEventListener("click", handler, { once: true });
    return () => document.removeEventListener("click", handler);
  }, [requestPermission]);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => { setToast(null); toastTimer.current = null; }, 4000);
  }, []);

  // Restore last model from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_MODEL_KEY);
      if (saved && models.length) {
        if (models.includes(saved)) setModel(saved);
      }
    } catch { /* ignore */ }
  }, [models, setModel]);

  // Persist model to localStorage
  useEffect(() => {
    if (model) {
      try { localStorage.setItem(LAST_MODEL_KEY, model); } catch { /* ignore */ }
    }
  }, [model]);

  // Initialize sessions: fetch list, load latest, or create new
  useEffect(() => {
    if (contextLoaded) return;
    (async () => {
      try {
        const listRes = await fetch("/api/context/sessions");
        const listData = await listRes.json();
        const sessionList = listData.sessions || [];
        setSessions(sessionList);

        if (sessionList.length > 0) {
          // Load latest session
          const loadRes = await fetch(`/api/context/load?id=${sessionList[0].id}`);
          const loadData = await loadRes.json();
          if (loadData.exists && loadData.session) {
            const s = loadData.session;
            setCurrentSessionId(s.id);
            setMessages(s.messages || []);
            if (s.mode) setMode(s.mode);
            if (s.platform) setTargetPlatform(s.platform);
            if (s.brainstormMode) setBrainstormModeState(true);
          }
        } else {
          // Create first session
          const newRes = await fetch("/api/context/new", { method: "POST" });
          const newData = await newRes.json();
          setCurrentSessionId(newData.id);
          setSessions([{ id: newData.id, messageCount: 0, preview: "" }]);
        }
      } catch {
        // Backend unavailable — start fresh
      }
      setContextLoaded(true);
    })();
  }, [contextLoaded, setMode]);

  // Refresh sessions list when current session changes
  useEffect(() => {
    if (!contextLoaded || !currentSessionId) return;
    fetch("/api/context/sessions")
      .then((r) => r.json())
      .then((data) => { if (data.sessions) setSessions(data.sessions); })
      .catch(() => {});
  }, [contextLoaded, currentSessionId, messages.length]);

  // Auto-save context to backend after messages change (debounced)
  useEffect(() => {
    if (!contextLoaded) return;
    if (contextTimer.current) clearTimeout(contextTimer.current);
    contextTimer.current = setTimeout(() => {
      const payload = {
        mode: brainstormMode ? null : mode,
        platform: targetPlatform,
        model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
          enhanced: m.enhanced || null,
          isBrainstorm: m.isBrainstorm || false,
        })),
        brainstormMode,
      };
      if (!currentSessionId) return;
      fetch(`/api/context/save?session_id=${currentSessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }, 1000);
    return () => {
      if (contextTimer.current) clearTimeout(contextTimer.current);
    };
  }, [messages, mode, targetPlatform, model, brainstormMode, contextLoaded, currentSessionId]);

  const activateBrainstorm = useCallback(() => {
    if (mode) setPrevMode(mode);
    setBrainstormModeState(true);
    clearMode();
    setTargetPlatform(null);
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content:
          "🧠 **Brainstorm mode** — Let's explore your idea together. Tell me what you're thinking about and I'll help you refine it. When you're ready, use /image, /code, or another mode to generate a production prompt from our discussion.",
        isBrainstorm: true,
      },
    ]);
  }, [mode, clearMode]);

  const clearAllModes = useCallback(() => {
    clearMode();
    setBrainstormModeState(false);
    setPrevMode(null);
  }, [clearMode]);

  const newSession = useCallback(async () => {
    setMessages([]);
    setFiles([]);
    clearAllModes();
    setTargetPlatform(null);
    setShowLibrary(false);
    try {
      const res = await fetch("/api/context/new", { method: "POST" });
      const data = await res.json();
      setCurrentSessionId(data.id);
      setSessions((prev) => [{ id: data.id, messageCount: 0, preview: "" }, ...prev]);
    } catch { /* silent */ }
  }, [clearAllModes]);

  const switchSession = useCallback(async (sessionId) => {
    if (sessionId === currentSessionId) return;
    try {
      const res = await fetch(`/api/context/load?id=${sessionId}`);
      const data = await res.json();
      if (data.exists && data.session) {
        const s = data.session;
        setCurrentSessionId(s.id);
        setMessages(s.messages || []);
        if (s.mode) setMode(s.mode);
        else clearMode();
        if (s.platform) setTargetPlatform(s.platform);
        else setTargetPlatform(null);
        setBrainstormModeState(s.brainstormMode || false);
        setPrevMode(null);
        setFiles([]);
        setShowLibrary(false);
      }
    } catch { /* silent */ }
  }, [currentSessionId, setMode, clearMode]);

  const deleteSession = useCallback(async (sessionId) => {
    try {
      await fetch(`/api/context/delete?session_id=${sessionId}`, { method: "DELETE" });
    } catch { /* silent */ }
    let switchToId = null;
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (sessionId === currentSessionId) {
        switchToId = remaining.length > 0 ? remaining[0].id : null;
      }
      return remaining;
    });
    if (switchToId) {
      switchSession(switchToId);
    } else if (sessionId === currentSessionId) {
      newSession();
    }
  }, [currentSessionId, switchSession, newSession]);

  const getChatHistory = useCallback(
    () =>
      messages
        .filter((m) => m.role === "user" || (m.role === "assistant" && m.isBrainstorm))
        .map((m) => ({ role: m.role, content: m.content })),
    [messages]
  );

  const sendChat = useCallback(
    async (userText, activeMode = mode, platform = targetPlatform, isBrainstorm = brainstormMode) => {
      const history = getChatHistory();
      history.push({ role: "user", content: userText });

      setMessages((prev) => [
        ...prev,
        { role: "user", content: userText },
        { role: "thinking" },
      ]);
      setLoading(true);

      try {
        const content = await brainstormStream(
          model, history,
          (partial) => {
            setMessages((prev) => {
              const streamIdx = prev.findLastIndex((m) => m.stream);
              if (streamIdx >= 0) {
                const next = [...prev];
                next[streamIdx] = { ...next[streamIdx], content: partial };
                return next;
              }
              const thinkIdx = prev.findLastIndex((m) => m.role === "thinking");
              if (thinkIdx >= 0) {
                const next = [...prev];
                next[thinkIdx] = { role: "assistant", content: partial, isBrainstorm: true, stream: true };
                return next;
              }
              return prev;
            });
          },
          activeMode, platform, isBrainstorm
        );
        setMessages((prev) => [
          ...prev.filter((m) => !m.stream),
          { role: "assistant", content, isBrainstorm: true },
        ]);
        showToast("Brainstorm response is ready"); notify("PromptForge", "Brainstorm response is ready");
      } catch (err) {
        setMessages((prev) => [
          ...prev.filter((m) => m.role !== "thinking"),
          {
            role: "assistant",
            content: `Error: ${err.message}`,
            isBrainstorm: true,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [model, mode, targetPlatform, brainstormMode, getChatHistory, notify, showToast]
  );

  const performEnhance = useCallback(
    async (effectiveMode, platform, rawPrompt, conversation, extraInstructions = "") => {
      setMessages((prev) => [...prev, { role: "thinking" }]);
      setLoading(true);

      try {
        let fileContext = "";
        for (const file of files) {
          if (file.extractedText) {
            fileContext += `\n\nFile "${file.name}":\n${file.extractedText.slice(0, 2000)}`;
          } else if (file.type?.startsWith("text/") || file.name?.endsWith(".md")) {
            const txt = await file.text();
            fileContext += `\n\nFile "${file.name}":\n${txt.slice(0, 2000)}`;
          }
        }

        setMessages((prev) => [
          ...prev.filter((m) => m.role !== "thinking"),
          { role: "assistant", content: "", streamingEnhanced: true },
        ]);

        const enhanced = await enhancePrompt({
          model,
          mode: effectiveMode,
          rawPrompt,
          conversation,
          fileContext,
          targetPlatform: platform,
          extraInstructions,
          onToken: (raw) => {
            setMessages((prev) => {
              const idx = prev.findLastIndex((m) => m.streamingEnhanced);
              if (idx < 0) return prev;
              const next = [...prev];
              next[idx] = { ...next[idx], content: raw };
              return next;
            });
          },
        });

        const label = MODES.find((m) => m.id === effectiveMode)?.label?.toLowerCase() || effectiveMode;
        const platName = platform ? getPlatform(platform)?.name : null;

        let intro;
        if (conversation?.length > 1) {
          intro = `Here's your ${label} prompt, built from our conversation:`;
        } else if (platName) {
          intro = `Here's your ${label} prompt tailored for ${platName}:`;
        } else {
          intro = `Here's your enhanced ${label} prompt:`;
        }

        setMessages((prev) => [
          ...prev.filter((m) => !m.streamingEnhanced),
          { role: "assistant", content: intro, enhanced },
        ]);
        showToast(`Your ${label} prompt is ready`); notify("PromptForge", `Your ${label} prompt is ready`);

        // Exit brainstorm mode after successful enhancement
        if (brainstormMode) {
          setBrainstormModeState(false);
          if (prevMode) setMode(prevMode);
          setPrevMode(null);
        }
      } catch (err) {
        setMessages((prev) => [
          ...prev.filter((m) => m.role !== "thinking" && !m.streamingEnhanced),
          { role: "assistant", content: `Error: ${err.message}`, isBrainstorm: true },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [model, files, brainstormMode, prevMode, notify, showToast, setMode]
  );

  const generateAndShowVariants = useCallback(
    async (effectiveMode, platform, rawPrompt, conversation) => {
      setMessages((prev) => [...prev, { role: "thinking" }]);
      setVariantState({ loading: true, results: null, mode: effectiveMode, platform });
      setLoading(true);

      try {
        let fileContext = "";
        for (const file of files) {
          if (file.extractedText) {
            fileContext += `\n\nFile "${file.name}":\n${file.extractedText.slice(0, 2000)}`;
          } else if (file.type?.startsWith("text/") || file.name?.endsWith(".md")) {
            const txt = await file.text();
            fileContext += `\n\nFile "${file.name}":\n${txt.slice(0, 2000)}`;
          }
        }

        const results = await generatePromptVariants({
          model,
          mode: effectiveMode,
          rawPrompt,
          conversation,
          fileContext,
          targetPlatform: platform,
        });

        setMessages((prev) => prev.filter((m) => m.role !== "thinking"));
        setVariantState({ loading: false, results, mode: effectiveMode, platform });
      } catch (err) {
        setMessages((prev) => [
          ...prev.filter((m) => m.role !== "thinking"),
          { role: "assistant", content: `Error: ${err.message}`, isBrainstorm: true },
        ]);
        setVariantState(null);
      } finally {
        setLoading(false);
      }
    },
    [model, files]
  );

  const handleVariantSelect = useCallback(
    (variant) => {
      if (!variantState) return;
      const { mode: effectiveMode, platform } = variantState;
      const label = MODES.find((m) => m.id === effectiveMode)?.label?.toLowerCase() || effectiveMode;
      const platName = platform ? getPlatform(platform)?.name : null;

      let intro;
      if (variantState.platform) {
        intro = `Here's your ${label} prompt tailored for ${platName}:`;
      } else {
        intro = `Here's your enhanced ${label} prompt:`;
      }

      setVariantState(null);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: intro, enhanced: variant.content },
      ]);
      showToast(`Your ${label} prompt is ready`);
      notify("PromptForge", `Your ${label} prompt is ready`);

      if (brainstormMode) {
        setBrainstormModeState(false);
        if (prevMode) setMode(prevMode);
        setPrevMode(null);
      }
    },
    [variantState, brainstormMode, prevMode, notify, showToast, setMode]
  );

  const runEnhance = useCallback(
    async (activeMode, platform = targetPlatform, rawPrompt) => {
      const effectiveMode = activeMode || (platform ? platformToMode(platform) : null);
      if (!effectiveMode) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "Pick a prompt mode (/image, /code) or name a provider (e.g. “prompt for Claude”).",
            isBrainstorm: true,
          },
        ]);
        return;
      }

      const conversation = rawPrompt ? null : getChatHistory();
      if (!rawPrompt && !conversation?.length) return;

      if (rawPrompt && needsClarification(rawPrompt) && !brainstormMode) {
        setMessages((prev) => [...prev, { role: "thinking" }]);
        setLoading(true);

        try {
          const questions = await generateClarifyingQuestions(model, effectiveMode, rawPrompt);
          setMessages((prev) => [
            ...prev.filter((m) => m.role !== "thinking"),
            {
              role: "assistant",
              content: "I need a bit more information to craft the perfect prompt. Could you answer these?",
              clarifyQuestions: questions,
              clarifyMeta: { mode: effectiveMode, platform, rawPrompt },
            },
          ]);
          showToast("I need some details to refine your prompt", "info"); notify("PromptForge", "I need some details to refine your prompt");
        } catch (err) {
          setMessages((prev) => [
            ...prev.filter((m) => m.role !== "thinking"),
            { role: "thinking" },
          ]);
          await performEnhance(effectiveMode, platform, rawPrompt, conversation);
        } finally {
          setLoading(false);
        }
        return;
      }

      await generateAndShowVariants(effectiveMode, platform, rawPrompt, conversation);
    },
    [
      model, getChatHistory, targetPlatform, brainstormMode,
      notify, performEnhance, generateAndShowVariants,
    ]
  );

  const handleClarifyAnswer = useCallback(
    async (qaPairs, meta) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "user",
          content: qaPairs.map((p) => `${p.question}\n→ ${p.answer}`).join("\n\n"),
        },
        { role: "thinking" },
      ]);
      setLoading(true);

      try {
        setMessages((prev) => [
          ...prev.filter((m) => m.role !== "thinking"),
          { role: "assistant", content: "", streamingEnhanced: true },
        ]);

        const enhanced = await enhanceWithAnswers({
          model,
          mode: meta.mode,
          originalPrompt: meta.rawPrompt,
          qaPairs,
          targetPlatform: meta.platform,
          onToken: (raw) => {
            setMessages((prev) => {
              const idx = prev.findLastIndex((m) => m.streamingEnhanced);
              if (idx < 0) return prev;
              const next = [...prev];
              next[idx] = { ...next[idx], content: raw };
              return next;
            });
          },
        });

        const label = MODES.find((m) => m.id === meta.mode)?.label?.toLowerCase() || meta.mode;
        const platName = meta.platform ? getPlatform(meta.platform)?.name : null;
        const intro = platName
          ? `Here's your ${label} prompt tailored for ${platName}:`
          : `Here's your enhanced ${label} prompt:`;

        setMessages((prev) => [
          ...prev.filter((m) => !m.streamingEnhanced),
          { role: "assistant", content: intro, enhanced },
        ]);
        showToast(`Your ${label} prompt is ready`); notify("PromptForge", `Your ${label} prompt is ready`);
      } catch (err) {
        setMessages((prev) => [
          ...prev.filter((m) => m.role !== "thinking" && !m.streamingEnhanced),
          { role: "assistant", content: `Error: ${err.message}`, isBrainstorm: true },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [model, notify, showToast]
  );

  const enhanceWith = useCallback(
    async (extraInstructions, platformOverride) => {
      const lastEnhanced = [...messages].reverse().find((m) => m.enhanced);
      const effectiveMode = mode || (lastEnhanced?.enhanced?.targetPlatform ? platformToMode(lastEnhanced.enhanced.targetPlatform) : null);
      const effectivePlatform = platformOverride || targetPlatform || lastEnhanced?.enhanced?.targetPlatform;
      if (!effectiveMode) return;
      const conversation = getChatHistory();
      await performEnhance(effectiveMode, effectivePlatform, null, conversation, extraInstructions);
    },
    [messages, mode, targetPlatform, getChatHistory, performEnhance]
  );

  const handlePlatformClick = useCallback(
    (platformId) => {
      setTargetPlatform(platformId);
      const lastEnhanced = [...messages].reverse().find((m) => m.enhanced);
      const effectiveMode = mode || (lastEnhanced?.enhanced?.targetPlatform ? platformToMode(lastEnhanced.enhanced.targetPlatform) : platformToMode(platformId));
      if (!effectiveMode) return;
      const conversation = getChatHistory();
      performEnhance(effectiveMode, platformId, null, conversation);
    },
    [messages, mode, setTargetPlatform, getChatHistory, performEnhance]
  );

  const promptIt = useCallback(() => {
    runEnhance(mode || (targetPlatform ? platformToMode(targetPlatform) : null), targetPlatform);
  }, [mode, targetPlatform, runEnhance]);

  const handleSubmit = useCallback(
    async (text, slashResult) => {
      if (slashResult?.command === "prompt") {
        promptIt();
        return;
      }
      if (slashResult?.command === "chat") {
        clearMode();
        setTargetPlatform(null);
        setBrainstormModeState(false);
        return;
      }
      if (slashResult?.command === "brainstorm") {
        activateBrainstorm();
        if (slashResult.text) sendChat(slashResult.text, null, null, true);
        return;
      }
      if (slashResult?.command === "search") {
        const query = slashResult.text || "";
        if (!query) {
          setMessages((prev) => [...prev, { role: "assistant", content: "What would you like me to search for?" }]);
          return;
        }
        setMessages((prev) => [...prev, { role: "user", content: query }, { role: "thinking" }]);
        setLoading(true);
        let sources = [];
        try {
          const results = await searchWeb(query);
          sources = results.map((r) => ({ title: r.title, url: r.url, snippet: r.snippet, thumbnail: r.thumbnail }));
        } catch { /* search failed, proceed without sources */ }
        const searchModel = model || pickModelForMode("research", models);
        if (!searchModel) {
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.role !== "thinking");
            return [...filtered, { role: "assistant", content: "No models available. Make sure Ollama is running.", sources }];
          });
          setLoading(false);
          return;
        }
        const context = sources.length > 0
          ? `Here are search results for "${query}". Use [1], [2] etc. to cite them:\n${sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}\n   ${s.snippet}`).join("\n")}`
          : "";
        const systemMsg = `You are a helpful AI assistant. When you use information from the search results, cite them with [1], [2] etc. Be thorough and conversational.`;
        const userMsg = context ? `${context}\n\nAnswer this question based on the search results above:\n${query}` : `Answer: ${query}`;
        try {
          const fullContent = await ollamaChat(searchModel, [
            { role: "system", content: systemMsg },
            { role: "user", content: userMsg },
          ], null, { num_predict: 2048, temperature: 0.6 });
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.role !== "thinking");
            return [...filtered, { role: "assistant", content: fullContent, sources }];
          });
        } catch (e) {
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.role !== "thinking");
            return [...filtered, { role: "assistant", content: `Search failed: ${e.message}`, sources: [] }];
          });
        }
        setLoading(false);
        return;
      }
      if (slashResult?.command === "prd") {
        const userText = slashResult.text || "";
        const conversation = getChatHistory();
        if (!userText && conversation.length === 0) return;

        if (!ollamaOk) {
          setMessages((prev) => [...prev, { role: "assistant", content: "Cannot generate PRD — Ollama is not running. Start it with `ollama serve`." }]);
          return;
        }
        const prdModel = model || pickModelForMode("project", models);
        if (!prdModel) {
          setMessages((prev) => [...prev, { role: "assistant", content: "Cannot generate PRD — no models available. Make sure Ollama has at least one model pulled." }]);
          return;
        }

        setLoading(true);
        const prdIdx = Date.now() + Math.random();
        setMessages((prev) => [
          ...prev,
          ...(userText ? [{ role: "user", content: userText }] : []),
          { role: "assistant", content: "Generating PRD...", isPrd: true, prdContent: "", _prdId: prdIdx },
        ]);
        let fullContent = "";
        try {
          fullContent = await generatePrdStream(userText, prdModel, (content) => {
            setMessages((prev) => {
              const updated = [...prev];
              const idx = updated.findLastIndex((m) => m._prdId === prdIdx);
              if (idx >= 0) updated[idx] = { ...updated[idx], prdContent: content };
              return updated;
            });
          }, conversation);
        } catch (e) {
          setMessages((prev) => {
            const updated = [...prev];
            const idx = updated.findLastIndex((m) => m._prdId === prdIdx);
            if (idx >= 0) updated[idx] = { ...updated[idx], content: `PRD generation failed: ${e.message}`, prdContent: "" };
            return updated;
          });
          setLoading(false);
          return;
        }
        if (!fullContent?.trim()) {
          setMessages((prev) => {
            const updated = [...prev];
            const idx = updated.findLastIndex((m) => m._prdId === prdIdx);
            if (idx >= 0) updated[idx] = { ...updated[idx], content: "PRD generation returned empty output. Try a different model or rephrase your request.", prdContent: "" };
            return updated;
          });
          setLoading(false);
          return;
        }
        setMessages((prev) => {
          const updated = [...prev];
          const idx = updated.findLastIndex((m) => m._prdId === prdIdx);
          if (idx >= 0) updated[idx] = { ...updated[idx], content: fullContent, prdContent: fullContent };
          return updated;
        });
        setLoading(false);
        return;
      }
      if (slashResult?.command === "platform") {
        setTargetPlatform(slashResult.platform);
        if (slashResult.mode) setMode(slashResult.mode);
        if (slashResult.text)
          sendChat(slashResult.text, slashResult.mode || mode, slashResult.platform, brainstormMode);
        return;
      }
      if (slashResult?.command === "mode") {
        setMode(slashResult.mode);
        if (brainstormMode) {
          setBrainstormModeState(false);
          setPrevMode(null);
        }

        if (messages.some((m) => m.role === "user")) {
          // Context handoff
          if (slashResult.text) {
            setMessages((prev) => [
              ...prev,
              { role: "user", content: slashResult.text },
            ]);
          }
          runEnhance(slashResult.mode, targetPlatform);
        } else if (slashResult.text) {
          sendChat(slashResult.text, slashResult.mode, targetPlatform, false);
        }
        return;
      }

      // Natural language intent parsing
      const intent = parseProviderIntent(text);

      if (intent.platform) {
        setTargetPlatform(intent.platform);
        const inferredMode = mode || platformToMode(intent.platform);
        if (!mode) setMode(inferredMode);
      }

      if (intent.wantsPrompt && intent.platform) {
        setMessages((prev) => [...prev, { role: "user", content: text }]);
        runEnhance(mode || platformToMode(intent.platform), intent.platform, text);
        return;
      }

      sendChat(
        text,
        mode || (intent.platform ? platformToMode(intent.platform) : null),
        intent.platform || targetPlatform,
        brainstormMode
      );
    },
    [
      promptIt, clearMode, activateBrainstorm, sendChat, setMode,
      brainstormMode, messages, targetPlatform, runEnhance, mode, models,
    ]
  );

  const hasUserMessages = messages.some((m) => m.role === "user");

  const saveToLibrary = useCallback(
    async (enhanced, activeMode) => {
      const lastUser = [...messages].reverse().find((m) => m.role === "user");
      try {
        await fetch("/api/library/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: enhanced.prompt?.slice(0, 80),
            mode: activeMode || "chat",
            model,
            raw_prompt: lastUser?.content || "",
            enhanced_prompt: enhanced.prompt,
            negative_prompt: enhanced.negative_prompt,
            added_elements: enhanced.added_elements || [],
            platforms: enhanced.platforms || [],
          }),
        });
      } catch { /* silent */ }
    },
    [messages, model]
  );

  const exportSessionMd = useCallback(() => {
    const date = new Date().toISOString().split("T")[0];
    const lines = [
      `# PromptForge Session`,
      ``,
      `**Date:** ${date}`,
      `**Mode:** ${mode || "chat"}`,
      targetPlatform ? `**Platform:** ${targetPlatform}` : null,
      `**Model:** ${model}`,
      brainstormMode ? `**Status:** Brainstorm mode` : null,
      ``,
      `---`,
      ``,
    ].filter(Boolean);

    for (const msg of messages) {
      if (msg.role === "user") {
        lines.push(`## User`, ``, msg.content, ``);
      } else if (msg.role === "assistant") {
        if (msg.isBrainstorm) {
          lines.push(`### Brainstorm`, ``, msg.content, ``);
        } else if (msg.enhanced) {
          const p = msg.enhanced.prompt || "";
          lines.push(`### Enhanced Prompt`, ``, p, ``);
          if (msg.enhanced.negative_prompt) {
            lines.push(`**Negative prompt:**`, ``, msg.enhanced.negative_prompt, ``);
          }
          if (msg.enhanced.added_elements?.length) {
            lines.push(`**Added elements:** ${msg.enhanced.added_elements.join(", ")}`, ``);
          }
          if (msg.enhanced.platforms?.length) {
            lines.push(`**Platforms:** ${msg.enhanced.platforms.join(", ")}`, ``);
          }
        } else if (msg.content) {
          lines.push(`### Assistant`, ``, msg.content, ``);
        }
      }
    }

    const md = lines.join("\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `promptforge-session-${date}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [messages, mode, targetPlatform, model, brainstormMode]);

  const handleSuggestion = useCallback(
    (text, suggestionMode) => {
      if (suggestionMode === "brainstorm") {
        activateBrainstorm();
        return;
      }
      if (suggestionMode && messages.some((m) => m.role === "user")) {
        setMode(suggestionMode);
        runEnhance(suggestionMode, targetPlatform);
        return;
      }
      setMode(suggestionMode);
      if (text) sendChat(text, suggestionMode, targetPlatform, false);
    },
    [activateBrainstorm, messages, setMode, runEnhance, targetPlatform, sendChat]
  );

  return (
    <div className="flex h-screen bg-neutral-950 text-neutral-100 overflow-hidden">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 sm:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — slide-in drawer on mobile */}
      <div
        className={`fixed sm:static inset-y-0 left-0 z-50 sm:z-auto transform transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0"
        }`}
      >
        <Sidebar
          mode={mode}
          setMode={(m) => {
            if (brainstormMode) setBrainstormModeState(false);
            setPrevMode(null);
            setMode(m);
          }}
          brainstormMode={brainstormMode}
          setBrainstormMode={activateBrainstorm}
          clearMode={clearAllModes}
          onNew={newSession}
          ollamaOk={ollamaOk}
          onMobileClose={() => setSidebarOpen(false)}
          sessions={sessions}
          currentSessionId={currentSessionId}
          onSwitchSession={switchSession}
          onDeleteSession={deleteSession}
        />
      </div>

      <div className="flex flex-col flex-1 min-w-0 min-h-0">
        <Topbar
          mode={mode}
          brainstormMode={brainstormMode}
          model={model}
          models={models}
          setModel={setModel}
          targetPlatform={targetPlatform}
          onClearPlatform={() => setTargetPlatform(null)}
          onLibrary={() => setShowLibrary((v) => !v)}
          showLibrary={showLibrary}
          ollamaOk={ollamaOk}
          onMenuToggle={() => setSidebarOpen((v) => !v)}
          onClearMessages={() => { if (messages.length > 0) setMessages([]); }}
          onExportMd={exportSessionMd}
        />
        {showLibrary ? (
          <PromptLibrary
            onSelect={(item) => {
              setMode(item.mode || "chat");
              if (item.platforms?.[0]) setTargetPlatform(item.platforms[0]);
              setMessages([
                {
                  role: "assistant",
                  content: `Loaded: ${item.name || "Untitled"}`,
                  enhanced: {
                    prompt: item.enhanced_prompt,
                    negative_prompt: item.negative_prompt,
                    added_elements: item.added_elements || [],
                    platforms: item.platforms || [],
                    targetPlatform: item.platforms?.[0],
                    notes: null,
                  },
                },
              ]);
              setShowLibrary(false);
            }}
          />
        ) : (
          <>
            <ChatArea
              messages={messages}
              mode={mode}
              brainstormMode={brainstormMode}
              loading={loading}
              variantState={variantState}
              onVariantSelect={handleVariantSelect}
              onSave={(enhanced) => saveToLibrary(enhanced, mode)}
              onSuggestion={handleSuggestion}
              onClarifyAnswer={handleClarifyAnswer}
              onEnhanceWith={enhanceWith}
              onPlatformClick={handlePlatformClick}
            />
            <InputBar
              mode={mode}
              setMode={setMode}
              clearMode={clearMode}
              brainstormMode={brainstormMode}
              setBrainstormMode={setBrainstormModeState}
              targetPlatform={targetPlatform}
              setTargetPlatform={setTargetPlatform}
              loading={loading}
              hasUserMessages={hasUserMessages}
              onSubmit={handleSubmit}
              onPromptIt={promptIt}
              files={files}
              setFiles={setFiles}
              onFileError={(msg) => setToast({ message: msg, type: "error" })}
            />
          </>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => { setToast(null); if (toastTimer.current) clearTimeout(toastTimer.current); }}
        />
      )}
    </div>
  );
}
