import { useEffect, useMemo, useRef, useState } from "react";
import { streamChat } from "../api";
import useReveal from "../hooks/useReveal";
import ArtifactPreview from "./ArtifactPreview";
import {
  CloseIcon,
  DownloadIcon,
  MicIcon,
  PaperclipIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  SidebarIcon,
  StopIcon,
  TrashIcon,
} from "./Icons";
import MessageBubble from "./MessageBubble";

const PERSONAS = [
  { id: "balanced", label: "Balanced", hint: "" },
  {
    id: "architect",
    label: "Code Architect",
    hint: "Respond as a senior software architect. Give clean, production-grade code and concise technical reasoning.",
  },
  {
    id: "concise",
    label: "Concise",
    hint: "Be ultra-concise and direct. Use bullet points and short answers without filler.",
  },
  {
    id: "creative",
    label: "Creative",
    hint: "Respond with imaginative, vivid, and original ideas while staying clear and structured.",
  },
  {
    id: "eli5",
    label: "ELI5",
    hint: "Explain concepts simply using everyday analogies anyone can understand.",
  },
];

const SLASH_COMMANDS = [
  { cmd: "/summarize", desc: "Summarize key takeaways", template: "Summarize the following clearly in bullet points:\n\n" },
  { cmd: "/explain", desc: "Explain step by step", template: "Explain how this works step by step:\n\n" },
  { cmd: "/code", desc: "Write clean code", template: "Write clean, well-structured code for:\n\n" },
  { cmd: "/ui", desc: "Generate live HTML/CSS artifact", template: "Create a complete single-file HTML/CSS snippet (in an ```html block) for:\n\n" },
  { cmd: "/svg", desc: "Generate live SVG illustration", template: "Create a crisp animated SVG (in an ```svg block) depicting:\n\n" },
];

const STARTERS = [
  {
    tag: "Live Artifact",
    title: "Build a responsive glassmorphic pricing card in HTML & CSS",
    prompt: "Create a modern single-file HTML and CSS glassmorphic pricing card in an ```html code block so I can preview it live.",
  },
  {
    tag: "SVG Canvas",
    title: "Design a minimalist animated aurora orb in SVG",
    prompt: "Create a sleek dark-mode animated aurora orb logo in an ```svg code block.",
  },
  {
    tag: "Architecture",
    title: "Compare WebSockets vs Server-Sent Events for AI streaming",
    prompt: "Compare WebSockets vs Server-Sent Events (SSE) for streaming LLM tokens in a markdown table, with pros and cons.",
  },
  {
    tag: "Debugging",
    title: "Explain Python asyncio common pitfalls with examples",
    prompt: "What are the top 3 Python asyncio mistakes developers make, and how do you fix each one?",
  },
];

function formatRelativeTime(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(ts).toLocaleDateString();
}

