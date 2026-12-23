import { syncSkiPetAssets } from './index.js';

const force = process.argv.includes('--force');
const res = syncSkiPetAssets({ force });
console.log(
  res.synced
    ? `[dsh-ski-pet] Synced ${res.webmCount} animations (v${res.version}) to ${res.targetPetDir}`
    : `[dsh-ski-pet] Already up to date (${res.webmCount} animations, v${res.version}) at ${res.targetPetDir}`
);
