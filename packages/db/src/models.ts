// Dependency-free model metadata, importable from client components.
//
// This lives in its own module (not schema.ts) so the web app can import the
// runtime `LLM_MODELS` value via the `@sigil/db/models` subpath WITHOUT pulling
// in the package index — which re-exports `database.ts` and its Node-only `pg`
// pool, and would break the browser bundle (`Can't resolve 'net'/'tls'`).
//
// Single source of truth for the agent model picker: the web (dropdown + node
// label) and the worker (OpenRouter slug map) both derive from this, so the
// frontend and backend can't drift on which models exist. `tier` reflects
// whether the model runs on a free OpenRouter tier or only on paid credits.
export const LLM_MODELS = [
  { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite", tier: "paid" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", tier: "paid" },
  { id: "deepseek-v3.2", label: "DeepSeek V3.2", tier: "paid" },
  { id: "gpt-4.1-mini", label: "GPT-4.1 Mini", tier: "paid" },
] as const;

export type LlmModelId = (typeof LLM_MODELS)[number]["id"];
