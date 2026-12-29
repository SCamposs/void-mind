import { ConversationRow } from "../../components/ConversationRow";
import { ScrollSurface, Button, Textarea } from "../../components/Controls";
import { ArrowRight, Plus, Shapes } from "lucide-react";
import { FormEvent, useMemo } from "react";
import { SelectControl } from "../../components/SelectControl";
import { resolveIntelligence } from "../../lib/provider-availability";
import { useMindStore } from "../../stores/mind-store";

export function HomeScreen() {
  const state = useMindStore();
  const { homePrompt: prompt, setHomePrompt: setPrompt } = state;
  const recent = useMemo(() => [...state.conversations]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4), [state.conversations]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || !activeModel) return;
    state.startHomeConversation(content);
  };

  const workspace = state.workspaces.find((item) => item.id === state.selectedWorkspaceId);
  const resolution = resolveIntelligence(state, workspace);
  const activeModel = resolution.model;
  const intelligenceLabel = activeModel
    ? `${activeModel.displayName} · ${resolution.source}`
    : resolution.source === "workspace" && workspace?.preference
      ? "Workspace intelligence unavailable"
      : "Configure intelligence";

  return (
    <ScrollSurface className="home-screen">
      <div className="home-hero">
        <span className="quiet-label">Intelligence environment</span>
        <h1>Make room for thought.</h1>
        <p>Start with a question. Shape the context with a workspace when the work needs continuity.</p>
        <form className="home-composer" onSubmit={submit}>
          <Textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (!event.nativeEvent.isComposing && event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask, explore, draft, or reason…"
            aria-label="Start a conversation"
            rows={3}
          />
          <div>
            <div className="home-context">
              {activeModel ? <span>{intelligenceLabel}</span> : (
                  <Button type="button" className="text-button" onClick={() => state.setSection("models")}>
                    {intelligenceLabel} <ArrowRight size={13} />
                  </Button>
                )}
              <SelectControl
                variant="compact"
                label="Workspace for new conversation"
                value={state.selectedWorkspaceId ?? ""}
                options={[
                  { value: "", label: "No workspace", detail: "Start without workspace context" },
                  ...state.workspaces.map((workspace) => ({ value: workspace.id, label: workspace.name, detail: "Workspace" }))
                ]}
                onChange={(value) => state.selectWorkspace(value || null)}
              />
            </div>
            <Button type="submit" disabled={!prompt.trim() || !activeModel} aria-label="Start conversation">
              <ArrowRight size={18} />
            </Button>
          </div>
        </form>
      </div>

      <div className="home-grid">
        <section className="home-panel">
          <header><h2>Recent</h2><Button type="button" onClick={() => state.setSection("conversations")}>View all</Button></header>
          {recent.length ? recent.map((conversation) => (
            <ConversationRow key={conversation.id} conversation={conversation} />
          )) : <p className="section-empty">Your conversations will gather here.</p>}
        </section>

        <section className="home-panel">
          <header><h2>Workspaces</h2><Button type="button" onClick={() => state.createWorkspace("Untitled workspace")}><Plus size={13} /> New</Button></header>
          {state.workspaces.length ? state.workspaces.slice(0, 4).map((workspace) => (
            <Button className="home-row" type="button" key={workspace.id} onClick={() => { state.selectWorkspace(workspace.id); state.setSection("workspaces"); }}>
              <Shapes size={15} />
              <span><strong>{workspace.name}</strong><small>{state.knowledge.filter((item) => item.workspaceId === workspace.id).length} sources</small></span>
              <ArrowRight size={14} />
            </Button>
          )) : <p className="section-empty">Create a workspace for instructions and selected context.</p>}
        </section>
      </div>
    </ScrollSurface>
  );
}
