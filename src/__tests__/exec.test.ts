import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MAIN = fileURLToPath(new URL('../cli/main.ts', import.meta.url));
const TSX_BIN = fileURLToPath(new URL('../../node_modules/tsx/dist/cli.mjs', import.meta.url));

let tmp: string;
let configDir: string;
let zoneDir: string;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-exec-'));
  configDir = path.join(tmp, 'cfg');
  zoneDir = path.join(tmp, 'zone');
  fs.mkdirSync(path.join(zoneDir, 'myapp'), { recursive: true });
  // write config
  fs.mkdirSync(configDir, { recursive: true });
  fs.writeFileSync(path.join(configDir, 'config.json'), JSON.stringify({ version: 3, hot: 'hot', zones: { hot: zoneDir } }));
});

afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

function run(args: string[]) {
  return spawnSync(process.execPath, [TSX_BIN, MAIN, ...args], {
    encoding: 'utf8',
    env: { ...process.env, SCAFF_CONFIG_DIR: configDir },
  });
}

describe('scaff -exec', () => {
  it('runs command in resolved project cwd', () => {
    const r = run(['-exec', 'myapp', '--', process.execPath, '-e', 'process.stdout.write(process.cwd())']);
    expect(r.status).toBe(0);
    expect(r.stdout.trim().toLowerCase()).toContain(path.join(zoneDir, 'myapp').toLowerCase());
  });

  it('passes through non-zero exit code', () => {
    const r = run(['-exec', 'myapp', '--', process.execPath, '-e', 'process.exit(7)']);
    expect(r.status).toBe(7);
  });

  it('errors on missing project', () => {
    const r = run(['-exec', 'nope', '--', process.execPath, '-e', '1']);
    expect(r.status).toBe(1);
    expect((r.stdout + r.stderr).toLowerCase()).toContain('not found');
  });
});
