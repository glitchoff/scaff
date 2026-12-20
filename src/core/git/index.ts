import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';

export interface GitInfo { branch: string; dirty: number }

/** Fast best-effort git info. Returns null if not a repo or on error. */
export function getGitInfo(dir: string): GitInfo | null {
  try {
    const gitDir = path.join(dir, '.git');
    if (!fs.existsSync(gitDir)) return null;
    const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    let branch = head;
    const m = /^ref: refs\/heads\/(.+)$/.exec(head);
    if (m) branch = m[1]!;
    else if (/^[0-9a-f]{7,40}$/i.test(head)) branch = head.slice(0, 7);

    const r = spawnSync('git', ['-C', dir, 'status', '--porcelain', '--untracked-files=normal'], {
      encoding: 'utf8',
      timeout: 1500,
      windowsHide: true,
    });
    if (r.error || r.status !== 0) return { branch, dirty: 0 };
    const dirty = r.stdout.split(/\r?\n/).filter((l) => l.length > 0).length;
    return { branch, dirty };
  } catch {
    return null;
  }
}

export function formatGitInfo(info: GitInfo | null): string {
  if (!info) return '';
  const dirty = info.dirty > 0 ? `, ${info.dirty} dirty` : '';
  return ` (${info.branch}${dirty})`;
}
