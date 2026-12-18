const assert = require("node:assert/strict");
const { test } = require("node:test");

process.env.CHEAPER_INFERENCE_API_KEY = "test-key";
process.env.OPENAI_API_KEY = "unrelated";
process.env.CHEAPER_INFERENCE_LLM_MODEL = "vendor/chat";
process.env.CHEAPER_INFERENCE_USE_STREAM = "true";
process.env.CONTEXT_AUTO_COMPACT_ENABLED = "false";
process.env.USE_CAPTURED_IMAGE_IN_CHAT = "false";

const requests = [];
const openai = require("openai");
require.cache[require.resolve("openai")].exports = {
  ...openai,
  OpenAI: class {
    constructor(options) {
      this.chat = { completions: { create: async (request) => {
        requests.push({ options, request });
        return [{ choices: [{ delta: { content: "hello" } }] }];
      } } };
    }
  },
};

test("voice chat uses the selected model and dedicated key", async () => {
  const provider = require("../dist/cloud-api/cheaper-inference/cheaper-inference-llm").default;
  let text = "";
  let ends = 0;
  await provider.chatWithLLMStream(
    [{ role: "user", content: "hi" }],
    (part) => { text += part; },
    () => { ends++; },
  );
  assert.equal(text, "hello");
  assert.equal(ends, 1);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].options.baseURL, "https://api.cheaperinference.com/v1");
  assert.equal(requests[0].options.apiKey, "test-key");
  assert.equal(requests[0].request.model, "vendor/chat");
  assert.equal(requests[0].request.stream, true);
});

test("App Studio uses the same endpoint and respects its own model override", () => {
  const { compatibleProviders, codingModelName } = require("../dist/core/app-studio/coding-model-config");
  assert.deepEqual(compatibleProviders.get("cheaper-inference"), [
    "CHEAPER_INFERENCE_API_KEY", "https://api.cheaperinference.com/v1",
  ]);
  delete process.env.CODING_LLM_MODEL;
  assert.equal(codingModelName("cheaper-inference"), "vendor/chat");
  process.env.CODING_LLM_MODEL = "another/model";
  assert.equal(codingModelName("cheaper-inference"), "another/model");
});
