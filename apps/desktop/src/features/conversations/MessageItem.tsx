import { Button, Textarea } from "../../components/Controls";
import { Check, Copy, Edit3, RefreshCw, X } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import type { MindMessage } from "@void-mind/mind-core";
import { copyText } from "../../lib/copy-text";
import { MarkdownMessage } from "./MarkdownMessage";

type MessageItemProps = {
  message: MindMessage;
  canRegenerate: boolean;
  disabled: boolean;
  onEdit(messageId: string, content: string): void;
  onRegenerate(): void;
};

export const MessageItem = memo(function MessageItem({
  message,
  canRegenerate,
  disabled,
  onEdit,
  onRegenerate
}: MessageItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const copy = async () => {
    window.clearTimeout(copyTimer.current);
    try {
      await copyText(message.content);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    copyTimer.current = window.setTimeout(() => setCopyStatus("idle"), 2_000);
  };

  return (
    <article className={`message message-${message.role}`}>
      <div className="message-role">{message.role === "user" ? "You" : "Mind"}</div>
      <div className="message-content">
        {editing ? (
          <form
            className="message-edit"
            onSubmit={(event) => {
              event.preventDefault();
              if (disabled || !draft.trim()) return;
              onEdit(message.id, draft);
              setEditing(false);
            }}
          >
            <label>
              <span className="sr-only">Edit message</span>
              <Textarea
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={Math.min(10, Math.max(3, draft.split("\n").length))}
              />
            </label>
            <div>
              <Button className="text-button" type="submit" disabled={disabled || !draft.trim()}>
                <Check size={14} /> Save and continue
              </Button>
              <Button className="text-button" type="button" onClick={() => setEditing(false)}>
                <X size={14} /> Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            {message.status === "streaming" && !message.content ? (
              <div className="thinking-line" role="status">
                <span />
                Thinking…
              </div>
            ) : (
              <MarkdownMessage content={message.content} />
            )}
            {message.status === "stopped" && <p className="message-status">Generation stopped.</p>}
            {message.status === "error" && <p className="message-status">Response interrupted.</p>}
            <div className="message-actions">
              <Button type="button" onClick={copy} aria-label="Copy message">
                {copyStatus === "copied" ? <Check size={14} /> : <Copy size={14} />}
                <span role="status">{copyStatus === "copied" ? "Copied" : copyStatus === "failed" ? "Copy failed" : "Copy"}</span>
              </Button>
              {message.role === "user" && (
                <Button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setDraft(message.content);
                    setEditing(true);
                  }}
                >
                  <Edit3 size={14} /> Edit
                </Button>
              )}
              {canRegenerate && (
                <Button type="button" disabled={disabled} onClick={onRegenerate}>
                  <RefreshCw size={14} /> Regenerate
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
});
