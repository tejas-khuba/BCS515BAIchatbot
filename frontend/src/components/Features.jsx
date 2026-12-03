import useReveal from "../hooks/useReveal";
import { CommandIcon, MicIcon, PlayIcon, SparklesIcon } from "./Icons";

export default function Features() {
  const ref = useReveal();

  function handleMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <section id="features" ref={ref} className="section reveal">
      <div className="pop">
        <p className="section-eyebrow">Capabilities</p>
        <h2>Designed like a 2026 AI workspace.</h2>
        <p className="section-sub">
          Every detail upgrades the chat loop from plain text bubbles into a responsive creative studio.
        </p>
      </div>

      <div className="bento-grid">
        <article className="bento-card wide pop" onMouseMove={handleMouseMove}>
          <div className="bento-icon">
            <SparklesIcon size={18} />
          </div>
          <h3>Real-Time SSE Streaming & Telemetry</h3>
          <p>
            Tokens render incrementally via Server-Sent Events with live throughput metrics,
            instant abort control, and one-click regeneration.
          </p>
          <div className="bento-preview">
            <span>stream.delta → 48.2 tok/s</span>
            <div className="stream-bars" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </article>

        <article className="bento-card wide pop" onMouseMove={handleMouseMove}>
          <div className="bento-icon">
            <PlayIcon size={16} />
          </div>
          <h3>Live HTML & SVG Artifact Canvas</h3>
          <p>
            When the assistant writes HTML or SVG code, launch a sandboxed live preview pane
            right beside the conversation — no context switching required.
          </p>
          <div className="mini-pills">
            <span className="mini-pill">Markdown Tables</span>
            <span className="mini-pill">Code Copy</span>
            <span className="mini-pill">Sandboxed Preview</span>
          </div>
        </article>

        <article className="bento-card pop" onMouseMove={handleMouseMove}>
          <div className="bento-icon">
            <CommandIcon size={18} />
          </div>
          <h3>Command Palette & Slash Prompts</h3>
          <p>
            Press Ctrl+K anywhere to switch threads, toggle themes, or type / in the composer
            for instant prompt workflows.
          </p>
        </article>

        <article className="bento-card pop" onMouseMove={handleMouseMove}>
          <div className="bento-icon">
            <MicIcon size={18} />
          </div>
          <h3>Voice & File Context</h3>
          <p>
            Dictate prompts hands-free with Web Speech API, read replies aloud, or drop local
            code and text files straight into context.
          </p>
        </article>

        <article className="bento-card pop" onMouseMove={handleMouseMove}>
          <div className="bento-icon">
            <SparklesIcon size={18} />
          </div>
          <h3>Persistent Multi-Threads & Lenses</h3>
          <p>
            Organize multiple conversations locally and switch assistant lenses like Code
            Architect, Concise, or Creative on the fly.
          </p>
        </article>
      </div>
    </section>
  );
}
