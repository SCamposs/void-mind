import { afterEach, expect, it, vi } from "vitest";
import { connectionsBridge, refreshConnections } from "./connections-bridge";
import { useMindStore } from "../stores/mind-store";

afterEach(() => { vi.restoreAllMocks(); });

it("ignores a late model catalog after disconnect", async () => {
  const offline = { accounts: [], apiConnected: false, welcomePending: false };
  vi.spyOn(connectionsBridge, "status")
    .mockResolvedValueOnce({ ...offline, apiConnected: true })
    .mockResolvedValueOnce(offline);
  let finish!: () => void;
  const catalog = new Promise<{ id: string; displayName: string }[]>((resolve) => {
    finish = () => resolve([{ id: "old", displayName: "Previous account" }]);
  });
  const models = vi.spyOn(connectionsBridge, "models").mockReturnValueOnce(catalog);
  const first = refreshConnections();
  await vi.waitFor(() => expect(models).toHaveBeenCalledOnce());
  await refreshConnections();
  finish();
  await first;
  expect(useMindStore.getState().connections).toEqual(offline);
  expect(useMindStore.getState().models.some((item) => item.providerId === "openai-api")).toBe(false);
});
