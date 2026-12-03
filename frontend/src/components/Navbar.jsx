import { CommandIcon, MoonIcon, SunIcon } from "./Icons";

export default function Navbar({ theme, onToggleTheme, backendStatus, onOpenPalette }) {
  return (
    <nav className="navbar" aria-label="Primary navigation">
      <a href="#" className="brand">
        <span className="brand-mark" aria-hidden="true" />
        <span>BCS515B AI</span>
      </a>

      <div className="nav-links">
        <a href="#features" className="nav-link">Capabilities</a>
        <a href="#chat" className="nav-link">Workspace</a>
      </div>

      <div className="nav-actions">
        <span className="status-pill" title="FastAPI backend health status">
          <span
            className={`status-dot ${
              backendStatus === "online" ? "online" : backendStatus === "offline" ? "offline" : ""
            }`}
          />
          {backendStatus === "online"
            ? "API Online"
            : backendStatus === "offline"
            ? "API Offline"
            : "Checking..."}
        </span>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenPalette}
          title="Open Command Palette (Ctrl+K)"
        >
          <CommandIcon size={14} />
          <span className="kbd-hint">Ctrl K</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          aria-label="Toggle color theme"
        >
          {theme === "dark" ? <SunIcon size={15} /> : <MoonIcon size={15} />}
        </button>

        <a href="#chat" className="nav-cta">
          Open Studio
        </a>
      </div>
    </nav>
  );
}
