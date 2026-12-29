import { ArrowRight, MessageSquareText } from "lucide-react";
import type { Conversation } from "@void-mind/mind-core";
import { useMindStore } from "../stores/mind-store";
import { Button } from "./Controls";

const dateFormat = new Intl.DateTimeFormat();

export function ConversationRow({ conversation }: { conversation: Conversation }) {
  const select = useMindStore((state) => state.selectConversation);
  // Legacy imports use the Unix epoch when the original date is missing.
  const updated = Date.parse(conversation.updatedAt);
  return (
    <Button className="home-row" type="button" onClick={() => select(conversation.id)}>
      <MessageSquareText size={15} />
      <span>
        <strong>{conversation.title}</strong>
        <small>{updated > 0 ? dateFormat.format(updated) : "Date unavailable"}</small>
      </span>
      <ArrowRight size={14} />
    </Button>
  );
}
