import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apply, name, syncSkiPetAssets } from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

assert.equal(name, 'dsh-ski-pet');

// Strip // comments from JSONC and validate every referenced animation exists
const rawJsonc = fs.readFileSync(path.join(repoRoot, 'pet', 'ski-config.jsonc'), 'utf8');
const stripped = rawJsonc.replace(/^\s*\/\/.*$/gm, '');
const cfg = JSON.parse(stripped);

const referenced = new Set();
for (const k of ['idle', 'turn', 'work', 'impacts']) {
  for (const a of cfg.animations[k] || []) referenced.add(a);
}
for (const m of cfg.animations.move || []) referenced.add(typeof m === 'string' ? m : m.name);
for (const cat of cfg.animations.categories || []) {
  for (const a of cat.actions || []) referenced.add(a);
}
for (const ev of Object.values(cfg.animations.events || {})) {
  for (const a of ev) referenced.add(a);
}
for (const s of cfg.animations.sleep || []) {
  for (const k of ['start', 'loop', 'end']) {
    for (const a of s[k] || []) referenced.add(a);
  }
}

const actualWebms = new Set(
  fs
    .readdirSync(path.join(repoRoot, 'pet', 'ski-animation', 'webm'))
    .filter((f) => f.endsWith('.webm'))
    .map((f) => f.replace(/\.webm$/, ''))
);

assert.equal(actualWebms.size, 19, `Expected 19 webms, found ${actualWebms.size}`);
for (const a of referenced) {
  assert.ok(actualWebms.has(a), `Missing .webm for configured action: ${a}`);
}
for (const a of actualWebms) {
  assert.ok(referenced.has(a), `Unreferenced .webm file: ${a}`);
}

// Test Cordis apply() in a temp DSH_HOME
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-ski-pet-test-'));
try {
  const logs = [];
  const fakeCtx = { logger: () => ({ info: (m) => logs.push(m), warn: (m) => logs.push(m) }) };
  apply(fakeCtx, { dshHome: tmpHome });

  const destWebmDir = path.join(tmpHome, 'dsh-pet', 'pet', 'ski-animation', 'webm');
  assert.equal(fs.readdirSync(destWebmDir).filter((f) => f.endsWith('.webm')).length, 19);
  assert.ok(fs.existsSync(path.join(tmpHome, 'dsh-pet', 'pet', 'ski-config.jsonc')));
  assert.ok(fs.existsSync(path.join(tmpHome, 'dsh-pet', 'pet', 'ski-tips.json')));
  assert.equal(logs.length, 1);

  // Idempotent second run
  const second = syncSkiPetAssets({ dshHome: tmpHome });
  assert.equal(second.synced, false);
  console.log('ALL SMOKE TESTS PASSED (19/19 animations verified, Cordis sync verified)');
} finally {
  fs.rmSync(tmpHome, { recursive: true, force: true });
}
