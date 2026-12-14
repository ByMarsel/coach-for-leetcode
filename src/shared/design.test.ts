import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Guards the design system (DESIGN.md): every size, corner, gap and colour comes from static/tokens.css,
// so a new screen cannot drift from the rest. A value that really cannot follow the scale carries
// a `/* ds-allow: reason */` comment on the same line.

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const TOKENS = read('static/tokens.css');
const PANEL = read('static/sidepanel.css');
const HTML = read('static/sidepanel.html');
const DRAWER_TS = read('src/page/drawer.ts');
const SHOWCASE = read('design/components.html');
const DRAWER = /const CSS = `([\s\S]*?)`;/.exec(DRAWER_TS)?.[1] ?? '';

interface Decl {
  selector: string;
  prop: string;
  value: string;
  allowed: boolean;
}

const ALLOW = '\u0000ALLOW\u0000';

function declarations(css: string): Decl[] {
  const clean = css.replace(/\/\*\s*ds-allow:[^*]*\*\//g, ALLOW).replace(/\/\*[\s\S]*?\*\//g, '');
  const out: Decl[] = [];
  const block = /([^{}]+)\{([^{}]*)\}/g;
  for (const [, selector = '', body = ''] of clean.matchAll(block)) {
    for (const m of body.matchAll(/([a-z-]+)\s*:\s*([^;]+);([ \t]*\u0000ALLOW\u0000)?/g)) {
      out.push({ selector: selector.trim(), prop: m[1] ?? '', value: (m[2] ?? '').trim(), allowed: Boolean(m[3]) });
    }
  }
  return out;
}

// Splits a value into its parts, keeping var(…) and calc(…) whole.
const parts = (value: string) => value.match(/calc\((?:[^()]|\([^()]*\))*\)|var\([^)]*\)|[^\s,/]+/g) ?? [];

const SPACE_VAR = /^var\(--space-[12346]\)$/;
const isSpace = (v: string, literals: boolean) =>
  ['0', '1px', '2px', 'auto', 'inherit'].includes(v) ||
  SPACE_VAR.test(v) ||
  v === 'var(--gutter)' ||
  /^calc\(var\(--(space-[12346]|gutter)\) \* -1\)$/.test(v) ||
  (literals && /^-?(4|8|12|16|24)px$/.test(v));
const isRadius = (v: string, literals: boolean) =>
  v === '0' || v === '50%' || /^var\(--radius-(s|m|l|full)\)$/.test(v) || (literals && /^(4|6|8)px$/.test(v));
const isFontSize = (v: string, literals: boolean) =>
  v === 'inherit' || /^var\(--text-(xs|s|m|l|xl)\)$/.test(v) || (literals && /^(12|13|14|16|24)px$/.test(v));
const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i;

function check(name: string, css: string, literals: boolean): string[] {
  const bad: string[] = [];
  for (const d of declarations(css)) {
    if (d.allowed) continue;
    const at = `${name}: ${d.selector} { ${d.prop}: ${d.value} }`;
    if (/^(padding|margin|gap|row-gap|column-gap)(-|$)/.test(d.prop)) {
      for (const v of parts(d.value)) if (!isSpace(v, literals)) bad.push(`${at} — spacing off the 4px scale: ${v}`);
    }
    if (d.prop === 'border-radius') {
      for (const v of parts(d.value)) if (!isRadius(v, literals)) bad.push(`${at} — corner off the scale: ${v}`);
    }
    if (d.prop === 'font-size' && !isFontSize(d.value, literals)) bad.push(`${at} — font size off the scale`);
    if (d.prop === 'font' && d.value !== 'inherit') {
      const size = /(var\(--text-[a-z]+\)|\d+(?:\.\d+)?px)/.exec(d.value)?.[1] ?? '';
      if (!isFontSize(size, literals)) bad.push(`${at} — font size off the scale`);
    }
    if (d.prop === 'font-weight' && !['400', '500', '600', 'inherit'].includes(d.value)) bad.push(`${at} — weight is 400, 500 or 600`);
    if (!d.prop.startsWith('--') && COLOR_LITERAL.test(d.value)) bad.push(`${at} — colour written as a number, use a token`);
    if (d.prop === 'box-shadow' && d.value !== 'none' && !/^var\(--shadow-pop\)$|^inset /.test(d.value)) {
      bad.push(`${at} — the only shadow is var(--shadow-pop), on menus`);
    }
  }
  return bad;
}

