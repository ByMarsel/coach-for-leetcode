import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { Typewriter } from './typewriter.ts';

let frames: (() => void)[] = [];
let visibility = 'visible';
let reducedMotion = false;

beforeEach(() => {
  frames = [];
  visibility = 'visible';
  reducedMotion = false;
  Object.assign(globalThis, {
    requestAnimationFrame: (cb: () => void) => frames.push(cb),
    cancelAnimationFrame: () => {
      frames = [];
    },
    matchMedia: () => ({ matches: reducedMotion }),
    document: {
      get visibilityState() {
        return visibility;
      },
    },
  });
});

afterEach(() => {
  for (const key of ['requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'document']) {
    delete (globalThis as Record<string, unknown>)[key];
  }
});

function runFrames(limit = 1000): void {
  for (let i = 0; i < limit && frames.length > 0; i++) frames.shift()?.();
}

test('reveals a burst gradually, one frame at a time, and ends on the full text', () => {
  const painted: string[] = [];
  const tw = new Typewriter((text) => painted.push(text));
  const burst = 'x'.repeat(240);
  tw.update(burst);
  assert.equal(painted.length, 0);
  frames.shift()?.();
  assert.equal(painted[0]?.length, 10);
  runFrames();
  assert.ok(painted.length > 20, `expected many small steps, got ${painted.length}`);
  assert.equal(painted.at(-1), burst);
  for (let i = 1; i < painted.length; i++) assert.ok((painted[i]?.length ?? 0) > (painted[i - 1]?.length ?? 0));
});

test('finish resolves once the rest is on screen', async () => {
  const painted: string[] = [];
  const tw = new Typewriter((text) => painted.push(text));
  tw.update('hello world, this is a reply');
  frames.shift()?.();
  const done = tw.finish();
  runFrames();
  await done;
  assert.equal(painted.at(-1), 'hello world, this is a reply');
});

test('a hidden panel or reduced motion paints at once', async () => {
  visibility = 'hidden';
  const painted: string[] = [];
  new Typewriter((text) => painted.push(text)).update('abc');
  assert.deepEqual(painted, ['abc']);

  visibility = 'visible';
  reducedMotion = true;
  const instant: string[] = [];
  const tw = new Typewriter((text) => instant.push(text));
  tw.update('abc');
  tw.update('abcdef');
  await tw.finish();
  assert.deepEqual(instant, ['abc', 'abcdef']);
  assert.equal(frames.length, 0);
});
