import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectShell, hasSetupBlock, installSetup, profilePath, wrapperPath } from '../core/shells/index.js';

afterEach(() => { vi.unstubAllEnvs(); });

describe('fish shell support', () => {
  it('detects fish from $SHELL and from $FISH_VERSION', () => {
    vi.stubEnv('SHELL', '/usr/bin/fish');
    expect(detectShell()).toBe('fish');
    vi.stubEnv('SHELL', '/bin/bash');
    vi.stubEnv('FISH_VERSION', '4.0');
    expect(detectShell()).toBe('fish');
  });

  it('resolves the fish wrapper and profile (honoring XDG_CONFIG_HOME)', () => {
    expect(wrapperPath('fish')).toMatch(/shell[/\\]scaff\.fish$/);
    vi.stubEnv('XDG_CONFIG_HOME', '/tmp/xdg-test');
    expect(profilePath('fish')).toBe(path.join('/tmp/xdg-test', 'fish', 'config.fish'));
  });

  it('installs the setup block into a fish profile with a source line', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-fish-'));
    const profile = path.join(tmp, 'config.fish');
    try {
      expect(installSetup('fish', profile)).toBe(true);
      const content = fs.readFileSync(profile, 'utf8');
      expect(content).toContain('# >>> scaff shell integration >>>');
      expect(content).toContain(`source "${wrapperPath('fish')}"`);
      expect(hasSetupBlock(profile)).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
