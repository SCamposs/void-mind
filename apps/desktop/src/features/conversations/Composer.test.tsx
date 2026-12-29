import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Composer } from "./Composer";

afterEach(cleanup);

it("keeps drafts separate and does not submit while composing text", () => {
  const onSend = vi.fn();
  const composer = (draftKey: string) => <Composer draftKey={draftKey} models={[]} disabled={false}
    generating={false} privacyMessage="" onModelChange={vi.fn()} onSend={onSend} onStop={vi.fn()} />;
  const { rerender } = render(composer("first"));
  const field = screen.getByRole("textbox");
  fireEvent.change(field, { target: { value: "first draft" } });
  rerender(composer("second"));
  expect(field).toHaveValue("");
  fireEvent.change(field, { target: { value: "second draft" } });
  rerender(composer("first"));
  expect(field).toHaveValue("first draft");
  fireEvent.keyDown(field, { key: "Enter", isComposing: true });
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.keyDown(field, { key: "Enter" });
  expect(onSend).toHaveBeenCalledWith("first draft");
  expect(field).toHaveValue("");
  rerender(composer("second"));
  expect(field).toHaveValue("second draft");
});
