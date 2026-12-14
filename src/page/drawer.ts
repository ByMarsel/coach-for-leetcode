import { translator } from '../shared/i18n.ts';
import type { Lang } from '../shared/i18n.ts';
import { keys } from '../shared/storage.ts';
import { pageStore } from './store.ts';

export type Theme = 'light' | 'dark';

export interface DrawerState {
  open: boolean;
  width: number;
}

export interface Drawer {
  setAvailable(available: boolean): void;
  setTheme(theme: Theme): void;
  setLang(lang: Lang): void;
  toggle(): void;
}

const DEFAULT_STATE: DrawerState = { open: true, width: 400 };
const MIN_WIDTH = 320;
const MAX_SHARE = 0.6;

export function clampWidth(width: number, viewport: number): number {
  const max = Math.max(MIN_WIDTH, Math.floor(viewport * MAX_SHARE));
  return Math.round(Math.min(Math.max(width, MIN_WIDTH), max));
}

// Same tokens as leetcode.com: the gap colour between panes, the pane layer, fills and text. The drawer lives in a closed
// shadow root on LeetCode's page, so it cannot load static/tokens.css: these few values mirror it (see DESIGN.md).
// `all: initial !important` on :host resets every inherited page style and outranks any page rule that matches the host.
const CSS = `
:host {
  all: initial !important;
  --gap: #f0f0f0; --layer: #fff; --fill: #0000000f; --fill-strong: #00000014;
  --text: #1a1a1a; --text-2: #0000008c; --border: #0000000f; --accent: #007aff; --brand: #ffa116;
}
:host([data-theme='dark']) {
  --gap: #0f0f0f; --layer: #262626; --fill: #ffffff1a; --fill-strong: #ffffff24;
  --text: #f5f5f5; --text-2: #fff9; --border: #ffffff1a; --accent: #1a90ff;
}
.panel {
  position: fixed; top: 0; right: 0; height: 100vh; z-index: 2147483646;
  box-sizing: border-box; padding: 8px 8px 8px 0; background: var(--gap);
}
.card {
  position: relative; height: 100%; overflow: hidden; border-radius: 8px;
  background: var(--layer); border: 1px solid var(--border); box-sizing: border-box;
}
.card iframe { display: block; width: 100%; height: 100%; border: 0; background: var(--layer); }
.grip { position: absolute; left: -4px; top: 0; width: 9px; height: 100%; cursor: col-resize; z-index: 1; }
.grip::after {
  content: ''; position: absolute; left: 3px; top: 8px; bottom: 8px; width: 2px; border-radius: 1px; /* ds-allow: a 2px line */
  background: transparent; transition: background 120ms ease-out;
}
.grip:hover::after, .grip.dragging::after { background: var(--accent); }
.close {
  position: absolute; top: 4px; right: 6px; z-index: 1; width: 28px; height: 28px; padding: 0;
  display: grid; place-items: center; border: none; border-radius: 6px; background: transparent;
  color: var(--text-2); cursor: pointer;
}
.close:hover { background: var(--fill); color: var(--text); }
.close svg, .tab svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.tab {
  position: fixed; right: 0; top: 50%; transform: translateY(-50%); z-index: 2147483646;
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 8px;
  border: 1px solid var(--border); border-right: none; border-radius: 8px 0 0 8px;
  background: var(--layer); color: var(--text); cursor: pointer;
  font: 500 12px/1 -apple-system, system-ui, 'Segoe UI', Helvetica, Arial, sans-serif;
}
.tab:hover { background: var(--fill-strong); }
.tab svg { color: var(--brand); }
.tab span { writing-mode: vertical-rl; letter-spacing: 0.4px; }
`;

const CHEVRONS_RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17l5-5-5-5M13 17l5-5-5-5"/></svg>';
const CHEVRONS_LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 17l-5-5 5-5M11 17l-5-5 5-5"/></svg>';

