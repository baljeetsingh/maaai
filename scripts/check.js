#!/usr/bin/env node
/*
 * Syntax check every JS file in the project with `node --check`. No packages needed.
 * Run with: npm run check
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIRS = ['.', 'lib', 'api', 'netlify/functions', 'public/js', 'scripts', 'test'];

const files = DIRS.flatMap((dir) => {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full)
    .filter((f) => /\.(m?js)$/.test(f))
    .map((f) => path.join(dir, f));
});

let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' });
  } catch (err) {
    failed++;
    console.error(`✗ ${f}\n${String(err.stderr || err.message)}`);
  }
}
console.log(failed ? `${failed} of ${files.length} files have syntax errors.` : `All ${files.length} JS files pass the syntax check.`);
process.exit(failed ? 1 : 0);