test('the panel stylesheet takes every size, corner, gap and colour from the tokens', () => {
  assert.deepEqual(check('sidepanel.css', PANEL, false), []);
});

test('the drawer, which cannot load tokens.css, keeps to the same scales', () => {
  assert.ok(DRAWER.length > 0, 'drawer CSS not found');
  assert.deepEqual(check('drawer.ts', DRAWER, true), []);
});

test('the panel defines no colours of its own: they all live in tokens.css', () => {
  const own = declarations(PANEL).filter((d) => d.prop.startsWith('--') && COLOR_LITERAL.test(d.value));
  assert.deepEqual(own.map((d) => `${d.selector} { ${d.prop} }`), []);
});

test('every var(--…) the panel uses is defined', () => {
  const defined = new Set([...`${TOKENS}\n${PANEL}`.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  // A var() with a fallback is set from script (--arm-ms), so only bare ones must be defined.
  const used = new Set([...PANEL.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]));
  assert.deepEqual([...used].filter((v) => !defined.has(v)), []);
});

test('the pattern palette (--pt-*) stays inside the pattern visualisations', () => {
  const outside = declarations(PANEL).filter(
    (d) => d.value.includes('var(--pt-') && !d.selector.split(',').every((s) => /^\s*(\.pt-|\.anim|\.st-|\.ed-|\.mk-)/.test(s)),
  );
  assert.deepEqual(outside.map((d) => d.selector), []);
});

test('the showcase uses only classes the stylesheet defines, and shows every component', () => {
  const defined = new Set([...PANEL.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
  const used = new Set([...SHOWCASE.matchAll(/class="([^"]+)"/g)].flatMap((m) => (m[1] ?? '').split(/\s+/)));
  // The showcase's own frame uses ds-* classes.
  assert.deepEqual([...used].filter((c) => c && !defined.has(c) && !c.startsWith('ds-')), []);

  const components = PANEL.slice(PANEL.indexOf('Components.'), PANEL.indexOf('Screens: layout only.'));
  const roots = new Set([...components.matchAll(/^\.([a-z][\w-]*)\s*[{,]/gm)].map((m) => m[1]));
  assert.ok(roots.size >= 12, `components section not found (${roots.size})`);
  assert.deepEqual([...roots].filter((c) => c !== undefined && !used.has(c)), []);
});

test('an armed button stays readable: .armed comes after the coloured variants', () => {
  const armed = PANEL.indexOf('.chip.armed,');
  for (const variant of ['.btn.danger {', '.icon-btn.danger {', '.chip.danger {', '.btn.primary {', '.icon-btn.primary {']) {
    assert.ok(PANEL.indexOf(variant) > 0 && PANEL.indexOf(variant) < armed, `${variant} must come before .armed`);
  }
});

// LeetCode's own styles must never reach the extension: the panel is a separate extension page in an iframe,
// and the drawer that holds it sits in a closed shadow root that resets everything it could inherit.
test("LeetCode's styles cannot reach the panel or the drawer", () => {
  const sheets = [...HTML.matchAll(/<link[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(sheets, ['tokens.css', 'sidepanel.css']);
  assert.doesNotMatch(HTML, /\sstyle="/, 'no inline styles in the panel markup');
  assert.match(DRAWER_TS, /attachShadow\(\{ mode: 'closed' \}\)/);
  assert.match(DRAWER, /^\s*:host \{\s*all: initial !important;/);
  assert.match(DRAWER_TS, /document\.createElement\('iframe'\)|\biframe\b/);
});
