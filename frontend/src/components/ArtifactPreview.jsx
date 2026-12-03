import { CloseIcon, CopyIcon, CheckIcon, PlayIcon } from "./Icons";
import { useState } from "react";

function buildSrcDoc(artifact) {
  if (!artifact) return "";
  const trimmed = artifact.code.trim();
  if (artifact.language === "svg" || trimmed.startsWith("<svg")) {
    return `<!doctype html><html><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0d17;">${artifact.code}</body></html>`;
  }
  if (trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html")) {
    return artifact.code;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:16px;font-family:system-ui,sans-serif;}</style></head><body>${artifact.code}</body></html>`;
}

export default function ArtifactPreview({ artifact, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!artifact) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(artifact.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <aside className="artifact-pane" aria-label="Live Artifact Canvas">
      <div className="artifact-head">
        <div className="artifact-title">
          <PlayIcon size={13} />
          <span>Artifact Preview ({artifact.language.toUpperCase()})</span>
        </div>
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <button type="button" className="icon-btn" onClick={handleCopy} title="Copy artifact code">
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button type="button" className="icon-btn" onClick={onClose} title="Close preview">
            <CloseIcon size={14} />
          </button>
        </div>
      </div>

      <iframe
        title="Sandboxed Artifact Preview"
        className="artifact-frame"
        sandbox="allow-scripts"
        srcDoc={buildSrcDoc(artifact)}
      />
    </aside>
  );
}