export async function createDrawer(panelUrl: string, theme: Theme, lang: Lang): Promise<Drawer> {
  const saved = await pageStore.get<Partial<DrawerState>>(keys.drawer).catch(() => undefined);
  const state: DrawerState = { ...DEFAULT_STATE, ...saved };
  let available = false;
  let frame: HTMLIFrameElement | null = null;

  const host = document.createElement('lc-coach-drawer');
  host.dataset.theme = theme;
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = CSS;
  const panel = document.createElement('aside');
  panel.className = 'panel';
  const card = document.createElement('div');
  card.className = 'card';
  const grip = document.createElement('div');
  grip.className = 'grip';
  const close = document.createElement('button');
  close.className = 'close';
  close.type = 'button';
  close.innerHTML = CHEVRONS_RIGHT;
  const tab = document.createElement('button');
  tab.className = 'tab';
  tab.type = 'button';
  tab.innerHTML = `${CHEVRONS_LEFT}<span>Coach</span>`;
  card.append(close);
  panel.append(grip, card);
  root.append(style, panel, tab);
  document.documentElement.append(host);

  function label(next: Lang): void {
    const t = translator(next);
    grip.title = t('drawerResize');
    close.title = t('drawerCollapse');
    close.setAttribute('aria-label', t('drawerCollapse'));
    tab.title = t('drawerOpen');
  }
  label(lang);

  const persist = () => pageStore.set(keys.drawer, state).catch(() => undefined);

  let pageWidth: string | null = null;
  // Compared as the browser serialises it, so re-claiming never re-triggers the observer below.
  let claimed: string | null = null;

  function claimWidth(): void {
    if (pageWidth === null) return;
    const html = document.documentElement.style;
    if (claimed !== null && html.getPropertyValue('width') === claimed && html.getPropertyPriority('width') === 'important') {
      return;
    }
    html.setProperty('width', pageWidth, 'important');
    claimed = html.getPropertyValue('width');
  }

  function releaseWidth(): void {
    if (claimed === null) return;
    claimed = null;
    document.documentElement.style.removeProperty('width');
  }

  // The page may rewrite the style attribute on <html> (next-themes sets color-scheme there).
  new MutationObserver(claimWidth).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

  function apply(): void {
    const open = available && state.open;
    const width = clampWidth(state.width, window.innerWidth);
    panel.style.display = open ? 'block' : 'none';
    panel.style.width = `${width}px`;
    tab.style.display = available && !state.open ? 'flex' : 'none';
    if (open && !frame) {
      // Created on first open and then only hidden, so a reply that is still streaming survives a collapse.
      frame = document.createElement('iframe');
      frame.allow = 'clipboard-write';
      frame.src = panelUrl;
      card.prepend(frame);
    }
    const next = open ? `calc(100% - ${width}px)` : null;
    if (next === null) {
      pageWidth = null;
      releaseWidth();
    } else {
      if (next !== pageWidth) claimed = null;
      pageWidth = next;
      claimWidth();
    }
  }

  function setOpen(open: boolean): void {
    state.open = open;
    apply();
    void persist();
  }

  close.addEventListener('click', () => setOpen(false));
  tab.addEventListener('click', () => setOpen(true));

  grip.addEventListener('pointerdown', (down: PointerEvent) => {
    down.preventDefault();
    grip.setPointerCapture(down.pointerId);
    grip.classList.add('dragging');
    // Without this the iframe swallows pointer events while the cursor is over it.
    if (frame) frame.style.pointerEvents = 'none';
    const move = (e: PointerEvent) => {
      state.width = clampWidth(window.innerWidth - e.clientX, window.innerWidth);
      apply();
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      grip.classList.remove('dragging');
      if (frame) frame.style.pointerEvents = '';
      void persist();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });

  window.addEventListener('resize', apply);

  return {
    setAvailable(next: boolean) {
      available = next;
      apply();
    },
    setTheme(next: Theme) {
      host.dataset.theme = next;
    },
    setLang(next: Lang) {
      label(next);
    },
    toggle() {
      if (available) setOpen(!state.open);
    },
  };
}
