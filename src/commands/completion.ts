import { COMMANDS } from '../cli/help.js';
import { loadConfig } from '../core/registry/store.js';
import * as path from 'node:path';
import { listProjects } from '../core/resolve/index.js';
import { listProjectsCached } from '../core/resolve/cache.js';
import type { Config } from '../core/registry/types.js';
import type { ParsedArgs } from '../cli/args.js';

export type CompletionShell = 'bash' | 'zsh' | 'powershell' | 'fish';

const FLAGS: Record<string, string[]> = {
  jump: ['--skip-config', '--no-config', '--no-auto'],
  '-find': ['--json', '--first', '--all', '--zone'],
  '-f': ['--json', '--first', '--all', '--zone'],
  '-open': ['--with'],
  '-clone': ['--zone'],
  '-c': ['--zone'],
  '-update': ['--check'],
  '-doctor': ['--json'],
  '-stats': ['--json'],
  '-zone': ['--clear'],
};

/** Candidate names for one completion context. Empty on any missing config/zone. */
export function completionNames(config: Config, kind: string, zone?: string, configDir?: string): string[] {
  try {
    switch (kind) {
      case 'commands': return [...COMMANDS];
      case 'zones': return Object.keys(config.zones).sort();
      case 'zone-subcommands': return ['add', 'rm', 'ls', 'hot', 'edit', 'info'];
      case 'flags': return FLAGS[zone ?? ''] ?? FLAGS['jump']!;
      case 'projects': {
        if (!config.hot) return [];
        const projects = configDir ? listProjectsCached(config, { zone: config.hot }, configDir) : listProjects(config, { zone: config.hot });
        return projects.map((p) => p.name);
      }
      case 'zone-projects': {
        if (!zone || !config.zones[zone]) return [];
        const projects = configDir ? listProjectsCached(config, { zone }, configDir) : listProjects(config, { zone });
        return projects.map((p) => p.name);
      }
      case 'setup-targets': return ['bash', 'zsh', 'powershell', 'fish'];
      case 'open-with': return ['vscode', 'terminal', 'explorer'];
      default: return [];
    }
  } catch { return []; }
}

/** Hidden helper used by generated scripts: `scaff -complete <kind> [zone]`. */
export async function runCompleteNames(configPath: string, args: ParsedArgs): Promise<number> {
  const [kind, zone] = args.positionals;
  if (!kind) return 1;
  const names = completionNames(loadConfig(configPath), kind, zone, path.dirname(configPath));
  if (names.length) console.log(names.join('\n'));
  return 0;
}

export function generateCompletion(shell: CompletionShell): string {
  if (shell === 'bash') return bashScript();
  if (shell === 'zsh') return zshScript();
  if (shell === 'fish') return fishScript();
  return powershellScript();
}

export async function runCompletion(args: ParsedArgs): Promise<number> {
  const shell = args.positionals[0];
  if (shell !== 'bash' && shell !== 'zsh' && shell !== 'powershell' && shell !== 'fish') {
    console.error('Usage: scaff -completion <bash|zsh|powershell|fish>');
    return 1;
  }
  console.log(generateCompletion(shell));
  return 0;
}

const HELPER = (kind: string, extra = '') => `$(command scaff -complete ${kind}${extra} 2>/dev/null)`;

function bashScript(): string {
  return `# scaff bash completion — generate with: scaff -completion bash
_scaff() {
  local cur prev w1 w2
  COMPREPLY=()
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  w1="\${COMP_WORDS[1]}"
  w2="\${COMP_WORDS[2]}"
  local cands=""
  case "$prev" in
    -zone) cands=${HELPER('zone-subcommands')} ;;
    -completion) cands=${HELPER('setup-targets')} ;;
    --with) cands=${HELPER('open-with')} ;;
    *)
      case "$w1" in
        -zone)
          case "$w2" in hot|rm|info) cands=${HELPER('zones')} ;; esac ;;
        -find|-f|-open|-clone|-c|-update|-doctor|-stats)
          if [[ "$cur" == -* ]]; then cands=${HELPER('flags', ' "$w1"')}; fi ;;
      esac ;;
  esac
  if [ -z "$cands" ]; then
    if [[ "$cur" == *:* ]]; then
      local z="\${cur%%:*}"
      if [ -z "$z" ]; then
        cands=$(printf ':%s\\n' ${HELPER('projects')})
      else
        cands=$(printf '%s:%s\\n' "$z" ${HELPER('zone-projects', ' "$z"')})
      fi
    elif [[ "$cur" == -* ]] || [ "$COMP_CWORD" -eq 1 ]; then
      cands="${HELPER('commands')} ${HELPER('flags')} ${HELPER('projects')} $(printf '%s:\\n' ${HELPER('zones')})"
    else
      cands=${HELPER('projects')}
    fi
  fi
  COMPREPLY=( $(compgen -W "$cands" -- "$cur") )
}
complete -F _scaff scaff scaff-up
`;
}

