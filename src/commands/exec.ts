import { spawnSync } from 'node:child_process';
import { resolveOne } from './resolve.js';
import { loadConfig } from '../core/registry/store.js';
import { parseAddress } from '../core/resolve/address.js';

export async function runExec(configPath: string, rest: string[]): Promise<number> {
  // split on -- : scaff -exec <project> -- <cmd...>
  const sep = rest.indexOf('--');
  let token: string | undefined;
  let cmd: string[];
  if (sep !== -1) {
    token = rest.slice(0, sep).find((a) => !a.startsWith('-'));
    cmd = rest.slice(sep + 1);
  } else {
    // no -- : first positional is project, rest is command
    token = rest[0];
    cmd = rest.slice(1);
  }

  if (!token || cmd.length === 0) {
    console.error('Usage: scaff -exec <name|zone:name> -- <command...>');
    return 1;
  }

  // quick sanity: if token looks like a flag, bail
  if (token.startsWith('-')) {
    console.error('Usage: scaff -exec <name|zone:name> -- <command...>');
    return 1;
  }

  try {
    // validate zone early for nicer errors (resolveOne does it too)
    const config = loadConfig(configPath);
    const addr = parseAddress(token);
    if (addr.zone && !config.zones[addr.zone]) {
      const known = Object.keys(config.zones);
      const hint = known.length ? ` known zones: ${known.join(', ')}` : ' no zones registered';
      console.error(`scaff: unknown zone "${addr.zone}".${hint}`);
      return 1;
    }
    const project = await resolveOne(configPath, token, true);
    const commandLine = cmd.map((c) => /\s|"/.test(c) ? `"${c.replace(/"/g, '\\"')}"` : c).join(' ');
    const r = process.platform === 'win32'
      ? spawnSync(commandLine, { cwd: project.path, stdio: 'inherit', shell: true, env: process.env })
      : spawnSync(cmd[0]!, cmd.slice(1), { cwd: project.path, stdio: 'inherit', env: process.env });
    if (r.error) {
      console.error(`scaff: failed to run "${cmd[0]}": ${r.error.message}`);
      return 1;
    }
    return r.status ?? 1;
  } catch (err) {
    console.error(`scaff: ${(err as Error).message}`);
    return 1;
  }
}
