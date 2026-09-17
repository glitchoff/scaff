import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadConfig } from '../core/registry/store.js';
import type { ParsedArgs } from '../cli/args.js';
import { flag, opt } from '../cli/args.js';

export async function runClone(configPath: string, args: ParsedArgs): Promise<number> {
  let url = args.positionals[0];
  const config = loadConfig(configPath);
  if (!url) {
    if (!process.stdin.isTTY) { console.error('scaff: usage: -clone <git-url> [--zone <name>] [--depth 1]'); return 1; }
    const { text } = await import('@clack/prompts');
    const v = await text({ message: 'Git URL to clone' }) as string | symbol;
    if (typeof v === 'symbol' || !String(v).trim()) return 1;
    url = String(v).trim();
  }
  const zones = Object.keys(config.zones);
  if (!zones.length) { console.error('scaff: no zones. Add one with scaff -zone add'); return 1; }
  let zone = opt(args.options, 'zone') ?? opt(args.options, 'in') ?? config.hot;
  if (!zone || !config.zones[zone]) {
    if (process.stdin.isTTY) {
      const { select } = await import('@clack/prompts');
      const v = await select({ message: 'Clone into which zone?', options: zones.map(z => ({ value: z, label: `${z}${z===config.hot?' [hot]':''} — ${config.zones[z]}` })) }) as string | symbol;
      if (typeof v === 'symbol') return 1;
      zone = v as string;
    } else {
      zone = zones[0]!;
    }
  }
  const zoneDir = config.zones[zone] as string;
  const name = path.basename(url.replace(/\.git\/?$/, ''), '.git').replace(/[^a-z0-9-_]/gi, '-') || 'repo';
  const dest = path.join(zoneDir, name);
  if (fs.existsSync(dest)) { console.error(`scaff: "${dest}" already exists`); return 1; }
  const depth = opt(args.options, 'depth');
  const branch = opt(args.options, 'branch') ?? opt(args.options, 'b');
  const full = flag(args.options, 'full') || flag(args.options, 'history');
  const cloneArgs = ['clone'];
  if (!full) {
    cloneArgs.push('--depth', depth ?? '1', '--single-branch');
  } else if (depth) {
    cloneArgs.push('--depth', depth);
  }
  if (branch) cloneArgs.push('--branch', branch);
  cloneArgs.push(url, dest);
  console.error(`Cloning ${url} -> ${dest} [${zone}]`);
  const r = spawnSync('git', cloneArgs, { stdio: 'inherit', shell: false });
  if (r.status !== 0) return r.status ?? 1;
  console.log(dest);
  return 0;
}
