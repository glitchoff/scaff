import * as fs from 'node:fs';
import * as path from 'node:path';

const FILE = 'jump-stack.json';
const MAX = 20;

function file(configDir: string): string { return path.join(configDir, FILE); }

export function readStack(configDir: string): string[] {
  try {
    const j = JSON.parse(fs.readFileSync(file(configDir), 'utf8'));
    if (Array.isArray(j)) return j.filter((x) => typeof x === 'string');
  } catch {}
  return [];
}

export function writeStack(configDir: string, stack: string[]): void {
  fs.mkdirSync(configDir, { recursive: true });
  fs.writeFileSync(file(configDir), JSON.stringify(stack.slice(-MAX)), 'utf8');
}

export function pushDir(configDir: string, dir: string): void {
  if (!dir) return;
  const stack = readStack(configDir);
  if (stack[stack.length - 1] === dir) return; // dedupe consecutive
  stack.push(dir);
  writeStack(configDir, stack);
}

export function popDir(configDir: string): string | null {
  const stack = readStack(configDir);
  while (stack.length > 0) {
    const top = stack.pop()!;
    writeStack(configDir, stack);
    if (top && fs.existsSync(top)) return top;
  }
  writeStack(configDir, []);
  return null;
}
