import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { connectionAvailable, normalizeOpenAIModels, type ConnectionStatus, type ConnectionStreamEvent, type OpenAIBridge, type OpenAIProviderId } from "@void-mind/providers";
import { useMindStore } from "../stores/mind-store";

export const connectionsBridge: OpenAIBridge = {
  status: () => invoke("connections_status"),
  models: (provider) => invoke("connection_models", { provider }),
  generate: (requestId, request) => invoke("connection_generate", { requestId, request }),
  cancel: (requestId) => invoke("connection_cancel", { requestId }),
  subscribe: (listener) => listen<ConnectionStreamEvent>("void-mind://connection-stream", ({ payload }) => listener(payload))
};
let refreshVersion = 0;

export async function refreshConnections(): Promise<ConnectionStatus> {
  const version = ++refreshVersion;
  const status = await connectionsBridge.status();
  if (version !== refreshVersion) return status;

  useMindStore.getState().setConnections(status);
  const providers = ["openai-chatgpt", "openai-api"] as const;
  const results = await Promise.allSettled(providers.map(async (provider) => {
    // Clear the previous account before discovery, even when the new account is offline.
    useMindStore.getState().setProviderModels(provider, []);
    if (!connectionAvailable(status, provider)) return;
    const catalog = await connectionsBridge.models(provider);
    if (version !== refreshVersion) return;
    const models = normalizeOpenAIModels(catalog, provider);
    const current = useMindStore.getState();
    current.setProviderModels(provider, models);
    if (models.length && current.defaultPreference.providerId === provider && !current.defaultPreference.modelId) {
      current.setDefaultPreference({ ...current.defaultPreference, modelId: models[0].id });
    }
  }));
  if (version === refreshVersion) {
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
  }
  return status;
}
export const beginChatGPTLogin = (accountId?: string) => invoke<string>("connection_login", { accountId: accountId ?? null });
export const chatGPTLoginProgress = () => invoke<{ loginId: string; state: "pending" | "success" | "error"; message: string } | null>("connection_login_progress");
export const cancelChatGPTLogin = (loginId: string) => invoke<void>("connection_login_cancel", { loginId });
export const saveAPIKey = (key: string) => invoke<void>("connection_api_save", { key });
export const disconnectConnection = (provider: OpenAIProviderId) => invoke<string | null>("connection_disconnect", { provider });
export const selectChatGPTAccount = (accountId: string) => invoke<void>("connection_select", { accountId });
export const welcomeSeen = () => invoke<void>("connection_welcome_seen");
export const openUsage = () => invoke<void>("connection_usage");
