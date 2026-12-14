import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';

// The store upload: the built extension without source maps, versioned from the manifest.
const { version, name, description } = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
// Chrome Web Store limits.
if ([...description].length > 132) throw new Error(`manifest description is ${[...description].length} characters; the store allows 132`);
if ([...name].length > 75) throw new Error(`manifest name is ${[...name].length} characters; the store allows 75`);
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (pkg.version !== version) {
  throw new Error(`package.json (${pkg.version}) and manifest.json (${version}) disagree on the version`);
}
const out = `ai-coach-for-leetcode-${version}.zip`;
rmSync(out, { force: true });
execFileSync('zip', ['-r', '-X', '-q', `../${out}`, '.', '-x', '*.map', '-x', '.DS_Store'], { cwd: 'dist', stdio: 'inherit' });
console.log(`packed ${out}`);
