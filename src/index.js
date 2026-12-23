import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const PET_SRC_DIR = path.join(PKG_ROOT, 'pet');
const PKG_JSON_PATH = path.join(PKG_ROOT, 'package.json');

export const name = 'dsh-ski-pet';

function getPackageVersion() {
  try {
    const raw = fs.readFileSync(PKG_JSON_PATH, 'utf8');
    return JSON.parse(raw).version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

export function resolveDshHome(overrideHome) {
  if (overrideHome) return path.resolve(overrideHome);
  if (process.env.DSH_HOME) return path.resolve(process.env.DSH_HOME);
  return path.join(os.homedir(), '.dsh');
}

export function syncSkiPetAssets(options = {}) {
  const dshHome = resolveDshHome(options.dshHome);
  const targetPetDir = path.join(dshHome, 'dsh-pet', 'pet');
  const targetWebmDir = path.join(targetPetDir, 'ski-animation', 'webm');
  const stampFile = path.join(targetPetDir, '.dsh-ski-pet.version');
  const version = getPackageVersion();

  const srcWebmDir = path.join(PET_SRC_DIR, 'ski-animation', 'webm');
  const srcWebms = fs.readdirSync(srcWebmDir).filter((f) => f.endsWith('.webm')).sort();

  const alreadyCurrent =
    !options.force &&
    fs.existsSync(stampFile) &&
    fs.readFileSync(stampFile, 'utf8').trim() === version &&
    fs.existsSync(path.join(targetPetDir, 'ski-config.jsonc')) &&
    fs.existsSync(path.join(targetPetDir, 'ski-tips.json')) &&
    srcWebms.every((f) => fs.existsSync(path.join(targetWebmDir, f)));

  if (alreadyCurrent) {
    return { synced: false, version, targetPetDir, webmCount: srcWebms.length };
  }

  fs.mkdirSync(targetWebmDir, { recursive: true });
  fs.copyFileSync(path.join(PET_SRC_DIR, 'ski-config.jsonc'), path.join(targetPetDir, 'ski-config.jsonc'));
  fs.copyFileSync(path.join(PET_SRC_DIR, 'ski-tips.json'), path.join(targetPetDir, 'ski-tips.json'));

  const expectedSet = new Set(srcWebms);
  for (const file of srcWebms) {
    fs.copyFileSync(path.join(srcWebmDir, file), path.join(targetWebmDir, file));
  }

  // Clean up stale ski-animation webms from earlier releases
  if (fs.existsSync(targetWebmDir)) {
    for (const existing of fs.readdirSync(targetWebmDir)) {
      if (existing.endsWith('.webm') && !expectedSet.has(existing)) {
        fs.unlinkSync(path.join(targetWebmDir, existing));
      }
    }
  }

  fs.writeFileSync(stampFile, `${version}\n`, 'utf8');
  return { synced: true, version, targetPetDir, webmCount: srcWebms.length };
}

export function apply(ctx, config = {}) {
  const logger = ctx && typeof ctx.logger === 'function' ? ctx.logger('dsh-ski-pet') : null;
  try {
    const res = syncSkiPetAssets({
      dshHome: config.dshHome,
      force: Boolean(config.forceSync),
    });
    if (logger) {
      logger.info(
        res.synced
          ? `Synced 雪宝小双板 (${res.webmCount} VP9-Alpha animations, v${res.version}) -> ${res.targetPetDir}`
          : `雪宝小双板 assets up to date (${res.webmCount} animations, v${res.version})`
      );
    }
  } catch (err) {
    if (logger) {
      logger.warn(`Failed to sync dsh-ski-pet assets: ${err?.message || err}`);
    }
  }
}

export default { name, apply, syncSkiPetAssets, resolveDshHome };
