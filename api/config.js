// Returns whether a server-side OpenRouter key is configured.
// Never exposes the key itself to the browser.

export async function GET() {
  const serverManagedKey = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  return Response.json(
    { serverManagedKey },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
