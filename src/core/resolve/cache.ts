import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Config } from '../registry/types.js';
import { listProjects, type Project } from './index.js';

type CacheShape = { v: 1; dirs: Record<string, { mtimeMs: number; names: string[] }> };

function cacheFile(configDir: string): string {
  return path.join(configDir, '.cache-listings.json');
}

function readCache(configDir: string): CacheShape {
  try {
    const j = JSON.parse(fs.readFileSync(cacheFile(configDir), 'utf8')) as CacheShape;
    if (j?.v === 1 && j.dirs && typeof j.dirs === 'object') return j;
  } catch {}
  return { v: 1, dirs: {} };
}

function writeCache(configDir: string, cache: CacheShape): void {
  try {
    fs.mkdirSync(configDir, { recursive: true });
    fs.writeFileSync(cacheFile(configDir), JSON.stringify(cache), 'utf8');
  } catch {}
}

function listDirNames(dir: string): { mtimeMs: number; names: string[] } | null {
  try {
    const st = fs.statSync(dir);
    if (!st.isDirectory()) return null;
    const names = fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
    return { mtimeMs: st.mtimeMs, names };
  } catch { return null; }
}

/** Cached project listing. Falls back to live scan on cache miss/corruption. */
export function listProjectsCached(
  config: Config,
  opts: { zone?: string; includeDot?: boolean } = {},
  configDir: string,
): Project[] {
  const zones = opts.zone ? [opts.zone] : Object.keys(config.zones);
  const cache = readCache(configDir);
  let dirty = false;
  const projects: Project[] = [];

  for (const zone of zones) {
    const raw = config.zones[zone] as unknown as string | string[];
    if (!raw) continue;
    const dirs = (Array.isArray(raw) ? raw : [raw]) as string[];
    for (const dir of dirs) {
      let mtimeMs = -1;
      try { mtimeMs = fs.statSync(dir).mtimeMs; } catch { mtimeMs = -1; }
      const cached = cache.dirs[dir];
      let names: string[] | null = null;
      if (cached && mtimeMs >= 0 && cached.mtimeMs === mtimeMs) {
        names = cached.names;
      } else {
        const fresh = listDirNames(dir);
        if (fresh) {
          cache.dirs[dir] = fresh;
          names = fresh.names;
          dirty = true;
        } else {
          // missing dir: drop stale cache entry
          if (cached) { delete cache.dirs[dir]; dirty = true; }
          names = null;
        }
      }
      if (!names) continue;
      for (const name of names) {
        if (!opts.includeDot && name.startsWith('.')) continue;
        projects.push({ zone, name, path: path.join(dir, name) });
      }
    }
  }

  if (dirty) writeCache(configDir, cache);
  return projects.sort((a, b) => a.zone.localeCompare(b.zone) || a.name.localeCompare(b.name));
}
