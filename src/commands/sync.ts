import * as fs from 'node:fs';
import * as path from 'node:path';
import { loadConfig, saveConfig, isValidZoneName, CURRENT_VERSION } from '../core/registry/store.js';
import type { Config } from '../core/registry/types.js';
import type { ParsedArgs } from '../cli/args.js';
import { flag, opt } from '../cli/args.js';

function cleanZones(input: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [name, dir] of Object.entries(input as Record<string, unknown>)) {
    if (!isValidZoneName(name)) continue;
    if (typeof dir === 'string' && dir.length > 0) out[name] = dir;
  }
  return out;
}

export async function runExport(configPath: string, args: ParsedArgs): Promise<number> {
  const config = loadConfig(configPath);
  const payload = { version: CURRENT_VERSION, hot: config.hot ?? null, zones: config.zones };
  const json = JSON.stringify(payload, null, 2);

  const file = opt(args.options, 'file') ?? opt(args.options, 'out');
  if (file) {
    const target = path.resolve(file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, json + '\n', 'utf8');
    console.log(`✔ Exported config to ${target}`);
    return 0;
  }

  console.log(json);
  return 0;
}

export async function runImport(configPath: string, args: ParsedArgs): Promise<number> {
  const source = args.positionals[0];
  if (!source) {
    console.error('Usage: scaff -import <file|-> [--merge]');
    return 1;
  }

  let raw: string;
  try {
    raw = source === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(path.resolve(source), 'utf8');
  } catch (e) {
    console.error(`scaff: could not read import file: ${(e as Error).message}`);
    return 1;
  }

  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch {
    console.error('scaff: import file is not valid JSON.');
    return 1;
  }
  if (!parsed || typeof parsed !== 'object') {
    console.error('scaff: import file must be a JSON object.');
    return 1;
  }

  const p = parsed as Record<string, unknown>;
  const incomingZones = cleanZones(p['zones']);
  const incomingHot = typeof p['hot'] === 'string' && isValidZoneName(p['hot']) ? p['hot'] : null;
  const merge = flag(args.options, 'merge');

  const current = loadConfig(configPath);
  let next: Config;
  if (merge) {
    const zones = { ...current.zones, ...incomingZones };
    const hot = (incomingHot && zones[incomingHot]) ? incomingHot : (current.hot && zones[current.hot] ? current.hot : null);
    next = { version: CURRENT_VERSION, hot, zones };
  } else {
    const hot = incomingHot && incomingZones[incomingHot] ? incomingHot : null;
    next = { version: CURRENT_VERSION, hot, zones: incomingZones };
  }

  // warn about missing dirs but don't block import (machines differ)
  const missing = Object.entries(next.zones).filter(([, dir]) => {
    try { return !fs.statSync(dir).isDirectory(); } catch { return true; }
  });

  saveConfig(configPath, next);
  console.log(`✔ Imported ${Object.keys(next.zones).length} zone(s)${merge ? ' (merged)' : ''}.`);
  if (next.hot) console.log(`  hot: ${next.hot}`);
  if (missing.length) {
    console.log(`  warning: ${missing.length} zone dir(s) do not exist on this machine:`);
    for (const [name, dir] of missing.slice(0, 8)) console.log(`   - ${name} -> ${dir}`);
    if (missing.length > 8) console.log(`   ... and ${missing.length - 8} more`);
  }
  return 0;
}
