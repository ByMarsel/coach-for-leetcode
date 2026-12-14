// The store rating prompt: a modal that asks whether the coach helps, then offers the store or support.

import { contactMailto } from '../shared/contact.ts';
import type { Translate } from '../shared/i18n.ts';
import {
  NEW_REVIEW_ASK,
  REVIEW_FRESH_MS,
  finishReviewAsk,
  isStoreInstall,
  normalizeReviewAsk,
  reviewUrl,
  shouldAskReview,
  snoozeReviewAsk,
  solvedProblemCount,
} from '../shared/review.ts';
import type { ReviewAsk } from '../shared/review.ts';
import { getHistory, getItem, keys, setItem } from '../shared/storage.ts';

// Let the green Accepted show first.
const SHOW_DELAY_MS = 1500;

type Step = 'ask' | 'yes' | 'no';
// `later` puts the prompt off; every other way out ends it for good.
type Exit = 'rate' | 'support' | 'never' | 'later';

export interface ReviewTarget {
  solvedAt: number | null;
  // The Problem view is on screen.
  visible: boolean;
}

export class ReviewPrompt {
  private readonly storeInstall = isStoreInstall(chrome.runtime.getManifest());
  private readonly title: HTMLElement;
  private ask: ReviewAsk = NEW_REVIEW_ASK;
  private solved = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  // The solve already weighed and turned down, so timer ticks on the same attempt do not reread storage.
  private declinedFor: number | null = null;

  private readonly dialog: HTMLDialogElement;
  private readonly t: () => Translate;
  private readonly target: () => ReviewTarget;

  constructor(dialog: HTMLDialogElement, t: () => Translate, target: () => ReviewTarget) {
    this.dialog = dialog;
    this.t = t;
    this.target = target;
    this.title = dialog.querySelector<HTMLElement>('.ra-title')!;
    for (const a of dialog.querySelectorAll<HTMLAnchorElement>('.ra-store')) a.href = reviewUrl(chrome.runtime.id);
    dialog.querySelector<HTMLAnchorElement>('[data-ra="support"]')!.href = contactMailto('AI Coach for LeetCode feedback');
    dialog.addEventListener('click', (e) => this.onClick(e));
    // Esc puts the prompt off, like ×.
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      void this.exit('later');
    });
  }

  // A new History entry may raise the count for the same solve, so it clears the memo.
  historyChanged(): void {
    this.declinedFor = null;
    this.check();
  }

  // Cheap enough to call on every attempt and view change.
  check(): void {
    if (!this.storeInstall || this.ask.done || this.dialog.open || this.timer !== null) return;
    const target = this.target();
    if (!this.isFresh(target) || target.solvedAt === this.declinedFor) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.open();
    }, SHOW_DELAY_MS);
  }

  relabel(): void {
    this.title.textContent = this.t()('reviewTitle', { n: this.solved });
  }

  private isFresh({ solvedAt, visible }: ReviewTarget): boolean {
    return visible && solvedAt !== null && Date.now() - solvedAt <= REVIEW_FRESH_MS;
  }

  private async open(): Promise<void> {
    const [history, stored] = await Promise.all([getHistory(), getItem<unknown>(keys.reviewAsk)]);
    this.ask = normalizeReviewAsk(stored);
    this.solved = solvedProblemCount(history);
    const target = this.target();
    const ask = shouldAskReview({
      solvedAt: target.solvedAt,
      solved: this.solved,
      ask: this.ask,
      storeInstall: this.storeInstall,
      now: Date.now(),
    });
    if (!ask) this.declinedFor = target.solvedAt;
    if (!ask || !target.visible || this.dialog.open) return;
    this.relabel();
    this.showStep('ask', false);
    this.dialog.showModal();
    // Hold focus on the dialog itself, so no button lights up before anyone touches it; Tab still reaches them all.
    this.dialog.focus();
  }

  private showStep(step: Step, focus = true): void {
    for (const el of this.dialog.querySelectorAll<HTMLElement>('.ra-step')) el.hidden = el.dataset.step !== step;
    if (focus) this.dialog.querySelector<HTMLElement>(`.ra-step[data-step="${step}"] .btn`)?.focus();
  }

  private onClick(e: MouseEvent): void {
    // A click on the blurred backdrop lands on the dialog itself, outside its box.
    if (e.target === this.dialog) {
      const box = this.dialog.getBoundingClientRect();
      const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      if (!inside) void this.exit('later');
      return;
    }
    const choice = (e.target as Element).closest<HTMLElement>('[data-ra]')?.dataset.ra;
    if (choice === 'yes' || choice === 'no') this.showStep(choice);
    // Links keep their default action: the store opens in a new tab, support in the mail app.
    else if (choice === 'rate' || choice === 'support' || choice === 'never' || choice === 'later') void this.exit(choice);
  }

  private async exit(how: Exit): Promise<void> {
    if (!this.dialog.open) return;
    this.dialog.close();
    this.ask = how === 'later' ? snoozeReviewAsk(this.ask, this.solved) : finishReviewAsk(this.ask);
    await setItem(keys.reviewAsk, this.ask);
  }
}
