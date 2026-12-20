import * as fs from 'node:fs';
import * as path from 'node:path';
import chalk from 'chalk';
import { loadConfig, CURRENT_VERSION } from '../core/registry/store.js';
import * as path from 'node:path';
import { listProjectsCached } from '../core/resolve/cache.js';
import { detectShell, hasSetupBlock, profilePath } from '../core/shells/index.js';
import { flag, type ParsedArgs } from '../cli/args.js';

export type DoctorStatus = 'pass' | 'warn' | 'fail';
export interface DoctorCheck { name: string; status: DoctorStatus; detail: string; hint?: string }

export function collectChecks(configPath: string, shellInstalled?: boolean): DoctorCheck[] {
  const checks: DoctorCheck[] = [];

  const major = Number(process.versions.node.split('.')[0]);
  checks.push(major >= 18
    ? { name: 'node', status: 'pass', detail: `Node ${process.version}` }
    : { name: 'node', status: 'fail', detail: `Node ${process.version} is < 18`, hint: 'install Node.js 18+' });

  let raw: unknown = null;
  let exists = fs.existsSync(configPath);
  let version: unknown;
  let rawHot: unknown;
  if (exists) {
    try {
      raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      version = (raw as Record<string, unknown>)['version'];
      rawHot = (raw as Record<string, unknown>)['hot'];
    } catch {
      checks.push({ name: 'config', status: 'fail', detail: `config at ${configPath} is not valid JSON`, hint: 'fix or delete the file, then re-add zones with `scaff -zone add <name> <dir>`' });
      raw = null;
    }
  }
  if (exists && raw !== null && version !== CURRENT_VERSION) {
    checks.push({ name: 'config', status: 'warn', detail: `config version ${String(version)} != ${CURRENT_VERSION}; scaff will reset it`, hint: 're-add zones after first run, or migrate the file manually' });
  } else if (exists && raw !== null) {
    checks.push({ name: 'config', status: 'pass', detail: configPath });
  } else if (!exists) {
    checks.push({ name: 'config', status: 'warn', detail: `no config at ${configPath}`, hint: '`scaff .` or `scaff -zone add <name> <dir>`' });
  }

  const config = loadConfig(configPath);
  const zoneNames = Object.keys(config.zones);
  if (zoneNames.length === 0) {
    checks.push(exists
      ? { name: 'zones', status: 'warn', detail: 'no zones registered', hint: '`scaff .` or `scaff -zone add <name> <dir>`' }
      : { name: 'zones', status: 'pass', detail: 'no zones (no config yet)' });
  } else {
    const missing = zoneNames.filter((z) => {
      try { return !fs.statSync(config.zones[z]!).isDirectory(); } catch { return true; }
    });
    checks.push(missing.length === 0
      ? { name: 'zones', status: 'pass', detail: `${zoneNames.length} zone(s): ${zoneNames.join(', ')}` }
      : { name: 'zones', status: 'fail', detail: `missing/not a directory: ${missing.map((z) => `${z} -> ${config.zones[z]}`).join(', ')}`, hint: '`scaff -zone rm <name>` then re-add, or restore the directory' });
  }

  if (zoneNames.length > 0 && !config.hot) {
    checks.push({ name: 'hot-zone', status: 'warn', detail: 'zones exist but no hot zone is set', hint: '`scaff -zone hot <name>`' });
  } else if (rawHot != null && rawHot !== config.hot && typeof rawHot === 'string') {
    checks.push({ name: 'hot-zone', status: 'fail', detail: `hot zone "${rawHot}" does not exist`, hint: '`scaff -zone hot <name>`' });
  } else {
    checks.push({ name: 'hot-zone', status: 'pass', detail: config.hot ? `hot: ${config.hot}` : 'no hot zone' });
  }

  const shell = detectShell();
  const profile = profilePath(shell);
  const installed = shellInstalled ?? hasSetupBlock(profile);
  checks.push(installed
    ? { name: 'shell-integration', status: 'pass', detail: `${shell} profile ${profile} sources the scaff wrapper` }
    : { name: 'shell-integration', status: 'warn', detail: `${shell} profile ${profile} does not source the scaff wrapper — jumps will not cd your shell`, hint: '`scaff -setup`' });

  const bad: string[] = [];
  for (const p of listProjectsCached(config, {}, path.dirname(configPath))) {
    const f = path.join(p.path, '.scaff');
    if (!fs.existsSync(f)) continue;
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, unknown>;
      const shapeOk = typeof j === 'object' && j !== null && !Array.isArray(j)
        && (j['auto'] === undefined || typeof j['auto'] === 'boolean')
        && (j['editor'] === undefined || typeof j['editor'] === 'string' || j['editor'] === null)
        && (j['command'] === undefined || typeof j['command'] === 'string' || j['command'] === null)
        && (j['browser'] === undefined || (typeof j['browser'] === 'object' && j['browser'] !== null));
      if (!shapeOk) bad.push(f);
    } catch { bad.push(f); }
  }
  checks.push(bad.length === 0
    ? { name: 'project-configs', status: 'pass', detail: 'all .scaff files parse' }
    : { name: 'project-configs', status: 'fail', detail: `invalid .scaff: ${bad.join(', ')}`, hint: 'fix the JSON/shape or delete the file; `scaff config` rewrites it' });

  return checks;
}

export async function runDoctor(configPath: string, args: ParsedArgs): Promise<number> {
  const checks = collectChecks(configPath);
  if (flag(args.options, 'json')) {
    console.log(JSON.stringify(checks, null, 2));
  } else {
    for (const c of checks) {
      const mark = c.status === 'pass' ? chalk.green('PASS') : c.status === 'warn' ? chalk.yellow('WARN') : chalk.red('FAIL');
      console.log(`[${mark}] ${c.name}: ${c.detail}${c.hint ? `\n       fix: ${c.hint}` : ''}`);
    }
  }
  return checks.some((c) => c.status === 'fail') ? 1 : 0;
}
