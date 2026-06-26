import { createAnthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";

const DEFAULT_MODEL = "claude-sonnet-4-6";

/**
 * Returns the Claude chat model. Only an Anthropic API key is required.
 * Override the model with LLM_MODEL (e.g. claude-haiku-4-5 for cheaper/faster).
 */
export function getChatModel(): LanguageModel {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add your Claude API key to .env (see .env.example)."
    );
  }
  const model = process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;
  return createAnthropic({ apiKey })(model);
}
