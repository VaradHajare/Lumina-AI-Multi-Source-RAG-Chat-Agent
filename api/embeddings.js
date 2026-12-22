// Server-side OpenRouter embeddings proxy.
// Keeps OPENROUTER_API_KEY strictly on the server — never bundled into client JS.

const OPENROUTER_EMBED_URL = 'https://openrouter.ai/api/v1/embeddings';
const EMBED_MODEL = 'openai/text-embedding-3-small';
const MAX_BATCH_SIZE = 128;

export async function POST(request) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    console.error('[api/embeddings] OPENROUTER_API_KEY is not configured');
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

  const input = Array.isArray(body?.input)
    ? body.input.filter((x) => typeof x === 'string')
    : typeof body?.input === 'string'
      ? [body.input]
      : [];

  if (!input.length || input.length > MAX_BATCH_SIZE) {
    return Response.json(
      { error: { message: `input must contain between 1 and ${MAX_BATCH_SIZE} strings.` } },
      { status: 400 }
    );
  }

  const referer = request.headers.get('origin') || 'https://lumina-ai-rho-tawny.vercel.app';

  try {
    const upstream = await fetch(OPENROUTER_EMBED_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': referer,
        'X-OpenRouter-Title': 'Lumina',
      },
      body: JSON.stringify({
        model: EMBED_MODEL,
        input,
        encoding_format: 'float',
      }),
      signal: request.signal,
    });

    const data = await upstream.text();
    if (!upstream.ok) {
      console.error(`[api/embeddings] OpenRouter error ${upstream.status}:`, data.slice(0, 300));
    }

    return new Response(data || JSON.stringify({ error: { message: `HTTP ${upstream.status}` } }), {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      return new Response(null, { status: 499 });
    }
    console.error('[api/embeddings] Upstream request failed:', err);
    return Response.json(
      { error: { message: 'Failed to reach OpenRouter embeddings upstream.' } },
      { status: 502 }
    );
  }
}
