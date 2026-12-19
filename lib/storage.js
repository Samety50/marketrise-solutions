// Supabase Data API access restricted to Vercel's server-side functions.
// Uses the modern sb_secret_* key (legacy service_role JWTs also work).
function config() {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!base || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base) || !key) {
    throw new Error('SUPABASE_URL or SUPABASE_SECRET_KEY not configured');
  }
  return {base, key};
}

export async function rpc(functionName, payload, {timeout=9000}={}) {
  const {base,key}=config();
  const r = await fetch(`${base}/rest/v1/rpc/${functionName}`, {
    method:'POST',
    headers: {'apikey':key,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify(payload),
    signal:AbortSignal.timeout(timeout)
  });
  if (!r.ok) {
    // Never reveal provider responses to the browser: they could contain private implementation details.
    const raw = (await r.text()).slice(0,400);
    console.error('Supabase RPC error', functionName, r.status, raw);
    throw new Error(`Database request failed (${r.status})`);
  }
  // PostgREST uses 204 No Content for RPCs returning void (status updates).
  if (r.status === 204) return null;
  try { return await r.json(); }
  catch (error) { if (error instanceof SyntaxError) return null; throw error; }
}
