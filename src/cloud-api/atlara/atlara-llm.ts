import dotenv from "dotenv";
import { createCompatibleLLM } from "../openai/compatible-llm";
import { proxyFetch } from "../proxy-fetch";

dotenv.config();

const atlaraModel = process.env.ATLARA_LLM_MODEL || "DeepSeek-V4.1-Flash";
let atlaraModelContextCache: Record<string, number> | null = null;

const resolveAtlaraContextWindow = async (): Promise<number | undefined> => {
  if (!atlaraModelContextCache) {
    atlaraModelContextCache = {};
    // The public catalogue needs no key; /v1/models does.
    const url = "https://api.atlara.ai/v1/model-catalogue";
    try {
      const response = await proxyFetch(url, {
        signal: AbortSignal.timeout(10_000),
      } as any);
      const payload = await response.json();
      for (const modelInfo of payload?.data || []) {
        const contextLength = Number(modelInfo?.context_window);
        if (modelInfo?.model_id && Number.isFinite(contextLength) && contextLength > 0) {
          atlaraModelContextCache[modelInfo.model_id] = contextLength;
        }
      }
    } catch (error: any) {
      console.log(`[Atlara] Could not load ${url}:`, error.message);
    }
  }
  return atlaraModelContextCache[atlaraModel];
};

export default createCompatibleLLM({
  provider: "atlara",
  envPrefix: "ATLARA",
  baseURL: "https://api.atlara.ai/v1",
  model: atlaraModel,
  contextWindowResolver: resolveAtlaraContextWindow,
});
