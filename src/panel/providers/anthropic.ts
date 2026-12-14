import Anthropic from '@anthropic-ai/sdk';
import { translator } from '../../shared/i18n.ts';
import type { Translate } from '../../shared/i18n.ts';
import { assistantText, fallbackBetas, sanitizeAssistantContent } from '../../shared/logic.ts';
import { claudeCost } from '../../shared/pricing.ts';
import { describeFailure, turnText } from '../chat.ts';
import type { AskOutcome, CallArgs, ChatTurn, CompleteArgs, CompleteOutcome } from '../chat.ts';

// A backstop, not a knob: billing and rate limits count only generated tokens.
export const MAX_TOKENS = 64_000;

// The setup card's key check: the model list answers 401 to a wrong key and costs nothing.
// Anything but 401, a dropped connection included, lets the key through; the chat reports real trouble later.
export async function anthropicKeyAccepted(apiKey: string, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch('https://api.anthropic.com/v1/models?limit=1', {
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      signal,
    });
    return response.status !== 401;
  } catch {
    return true;
  }
}

function toMessage(turn: ChatTurn): Anthropic.Beta.BetaMessageParam {
  if (turn.role === 'assistant' && turn.anthropic) return { role: 'assistant', content: turn.anthropic };
  return { role: turn.role, content: turnText(turn) };
}

function fallbackNote(t: Translate, message: Anthropic.Beta.BetaMessage): string | null {
  const fallback = (message.usage.iterations ?? []).some((it) => it.type === 'fallback_message');
  return fallback ? t('fallbackModel', { model: message.model }) : null;
}

export async function askAnthropic({ settings, chat, userText, onText, signal, onSpend }: CallArgs): Promise<AskOutcome> {
  const t = translator(settings.uiLang);
  const client = new Anthropic({ apiKey: settings.keys.anthropic, dangerouslyAllowBrowser: true });
  const model = settings.models.anthropic;
  const { betas, fallbacks } = fallbackBetas(model);
  let partial = '';
  try {
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: MAX_TOKENS,
        cache_control: { type: 'ephemeral' },
        system: chat.system,
        messages: [...chat.turns.map(toMessage), { role: 'user', content: userText }],
        thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } },
        output_config: { effort: settings.effort },
        betas: ['thinking-binding-controls-2026-08-01', ...betas],
        ...(fallbacks ? { fallbacks } : {}),
      },
      { signal },
    );
    stream.on('text', (delta) => {
      partial += delta;
      onText(partial);
    });
    const final = await stream.finalMessage();
    // A fallback bills two models; without both prices the total is unknown.
    const fellBack = (final.usage.iterations ?? []).some((it) => it.type === 'fallback_message');
    onSpend?.(fellBack ? null : claudeCost(final.model, final.usage));
    if (final.stop_reason === 'refusal') {
      const category = final.stop_details?.category;
      return { kind: 'refusal', message: t('refused', { detail: category ? ` (${category})` : '' }), partial };
    }
    return {
      kind: 'answer',
      turn: { role: 'assistant', text: assistantText(final.content), anthropic: sanitizeAssistantContent(final.content) },
      note: fallbackNote(t, final),
      truncated: final.stop_reason === 'max_tokens',
    };
  } catch (err) {
    if (signal.aborted) return { kind: 'aborted', partial };
    if (err instanceof Anthropic.APIError) {
      return {
        kind: 'error',
        message: describeFailure(t, {
          provider: 'anthropic',
          status: err.status,
          message: err.message,
          connection: err instanceof Anthropic.APIConnectionError,
        }),
        partial,
      };
    }
    return { kind: 'error', message: err instanceof Error ? err.message : String(err), partial };
  }
}

function anthropicFailure(t: Translate, err: unknown): string {
  if (err instanceof Anthropic.APIError) {
    return describeFailure(t, {
      provider: 'anthropic',
      status: err.status,
      message: err.message,
      connection: err instanceof Anthropic.APIConnectionError,
    });
  }
  return err instanceof Error ? err.message : String(err);
}

export async function completeAnthropic({ settings, model, effort, thinking, system, user, signal, onSpend }: CompleteArgs): Promise<CompleteOutcome> {
  const t = translator(settings.uiLang);
  const client = new Anthropic({ apiKey: settings.keys.anthropic, dangerouslyAllowBrowser: true });
  try {
    const final = await client.messages
      .stream(
        {
          model,
          max_tokens: MAX_TOKENS,
          system,
          messages: [{ role: 'user', content: user }],
          thinking: thinking ? { type: 'adaptive' } : { type: 'disabled' },
          output_config: { effort },
        },
        { signal },
      )
      .finalMessage();
    onSpend?.(claudeCost(final.model, final.usage));
    if (final.stop_reason === 'refusal') return { ok: false, message: t('refused', { detail: '' }) };
    const text = final.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    return { ok: true, text };
  } catch (err) {
    return { ok: false, message: anthropicFailure(t, err) };
  }
}
