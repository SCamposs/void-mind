import { ConversationRow } from "../../components/ConversationRow";
import { modelKey, preferenceKey } from "../../lib/provider-availability";
import { ScrollSurface, Button, Input, Textarea } from "../../components/Controls";
import { Plus, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMindStore } from "../../stores/mind-store";
import { deleteKnowledgeFiles } from "../../lib/knowledge-bridge";
import { SelectControl } from "../../components/SelectControl";

export function WorkspacesScreen() {
  const state = useMindStore();
  const workspace = state.workspaces.find((item) => item.id === state.selectedWorkspaceId);
  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const { workspaceId } of state.conversations) {
      if (workspaceId) result.set(workspaceId, (result.get(workspaceId) ?? 0) + 1);
    }
    return result;
  }, [state.conversations]);
  const conversations = useMemo(() => state.conversations
    .filter((item) => item.workspaceId === workspace?.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [state.conversations, workspace?.id]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [preferenceValue, setPreferenceValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setName(workspace?.name ?? "");
    setDescription(workspace?.description ?? "");
    setInstructions(workspace?.instructions ?? "");
    setPreferenceValue(preferenceKey(workspace?.preference));
    setConfirmDelete(false);
    setError("");
  }, [workspace]);

  const create = (event: FormEvent) => {
    event.preventDefault();
    state.createWorkspace("Untitled workspace");
  };

  const save = () => {
    if (!workspace) return;
    if (!name.trim()) {
      setError("Workspace name cannot be empty.");
      return;
    }
    const model = state.models.find((item) => modelKey(item) === preferenceValue);
    const retainedPreference = preferenceValue && preferenceKey(workspace.preference) === preferenceValue
      ? workspace.preference : undefined;
    if (preferenceValue && !model && !retainedPreference) {
      setError("That model is unavailable. Choose an available model or the global default.");
      return;
    }
    try {
      state.updateWorkspace(workspace.id, {
        name,
        description,
        instructions,
        preference: model ? {
          providerId: model.providerId,
          modelId: model.id,
          reasoningEffort: model.defaultReasoningEffort,
          serviceTier: model.defaultServiceTier
        } : retainedPreference
      });
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  const remove = async () => {
    if (!workspace) return;
    setError("");
    setDeleting(true);
    try {
      const sources = state.knowledge.filter((item) => item.workspaceId === workspace.id);
      const report = await deleteKnowledgeFiles(sources.map((item) => item.id));
      report.deletedIds.forEach((id) => state.deleteKnowledge(id));
      if (report.failed.length) {
        const removed = report.deletedIds.length
          ? `${report.deletedIds.length} managed ${report.deletedIds.length === 1 ? "copy was" : "copies were"} removed. `
          : "";
        setError(`${removed}${report.failed.length} could not be removed, so the workspace was kept. You can retry safely.`);
        return;
      }
      state.deleteWorkspace(workspace.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollSurface className="workspace-screen settings-surface">
      <header className="surface-heading">
        <div><h1>Workspaces</h1><p>Durable instructions and context for related conversations.</p></div>
        <form onSubmit={create}><Button className="primary-button" type="submit"><Plus size={15} /> New workspace</Button></form>
      </header>
      <div className="workspace-layout">
        {state.workspaces.length > 0 && <aside className="workspace-list">
          {state.workspaces.map((item) => (
            <Button type="button" className={item.id === workspace?.id ? "is-active" : ""} key={item.id} onClick={() => state.selectWorkspace(item.id)}>
              <strong>{item.name}</strong><span>{counts.get(item.id) ?? 0} conversations</span>
            </Button>
          ))}
        </aside>}
        {workspace ? (
          <div className="workspace-editor">
            <label className="field"><span>Name</span><Input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /></label>
            <label className="field"><span>Description</span><Textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What belongs here?" /></label>
            <label className="field"><span>Instructions</span><Textarea rows={8} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Guidance applied to conversations in this workspace." /></label>
            <div className="field">
              <span>Preferred intelligence</span>
              <SelectControl
                label="Preferred intelligence"
                value={preferenceValue}
                options={[
                  { value: "", label: "Use global default", detail: "Follow the app preference" },
                  ...(workspace.preference?.modelId && !state.models.some((model) => modelKey(model) === preferenceKey(workspace.preference))
                    ? [{ value: preferenceKey(workspace.preference), label: "Saved model unavailable", detail: "Keep this preference or choose another model" }] : []),
                  ...state.models.filter((model) => model.providerId !== "openai-codex" || workspace.preference?.providerId === "openai-codex" || state.defaultPreference.providerId === "openai-codex").map((model) => ({
                    value: modelKey(model),
                    label: model.displayName,
                    detail: model.providerId === "openai-chatgpt" ? "ChatGPT plan" : model.providerId === "openai-api" ? "OpenAI API" : model.location === "remote" ? "Codex (legacy)" : "Local runtime"
                  }))
                ]}
                onChange={setPreferenceValue}
              />
              <small>Conversations inherit this unless you explicitly choose another model.</small>
            </div>
            <div className="button-row">
              <Button className="primary-button" type="button" disabled={deleting} onClick={save}>Save changes</Button>
              {confirmDelete ? (
                <div className="inline-confirm"><span>Delete this workspace and its imported copies?</span><Button type="button" disabled={deleting} onClick={() => void remove()}>{deleting ? "Deleting…" : "Delete"}</Button><Button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)}>Keep</Button></div>
              ) : <Button className="danger-button" type="button" disabled={deleting} onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Delete workspace</Button>}
            </div>
            {error && <p className="inline-error" role="alert">{error}</p>}
            <section className="home-panel" aria-label="Workspace conversations">
              <header>
                <h2>Conversations</h2>
                <Button type="button" disabled={deleting} onClick={() => state.createConversation(workspace.id)}>
                  <Plus size={13} /> New conversation
                </Button>
              </header>
              {conversations.length ? conversations.map((conversation) => (
                <ConversationRow key={conversation.id} conversation={conversation} />
              )) : <p className="section-empty">Start a conversation with this workspace’s instructions and preferred intelligence.</p>}
            </section>
          </div>
        ) : <div className="workspace-blank">
          <h2>{state.workspaces.length ? "Select a workspace" : "No workspaces yet"}</h2>
          <p>{state.workspaces.length
            ? "Choose a workspace to review its conversations and instructions."
            : "Create a workspace to keep related conversations, instructions and sources together."}</p>
        </div>}
      </div>
    </ScrollSurface>
  );
}
