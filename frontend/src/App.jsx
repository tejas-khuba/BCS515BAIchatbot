import { useEffect, useState } from "react";
import { checkHealth } from "./api";
import ChatSection from "./components/ChatSection";
import CommandPalette from "./components/CommandPalette";
import Features from "./components/Features";
import Hero from "./components/Hero";
import Navbar from "./components/Navbar";
import useThreads from "./hooks/useThreads";

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("bcs515b_theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [backendStatus, setBackendStatus] = useState("checking");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [composerInput, setComposerInput] = useState("");
  const [composerFocusKey, setComposerFocusKey] = useState(0);

  const {
    threads,
    activeThread,
    activeId,
    setActiveId,
    createNewThread,
    updateThread,
    deleteThread,
  } = useThreads();

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("bcs515b_theme", theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  // Poll /health endpoint cleanly
  useEffect(() => {
    let mounted = true;
    const probe = async () => {
      const ok = await checkHealth();
      if (mounted) setBackendStatus(ok ? "online" : "offline");
    };
    probe();
    const timer = setInterval(probe, 20000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    function handleKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Scroll parallax variables
  useEffect(() => {
    let ticking = false;

    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const style = document.documentElement.style;
      style.setProperty("--scroll-y", y);
      style.setProperty("--progress", max > 0 ? y / max : 0);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function exportCurrentThread() {
    if (!activeThread || activeThread.messages.length === 0) return;
    const md = activeThread.messages
      .map((m) => `### ${m.role === "user" ? "User" : "Assistant"}\n\n${m.content}`)
      .join("\n\n---\n\n");
    const blob = new Blob([`# ${activeThread.title}\n\n${md}\n`], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(activeThread.title || "conversation").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearCurrentThread() {
    if (!activeId) return;
    updateThread(activeId, (t) => ({
      ...t,
      title: "New conversation",
      updatedAt: Date.now(),
      messages: [],
    }));
  }

  return (
    <>
      <div className="bg" aria-hidden="true">
        <div className="bg-grid" />
        <div className="orb a" />
        <div className="orb b" />
        <div className="orb c" />
      </div>

      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        backendStatus={backendStatus}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <main>
        <Hero
          onQuickPrompt={(prompt) => {
            setComposerInput(prompt);
            setComposerFocusKey((k) => k + 1);
          }}
        />
        <Features />
        <ChatSection
          threads={threads}
          activeThread={activeThread}
          activeId={activeId}
          onSelectThread={setActiveId}
          onNewThread={() => createNewThread()}
          onUpdateThread={updateThread}
          onDeleteThread={deleteThread}
          onExportThread={exportCurrentThread}
          input={composerInput}
          setInput={setComposerInput}
          composerFocusKey={composerFocusKey}
        />
      </main>

      <footer className="footer">
        BCS515B AI Studio · FastAPI SSE + React 19 · Press Ctrl+K for Command Palette
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        threads={threads}
        onSelectThread={setActiveId}
        onNewThread={() => createNewThread()}
        onExportThread={exportCurrentThread}
        onClearThread={clearCurrentThread}
      />
    </>
  );
}
