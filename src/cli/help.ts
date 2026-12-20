import chalk from 'chalk';
import { readPackage } from './locate.js';
const PKG = readPackage(import.meta.url) as { version: string };
export function version(): string { return PKG.version; }
export const COMMANDS = ['-add', '-zone', '-ls', '-hot', '-list', 'list', 'ls', '-open', '-clone', '-c', '-stats', '-doctor', '-exec', '-export', '-import', '-find', '-f', '-setup', '-update', '-alias', '-completion', '-complete', '-help', '-h', '-version', '-v', 'new', 'create', 'config', '-config', '.'] as const;
export const HELP = `scaff — your projects, one word away  ${chalk.dim('v'+version())}

USAGE
  scaff <name>              open project in hot zone (cds)
  scaff <zone>:<name>       open project in specific zone
  scaff <zone>:             jump to zone folder itself
  scaff :<name>             shorthand for hot:<name>
  scaff .                   add current dir as zone (prompts)
  scaff new [name]          scaffold new project (only without -)
  scaff list [query]        interactive list (also -list) — picks and cds
  scaff config [--run]      configure project launch (.scaff) — wizard, --run executes

COMMANDS
  -add [name] [dir]         add zone (interactive, shows hot switch)
  -zone add <name> <dir>    add zone (single dir, first auto hot)
  -zone rm <name>           remove zone
  -zone edit <name> <dir>   relink zone to a new directory
  -zone ls                  list zones (★ [hot])
  -zone hot <name>          set hot zone
  -zone hot --clear         clear hot zone
  -zone info <name>         show zone dir
  -hot [name]               set hot (picker if no name)
  -list, list [query]       interactive list with [hot] label — cds into picked project
  -open [name]              open project (picker if no name, also cds)
  -clone <url> [--zone <z>] clone repo into zone and jump
  -exec <project> -- <cmd>  run command inside a project
  -back, -                  jump back to previous directory
  -stats [--json]           zone/project counts
  -doctor [--json]          check config, zones, shell integration, .scaff files
  -export [--file <path>]   export zones/hot config as JSON
  -import <file|-> [--merge] import config (merge or replace)
  -find, -f [query]         fuzzy find (also cds)
  -setup                    shell integration (auto on first use, manual here)
  -completion <shell>       print shell completion script (bash|zsh|powershell|fish)
  -update [--check]         update to latest + migrate + setup shell
  -help, -h                 help
  -version, -v              version
`;
