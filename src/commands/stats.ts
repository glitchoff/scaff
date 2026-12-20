import * as path from 'node:path';
import { loadConfig } from '../core/registry/store.js';
import { listProjectsCached } from '../core/resolve/cache.js';
import type { ParsedArgs } from '../cli/args.js';
import { flag } from '../cli/args.js';
import chalk from 'chalk';

export async function runStats(configPath: string, args: ParsedArgs): Promise<number> {
  const config = loadConfig(configPath);
  const projects = listProjectsCached(config, {}, path.dirname(configPath));
  if (flag(args.options, 'json')) { console.log(JSON.stringify({ zones: config.zones, hot: config.hot, projects }, null, 2)); return 0; }
  const byZone = new Map<string, number>();
  for (const p of projects) byZone.set(p.zone, (byZone.get(p.zone) ?? 0) + 1);
  console.log(chalk.bold(`Zones: ${Object.keys(config.zones).length}  Projects: ${projects.length}  Hot: ${config.hot ?? '-'}`));
  for (const z of Object.keys(config.zones).sort()) {
    const n = byZone.get(z) ?? 0;
    const hot = z === config.hot ? chalk.red(' [hot]') : '';
    console.log(`  ${chalk.bold(z)}${hot} ${chalk.dim('->')} ${config.zones[z]}  (${n})`);
  }
  return 0;
}
