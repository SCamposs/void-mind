import { resolveProviderPreference, type Conversation, type Workspace, type ModelDescriptor, type ProviderPreference } from "@void-mind/mind-core";
import type {
  CodexAccountState,
  CodexRuntimeStatus,
  ProviderHealth
} from "@void-mind/providers";
import { connectionAvailable, type ConnectionStatus } from "@void-mind/providers";

type ProviderAvailabilityState = {
  models: ModelDescriptor[];
  codexStatus: CodexRuntimeStatus | null;
  codexAccount: CodexAccountState | null;
  providerHealth: ProviderHealth | null;
  connections?: ConnectionStatus | null;
};

export function availableProviderIds(state: ProviderAvailabilityState): string[] {
  const providers = new Set<string>();
  for (const provider of ["openai-chatgpt", "openai-api"] as const) {
    if (connectionAvailable(state.connections, provider) && state.models.some((m) => m.providerId === provider)) providers.add(provider);
  }
  const hasCodexModel = state.models.some((model) => model.providerId === "openai-codex");
  const hasLocalModel = state.models.some((model) => model.providerId === "void-local");

  if (state.codexStatus?.running && state.codexAccount?.state === "connected" && hasCodexModel) {
    providers.add("openai-codex");
  }
  if (state.providerHealth?.ok && hasLocalModel) {
    providers.add("void-local");
  }

  return [...providers];
}

export function modelKey(model: Pick<ModelDescriptor, "providerId" | "id">) {
  return JSON.stringify([model.providerId, model.id]);
}

export function preferenceKey(preference?: ProviderPreference) {
  return preference?.modelId ? modelKey({ providerId: preference.providerId, id: preference.modelId }) : "";
}

export function resolveIntelligence(
  state: ProviderAvailabilityState & { defaultPreference: ProviderPreference; selectedModelId: string | null },
  workspace?: Workspace,
  conversation?: Conversation
) {
  const resolution = resolveProviderPreference({
    conversation,
    workspace,
    global: state.defaultPreference,
    availableProviderIds: availableProviderIds(state),
    availableModelIds: state.models.map((model) => model.id)
  });
  const { providerId, modelId } = resolution.preference;
  const catalog = state.models.filter((model) => model.providerId === providerId);
  const model = modelId !== undefined
    ? catalog.find((item) => item.id === modelId)
    : catalog.find((item) => item.id === state.selectedModelId) ?? catalog.find((item) => item.isDefault);
  return { ...resolution, modelAvailable: Boolean(model), model: resolution.available ? model : undefined };
}
