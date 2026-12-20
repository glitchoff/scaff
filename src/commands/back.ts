import * as path from 'node:path';
import { popDir, pushDir } from '../core/stack/index.js';
import type { ParsedArgs } from '../cli/args.js';

export async function runBack(configPath: string): Promise<number> {
  const dir = popDir(path.dirname(configPath));
  if (!dir) {
    console.error('scaff: no previous directory in jump stack.');
    return 1;
  }
  console.log(dir);
  return 0;
}

export async function runStackPush(configPath: string, args: ParsedArgs): Promise<number> {
  const dir = args.positionals[0];
  if (dir) pushDir(path.dirname(configPath), dir);
  return 0;
}
