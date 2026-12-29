import { modelKey } from "../../lib/provider-availability";
import { openUsage } from "../../lib/connections-bridge";
import { Button, Textarea } from "../../components/Controls";
import { ArrowUp, Square } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ModelDescriptor } from "@void-mind/mind-core";
import { SelectControl } from "../../components/SelectControl";

type ComposerProps = {
  models: ModelDescriptor[];
  selectedModel?: ModelDescriptor;
  draftKey: string;
  generating: boolean;
  disabled: boolean;
  privacyMessage: string;
  onModelChange(model: ModelDescriptor): void;
  onSend(content: string): void;
  onStop(): void;
};

export function Composer({
  models,
  selectedModel,
  draftKey,
  generating,
  disabled,
  privacyMessage,
  onModelChange,
  onSend,
  onStop
}: ComposerProps) {
  const [drafts, setDrafts] = useState(() => new Map<string, string>());
  const draft = drafts.get(draftKey) ?? "";
  const setDraft = (value: string) => setDrafts((previous) => {
    const next = new Map(previous);
    if (value) next.set(draftKey, value);
    else next.delete(draftKey);
    return next;
  });
  const textarea = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const field = textarea.current;
    if (!field) return;
    field.style.height = draft ? "auto" : "";
    if (draft) field.style.height = `${Math.min(field.scrollHeight, 180)}px`;
  }, [draft, draftKey]);

  const submit = () => {
    if (!draft.trim() || disabled || generating) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <div className="composer-wrap">
      <div className="composer">
        <label>
          <span className="sr-only">Message VOID Mind</span>
          <Textarea
            ref={textarea}
            value={draft}
            disabled={disabled}
            rows={1}
            placeholder={disabled ? "Configure Intelligence to begin" : "Write a message"}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (!event.nativeEvent.isComposing && event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
          />
        </label>
        <div className="composer-footer">
          <div className="model-select">
            <SelectControl
              variant="compact"
              label="Active model"
              value={selectedModel ? modelKey(selectedModel) : ""}
              disabled={!models.length || generating}
              placeholder="No model active"
              options={models.map((model) => ({
                value: modelKey(model),
                label: model.displayName,
                detail: model.providerId === "openai-chatgpt" ? "ChatGPT plan" : model.providerId === "openai-api" ? "OpenAI API" : model.location === "remote" ? "Codex (legacy)" : "Local runtime"
              }))}
              onChange={(key) => {
                const model = models.find((item) => modelKey(item) === key);
                if (model) onModelChange(model);
              }}
            />
          </div>
          {generating ? (
            <Button className="send-button stop-button" type="button" onClick={onStop}>
              <Square size={13} fill="currentColor" />
              <span>Stop</span>
            </Button>
          ) : (
            <Button
              className="send-button"
              type="button"
              disabled={disabled || !draft.trim()}
              onClick={submit}
              aria-label="Send message"
            >
              <ArrowUp size={17} />
            </Button>
          )}
        </div>
      </div>
      <p>Enter to send, Shift + Enter for a new line. {privacyMessage} {selectedModel?.providerId === "openai-chatgpt" && <Button className="text-button usage-link" type="button" onClick={() => void openUsage()}>Manage usage</Button>}</p>
    </div>
  );
}
