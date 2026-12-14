import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampWidth } from './drawer.ts';

test('clampWidth keeps the panel between 320px and 60% of the viewport', () => {
  assert.equal(clampWidth(400, 1440), 400);
  assert.equal(clampWidth(100, 1440), 320);
  assert.equal(clampWidth(2000, 1440), 864);
  assert.equal(clampWidth(500, 400), 320);
});
