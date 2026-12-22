// ── User settings (persisted in localStorage) ─────────────────────────────────

const MODEL_KEY = 'lumina-chat-model';

/** Curated OpenRouter chat models. First entry is the default. */
export const CHAT_MODELS = [
  { id: 'openai/gpt-4o-mini', label: 'GPT-4o mini', hint: 'Fast · reliable' },
  { id: 'google/gemini-3.8-flash', label: 'Gemini 3.8 Flash', hint: 'Fast · long context' },
  { id: 'openai/gpt-4o', label: 'GPT-4o', hint: 'Strong reasoning' },
  { id: 'anthropic/claude-sonnet-4.6', label: 'Claude Sonnet 4.6', hint: 'Great writing' },
  { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B', hint: 'Open model' },
];

export const DEFAULT_CHAT_MODEL = CHAT_MODELS[0].id;

const VALID_MODEL_IDS = new Set(CHAT_MODELS.map((m) => m.id));

export function getChatModel() {
  try {
    const saved = localStorage.getItem(MODEL_KEY);
    return saved && VALID_MODEL_IDS.has(saved) ? saved : DEFAULT_CHAT_MODEL;
  } catch {
    return DEFAULT_CHAT_MODEL;
  }
}

export function setChatModel(id) {
  try {
    const next = id && VALID_MODEL_IDS.has(id) ? id : DEFAULT_CHAT_MODEL;
    localStorage.setItem(MODEL_KEY, next);
  } catch {
    /* ignore */
  }
}