export default function ChatSection({
  threads,
  activeThread,
  activeId,
  onSelectThread,
  onNewThread,
  onUpdateThread,
  onDeleteThread,
  onExportThread,
  input,
  setInput,
  composerFocusKey,
}) {
  const sectionRef = useReveal();
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [threadFilter, setThreadFilter] = useState("");
  const [artifact, setArtifact] = useState(null);
  const [showJumpBtn, setShowJumpBtn] = useState(false);
  const [listening, setListening] = useState(false);
  const [slashIdx, setSlashIdx] = useState(0);
  const [telemetry, setTelemetry] = useState(null);

  const listRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const recognitionRef = useRef(null);
  const autoScrollRef = useRef(true);

  const messages = useMemo(() => activeThread?.messages || [], [activeThread?.messages]);
  const activePersona = activeThread?.persona || "balanced";

  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  // Focus composer when Hero quick prompt is selected
  useEffect(() => {
    if (composerFocusKey > 0) {
      const timer = setTimeout(() => textareaRef.current?.focus(), 250);
      return () => clearTimeout(timer);
    }
  }, [composerFocusKey]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  // Smart auto-scroll unless user scrolled up
  useEffect(() => {
    const el = listRef.current;
    if (!el || !autoScrollRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  function handleMessagesScroll() {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom < 80;
    autoScrollRef.current = atBottom;
    setShowJumpBtn(!atBottom && messages.length > 0);
  }

  function jumpToBottom() {
    const el = listRef.current;
    if (!el) return;
    autoScrollRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowJumpBtn(false);
  }

  // Slash command matching
  const slashQuery = input.startsWith("/") && !input.includes(" ") ? input.toLowerCase() : null;
  const matchingSlash = slashQuery
    ? SLASH_COMMANDS.filter((s) => s.cmd.startsWith(slashQuery))
    : [];
  const safeSlashIdx = matchingSlash.length ? Math.min(slashIdx, matchingSlash.length - 1) : 0;

  function buildApiHistory(cleanMessages, personaId) {
    const persona = PERSONAS.find((p) => p.id === personaId);
    return cleanMessages.map((m, idx) => {
      let apiContent = m.content;
      if (m.attachmentContent) {
        apiContent = `Attached file (${m.attachmentName}):\n\`\`\`\n${m.attachmentContent}\n\`\`\`\n\n${apiContent}`;
      }
      if (idx === 0 && m.role === "user" && persona?.hint) {
        apiContent = `[Instruction: ${persona.hint}]\n\n${apiContent}`;
      }
      return { role: m.role, content: apiContent };
    });
  }

  async function runStream(threadId, historyWithUser, personaId) {
    setError("");
    setLoading(true);
    autoScrollRef.current = true;

    const firstUserMsg = historyWithUser.find((m) => m.role === "user");
    const derivedTitle = firstUserMsg
      ? firstUserMsg.content.slice(0, 42) + (firstUserMsg.content.length > 42 ? "…" : "")
      : "New conversation";

    onUpdateThread(threadId, (t) => ({
      ...t,
      title: t.messages.length === 0 || t.title === "New conversation" ? derivedTitle : t.title,
      updatedAt: Date.now(),
      messages: [...historyWithUser, { role: "assistant", content: "" }],
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const apiMessages = buildApiHistory(historyWithUser, personaId);
      await streamChat(apiMessages, {
        signal: controller.signal,
        onToken: (token, stats) => {
          if (stats) setTelemetry(stats);
          onUpdateThread(threadId, (t) => {
            const copy = [...t.messages];
            const last = copy[copy.length - 1];
            if (last && last.role === "assistant") {
              copy[copy.length - 1] = { ...last, content: last.content + token };
            }
            return { ...t, updatedAt: Date.now(), messages: copy };
          });
        },
        onError: setError,
      });
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      setLoading(false);
      onUpdateThread(threadId, (t) => {
        const last = t.messages[t.messages.length - 1];
        if (last && last.role === "assistant" && last.content === "") {
          return { ...t, messages: t.messages.slice(0, -1) };
        }
        return t;
      });
    }
  }

  async function handleSend(overridePrompt) {
    const text = (typeof overridePrompt === "string" ? overridePrompt : input).trim();
    if ((!text && !attachment) || loading) return;

    const userMsg = {
      role: "user",
      content: text || `Analyze attached file: ${attachment.name}`,
      ...(attachment
        ? { attachmentName: attachment.name, attachmentContent: attachment.content }
        : {}),
    };

    const nextHistory = [...messages, userMsg];
    if (typeof overridePrompt !== "string") {
      setInput("");
      setAttachment(null);
    }
    await runStream(activeId, nextHistory, activePersona);
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleRegenerate() {
    if (loading || messages.length === 0) return;
    const last = messages[messages.length - 1];
    const base = last.role === "assistant" ? messages.slice(0, -1) : messages;
    if (base.length === 0) return;
    runStream(activeId, base, activePersona);
  }

  function handleEditSubmit(index, newText) {
    if (loading) return;
    const target = messages[index];
    const truncated = [
      ...messages.slice(0, index),
      { ...target, content: newText },
    ];
    runStream(activeId, truncated, activePersona);
  }

  function handleClearCurrent() {
    abortRef.current?.abort();
    setError("");
    setTelemetry(null);
    setArtifact(null);
    onUpdateThread(activeId, (t) => ({
      ...t,
      title: "New conversation",
      updatedAt: Date.now(),
      messages: [],
    }));
  }

  function handlePersonaChange(personaId) {
    onUpdateThread(activeId, (t) => ({ ...t, persona: personaId }));
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 120 * 1024) {
      setError("File is too large (max 120 KB for inline context).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({ name: file.name, content: String(reader.result || "") });
      setError("");
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function toggleVoice() {
    if (!SpeechRecognition) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  function handleKeyDown(e) {
    if (matchingSlash.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashIdx((i) => (i + 1) % matchingSlash.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashIdx((i) => (i - 1 + matchingSlash.length) % matchingSlash.length);
        return;
      }
      if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
        e.preventDefault();
        setInput(matchingSlash[safeSlashIdx].template);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const filteredThreads = threads.filter((t) =>
    (t.title || "New conversation").toLowerCase().includes(threadFilter.trim().toLowerCase())
  );

  const lastAssistantIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return i;
    }
    return -1;
  })();

  const shellClasses = [
    "workspace-shell",
    "pop",
    !sidebarOpen ? "sidebar-collapsed" : "mobile-sidebar-open",
    artifact ? "with-artifact" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section id="chat" ref={sectionRef} className="workspace-section reveal">
      <div className="workspace-top-header pop">
        <div>
          <p className="section-eyebrow">AI Studio</p>
          <h2>Interactive Workspace</h2>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onExportThread}
            disabled={!messages.length}
            title="Export chat to Markdown"
          >
            <DownloadIcon size={14} />
            <span>Export .md</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={handleClearCurrent}
            disabled={!messages.length && !loading}
            title="Clear current thread"
          >
            <TrashIcon size={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className={shellClasses}>
        {/* Thread History Sidebar */}
        <aside className="sidebar" aria-label="Conversation threads">
          <div className="sidebar-head">
            <button
              type="button"
              className="new-chat-btn"
              onClick={() => {
                setArtifact(null);
                onNewThread();
              }}
              disabled={loading}
            >
              <PlusIcon size={15} />
              <span>New conversation</span>
            </button>

            <div className="thread-search">
              <SearchIcon size={14} />
              <input
                type="text"
                value={threadFilter}
                onChange={(e) => setThreadFilter(e.target.value)}
                placeholder="Search threads..."
                aria-label="Search threads"
              />
            </div>
          </div>

          <div className="thread-list">
            <div className="thread-group-label">Recent Threads ({filteredThreads.length})</div>
            {filteredThreads.map((thread) => (
              <div
                key={thread.id}
                role="button"
                tabIndex={0}
                className={`thread-item ${thread.id === activeId ? "active" : ""}`}
                onClick={() => {
                  if (!loading) {
                    setArtifact(null);
                    onSelectThread(thread.id);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !loading) onSelectThread(thread.id);
                }}
              >
                <div className="thread-meta">
                  <span className="thread-title">{thread.title || "New conversation"}</span>
                  <span className="thread-sub">
                    {thread.messages.length} msgs · {formatRelativeTime(thread.updatedAt)}
                  </span>
                </div>
                <button
                  type="button"
                  className="thread-delete"
                  title="Delete thread"
                  aria-label="Delete thread"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!loading) onDeleteThread(thread.id);
                  }}
                >
                  <TrashIcon size={13} />
                </button>
              </div>
            ))}
          </div>

          <div className="sidebar-foot">
            <span>Stored locally</span>
            <span>{threads.length} {threads.length === 1 ? "thread" : "threads"}</span>
          </div>
        </aside>

        {/* Main Chat Column */}
        <div className="chat-main">
          <div className="chat-topbar">
            <div className="chat-topbar-left">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSidebarOpen((v) => !v)}
                title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                aria-label="Toggle thread sidebar"
              >
                <SidebarIcon size={15} />
              </button>

              <div className="persona-bar" role="group" aria-label="Assistant lens">
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`persona-chip ${activePersona === p.id ? "active" : ""}`}
                    onClick={() => handlePersonaChange(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="chat-topbar-right">
              {telemetry && (
                <div className="telemetry-badge" title="Last stream throughput">
                  <strong>{telemetry.tps} tok/s</strong>
                  <span>· {telemetry.tokens} chunks</span>
                  <span>· {telemetry.elapsed}s</span>
                </div>
              )}
            </div>
          </div>

          <div className="messages" ref={listRef} onScroll={handleMessagesScroll}>
            {messages.length === 0 ? (
              <div className="empty-state">
                <h3>What should we build or explore?</h3>
                <p>
                  Pick a starter prompt below, type <code>/</code> for slash workflows, or attach a code file.
                </p>
                <div className="starter-grid">
                  {STARTERS.map((s) => (
                    <button
                      key={s.title}
                      type="button"
                      className="starter-card"
                      onClick={() => handleSend(s.prompt)}
                    >
                      <span className="starter-tag">{s.tag}</span>
                      <span className="starter-title">{s.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => {
                const isLast = i === messages.length - 1;
                return (
                  <MessageBubble
                    key={i}
                    role={m.role}
                    content={m.content}
                    attachmentName={m.attachmentName}
                    typing={loading && isLast && m.role === "assistant" && m.content === ""}
                    streaming={loading && isLast && m.role === "assistant" && m.content !== ""}
                    isLastAssistant={i === lastAssistantIdx}
                    onRegenerate={handleRegenerate}
                    onEditSubmit={m.role === "user" ? (txt) => handleEditSubmit(i, txt) : undefined}
                    onOpenArtifact={setArtifact}
                  />
                );
              })
            )}

            {showJumpBtn && (
              <button type="button" className="jump-bottom-btn" onClick={jumpToBottom}>
                ↓ Jump to latest
              </button>
            )}
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button type="button" className="icon-btn" onClick={() => setError("")}>
                <CloseIcon size={13} />
              </button>
            </div>
          )}

          <div className="composer-wrap">
            {matchingSlash.length > 0 && (
              <div className="slash-menu" role="listbox" aria-label="Slash commands">
                {matchingSlash.map((item, idx) => (
                  <button
                    key={item.cmd}
                    type="button"
                    className={`slash-item ${idx === safeSlashIdx ? "active" : ""}`}
                    onClick={() => {
                      setInput(item.template);
                      textareaRef.current?.focus();
                    }}
                  >
                    <span className="slash-cmd">{item.cmd}</span>
                    <span className="slash-desc">{item.desc}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="composer-box">
              {attachment && (
                <div className="attachment-strip">
                  <span className="attachment-chip">
                    <PaperclipIcon size={12} />
                    <span>{attachment.name}</span>
                    <button
                      type="button"
                      aria-label="Remove attachment"
                      onClick={() => setAttachment(null)}
                    >
                      <CloseIcon size={12} />
                    </button>
                  </span>
                </div>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setSlashIdx(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything... Type / for commands, Shift+Enter for newline"
              />

              <div className="composer-toolbar">
                <div className="composer-tools-left">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.json,.js,.jsx,.ts,.tsx,.py,.css,.html,.csv"
                    hidden
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    className="tool-btn"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach a text or code file as context"
                  >
                    <PaperclipIcon size={15} />
                    <span>Attach</span>
                  </button>

                  {SpeechRecognition && (
                    <button
                      type="button"
                      className={`tool-btn ${listening ? "recording" : ""}`}
                      onClick={toggleVoice}
                      title="Voice dictation"
                    >
                      <MicIcon size={15} />
                      <span>{listening ? "Listening..." : "Voice"}</span>
                    </button>
                  )}
                </div>

                <div className="composer-tools-right">
                  <span className="composer-hint">Enter to send</span>
                  {loading ? (
                    <button type="button" className="stop-btn" onClick={handleStop}>
                      <StopIcon size={14} />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="send-btn"
                      onClick={() => handleSend()}
                      disabled={!input.trim() && !attachment}
                    >
                      <SendIcon size={14} />
                      <span>Send</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sandboxed Artifact Canvas */}
        <ArtifactPreview artifact={artifact} onClose={() => setArtifact(null)} />
      </div>
    </section>
  );
}
