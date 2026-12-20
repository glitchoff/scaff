import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { popDir, pushDir, readStack } from '../core/stack/index.js';

let tmp: string;
beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaff-stack-')); });
afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

describe('jump stack', () => {
  it('pushes and pops dirs', () => {
    const a = path.join(tmp, 'a'); const b = path.join(tmp, 'b');
    fs.mkdirSync(a); fs.mkdirSync(b);
    pushDir(tmp, a); pushDir(tmp, b);
    expect(popDir(tmp)).toBe(b);
    expect(popDir(tmp)).toBe(a);
    expect(popDir(tmp)).toBeNull();
  });

  it('dedupes consecutive and skips missing', () => {
    const a = path.join(tmp, 'a'); fs.mkdirSync(a);
    pushDir(tmp, a); pushDir(tmp, a); pushDir(tmp, path.join(tmp, 'gone'));
    expect(readStack(tmp).length).toBe(2); // a + gone
    expect(popDir(tmp)).toBe(a); // skips gone
  });
});
