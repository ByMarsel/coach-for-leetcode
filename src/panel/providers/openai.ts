import OpenAI from 'openai';
import { translator } from '../../shared/i18n.ts';
import type { Translate } from '../../shared/i18n.ts';
import type { Provider } from '../../shared/types.ts';
import { describeFailure, turnText } from '../chat.ts';
import type { AskOutcome, CallArgs, CompleteArgs, CompleteOutcome } from '../chat.ts';

// The setup card's key check, as for Anthropic: only a 401 from the model list rejects the key.
export async function openAIKeyAccepted(apiKey: string, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${apiKey}` }, signal });
    return response.status !== 401;
  } catch {
    return true;
  }
}

export function describeOpenAIError(t: Translate, provider: Provider, err: unknown): string {
  if (err instanceof OpenAI.APIError) {
    return describeFailure(t, {
      provider,
      status: err.status,
      message: err.message,
      connection: err instanceof OpenAI.APIConnectionError,
    });
  }
  return err instanceof Error ? err.message : String(err);
}

// Models without reasoning reject the parameter; such a request is sent once more without it.
export function rejectsReasoning(err: unknown): boolean {
  return err instanceof OpenAI.BadRequestError && /reasoning/i.test(err.message);
}

export async function askOpenAI(args: CallArgs, withReasoning = true): Promise<AskOutcome> {
  const { settings, chat, userText, onText, signal, onSpend } = args;
  const t = translator(settings.uiLang);
  const client = new OpenAI({ apiKey: settings.keys.openai, dangerouslyAllowBrowser: true });
  let partial = '';
  try {
    const stream = client.responses.stream(
      {
        model: settings.models.openai,
        instructions: chat.system,
        input: [
          ...chat.turns.map((t) => ({ role: t.role, content: turnText(t) })),
          { role: 'user' as const, content: userText },
        ],
        ...(withReasoning ? { reasoning: { effort: settings.effort } } : {}),
        store: false,
      },
      { signal },
    );
    stream.on('response.output_text.delta', (event) => {
      partial += event.delta;
      onText(partial);
    });
    const final = await stream.finalResponse();
    onSpend?.(null);
    const parts = final.output.flatMap((item) => (item.type === 'message' ? item.content : []));
    const refusal = parts.flatMap((p) => (p.type === 'refusal' ? [p.refusal] : [])).join('');
    const reason = final.incomplete_details?.reason;
    if (refusal || reason === 'content_filter') {
      return { kind: 'refusal', message: t('refused', { detail: refusal ? ` (${refusal})` : '' }), partial };
    }
    if (final.status === 'failed') {
      return {
        kind: 'error',
        message: t('errProvider', { provider: 'OpenAI', message: final.error?.message ?? final.status }),
        partial,
      };
    }
    const text = parts.flatMap((p) => (p.type === 'output_text' ? [p.text] : [])).join('');
    return {
      kind: 'answer',
      turn: { role: 'assistant', text },
      note: null,
      truncated: final.status === 'incomplete',
    };
  } catch (err) {
    if (signal.aborted) return { kind: 'aborted', partial };
    if (withReasoning && partial === '' && rejectsReasoning(err)) return askOpenAI(args, false);
    return { kind: 'error', message: describeOpenAIError(t, 'openai', err), partial };
  }
}

export async function completeOpenAI(args: CompleteArgs, withReasoning = true): Promise<CompleteOutcome> {
  const { settings, model, effort, system, user, signal, onSpend } = args;
  const t = translator(settings.uiLang);
  const client = new OpenAI({ apiKey: settings.keys.openai, dangerouslyAllowBrowser: true });
  try {
    const final = await client.responses
      .stream(
        { model, instructions: system, input: user, ...(withReasoning ? { reasoning: { effort } } : {}), store: false },
        { signal },
      )
      .finalResponse();
    onSpend?.(null);
    if (final.status === 'failed') {
      return { ok: false, message: t('errProvider', { provider: 'OpenAI', message: final.error?.message ?? final.status }) };
    }
    const parts = final.output.flatMap((item) => (item.type === 'message' ? item.content : []));
    if (parts.some((p) => p.type === 'refusal')) return { ok: false, message: t('refused', { detail: '' }) };
    return { ok: true, text: parts.flatMap((p) => (p.type === 'output_text' ? [p.text] : [])).join('') };
  } catch (err) {
    if (withReasoning && rejectsReasoning(err)) return completeOpenAI(args, false);
    return { ok: false, message: describeOpenAIError(t, 'openai', err) };
  }
}
