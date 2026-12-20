import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { saveConfig } from '../core/registry/store.js';
import { collectChecks } from '../commands/doctor.js';

let tmp: string;
let configPath: string;
let zoneDir: string;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-doctor-'));
  configPath = path.join(tmp, 'config.json');
  zoneDir = path.join(tmp, 'zone');
  fs.mkdirSync(zoneDir);
});

afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

const byName = (checks: ReturnType<typeof collectChecks>, name: string) => checks.find((c) => c.name === name)!;

describe('doctor', () => {
  it('warns on missing config without failing', () => {
    const checks = collectChecks(configPath, true);
    expect(byName(checks, 'config').status).toBe('warn');
    expect(byName(checks, 'node').status).toBe('pass');
    expect(checks.some((c) => c.status === 'fail')).toBe(false);
  });

  it('fails when a zone directory is missing', () => {
    saveConfig(configPath, { version: 3, hot: 'hot', zones: { hot: path.join(tmp, 'gone') } });
    const checks = collectChecks(configPath, true);
    expect(byName(checks, 'zones').status).toBe('fail');
    expect(byName(checks, 'zones').detail).toContain('gone');
  });

  it('warns when zones exist but no hot zone is set', () => {
    saveConfig(configPath, { version: 3, hot: null, zones: { hot: zoneDir } });
    expect(byName(collectChecks(configPath, true), 'hot-zone').status).toBe('warn');
  });

  it('passes a healthy config with valid .scaff and warns on broken .scaff', () => {
    saveConfig(configPath, { version: 3, hot: 'hot', zones: { hot: zoneDir } });
    const proj = path.join(zoneDir, 'app');
    fs.mkdirSync(proj);
    fs.writeFileSync(path.join(proj, '.scaff'), JSON.stringify({ auto: true, command: 'pnpm dev' }));
    expect(byName(collectChecks(configPath, true), 'project-configs').status).toBe('pass');

    fs.writeFileSync(path.join(proj, '.scaff'), 'not json{');
    const checks = collectChecks(configPath, true);
    expect(byName(checks, 'project-configs').status).toBe('fail');
    expect(byName(checks, 'project-configs').detail).toContain('.scaff');
  });

  it('reflects shell integration state', () => {
    saveConfig(configPath, { version: 3, hot: 'hot', zones: { hot: zoneDir } });
    expect(byName(collectChecks(configPath, false), 'shell-integration').status).toBe('warn');
    expect(byName(collectChecks(configPath, true), 'shell-integration').status).toBe('pass');
  });
});
