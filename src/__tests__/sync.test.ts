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
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-sync-'));
  configDir = path.join(tmp, 'cfg');
  zoneDir = path.join(tmp, 'zone');
  fs.mkdirSync(zoneDir, { recursive: true });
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

describe('config export/import', () => {
  it('exports config as JSON', () => {
    const r = run(['-export']);
    expect(r.status).toBe(0);
    const j = JSON.parse(r.stdout);
    expect(j.hot).toBe('hot');
    expect(j.zones.hot).toBe(zoneDir);
  });

  it('imports and replaces by default', () => {
    const file = path.join(tmp, 'in.json');
    fs.writeFileSync(file, JSON.stringify({ version: 3, hot: 'new', zones: { new: zoneDir } }));
    const r = run(['-import', file]);
    expect(r.status).toBe(0);
    const cfg = JSON.parse(fs.readFileSync(path.join(configDir, 'config.json'), 'utf8'));
    expect(cfg.hot).toBe('new');
    expect(cfg.zones.hot).toBeUndefined();
    expect(cfg.zones.new).toBe(zoneDir);
  });

  it('merges when --merge is passed', () => {
    const other = path.join(tmp, 'other');
    fs.mkdirSync(other, { recursive: true });
    const file = path.join(tmp, 'in.json');
    fs.writeFileSync(file, JSON.stringify({ version: 3, hot: null, zones: { other } }));
    const r = run(['-import', file, '--merge']);
    expect(r.status).toBe(0);
    const cfg = JSON.parse(fs.readFileSync(path.join(configDir, 'config.json'), 'utf8'));
    expect(cfg.zones.hot).toBe(zoneDir);
    expect(cfg.zones.other).toBe(other);
    expect(cfg.hot).toBe('hot'); // preserved
  });
});
