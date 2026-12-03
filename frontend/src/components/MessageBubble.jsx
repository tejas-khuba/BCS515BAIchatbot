import { useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  EditIcon,
  PaperclipIcon,
  RefreshIcon,
  VolumeIcon,
} from "./Icons";
import MarkdownRenderer from "./MarkdownRenderer";

export default function MessageBubble({
  role,
  content,
  attachmentName,
  typing,
  streaming,
  isLastAssistant,
  onRegenerate,
  onEditSubmit,
  onOpenArtifact,
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);

  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  }

  function handleSpeak() {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function handleSaveEdit() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setEditing(false);
    onEditSubmit?.(trimmed);
  }

  return (
    <div className={`bubble-row ${role}`}>
      {role === "assistant" && (
        <div
          className={`avatar assistant ${streaming || typing ? "streaming" : ""}`}
          aria-hidden="true"
        />
      )}

      <div className="bubble-wrap">
        {editing ? (
          <div className="edit-box">
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              autoFocus
            />
            <div className="edit-box-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setDraft(content);
                  setEditing(false);
                }}
              >
                Cancel
              </button>
              <button type="button" className="send-btn" onClick={handleSaveEdit}>
                Save & Resend
              </button>
            </div>
          </div>
        ) : (
          <div className={`bubble ${role}`}>
            {attachmentName && (
              <div className="bubble-attachment-pill">
                <PaperclipIcon size={12} />
                <span>{attachmentName}</span>
              </div>
            )}

            {typing ? (
              <span className="dots" aria-label="Assistant is thinking">
                <i />
                <i />
                <i />
              </span>
            ) : role === "assistant" ? (
              <MarkdownRenderer
                content={content}
                streaming={streaming}
                onOpenArtifact={onOpenArtifact}
              />
            ) : (
              content
            )}
          </div>
        )}

        {!typing && !editing && content && (
          <div className={`msg-actions ${isLastAssistant && !streaming ? "visible" : ""}`}>
            <button type="button" className="msg-action-btn" onClick={handleCopy}>
              {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            {role === "assistant" && canSpeak && !streaming && (
              <button type="button" className="msg-action-btn" onClick={handleSpeak}>
                <VolumeIcon size={12} />
                <span>{speaking ? "Stop" : "Read"}</span>
              </button>
            )}

            {role === "assistant" && isLastAssistant && !streaming && onRegenerate && (
              <button type="button" className="msg-action-btn" onClick={onRegenerate}>
                <RefreshIcon size={12} />
                <span>Regenerate</span>
              </button>
            )}

            {role === "user" && onEditSubmit && (
              <button
                type="button"
                className="msg-action-btn"
                onClick={() => {
                  setDraft(content);
                  setEditing(true);
                }}
              >
                <EditIcon size={12} />
                <span>Edit</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
