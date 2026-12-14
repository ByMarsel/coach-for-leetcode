import type { Settings } from '../shared/types.ts';
import type { AskOutcome, ChatState, CompleteArgs, CompleteOutcome, PendingStatus } from './chat.ts';
import { askAnthropic, completeAnthropic } from './providers/anthropic.ts';
import { askOpenAI, completeOpenAI } from './providers/openai.ts';
import { askLocal, completeLocal } from './providers/local.ts';
import { askOpenRouter, completeOpenRouter } from './providers/openrouter.ts';

export class CoachRequest {
  private readonly controller = new AbortController();

  abort(): void {
    this.controller.abort();
  }

  run(
    settings: Settings,
    chat: ChatState,
    userText: string,
    onText: (textSoFar: string) => void,
    onSpend?: (usd: number | null) => void,
    onStatus?: (status: PendingStatus) => void,
  ): Promise<AskOutcome> {
    const args = { settings, chat, userText, onText, onStatus, signal: this.controller.signal, onSpend };
    switch (settings.provider) {
      case 'anthropic':
        return askAnthropic(args);
      case 'openai':
        return askOpenAI(args);
      case 'openrouter':
        return askOpenRouter(args);
      case 'local':
        return askLocal(args);
    }
  }
}

export function complete(args: CompleteArgs): Promise<CompleteOutcome> {
  switch (args.settings.provider) {
    case 'anthropic':
      return completeAnthropic(args);
    case 'openai':
      return completeOpenAI(args);
    case 'openrouter':
      return completeOpenRouter(args);
    case 'local':
      return completeLocal(args);
  }
}
