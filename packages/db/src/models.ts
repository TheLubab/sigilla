// Dependency-free model metadata, importable from client components.
//
// This lives in its own module (not schema.ts) so the web app can import the
// runtime `LLM_MODELS` value via the `@sigil/db/models` subpath WITHOUT pulling
// in the package index — which re-exports `database.ts` and its Node-only `pg`
// pool, and would break the browser bundle (`Can't resolve 'net'/'tls'`).
//
// Single source of truth for the agent model picker: the web (dropdown + node
// label) and the worker (Qwen Cloud slug map) both derive from this, so the
// frontend and backend can't drift on which models exist.
export const LLM_MODELS = [
  { id: "qwen-turbo", label: "Qwen Turbo", tier: "paid" },
  { id: "qwen-plus",  label: "Qwen Plus",  tier: "paid" },
  { id: "qwen-max",   label: "Qwen Max",   tier: "paid" },
] as const;

export type LlmModelId = (typeof LLM_MODELS)[number]["id"];
