import * as path from 'node:path';
import { loadConfig } from '../core/registry/store.js';
import { listProjectsCached } from '../core/resolve/cache.js';
import { getGitInfo, formatGitInfo } from '../core/git/index.js';
import type { ParsedArgs } from '../cli/args.js';
import { flag } from '../cli/args.js';
import chalk from 'chalk';
import Enquirer from 'enquirer';

export async function runList(configPath: string, args: ParsedArgs): Promise<number> {
  const config = loadConfig(configPath);
  const query = args.positionals[0];
  let projects = listProjectsCached(config, {}, path.dirname(configPath));
  if (query) projects = projects.filter(p=>p.name.toLowerCase().includes(query.toLowerCase()));
  if (projects.length===0){ console.log('No projects. Use scaff . or scaff -zone add'); return 0; }
  const showGit = !flag(args.options, 'no-git') && (flag(args.options, 'git') || projects.length <= 60);
  const git = new Map<string, string>();
  if (showGit) for (const p of projects) git.set(p.path, formatGitInfo(getGitInfo(p.path)));

  if (!process.stdout.isTTY) {
    for (const p of projects) console.log(`${p.zone}:${p.name}${p.zone===config.hot?chalk.red(' [hot]'):''}${git.get(p.path) ?? ''} -> ${p.path}`);
    return 0;
  }
  const { AutoComplete } = Enquirer as unknown as { AutoComplete: new(o:unknown)=>{run():Promise<string>} };
  const prompt = new AutoComplete({
    name:'project', message:'pick project', limit:15,
    choices: projects.map(p=>({ name:`${p.zone}:${p.name}`, message:`${p.name} ${p.zone===config.hot?chalk.red('[hot]'):`[${p.zone}]`}${chalk.dim(git.get(p.path) ?? '')}`, hint:p.path })),
  });
  const picked = await prompt.run();
  const [zone, name] = picked.split(':');
  const proj = projects.find(p=>p.zone===zone&&p.name===name);
  if (proj) console.log(proj.path);
  return 0;
}
