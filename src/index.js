import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(PKG_ROOT, 'assets');
const WEBM_DIR = path.join(ASSETS_DIR, 'webm');

export const name = 'dsh-ski-pet';
export const inject = {
  optional: ['webServer'],
};

const RUNNING_STATUSES = new Set([
  'running',
  'thinking',
  'working',
  'streaming',
  'in_progress',
  'active',
  'busy',
]);

const IDLE_STATUSES = new Set([
  'idle',
  'done',
  'completed',
  'complete',
  'finished',
  'stopped',
  'aborted',
  'cancelled',
  'canceled',
  'ready',
  'waiting',
  'error',
  'failed',
  'end',
  'ended',
  'paused',
]);

function loadJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

export function createRouteHandler(taskState) {
  const actionsData = loadJson(path.join(ASSETS_DIR, 'actions.json'), {
    pet: { id: 'dsh-ski-pet', name: '雪宝小双板' },
    actions: [],
  });
  const tipsData = loadJson(path.join(ASSETS_DIR, 'ski-tips.json'), []);
  const allowedWebms = new Set(
    fs.existsSync(WEBM_DIR)
      ? fs.readdirSync(WEBM_DIR).filter((f) => f.endsWith('.webm'))
      : []
  );

  const manifestPayload = JSON.stringify({
    ...actionsData,
    byAction: (tipsData && tipsData.byAction) || {},
    tips: Array.isArray(tipsData)
      ? tipsData
      : Array.isArray(tipsData.tips)
        ? tipsData.tips
        : Array.isArray(tipsData.items)
          ? tipsData.items
          : Array.isArray(tipsData.categories)
            ? tipsData.categories.flatMap((c) => c.tips || c.items || [])
            : [],
  });

  return function handleSkiPetRequest(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    let pathname = '/';
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    if (pathname === '/dsh-ski-pet/manifest.json') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(method === 'HEAD' ? undefined : manifestPayload);
      return;
    }

    if (pathname === '/dsh-ski-pet/status') {
      const payload = JSON.stringify(
        taskState || {
          running: false,
          phase: 'idle',
          activity: '',
          startedAt: null,
          completedCount: 0,
          lastUpdatedAt: Date.now(),
        }
      );
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(method === 'HEAD' ? undefined : payload);
      return;
    }

    if (pathname.startsWith('/dsh-ski-pet/webm/')) {
      const rawRel = pathname.slice('/dsh-ski-pet/webm/'.length);
      if (!rawRel || rawRel.includes('/') || rawRel.includes('\\') || rawRel.includes('..') || !allowedWebms.has(rawRel)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      const filePath = path.join(WEBM_DIR, rawRel);
      const stat = fs.statSync(filePath);
      res.writeHead(200, {
        'Content-Type': 'video/webm',
        'Content-Length': stat.size,
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
      if (method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      stream.pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  };
}

export function apply(ctx) {
  const logger = ctx && typeof ctx.logger === 'function' ? ctx.logger('dsh-ski-pet') : null;
  const taskState = {
    running: false,
    phase: 'idle',
    activity: '',
    startedAt: null,
    completedCount: 0,
    lastUpdatedAt: Date.now(),
  };

  function markRunning(phase, activity) {
    const now = Date.now();
    if (!taskState.running) {
      taskState.running = true;
      taskState.startedAt = now;
    }
    if (phase) taskState.phase = phase;
    if (activity) taskState.activity = String(activity).slice(0, 60);
    taskState.lastUpdatedAt = now;
  }

  function markIdle() {
    if (taskState.running) {
      taskState.running = false;
      taskState.phase = 'idle';
      taskState.activity = '';
      taskState.startedAt = null;
      taskState.completedCount += 1;
      taskState.lastUpdatedAt = Date.now();
    }
  }

  if (ctx && typeof ctx.on === 'function') {
    try {
      ctx.on('agent/status', (payload) => {
        const rawStatus = typeof payload === 'string' ? payload : (payload?.status || payload?.state || '');
        const status = String(rawStatus).trim().toLowerCase();
        const act = typeof payload === 'object' && payload ? (payload.activity || payload.line || payload.tool || '') : '';
        if (RUNNING_STATUSES.has(status)) {
          markRunning(status, act);
        } else if (IDLE_STATUSES.has(status)) {
          markIdle();
        }
      });

      const endEvents = [
        'agent/idle',
        'agent/done',
        'agent/complete',
        'agent/completed',
        'agent/error',
        'agent/turn-end',
        'turn/end',
        'turn/done',
        'turn/complete',
      ];
      for (const ev of endEvents) {
        ctx.on(ev, () => markIdle());
      }

      ctx.on('tool/call', (payload) => {
        const toolName = payload?.name || payload?.tool || payload?.toolName || '';
        if (toolName) markRunning('tool', `正在调用工具 ${toolName}`);
      });

      ctx.on('agent/tool-call', (payload) => {
        const toolName = payload?.name || payload?.tool || payload?.toolName || '';
        if (toolName) markRunning('tool', `正在调用工具 ${toolName}`);
      });
    } catch {
      // Optional event hooks; client DOM observer also extracts live activity
    }
  }

  const handler = createRouteHandler(taskState);

  const registerOnServer = (webServer) => {
    if (!webServer || typeof webServer.register !== 'function') return null;
    const dispose = webServer.register({
      kind: 'prefix',
      path: '/dsh-ski-pet',
      handler,
    });
    if (logger) {
      logger.info('Standalone dsh-ski-pet v1.7.0 (雪宝小双板) mounted at /dsh-ski-pet');
    }
    return typeof dispose === 'function' ? dispose : null;
  };

  let disposeRoute = null;
  if (ctx && ctx.webServer) {
    disposeRoute = registerOnServer(ctx.webServer);
  } else if (ctx && typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (subCtx) => {
      const d = registerOnServer(subCtx.webServer);
      if (d && typeof subCtx.on === 'function') subCtx.on('dispose', d);
    });
  }

  if (disposeRoute && ctx && typeof ctx.on === 'function') {
    ctx.on('dispose', disposeRoute);
  }
}

export default { name, inject, apply, createRouteHandler };
