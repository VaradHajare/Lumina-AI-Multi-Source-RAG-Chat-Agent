// Server-side OpenRouter chat proxy (supports both JSON and SSE streaming).
// Keeps OPENROUTER_API_KEY strictly on the server — never bundled into client JS.

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

const ALLOWED_MODELS = new Set([
  'google/gemini-2.5-flash',
  'openai/gpt-4o-mini',
  'openai/gpt-4o',
  'anthropic/claude-3.5-sonnet',
  'meta-llama/llama-3.3-70b-instruct',
]);

const DEFAULT_MODEL = 'google/gemini-2.5-flash';
const MAX_TOKENS_CAP = 4096;

export async function POST(request) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    console.error('[api/chat] OPENROUTER_API_KEY is not configured');
    return Response.json(
      { error: { message: 'Server OpenRouter API key is not configured.' } },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: { message: 'Invalid JSON request body.' } },
      { status: 400 }
    );
  }

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return Response.json(
      { error: { message: 'Request must include a non-empty messages array.' } },
      { status: 400 }
    );
  }

  const requestedModel = typeof body.model === 'string' ? body.model : DEFAULT_MODEL;
  const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : DEFAULT_MODEL;

  const payload = {
    model,
    messages: body.messages,
    stream: Boolean(body.stream),
  };

  if (typeof body.temperature === 'number' && Number.isFinite(body.temperature)) {
    payload.temperature = Math.max(0, Math.min(2, body.temperature));
  }

  if (typeof body.max_tokens === 'number' && Number.isFinite(body.max_tokens)) {
    payload.max_tokens = Math.max(1, Math.min(MAX_TOKENS_CAP, Math.floor(body.max_tokens)));
  }

  if (body.response_format && typeof body.response_format === 'object') {
    payload.response_format = body.response_format;
  }

  const referer = request.headers.get('origin') || 'https://lumina-ai-rho-tawny.vercel.app';

  try {
    const upstream = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': referer,
        'X-OpenRouter-Title': 'Lumina',
      },
      body: JSON.stringify(payload),
      signal: request.signal,
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      console.error(`[api/chat] OpenRouter error ${upstream.status}:`, errText.slice(0, 300));
      return new Response(errText || JSON.stringify({ error: { message: `HTTP ${upstream.status}` } }), {
        status: upstream.status,
        headers: {
          'Content-Type': upstream.headers.get('content-type') || 'application/json',
          'Cache-Control': 'no-store',
        },
      });
    }

    if (payload.stream) {
      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        },
      });
    }

    const data = await upstream.text();
    return new Response(data, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      return new Response(null, { status: 499 });
    }
    console.error('[api/chat] Upstream request failed:', err);
    return Response.json(
      { error: { message: 'Failed to reach OpenRouter upstream.' } },
      { status: 502 }
    );
  }
}
