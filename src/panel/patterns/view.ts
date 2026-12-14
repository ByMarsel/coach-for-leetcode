import { esc, T } from './core.ts';
import type { AnyPattern, AnyRun, AnyVariant, ContentLang, Frame, PatternGroup, Text } from './core.ts';
import { PATTERNS } from './index.ts';
import { callTree } from './trace/calls.ts';
import { stateHistory } from './trace/history.ts';
import { levelClass } from './trace/depth.ts';
import { codeLine, cursor, historyRow, traceOf, treeRow } from './trace/html.ts';
import type { Trace } from './trace/html.ts';
import { TRACE } from './trace/texts.ts';

// The cards are written in English, with Russian alongside; every other interface language reads them in English.
const UI = {
  intro: T(
    'These patterns cover most interview problems. Each one runs step by step on an example.',
    'Эти паттерны покрывают большинство задач с собеседований. Каждый разобран по шагам на примере.',
  ),
  site: T('Detailed step-by-step problem walkthroughs at', 'Подробные пошаговые разборы задач — на'),
  back: T('Patterns', 'Паттерны'),
  example: T('Example problem', 'Пример задачи'),
  recognise: T('How to recognise', 'Как узнать'),
  idea: T('The idea', 'Идея'),
  how: T('How to solve problems like this', 'Как решать такие задачи'),
  uses: T("Where it's used", 'Где встречается'),
  restart: T('Start over', 'Сначала'),
  stepBack: T('Step back', 'Шаг назад'),
  play: T('Play', 'Играть'),
  pause: T('Pause', 'Пауза'),
  stepForward: T('Step forward', 'Шаг вперёд'),
  prevPattern: T('Previous pattern', 'Предыдущий паттерн'),
  nextPattern: T('Next pattern', 'Следующий паттерн'),
  speed: T('Speed', 'Скорость'),
  variant: T('Variant', 'Вариант'),
};
const GROUP_NAMES: Record<PatternGroup, Text> = {
  arrays: T('Arrays and strings', 'Массивы и строки'),
  lists: T('Linked lists', 'Связные списки'),
  graphs: T('Trees and graphs', 'Деревья и графы'),
  choices: T('Choices and optimisation', 'Перебор и оптимизация'),
  math: T('Math and bits', 'Математика и биты'),
};
const ICON = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  next: '<path d="M9 18l6-6-6-6"/>',
  restart: '<path d="M19 20L9 12l10-8zM5 19V5"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};
const icon = (name: keyof typeof ICON, cls = 'pt-icon'): string => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
const SPEEDS = [0.5, 1, 2];
// The site's pace (MAR-275): 1.5 times the old 1300 ms.
const STEP_MS = 1950;
const TICK_MS = 100;
// How many steps' worth of time the last frame stays up before the run starts over.
const HOLD_STEPS = 3;

