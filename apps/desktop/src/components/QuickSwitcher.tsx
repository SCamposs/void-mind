import { Dialog } from "@base-ui/react/dialog";
import { Button, Input } from "./Controls";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMindStore, type AppSection } from "../stores/mind-store";

const destinations: Array<{ id: AppSection; label: string }> = [
  { id: "home", label: "Home" },
  { id: "conversations", label: "Conversations" },
  { id: "workspaces", label: "Workspaces" },
  { id: "knowledge", label: "Knowledge" },
  { id: "models", label: "Intelligence" },
  { id: "settings", label: "Settings" }
];

export function QuickSwitcher() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const conversations = useMindStore((state) => state.conversations);
  const workspaces = useMindStore((state) => state.workspaces);
  const selectWorkspace = useMindStore((state) => state.selectWorkspace);
  const createConversation = useMindStore((state) => state.createConversation);
  const selectedWorkspaceId = useMindStore((state) => state.selectedWorkspaceId);
  const selectConversation = useMindStore((state) => state.selectConversation);
  const setSection = useMindStore((state) => state.setSection);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.repeat || event.defaultPrevented) return;
      if (!(event.ctrlKey || event.metaKey)) {
        if (event.key === "Escape") setOpen(false);
        return;
      }
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key.toLowerCase() === "n") {
        setOpen(false);
        event.preventDefault();
        createConversation(selectedWorkspaceId ?? undefined);
      } else if (event.key === ",") {
        event.preventDefault();
        setOpen(false);
        setSection("settings");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createConversation, selectedWorkspaceId, setSection]);

  const normalized = query.trim().toLocaleLowerCase();
  const matchingDestinations = destinations.filter((item) => item.label.toLocaleLowerCase().includes(normalized));
  const matchingConversations = useMemo(
    () => open ? conversations.filter((item) => item.title.toLocaleLowerCase().includes(normalized)).slice(0, 6) : [],
    [open, conversations, normalized]
  );
  const matchingWorkspaces = useMemo(
    () => open ? workspaces.filter((item) => item.name.toLocaleLowerCase().includes(normalized)).slice(0, 6) : [],
    [open, workspaces, normalized]
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal>
      <Dialog.Backdrop className="switcher-backdrop" />
      <Dialog.Popup className="quick-switcher" initialFocus={input} aria-label="Quick switcher"
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
          if (!["Enter", "ArrowDown", "ArrowUp"].includes(event.key)) return;
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".switcher-results button"));
          const searching = event.target === input.current;
          if (searching && event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) buttons[0]?.click();
            return;
          }
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          const index = buttons.findIndex((button) => event.target === button);
          if (!searching && index < 0) return;
          event.preventDefault();
          const next = event.key === "ArrowDown" ? index + 1 : searching ? buttons.length - 1 : index - 1;
          (buttons[next] ?? input.current)?.focus();
        }}>
        <label><Search size={16} /><Input aria-label="Search destinations, workspaces, and conversations" ref={input} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Go to…" /><Button type="button" onClick={() => setOpen(false)} aria-label="Close"><X size={15} /></Button></label>
        <div className="switcher-results">
          {!matchingDestinations.length && !matchingWorkspaces.length && !matchingConversations.length &&
            <p role="status">No matches found.</p>}
          {matchingDestinations.length > 0 && <span>Navigate</span>}
          {matchingDestinations.map((item) => <Button type="button" key={item.id} onClick={() => { setSection(item.id); setOpen(false); }}>{item.label}</Button>)}
          {matchingWorkspaces.length > 0 && <span>Workspaces</span>}
          {matchingWorkspaces.map((item) => <Button type="button" key={item.id} onClick={() => { selectWorkspace(item.id); setSection("workspaces"); setOpen(false); }}>{item.name}</Button>)}
          {matchingConversations.length > 0 && <span>Conversations</span>}
          {matchingConversations.map((item) => <Button type="button" key={item.id} onClick={() => { selectConversation(item.id); setOpen(false); }}>{item.title}</Button>)}
        </div>
      </Dialog.Popup>
    </Dialog.Portal></Dialog.Root>
  );
}
