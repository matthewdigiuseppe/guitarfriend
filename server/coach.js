// Asks Claude on behalf of the page. The page validates what comes back; this file only gets it safely there.
import Anthropic from '@anthropic-ai/sdk';
import { ASK_SCHEMA, COMPOSE_SCHEMA, askPrompt, composePrompt } from '../public/js/coach/prompt.js';

const MODEL = process.env.COACH_MODEL ?? 'claude-opus-5-6';
let client;
export function setClient(c) { client = c; }
function getClient() { client ??= new Anthropic(); return client; }

let readiness = null;
/** Finds out whether credentials exist without spending tokens. Rechecked every few minutes. */
export async function coachReady() {
  if (readiness && Date.now() - readiness.at < 300000) return readiness.ok;
  let ok = false;
  try { await getClient().models.retrieve(MODEL); ok = true; } catch (e) { if (e instanceof Anthropic.APIConnectionError) return false; }
  readiness = { ok, at: Date.now() };
  return ok;
}

const fail = (code, http = 502) => Object.assign(new Error(code), { code, http });

export async function answer({ mode, question, context, request, inst, level, style }) {
  const compose = mode === 'compose';
  const asked = compose ? request : question;
  if (typeof asked !== 'string' || !asked.trim()) throw fail('invalid_request', 400);
  let msg;
  try {
    msg = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: compose ? 'medium' : 'low', format: { type: 'json_schema', schema: compose ? COMPOSE_SCHEMA : ASK_SCHEMA } },
      // If a safety filter declines by mistake, the API retries on its default fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: compose ? composePrompt({ request, inst, level, style }) : askPrompt({ question, context }) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw fail('not_granted', 401);
    if (e instanceof Anthropic.RateLimitError) throw fail('rate_limited', 429);
    if (e instanceof Anthropic.APIConnectionError) throw fail('network');
    if (e instanceof Anthropic.APIError) throw Object.assign(fail(e.status === 529 ? 'rate_limited' : 'upstream_error'), { message: e.message });
    throw e;
  }
  if (msg.stop_reason === 'refusal') throw fail('refused');
  if (msg.stop_reason !== 'end_turn') throw fail('invalid_json');
  const text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try { return JSON.parse(text); } catch { throw fail('invalid_json'); }
}