export class PatternsView {
  private lang: ContentLang = 'en';
  private open: AnyPattern | null = null;
  private frame = 0;
  private playing = false;
  private speed = 1;
  private elapsed = 0;
  private held = 0;
  private visible = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly frames = new Map<string, Frame<unknown>[]>();
  private readonly traces = new Map<string, Trace>();
  // The history of a recursive run read as its call tree instead of steps; the choice stays across cards and variants.
  private treeView = false;
  // The next drawing puts the cursor in place without a glide: the card was just drawn.
  private fresh = false;
  private seen: ResizeObserver | null = null;
  // What each code line, cursor and history row was last given, so a step only touches what it changes.
  private readonly drawn = new WeakMap<Element, string>();
  // The variant picked on each card, kept while the panel is open.
  private readonly chosen = new Map<string, number>();
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    root.addEventListener('click', (e) => this.onClick(e));
    // The top rows of the history fade out only once older ones are scrolled away (scroll does not bubble).
    root.addEventListener('scroll', (e) => this.markScrolled(e.target), true);
    document.addEventListener('keydown', (e) => this.onKey(e));
  }

  setLang(uiLang: string): void {
    const next: ContentLang = uiLang === 'ru' ? 'ru' : 'en';
    if (next === this.lang) return;
    this.lang = next;
    if (this.visible) this.render();
  }

  // The tab always opens on the list.
  show(): void {
    this.visible = true;
    this.openPattern(null);
  }

  hide(): void {
    this.visible = false;
    this.playing = false;
    this.syncTimer();
  }

  private tr(t: Text): string {
    return t[this.lang];
  }

  private variantIndex(p: AnyPattern): number {
    const i = this.chosen.get(p.id) ?? 0;
    return i > 0 && i <= (p.variants?.length ?? 0) ? i : 0;
  }

  private variantOf(p: AnyPattern): AnyVariant | null {
    const i = this.variantIndex(p);
    return i > 0 ? (p.variants?.[i - 1] ?? null) : null;
  }

  private runOf(p: AnyPattern): AnyRun {
    return this.variantOf(p) ?? p;
  }

  private runKey(p: AnyPattern): string {
    return `${p.id}/${this.variantIndex(p)}`;
  }

  private framesOf(p: AnyPattern): Frame<unknown>[] {
    const key = this.runKey(p);
    let fs = this.frames.get(key);
    if (!fs) {
      fs = this.runOf(p).frames();
      this.frames.set(key, fs);
    }
    return fs;
  }

  private traceOf(p: AnyPattern): Trace {
    const key = this.runKey(p);
    let t = this.traces.get(key);
    if (!t) {
      t = traceOf(this.framesOf(p));
      this.traces.set(key, t);
    }
    return t;
  }

  // Plays on its own, like the site, unless the reader asked for less motion.
  private autoplay(): boolean {
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  private selectVariant(i: number): void {
    if (!this.open) return;
    this.chosen.set(this.open.id, i);
    this.frame = 0;
    this.elapsed = 0;
    this.held = 0;
    this.playing = this.autoplay();
    this.render();
  }

  private openPattern(id: string | null): void {
    this.open = PATTERNS.find((p) => p.id === id) ?? null;
    this.frame = 0;
    this.elapsed = 0;
    this.held = 0;
    this.playing = this.open !== null && this.autoplay();
    this.render();
    this.root.scrollTop = 0;
  }

  private render(): void {
    this.seen?.disconnect();
    this.seen = null;
    this.root.innerHTML = this.open ? this.cardHtml(this.open) : this.listHtml();
    if (this.open) {
      this.fresh = true;
      this.drawFrame();
      // A panel resize or a late font moves the lines without a step: measure the lit one again.
      const src = this.el('[data-src]');
      if (src && typeof ResizeObserver !== 'undefined') {
        this.seen = new ResizeObserver(() => this.placeCursor(false));
        this.seen.observe(src);
      }
    }
    this.syncTimer();
  }

  private listHtml(): string {
    let s = `<div class="pt-list"><p class="pt-intro">${esc(this.tr(UI.intro))}</p>`;
    // The site is in English and Russian, like the cards: the same language as here.
    s += `<p class="pt-intro pt-site"><img src="icons/patternshero.svg" alt="" /><span>${esc(this.tr(UI.site))} <a href="https://www.patternshero.com/${this.lang}/?utm_source=ai-coach&utm_medium=extension&utm_content=patterns-tab" target="_blank" rel="noreferrer">patternshero.com ↗</a></span></p>`;
    for (const [group, title] of Object.entries(GROUP_NAMES)) {
      const items = PATTERNS.filter((p) => p.group === group);
      if (!items.length) continue;
      s += `<h3 class="pt-group">${esc(this.tr(title))}</h3><div class="pt-rows">`;
      for (const p of items)
        s += `<button type="button" class="pt-row" data-open="${p.id}"><span class="pt-thumb">${p.thumb()}</span><span class="pt-text"><span class="pt-name">${esc(this.tr(p.name))}</span><span class="pt-short">${esc(this.tr(p.short))}</span></span>${icon('next', 'pt-chev')}</button>`;
      s += '</div>';
    }
    return `${s}</div>`;
  }

  private cardHtml(p: AnyPattern): string {
    const i = PATTERNS.indexOf(p);
    const prev = PATTERNS[(i - 1 + PATTERNS.length) % PATTERNS.length] ?? p;
    const next = PATTERNS[(i + 1) % PATTERNS.length] ?? p;
    const button = (attrs: string, label: Text, inner: string): string =>
      `<button type="button" class="icon-btn ghost" ${attrs} title="${esc(this.tr(label))}" aria-label="${esc(this.tr(label))}">${inner}</button>`;
    const run = this.runOf(p);
    const variant = this.variantOf(p);
    const chosen = this.variantIndex(p);
    const labels = p.variants?.length ? [p.label ?? p.name, ...p.variants.map((v) => v.label)] : [];
    const variants = labels.length
      ? `<div class="seg pt-variants" role="group" aria-label="${esc(this.tr(UI.variant))}">${labels
          .map((l, n) => `<button type="button" data-variant="${n}" aria-pressed="${n === chosen}"${n === chosen ? ' class="on"' : ''}>${esc(this.tr(l))}</button>`)
          .join('')}</div>`
      : '';
    const legend = run.legend
      .map(
        ([state, label]) =>
          `<span><svg width="12" height="12" aria-hidden="true"><g class="st-${state}"><rect x="0.75" y="0.75" width="10.5" height="10.5" rx="3"/></g></svg>${esc(this.tr(label))}</span>`,
      )
      .join('');
    return `<div class="pt-card">
      <div class="pt-body">
        <div class="pt-crumbs">
          <button type="button" class="btn ghost s" data-back>${icon('back')}${esc(this.tr(UI.back))}</button>
          <span class="spacer"></span>
          ${button(`data-open="${prev.id}"`, UI.prevPattern, icon('back'))}
          ${button(`data-open="${next.id}"`, UI.nextPattern, icon('next'))}
        </div>
        <h2 class="pt-title">${esc(this.tr(p.name))}</h2>
        <p class="pt-meta"><b>${esc(this.tr(UI.example))}:</b> ${esc(this.tr(run.example))}</p>
        <p class="pt-meta"><b>${esc(this.tr(UI.recognise))}:</b> ${esc(this.tr(p.recognise))}</p>
        ${variants}
        <div class="pt-stage" data-stage></div>
        <div class="pt-legend">${legend}</div>
        <p class="pt-cap" data-cap aria-live="polite"></p>
        ${this.traceHtml(p)}
        <h3 class="pt-h">${esc(this.tr(UI.idea))}</h3>
        <p class="pt-prose">${esc(this.tr(variant?.idea ?? p.idea))}</p>
        <h3 class="pt-h">${esc(this.tr(UI.how))}</h3>
        <ol class="pt-prose">${(variant?.how ?? p.how)[this.lang].map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        <h3 class="pt-h">${esc(this.tr(UI.uses))}</h3>
        <ul class="pt-prose">${p.uses.map((u) => `<li><b>${esc(this.tr(u.name))}.</b> ${esc(this.tr(u.text))}</li>`).join('')}</ul>
      </div>
      <div class="pt-player">
        ${button('data-act="restart"', UI.restart, icon('restart'))}
        ${button('data-act="prev"', UI.stepBack, icon('back'))}
        <button type="button" class="icon-btn ghost" data-act="play" data-play></button>
        ${button('data-act="next"', UI.stepForward, icon('next'))}
        <span class="pt-count" data-count></span>
        <span class="spacer"></span>
        <div class="seg" role="group" aria-label="${esc(this.tr(UI.speed))}">${SPEEDS.map((v) => `<button type="button" data-speed="${v}">${v}×</button>`).join('')}</div>
      </div>
    </div>`;
  }

  // The pseudocode, the state and the history, as on the site's code screen (MAR-319). Filled by drawFrame.
  private traceHtml(p: AnyPattern): string {
    const run = this.runOf(p);
    const { recursive, bars } = this.traceOf(p);
    const tab = (tree: boolean, label: Text) =>
      `<button type="button" data-tree="${tree ? 1 : 0}" aria-pressed="${tree === this.treeView}"${tree === this.treeView ? ' class="on"' : ''}>${esc(this.tr(label))}</button>`;
    const title = recursive
      ? `<div class="seg pt-tabs" role="group" aria-label="${esc(this.tr(TRACE.historyView))}">${tab(false, TRACE.steps)}${tab(true, TRACE.callTree)}</div>`
      : `<span>${esc(this.tr(TRACE.history))}</span>`;
    return `<div class="pt-code pt-trace">
          <div class="pt-src${bars ? ' pt-barred' : ''}" data-src${bars ? ` style="--bars: ${bars}"` : ''}>${
            // no whitespace between the lines: the code keeps it (white-space: pre)
            `<div class="pt-cursor" data-cursor aria-hidden="true"></div>${run.code.map((_, n) => `<div class="pt-ln" data-ln="${n}"></div>`).join('')}`
          }</div>
          <div class="pt-sec"><span>${esc(this.tr(TRACE.state))}</span></div>
          <dl class="pt-state" data-state></dl>
          <div class="pt-sec">${title}<span class="pt-sec-hint" data-hint></span></div>
          <ol class="pt-history" data-history></ol>
        </div>`;
  }

  private el(sel: string): HTMLElement | null {
    return this.root.querySelector<HTMLElement>(sel);
  }

  private drawFrame(): void {
    const p = this.open;
    if (!p) return;
    const fs = this.framesOf(p);
    const fr = fs[this.frame];
    if (!fr) return;
    const before = this.frame > 0 ? new Map(fs[this.frame - 1]?.vars) : null;
    const stage = this.el('[data-stage]');
    if (stage) stage.innerHTML = this.runOf(p).render(fr.view, this.lang);
    const cap = this.el('[data-cap]');
    if (cap) cap.textContent = this.tr(fr.cap);
    const trace = this.traceOf(p);
    const code = this.runOf(p).code;
    for (const ln of this.root.querySelectorAll<HTMLElement>('[data-ln]')) this.put(ln, codeLine(code, fs, trace, this.frame, Number(ln.dataset.ln), this.lang));
    const box = this.el('[data-cursor]');
    if (box) this.put(box, cursor(fs, trace, this.frame));
    this.placeCursor(this.fresh);
    this.fresh = false;
    this.drawState(fr, before, trace);
    this.drawHistory(p, fs, trace);
    const count = this.el('[data-count]');
    if (count) count.textContent = `${this.frame + 1} / ${fs.length}`;
    const play = this.el('[data-play]');
    if (play) {
      const label = this.tr(this.playing ? UI.pause : UI.play);
      play.innerHTML = icon(this.playing ? 'pause' : 'play');
      play.title = label;
      play.setAttribute('aria-label', label);
    }
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-speed]')) b.classList.toggle('on', Number(b.dataset.speed) === this.speed);
  }

  // Gives an element its classes and content, touching the content only when it changed: a new element fades in.
  private put(el: Element, { cls, html }: { cls: string; html: string }): void {
    if (el.className !== cls) el.className = cls;
    if (this.drawn.get(el) !== html) {
      el.innerHTML = html;
      this.drawn.set(el, html);
    }
  }

  // The cursor glides from line to line (MAR-275): one box under the code takes the lit line's place.
  private placeCursor(jump: boolean): void {
    const box = this.el('[data-cursor]');
    if (!box) return;
    const ln = this.el('.pt-ln.pt-hl');
    box.hidden = !ln;
    if (!ln) return;
    if (jump) box.style.transition = 'none';
    box.style.transform = `translate(${ln.offsetLeft}px, ${ln.offsetTop}px)`;
    box.style.width = `${ln.offsetWidth}px`;
    box.style.height = `${ln.offsetHeight}px`;
    if (jump) {
      void box.offsetWidth;
      box.style.transition = '';
    }
  }

  // The variables now; a new value fades in, and the ones the step changed are in its level's colour.
  private drawState(fr: Frame<unknown>, before: Map<string, string> | null, trace: Trace): void {
    const dl = this.el('[data-state]');
    if (!dl) return;
    const depth = trace.depths[this.frame];
    dl.className = `pt-state${depth ? ` ${levelClass(depth.level)}` : ''}`;
    const keys = fr.vars.map(([k]) => k).join('\n');
    if (dl.dataset.keys !== keys) {
      dl.innerHTML = fr.vars.map(([k]) => `<div><dt>${esc(k)}</dt><dd></dd></div>`).join('');
      dl.dataset.keys = keys;
    }
    fr.vars.forEach(([k, v], i) => {
      const row = dl.children[i];
      if (!row) return;
      row.classList.toggle('pt-chg', before !== null && before.get(k) !== v);
      const dd = row.lastElementChild;
      if (!dd || dd.textContent === v) return;
      const next = document.createElement('dd');
      next.textContent = v;
      dd.replaceWith(next);
    });
  }

  // Every step so far, or the calls made so far for a recursive run read as its call tree. Rows already shown stay,
  // so only the new one fades in; the newest row is kept in view without scrolling the panel.
  private drawHistory(p: AnyPattern, fs: Frame<unknown>[], trace: Trace): void {
    const list = this.el('[data-history]');
    if (!list) return;
    const tree = trace.recursive && this.treeView;
    const key = `${this.runKey(p)}/${tree ? 'tree' : 'steps'}`;
    if (list.dataset.key !== key) {
      list.replaceChildren();
      list.dataset.key = key;
    }
    const items = list.children;
    let current: number | null = this.frame;
    if (tree) {
      const t = callTree(fs, this.frame);
      current = t.current;
      t.rows.forEach((r, i) => this.put(items[i] ?? list.appendChild(document.createElement('li')), { cls: '', html: treeRow(r, this.lang) }));
      while (items.length > t.rows.length) list.lastElementChild?.remove();
    } else {
      while (items.length > this.frame + 1) list.lastElementChild?.remove();
      const rows = stateHistory(fs, this.frame);
      const code = this.runOf(p).code;
      for (let i = items.length; i < rows.length; i++) {
        const r = rows[i];
        if (!r) break;
        const { cls, html } = historyRow(code, fs, trace, r, this.lang);
        const li = document.createElement('li');
        li.className = cls;
        li.innerHTML = html;
        list.append(li);
      }
    }
    for (let i = 0; i < items.length; i++) items[i]?.classList.toggle('pt-now', i === current);
    const row = current === null ? null : (items[current] as HTMLElement | undefined);
    if (row && row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    else if (row && row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    // A shorter history (a new variant, a step back) can drop the scroll to the top without a scroll event.
    this.markScrolled(list);
    const hint = this.el('[data-hint]');
    if (hint) hint.textContent = this.tr(tree ? TRACE.callTreeHint : TRACE.historyHint);
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-tree]')) {
      const on = (b.dataset.tree === '1') === this.treeView;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('on', on);
    }
  }

  private markScrolled(target: EventTarget | null): void {
    if (target instanceof HTMLElement && target.matches('[data-history]')) target.toggleAttribute('data-scrolled', target.scrollTop > 0);
  }

  private jump(step: number): void {
    this.setPlaying(false);
    this.frame = step;
    this.drawFrame();
  }

  private step(delta: number): void {
    if (!this.open) return;
    const n = this.framesOf(this.open).length;
    this.frame = Math.min(n - 1, Math.max(0, this.frame + delta));
    this.drawFrame();
  }

  private setPlaying(on: boolean): void {
    this.playing = on;
    this.elapsed = 0;
    this.held = 0;
    this.drawFrame();
    this.syncTimer();
  }

  private syncTimer(): void {
    const run = this.visible && this.playing && this.open !== null;
    if (run && !this.timer) this.timer = setInterval(() => this.tick(), TICK_MS);
    if (!run && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (!this.open) return;
    this.elapsed += TICK_MS * this.speed;
    if (this.elapsed < STEP_MS) return;
    this.elapsed = 0;
    const n = this.framesOf(this.open).length;
    if (this.frame < n - 1) {
      this.frame++;
      this.drawFrame();
    } else if (++this.held >= HOLD_STEPS) {
      this.held = 0;
      this.frame = 0;
      this.drawFrame();
    }
  }

  private onClick(e: MouseEvent): void {
    const b = (e.target as Element | null)?.closest<HTMLElement>('button');
    if (!b || !this.root.contains(b)) return;
    const { open, act, speed, variant, step, tree } = b.dataset;
    if (open) this.openPattern(open);
    else if (step !== undefined) this.jump(Number(step));
    else if (tree !== undefined) {
      this.treeView = tree === '1';
      this.drawFrame();
    }
    else if (variant) this.selectVariant(Number(variant));
    else if ('back' in b.dataset) this.openPattern(null);
    else if (speed) {
      this.speed = Number(speed);
      this.drawFrame();
    } else if (act === 'play' && this.open) {
      if (!this.playing && this.frame === this.framesOf(this.open).length - 1) this.frame = 0;
      this.setPlaying(!this.playing);
    } else if (act === 'restart') {
      this.frame = 0;
      this.held = 0;
      this.drawFrame();
    } else if (act === 'prev' || act === 'next') {
      this.setPlaying(false);
      this.step(act === 'next' ? 1 : -1);
    }
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.visible || !this.open || e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      this.setPlaying(false);
      this.step(e.key === 'ArrowRight' ? 1 : -1);
      e.preventDefault();
    } else if (e.key === ' ' && !target?.closest('button')) {
      this.setPlaying(!this.playing);
      e.preventDefault();
    }
  }
}
