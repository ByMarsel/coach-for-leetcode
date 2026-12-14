import {
  buildCheckRequest,
  buildRubricRequest,
  checkSystem,
  EMPTY_HOT_COLD,
  normalizeCode,
  parseAssessment,
  parseRubric,
  progressOf,
  RUBRIC_SYSTEM,
  RUBRIC_VERSION,
  shouldCheck,
  CHECK_IDLE_MS,
} from '../shared/hotcold.ts';
import type { Direction, HotColdState, Rubric } from '../shared/hotcold.ts';
import { translator } from '../shared/i18n.ts';
import { getItem, keys, setItem } from '../shared/storage.ts';
import type { Attempt, Problem, Settings } from '../shared/types.ts';
import { complete } from './coach.ts';

const CHECK_MODEL_ANTHROPIC = 'claude-haiku-5-5';
const POLL_MS = 2_000;

export interface HotColdView {
  enabled: boolean;
  busy: boolean;
  progress: number | null;
  direction: Direction | 'solved' | null;
  note: string;
  error: string | null;
}

export interface HotColdHost {
  current(): { slug: string; problem: Problem; statement: string | null; attempt: Attempt | null; settings: Settings } | null;
  readCode(slug: string): Promise<{ code: string; lang: string } | null>;
  markUsed(slug: string): void;
  recordSpend(slug: string, usd: number | null): void;
  render(view: HotColdView): void;
  // True while a check would hold up the coach's answer, which then waits for the check to finish.
  holdChecks(): boolean;
  // A check has gone to the model, which may have dropped what it had cached for the coach.
  checked(): void;
}

function checkModel(settings: Settings): string {
  switch (settings.provider) {
    case 'anthropic':
      return CHECK_MODEL_ANTHROPIC;
    case 'openai':
      return settings.checkModels.openai;
    case 'openrouter':
      return settings.checkModels.openrouter;
    case 'local':
      return settings.models.local;
  }
}

export class HotCold {
  private slug: string | null = null;
  private state: HotColdState = { ...EMPTY_HOT_COLD };
  private rubric: Rubric | null = null;
  private lastSeen: string | null = null;
  private lastChangeAt = 0;
  private busy = false;
  private rubricJob: { slug: string; promise: Promise<Rubric | string> } | null = null;
  private readonly controller = new AbortController();
  private readonly host: HotColdHost;

  constructor(host: HotColdHost) {
    this.host = host;
    setInterval(() => void this.tick(), POLL_MS);
  }

  async load(slug: string | null): Promise<void> {
    this.slug = slug;
    this.state = { ...EMPTY_HOT_COLD };
    this.rubric = null;
    this.lastSeen = null;
    if (slug) {
      const [state, rubric] = await Promise.all([
        getItem<HotColdState>(keys.hotCold(slug)),
        getItem<Rubric>(keys.rubric(slug)),
      ]);
      if (this.slug !== slug) return;
      this.state = { ...EMPTY_HOT_COLD, ...state };
      this.rubric = rubric?.version === RUBRIC_VERSION ? rubric : null;
    }
    this.render();
  }

  async toggle(): Promise<void> {
    const slug = this.slug;
    if (!slug) return;
    this.state = { ...this.state, enabled: !this.state.enabled, error: null };
    if (this.state.enabled) {
      this.host.markUsed(slug);
      // The first check may run as soon as the rubric is ready, without waiting for a typing pause.
      this.lastSeen = null;
      this.lastChangeAt = Date.now() - CHECK_IDLE_MS;
      this.state.checkedAt = 0;
    }
    await setItem(keys.hotCold(slug), this.state);
    this.render();
    if (!this.state.enabled) return;
    const ctx = this.host.current();
    if (ctx?.slug === slug) {
      void this.prepareRubric(ctx).then((rubric) => {
        if (typeof rubric === 'string') void this.save(slug, { ...this.state, checkedAt: Date.now(), error: rubric });
      });
    }
    void this.tick();
  }

  async reset(slug: string): Promise<void> {
    if (this.slug === slug) {
      this.state = { ...EMPTY_HOT_COLD };
      this.render();
    }
  }

  render(): void {
    const ctx = this.host.current();
    const solved = ctx?.attempt?.solvedAt != null;
    const a = this.state.assessment;
    this.host.render({
      enabled: this.state.enabled,
      busy: this.busy || this.rubricJob?.slug === this.slug,
      progress: solved ? 1 : a ? progressOf(this.rubric, a) : null,
      direction: solved ? 'solved' : (a?.direction ?? null),
      note: solved ? '' : (a?.note ?? ''),
      error: this.state.error,
    });
  }

