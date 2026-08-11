import { isAiConfigured } from "@/lib/env";
import { OpenRouterProvider } from "@/services/ai/openrouter";
import { RateLimiter } from "@/services/ai/rate-limiter";
import type { AIProvider } from "@/services/ai/types";

let providerInstance: AIProvider | null = null;
let limiterInstance: RateLimiter | null = null;

function createProvider(): AIProvider | null {
  if (!isAiConfigured) return null;
  return new OpenRouterProvider();
}

/**
 * Returns the configured AI provider.
 *
 * The provider layer is intentionally abstract: swap OpenRouter for Claude
 * (Anthropic), GPT (OpenAI), Gemini (Google) etc. by implementing `AIProvider`
 * and returning it here — nothing else in the app changes.
 */
export function getProvider(): AIProvider | null {
  if (!providerInstance) {
    providerInstance = createProvider();
  }
  return providerInstance;
}

export function getRateLimiter(): RateLimiter | null {
  if (!limiterInstance) {
    const provider = getProvider();
    if (!provider) return null;
    limiterInstance = new RateLimiter(provider.limits);
  }
  return limiterInstance;
}

export function resetProvider() {
  providerInstance = null;
  limiterInstance = null;
}

export { isAiConfigured };
