// The «Math and bits» group (MAR-295): the last group, its four cards in order, and the problems that left «no pattern» for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, PATTERNS } from './index.ts';
import { NO_PATTERN, PRACTICE } from './problems.ts';

test('math and bits is the last group: digits, bits, divisors, fast power, P23–P26', () => {
  assert.equal(GROUPS.at(-1), 'math');
  const math = PATTERNS.filter((p) => p.group === 'math').map((p) => p.id);
  assert.deepEqual(math, ['digits', 'bits', 'divisors', 'fast-power']);
  assert.deepEqual(PATTERNS.slice(-4).map((p) => p.id), math, 'the group closes the list');
  assert.equal(PATTERNS.length, 26);
  assert.ok(!PATTERNS.some((p) => p.id === 'bits' && p.group === 'arrays'), 'bits left arrays and strings');
});

test('palindrome number, plus one and factorial trailing zeroes have a card now, not «no pattern»', () => {
  const on = (id: number): string[] => PRACTICE.filter((pr) => pr.id === id).map((pr) => pr.pattern);
  assert.deepEqual(on(9), ['digits']);
  assert.deepEqual(on(66), ['digits']);
  assert.deepEqual(on(172), ['divisors']);
  for (const id of [9, 66, 172]) assert.ok(!NO_PATTERN.some((x) => x.id === id), `${id} is still without a pattern`);
});

test('the sieve stays inside its flags for n = 0 and 1 (Count Primes allows them)', () => {
  const sieve = PATTERNS.find((p) => p.id === 'divisors')?.variants?.[0];
  assert.match(sieve?.code[1] ?? '', /\[true\] \* max\(n, 2\), prime\[0\] = prime\[1\] = false/);
  // The pseudocode line by line, on an array that throws past its end, against a brute force.
  const countPrimes = (n: number): number => {
    const flags: boolean[] = new Array(Math.max(n, 2)).fill(true);
    const set = (i: number, v: boolean): void => {
      if (i < 0 || i >= flags.length) throw new RangeError(`prime[${i}] of ${flags.length}`);
      flags[i] = v;
    };
    set(0, false);
    set(1, false);
    for (let p = 2; p * p < n; p++) if (flags[p]) for (let m = p * p; m <= n - 1; m += p) set(m, false);
    return flags.filter(Boolean).length;
  };
  const brute = (n: number): number => Array.from({ length: n }, (_, k) => k).filter((k) => k > 1 && Array.from({ length: k - 2 }, (_, d) => d + 2).every((d) => k % d)).length;
  for (let n = 0; n <= 30; n++) assert.equal(countPrimes(n), brute(n), `n = ${n}`);
});

test('the tips cover the edge cases the problems hit: column letters 1 to 26, slopes of either direction', () => {
  const how = (id: string): string[] => PATTERNS.find((p) => p.id === id)?.how.en ?? [];
  // Excel Sheet Column Title: 26 is Z, so the letter is (n − 1) % 26, not n % 26.
  assert.ok(how('digits').some((s) => s.includes('(n − 1) % 26') && s.includes('(n − 1) / 26')), 'column letters');
  // Max Points on a Line: (−1, −1) and (1, 1) are one line, so the reduced pair gets one sign.
  assert.ok(how('divisors').some((s) => s.includes('absolute values') && s.includes('same sign')), 'slope keys');
});
