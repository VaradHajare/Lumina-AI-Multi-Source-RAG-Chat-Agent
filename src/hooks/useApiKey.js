import { useState, useEffect } from 'react';
import { SERVER_PROXY_KEY } from '../utils/openrouter.js';

const STORAGE_KEY = 'lumina_openrouter_api_key';
const ENV_KEY     = import.meta.env.VITE_OPENROUTER_API_KEY;

function readLocalKey() {
  if (ENV_KEY && ENV_KEY !== 'your_openrouter_api_key_here') return ENV_KEY;
  return localStorage.getItem(STORAGE_KEY) || localStorage.getItem('lumina_groq_api_key') || '';
}

/**
 * Manages the OpenRouter API key.
 * Priority: local .env / localStorage key → server-side /api/* proxy (when configured) → user input.
 */
export function useApiKey() {
  const [apiKey, setApiKeyState] = useState(readLocalKey);
  const [showInput, setShowInput] = useState(false);

  useEffect(() => {
    if (apiKey) return undefined;

    let cancelled = false;
    fetch('/api/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.serverManagedKey) {
          setApiKeyState(SERVER_PROXY_KEY);
          setShowInput(false);
        } else {
          setShowInput(true);
        }
      })
      .catch(() => {
        if (!cancelled) setShowInput(true);
      });

    return () => { cancelled = true; };
  }, [apiKey]);

  const setApiKey = (key) => {
    const trimmed = key.trim();
    setApiKeyState(trimmed);
    if (trimmed) {
      localStorage.setItem(STORAGE_KEY, trimmed);
      localStorage.removeItem('lumina_groq_api_key');
      setShowInput(false);
    }
  };

  const clearApiKey = () => {
    setApiKeyState('');
    localStorage.removeItem(STORAGE_KEY);
    setShowInput(true);
  };

  return { apiKey, setApiKey, clearApiKey, showInput, setShowInput };
}
