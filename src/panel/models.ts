import OpenAI from 'openai';
import { OPENROUTER_BASE_URL } from './providers/openrouter.ts';

// Prices are USD per million tokens, or null where the provider does not publish them.
export interface ModelOption {
  id: string;
  name: string;
  input: number | null;
  output: number | null;
}

export function plainOptions(ids: readonly string[]): ModelOption[] {
  return ids.map((id) => ({ id, name: id, input: null, output: null }));
}

const NOT_FOR_CHAT = /(audio|realtime|transcribe|tts|whisper|image|dall-e|embedding|moderation|search|davinci|babbage)/;

export function chatModelIds(ids: readonly string[]): string[] {
  return [...new Set(ids)].filter((id) => /^(gpt-|o\d|chatgpt-)/.test(id) && !NOT_FOR_CHAT.test(id)).sort();
}

function perMillion(price: unknown): number | null {
  const n = typeof price === 'string' || typeof price === 'number' ? Number(price) : Number.NaN;
  return Number.isFinite(n) && n >= 0 ? n * 1_000_000 : null;
}

// The catalogue is public; cheapest first, so a budget model is easy to spot.
export function openRouterOptions(data: unknown): ModelOption[] {
  const list = (data as { data?: unknown } | null)?.data;
  if (!Array.isArray(list)) return [];
  const options: ModelOption[] = [];
  for (const item of list as {
    id?: unknown;
    name?: unknown;
    pricing?: { prompt?: unknown; completion?: unknown };
    architecture?: { output_modalities?: unknown };
  }[]) {
    if (typeof item?.id !== 'string' || !/^[~\w.-]+\/[\w.:~-]+$/.test(item.id)) continue;
    // A coach needs plain text out; audio, image and video generators and batch-only variants do not fit.
    const outputs = item.architecture?.output_modalities;
    if (Array.isArray(outputs) && (outputs.length !== 1 || outputs[0] !== 'text')) continue;
    if (item.id.endsWith(':batch')) continue;
    options.push({
      id: item.id,
      name: typeof item.name === 'string' ? item.name : item.id,
      input: perMillion(item.pricing?.prompt),
      output: perMillion(item.pricing?.completion),
    });
  }
  const cost = (o: ModelOption) => (o.input === null || o.output === null ? Number.POSITIVE_INFINITY : o.input + o.output);
  return options.sort((x, y) => cost(x) - cost(y) || x.id.localeCompare(y.id));
}

// A model OpenRouter lists at $0 in and out; unpriced ones do not count.
export function isFreeOption(o: ModelOption): boolean {
  return o.input === 0 && o.output === 0;
}

// Every word must appear in the id or the name, so "sonnet 5.5" finds "anthropic/claude-sonnet-5.5".
export function filterModelOptions(options: readonly ModelOption[], query: string): ModelOption[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...options];
  return options.filter((o) => {
    const text = `${o.id} ${o.name}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export async function fetchOpenRouterOptions(signal: AbortSignal): Promise<ModelOption[]> {
  const response = await fetch(`${OPENROUTER_BASE_URL}/models`, { signal });
  if (!response.ok) return [];
  return openRouterOptions(await response.json());
}

// Ollama and LM Studio list what is installed; embedding models cannot chat.
export function localModelIds(data: unknown): string[] {
  const list = (data as { data?: unknown } | null)?.data;
  if (!Array.isArray(list)) return [];
  const ids = (list as { id?: unknown }[]).flatMap((m) => (typeof m?.id === 'string' ? [m.id] : []));
  return [...new Set(ids)].filter((id) => !/embed/i.test(id)).sort();
}

export async function fetchLocalModelIds(baseUrl: string, signal: AbortSignal): Promise<string[]> {
  const response = await fetch(`${baseUrl}/models`, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return localModelIds(await response.json());
}

export async function fetchOpenAIModelIds(apiKey: string, signal: AbortSignal): Promise<string[]> {
  const client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 0 });
  const ids: string[] = [];
  for await (const model of client.models.list({ signal })) ids.push(model.id);
  return chatModelIds(ids);
}
