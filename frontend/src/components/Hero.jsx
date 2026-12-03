import { SparklesIcon } from "./Icons";

const QUICK_CHIPS = [
  "Build a glowing CSS glass card",
  "Explain transformers simply",
  "Write a FastAPI rate limiter",
  "Create an SVG solar system",
];

export default function Hero({ onQuickPrompt }) {
  function handleChipClick(prompt) {
    onQuickPrompt?.(prompt);
    document.getElementById("chat")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <header className="hero">
      <div className="hero-content">
        <div className="aurora-core" aria-hidden="true">
          <div className="aurora-ring" />
          <div className="aurora-sphere" />
        </div>

        <div className="hero-pill">
          <SparklesIcon size={14} />
          <span>
            <strong>2026 Spatial Edition</strong> · Streaming SSE · Live Artifacts
          </span>
        </div>

        <h1>
          Think faster with
          <br />
          <span className="gradient">an ambient AI studio.</span>
        </h1>

        <p className="sub">
          Real-time token streaming, live HTML/SVG artifact previews, multi-thread memory,
          slash commands, and voice dictation — powered by your FastAPI backend.
        </p>

        <div className="hero-cta-row">
          <a href="#chat" className="cta">
            <SparklesIcon size={16} />
            Launch Workspace
          </a>
          <a href="#features" className="cta-secondary">
            Explore Capabilities
          </a>
        </div>

        <div className="hero-prompts" aria-label="Quick prompt examples">
          {QUICK_CHIPS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="hero-chip"
              onClick={() => handleChipClick(prompt)}
            >
              <span>↗</span>
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>

      <a href="#features" className="scroll-hint" aria-label="Scroll to capabilities">
        ↓
      </a>
    </header>
  );
}
