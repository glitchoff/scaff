import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { getGitInfo } from '../core/git/index.js';

let tmp: string;
beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-git-')); });
afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

describe('getGitInfo', () => {
  it('returns null for non-repo', () => {
    expect(getGitInfo(tmp)).toBeNull();
  });

  it('reads branch and dirty count', () => {
    const r = (args: string[]) => spawnSync('git', args, { cwd: tmp, encoding: 'utf8' });
    r(['init', '-b', 'main']);
    r(['config', 'user.email', 't@t.com']);
    r(['config', 'user.name', 't']);
    fs.writeFileSync(path.join(tmp, 'a.txt'), 'hi');
    r(['add', '.']);
    r(['commit', '-m', 'init']);

    const clean = getGitInfo(tmp);
    expect(clean?.branch).toBe('main');
    expect(clean?.dirty).toBe(0);

    fs.writeFileSync(path.join(tmp, 'b.txt'), 'x');
    const dirty = getGitInfo(tmp);
    expect(dirty?.branch).toBe('main');
    expect(dirty?.dirty).toBe(1);
  });
});
