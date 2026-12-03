import { useEffect, useState } from "react";
import {
  DownloadIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  SunIcon,
  TrashIcon,
} from "./Icons";

function CommandPaletteDialog({
  onClose,
  theme,
  onToggleTheme,
  threads,
  onSelectThread,
  onNewThread,
  onExportThread,
  onClearThread,
}) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const actions = [
    {
      id: "new-chat",
      label: "New conversation",
      group: "Workspace",
      icon: <PlusIcon size={15} />,
      run: () => {
        onNewThread();
        document.getElementById("chat")?.scrollIntoView({ behavior: "smooth" });
      },
    },
    {
      id: "toggle-theme",
      label: `Switch to ${theme === "dark" ? "Daylight" : "Obsidian"} theme`,
      group: "Appearance",
      icon: theme === "dark" ? <SunIcon size={15} /> : <MoonIcon size={15} />,
      run: onToggleTheme,
    },
    {
      id: "export-chat",
      label: "Export current conversation as Markdown",
      group: "Workspace",
      icon: <DownloadIcon size={15} />,
      run: onExportThread,
    },
    {
      id: "clear-chat",
      label: "Clear current conversation",
      group: "Workspace",
      icon: <TrashIcon size={15} />,
      run: onClearThread,
    },
    ...threads.map((t) => ({
      id: `thread-${t.id}`,
      label: t.title || "Untitled chat",
      group: "Switch Thread",
      icon: <SparklesIcon size={14} />,
      run: () => {
        onSelectThread(t.id);
        document.getElementById("chat")?.scrollIntoView({ behavior: "smooth" });
      },
    })),
  ];

  const filtered = actions.filter((a) =>
    a.label.toLowerCase().includes(query.trim().toLowerCase())
  );
  const safeIdx = filtered.length ? Math.min(activeIdx, filtered.length - 1) : 0;

  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[safeIdx]) {
        e.preventDefault();
        filtered[safeIdx].run();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [filtered, safeIdx, onClose]);

  return (
    <div
      className="cmd-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-row">
          <SearchIcon size={16} />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Type a command or jump to a thread..."
            autoFocus
          />
          <span className="kbd-hint">ESC</span>
        </div>

        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div
              style={{
                padding: "1.25rem",
                textAlign: "center",
                color: "var(--muted)",
                fontSize: "0.86rem",
              }}
            >
              No matching commands
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`cmd-item ${idx === safeIdx ? "active" : ""}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  item.run();
                  onClose();
                }}
              >
                <span className="cmd-item-left">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span className="cmd-group">{item.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function CommandPalette(props) {
  if (!props.open) return null;
  return <CommandPaletteDialog {...props} />;
}
