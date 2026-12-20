import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { saveConfig } from '../core/registry/store.js';
import { completionNames, generateCompletion } from '../commands/completion.js';
import { COMMANDS } from '../cli/help.js';

let tmp: string;
let configPath: string;
let hotDir: string;
let workDir: string;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-complete-'));
  configPath = path.join(tmp, 'config.json');
  hotDir = path.join(tmp, 'hot');
  workDir = path.join(tmp, 'work');
  fs.mkdirSync(path.join(hotDir, 'my-api'), { recursive: true });
  fs.mkdirSync(path.join(workDir, 'internal-tool'), { recursive: true });
  saveConfig(configPath, { version: 3, hot: 'hot', zones: { hot: hotDir, work: workDir } });
});

afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

describe('completion', () => {
  it('generates a script per shell containing commands and helper calls', () => {
    for (const shell of ['bash', 'zsh', 'powershell', 'fish'] as const) {
      const script = generateCompletion(shell);
      expect(script).toContain('scaff -complete commands');
      expect(script).toContain('-zone');
      expect(script).toContain('-doctor');
    }
    expect(generateCompletion('bash')).toContain('complete -F _scaff');
    expect(generateCompletion('zsh')).toContain('#compdef scaff');
    expect(generateCompletion('powershell')).toContain('Register-ArgumentCompleter');
    expect(generateCompletion('fish')).toContain('complete -c scaff');
    expect(generateCompletion('fish')).toContain('scaff -complete zones');
  });

  it('command list matches the dispatch table', () => {
    for (const c of ['-doctor', '-completion', '-zone', '-find', '-open', '-clone', 'new', 'list']) {
      expect(COMMANDS).toContain(c);
    }
  });

  it('returns zone and project names from config', async () => {
    const { loadConfig } = await import('../core/registry/store.js');
    const cfg = loadConfig(configPath);
    expect(completionNames(cfg, 'zones')).toEqual(['hot', 'work']);
    expect(completionNames(cfg, 'projects')).toEqual(['my-api']);
    expect(completionNames(cfg, 'zone-projects', 'work')).toEqual(['internal-tool']);
    expect(completionNames(cfg, 'zone-projects', 'nope')).toEqual([]);
    expect(completionNames(cfg, 'flags', '-find')).toContain('--json');
    expect(completionNames(cfg, 'flags')).toContain('--skip-config');
    expect(completionNames(cfg, 'bogus')).toEqual([]);
  });

  it('degrades to empty with no config', async () => {
    const { loadConfig } = await import('../core/registry/store.js');
    const cfg = loadConfig(path.join(tmp, 'missing.json'));
    expect(completionNames(cfg, 'projects')).toEqual([]);
    expect(completionNames(cfg, 'zones')).toEqual([]);
  });
});
