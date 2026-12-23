import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { apply, createRouteHandler, name } from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

// 1. Validate package.json DSH manifest & zero install scripts
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
assert.equal(pkg.name, 'dsh-ski-pet');
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
assert.equal(pkg.dsh?.client?.platform, 'web');
assert.equal(pkg.exports['.'], './src/index.js');
assert.equal(pkg.exports['./client'], './lib/client.js');
for (const banned of ['preinstall', 'install', 'postinstall', 'prepare']) {
  assert.equal(pkg.scripts?.[banned], undefined, `Disallowed lifecycle script: ${banned}`);
}

// 2. Validate 19/19 actions <-> .webm parity
const actionsData = JSON.parse(fs.readFileSync(path.join(repoRoot, 'assets', 'actions.json'), 'utf8'));
const webmFiles = new Set(fs.readdirSync(path.join(repoRoot, 'assets', 'webm')).filter((f) => f.endsWith('.webm')));
assert.equal(webmFiles.size, 19);
assert.equal(actionsData.actions.length, 19);
for (const act of actionsData.actions) {
  assert.ok(webmFiles.has(act.file), `Missing .webm file: ${act.file}`);
}

// 3. Validate host Cordis plugin & HTTP route serving
assert.equal(name, 'dsh-ski-pet');
let registeredRoute = null;
let disposed = false;
const disposeCbs = [];
const fakeCtx = {
  logger: () => ({ info() {}, warn() {} }),
  webServer: {
    register(route) {
      registeredRoute = route;
      return () => { disposed = true; };
    },
  },
  on(ev, cb) {
    if (ev === 'dispose') disposeCbs.push(cb);
  },
};
apply(fakeCtx);
assert.equal(registeredRoute?.kind, 'prefix');
assert.equal(registeredRoute?.path, '/dsh-ski-pet');

// Test GET /dsh-ski-pet/manifest.json
let statusCode = 0, headers = {}, body = '';
registeredRoute.handler(
  { method: 'GET', url: '/dsh-ski-pet/manifest.json' },
  {
    writeHead(s, h) { statusCode = s; headers = h; },
    end(chunk) { if (chunk) body += chunk; },
  }
);
assert.equal(statusCode, 200);
const manifest = JSON.parse(body);
assert.equal(manifest.actions.length, 19);
assert.ok(manifest.tips.length >= 30);

// Test path traversal rejection
statusCode = 0;
registeredRoute.handler(
  { method: 'GET', url: '/dsh-ski-pet/webm/..%2F..%2Fpackage.json' },
  { writeHead(s) { statusCode = s; }, end() {} }
);
assert.equal(statusCode, 404);


// Test GET /dsh-ski-pet/status
statusCode = 0; body = '';
registeredRoute.handler(
  { method: 'GET', url: '/dsh-ski-pet/status' },
  { writeHead(s) { statusCode = s; }, end(c) { if (c) body += c; } }
);
assert.equal(statusCode, 200);
assert.equal(JSON.parse(body).running, false);

// Test dispose
disposeCbs.forEach((fn) => fn());
assert.equal(disposed, true);

// 4. Validate lib/client.js registers exact package id via window.__ModuleLoader__.load
const clientSrc = fs.readFileSync(path.join(repoRoot, 'lib', 'client.js'), 'utf8');
let loadedMod = null;
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(mod) { loadedMod = mod; },
    },
  },
};
vm.runInNewContext(clientSrc, sandbox);
assert.equal(loadedMod?.id, 'dsh-ski-pet');
assert.equal(typeof loadedMod?.factory, 'function');
const modObj = { exports: {} };
const exported = loadedMod.factory(() => ({}), modObj, modObj.exports);
assert.equal(exported.name, 'dsh-ski-pet');
assert.equal(typeof exported.apply, 'function');

console.log('ALL STANDALONE SMOKE TESTS PASSED (19/19 webms, host route, client __ModuleLoader__ verified)');
