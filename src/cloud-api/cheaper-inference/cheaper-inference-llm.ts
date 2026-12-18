import dotenv from "dotenv";
import { createCompatibleLLM } from "../openai/compatible-llm";

dotenv.config();

export default createCompatibleLLM({
  provider: "cheaper-inference",
  envPrefix: "CHEAPER_INFERENCE",
  baseURL: "https://api.cheaperinference.com/v1",
  model: process.env.CHEAPER_INFERENCE_LLM_MODEL?.trim() || "gpt-5.4-mini",
});