function zshScript(): string {
  return `#compdef scaff scaff-up
# scaff zsh completion — generate with: scaff -completion zsh
_scaff() {
  local cur prev w1 w2
  cur="\${words[CURRENT]}"
  prev="\${words[CURRENT-1]}"
  w1="\${words[2]}"
  w2="\${words[3]}"
  local -a cands
  case "$prev" in
    -zone) cands=(${HELPER('zone-subcommands')});;
    -completion) cands=(${HELPER('setup-targets')});;
    --with) cands=(${HELPER('open-with')});;
    *) case "$w1" in
        -zone) case "$w2" in hot|rm|info) cands=(${HELPER('zones')});; esac;;
        -find|-f|-open|-clone|-c|-update|-doctor|-stats)
          [[ "$cur" == -* ]] && cands=(${HELPER('flags', ' "$w1"')});;
      esac;;
  esac
  if (( ! \${#cands[@]} )); then
    if [[ "$cur" == *:* ]]; then
      local z="\${cur%%:*}"
      if [[ -z "$z" ]]; then cands=(${HELPER('projects')}); else cands=(${HELPER('zone-projects', ' "$z"')}); fi
    elif [[ "$cur" == -* ]] || (( CURRENT == 2 )); then
      cands=(${HELPER('commands')} ${HELPER('flags')} ${HELPER('projects')})
    else
      cands=(${HELPER('projects')})
    fi
  fi
  compadd -a cands
}
_scaff "$@"
`;
}

function fishScript(): string {
  const dyn = (kind: string, extra = '') => `(command scaff -complete ${kind}${extra} 2>/dev/null)`;
  return `# scaff fish completion — generate with: scaff -completion fish
complete -c scaff -n '__fish_use_subcommand' -a '${dyn('commands')}'
complete -c scaff-up -n '__fish_use_subcommand' -a '${dyn('commands')}'
complete -c scaff -s h -l help -f -d 'Show help'
complete -c scaff -n '__fish_seen_subcommand_from -zone; and __fish_seen_subcommand_from hot rm info' -a '${dyn('zones')}'
complete -c scaff -n '__fish_seen_subcommand_from -zone; and not __fish_seen_subcommand_from add rm ls hot info' -a '${dyn('zone-subcommands')}'
complete -c scaff -n '__fish_seen_subcommand_from -completion' -a '${dyn('setup-targets')}'
complete -c scaff -n '__fish_seen_subcommand_from -open; and __fish_seen_argument --with' -a '${dyn('open-with')}'
complete -c scaff -n '__fish_seen_subcommand_from -find -f' -l json -l first -l all -f
complete -c scaff -n '__fish_seen_subcommand_from -find -f -clone -c' -l zone -r -a '${dyn('zones')}'
complete -c scaff -n '__fish_seen_subcommand_from -update' -l check -f
complete -c scaff -n '__fish_seen_subcommand_from -doctor -stats' -l json -f
complete -c scaff -l skip-config -l no-config -l no-auto -f -d 'Jump without running .scaff auto config'
complete -c scaff -n '__fish_use_subcommand' -a '${dyn('projects')}'
`;
}

function powershellScript(): string {
  return `# scaff PowerShell completion — generate with: scaff -completion powershell
Register-ArgumentCompleter -CommandName scaff, scaff-up -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  $elems = $commandAst.CommandElements
  $prev = if ($elems.Count -gt 1) { $elems[1].Extent.Text } else { '' }
  $w1 = if ($elems.Count -gt 1) { $elems[1].Extent.Text } else { '' }
  $w2 = if ($elems.Count -gt 2) { $elems[2].Extent.Text } else { '' }
  $cands = @()
  if ($prev -eq '-zone') { $cands = & scaff -complete zone-subcommands 2>$null }
  elseif ($prev -eq '-completion') { $cands = & scaff -complete setup-targets 2>$null }
  elseif ($prev -eq '--with') { $cands = & scaff -complete open-with 2>$null }
  elseif ($w1 -eq '-zone' -and $w2 -in 'hot','rm','info') { $cands = & scaff -complete zones 2>$null }
  elseif ($wordToComplete -like '*:*') {
    $z = $wordToComplete.Split(':')[0]
    if ([string]::IsNullOrEmpty($z)) { $cands = & scaff -complete projects 2>$null | ForEach-Object { ":$_" } }
    else { $cands = & scaff -complete zone-projects $z 2>$null | ForEach-Object { ($z + ':' + $_) } }
  }
  elseif ($wordToComplete -like '-*') {
    $flagCmd = if ($w1 -in '-find','-f','-open','-clone','-c','-update','-doctor','-stats') { $w1 } else { 'jump' }
    $cands = @(& scaff -complete commands 2>$null) + @(& scaff -complete flags $flagCmd 2>$null)
  }
  elseif ($elems.Count -le 2) {
    $cands = @(& scaff -complete commands 2>$null) + @(& scaff -complete projects 2>$null) + @(& scaff -complete zones 2>$null | ForEach-Object { "$_:" })
  }
  else { $cands = & scaff -complete projects 2>$null }
  $cands | Where-Object { $_ -like "$wordToComplete*" } | ForEach-Object {
    [System.Management.Automation.CompletionResult]::new($_, $_, 'ParameterValue', $_)
  }
}
`;
}