  private async save(slug: string, state: HotColdState): Promise<void> {
    await setItem(keys.hotCold(slug), state);
    if (this.slug === slug) {
      this.state = state;
      this.render();
    }
  }

  private async tick(): Promise<void> {
    const ctx = this.host.current();
    if (this.busy || !ctx || ctx.slug !== this.slug || !this.state.enabled || this.host.holdChecks()) return;
    const attempt = ctx.attempt;
    if (!attempt || attempt.paused || attempt.solvedAt !== null) return;
    const code = await this.host.readCode(ctx.slug);
    if (!code || this.slug !== ctx.slug) return;
    const now = Date.now();
    const norm = normalizeCode(code.code);
    if (norm !== this.lastSeen) {
      if (this.lastSeen !== null) this.lastChangeAt = now;
      this.lastSeen = norm;
    }
    if (!shouldCheck({ code: code.code, lastChangeAt: this.lastChangeAt, now, state: this.state })) return;

    this.busy = true;
    this.render();
    try {
      await this.check(ctx, code, norm, now);
    } catch (err) {
      console.warn('[lc-coach] hot-cold check failed', err);
    } finally {
      this.busy = false;
      this.render();
      this.host.checked();
    }
  }

  // One rubric request per problem at a time, started as soon as the mode is switched on; resolves to an error text on failure.
  private prepareRubric(ctx: NonNullable<ReturnType<HotColdHost['current']>>): Promise<Rubric | string> {
    const { slug, settings, problem, statement } = ctx;
    if (this.rubric && this.slug === slug) return Promise.resolve(this.rubric);
    if (this.rubricJob?.slug === slug) return this.rubricJob.promise;
    const promise = (async (): Promise<Rubric | string> => {
      try {
        const model = settings.models[settings.provider];
        let rubric: Rubric | null = null;
        // A long JSON answer now and then comes back malformed (one in four on Qwen 3.8 27B); a second try fixes it.
        for (let attempt = 0; attempt < 2 && !rubric; attempt++) {
          const result = await complete({
            settings,
            model,
            // A local model writes a few dozen tokens a second: medium effort thinks for a minute and gives the same rubric.
            effort: settings.provider === 'local' ? 'low' : 'medium',
            thinking: true,
            system: RUBRIC_SYSTEM,
            user: buildRubricRequest(problem, statement),
            signal: this.controller.signal,
            onSpend: (usd) => this.host.recordSpend(slug, usd),
          });
          if (!result.ok) return result.message;
          rubric = parseRubric(result.text, model, Date.now());
        }
        if (!rubric) return translator(settings.uiLang)('hcBadAnswer');
        await setItem(keys.rubric(slug), rubric);
        if (this.slug === slug) this.rubric = rubric;
        return rubric;
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      }
    })();
    this.rubricJob = { slug, promise };
    this.render();
    void promise.then(() => {
      if (this.rubricJob?.promise === promise) this.rubricJob = null;
      this.render();
    });
    return promise;
  }

  private async check(
    ctx: NonNullable<ReturnType<HotColdHost['current']>>,
    code: { code: string; lang: string },
    norm: string,
    now: number,
  ): Promise<void> {
    const { slug, settings, problem, statement } = ctx;
    const t = translator(settings.uiLang);
    const failed = (message: string) => this.save(slug, { ...this.state, checkedAt: now, error: message });

    const rubric = await this.prepareRubric(ctx);
    if (typeof rubric === 'string') return failed(rubric);

    const result = await complete({
      settings,
      model: checkModel(settings),
      effort: 'low',
      // Measured on Qwen 3.8 27B: a check without thinking takes 2 s instead of 11 and reads the code the same way.
      thinking: settings.provider !== 'local',
      system: checkSystem(settings.answerLang),
      user: buildCheckRequest(rubric, problem, statement, code, this.state.assessment),
      signal: this.controller.signal,
      onSpend: (usd) => this.host.recordSpend(slug, usd),
    });
    if (!result.ok) return failed(result.message);
    const assessment = parseAssessment(result.text, rubric);
    if (!assessment) return failed(t('hcBadAnswer'));
    await this.save(slug, { ...this.state, assessment, checkedCode: norm, checkedAt: now, error: null });
  }
}
