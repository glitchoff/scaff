# scaff — your projects, one word away

> Stop `cd`-ing through 6 folders to find that one repo. `scaff` remembers where your code lives.

`scaff` is a tiny, cross-platform CLI that lets you register **zones** (workspace roots) and then jump to any project by name — from anywhere.

```bash
scaff .                     # add current dir as zone (prompts name)
scaff -zone add hot ~/dev
scaff -zone hot hot

scaff my-api                # -> ~/dev/my-api  (hot zone, cds with shell integration)
scaff :new                  # -> hot:new  (shorthand)
scaff work:scaff            # -> ~/work/scaff  (explicit zone)
scaff new my-app            # scaffold new project (only command without -)
```

---

## Why scaff?

- **Zones** — name your workspace roots once, one dir per zone.
- **Hot zone** — mark one zone as `hot` for bare `scaff <name>` and `scaff :<name>` shorthand.
- **1-word jumps** — `scaff <name>` resolves in hot zone; `scaff :<name>` is same.
- **Explicit** — `scaff <zone>:<name>` hits any zone.
- **Interactive list** — `scaff -list [query]` picker with `[hot]` label via enquirer.
- **Actually cds you** — shell wrappers mean `scaff <project>` changes *your* shell's directory.
- **Cross-platform** — Windows, macOS, Linux. PowerShell, bash, zsh, fish.

## Install

```bash
pnpm add -g scaff-up
npm i -g scaff-up
bun add -g scaff-up
```

### From source

```bash
pnpm install
pnpm build        # -> dist/
pnpm dev -- -help
```

**Requires:** Node.js 18+

## Quick start

```bash
# 1. Add current directory as zone
scaff .                     # prompts: zone name -> make hot?

# Or manually
scaff -zone add hot ~/projects
scaff -zone hot hot

# 2. Jump
scaff my-cool-app           # hot zone
scaff :my-cool-app          # same, shorthand
scaff work:internal-tool    # explicit zone

# 3. Interactive list (hot label) — cds into picked
scaff -list                 # picker, [hot] marked, cds
scaff list api              # same without -, filter + cds
scaff -add                  # interactive add zone
```

## Shell integration — the magic `cd`

`scaff` ships wrappers:
- `shell/scaff.ps1` — PowerShell
- `shell/scaff.sh` — bash / zsh
- `shell/scaff.fish` — fish

Auto-setup on first use (`scaff -setup` writes to your shell's profile —
`.bashrc` / `.zshrc` / `~/.config/fish/config.fish` (honoring
`XDG_CONFIG_HOME`) / PowerShell `$PROFILE`). Manual: `source shell/scaff.sh`,
`source shell/scaff.fish`, or `. .\shell\scaff.ps1`.

### Shell completion

```bash
scaff -completion bash   # add to ~/.bashrc: eval "$(scaff -completion bash)"
scaff -completion zsh    # save to a file on $fpath as _scaff
scaff -completion powershell  # add to $PROFILE: scaff -completion powershell | Out-String | Invoke-Expression
scaff -completion fish       # save to ~/.config/fish/completions/scaff.fish
```

Completes commands, `-zone` subcommands, zone names, `<zone>:` prefixes, and project names in the hot zone (via the hidden `scaff -complete <kind> [zone]` helper the scripts call).

## Commands

| Command | What it does |
|---|---|
| `scaff <name>` | Resolve `<name>` in hot zone (cds) |
| `scaff :<name>` | Shorthand for `hot:<name>` |
| `scaff <zone>:<name>` | Resolve in specific zone |
| `scaff .` | Add current dir as zone (interactive) |
| `scaff new [name]` | Scaffold new project (only command **without** `-`, interactive) |
| `scaff list [query]` / `-list` | Interactive list with `[hot]` label — **cds** into picked project |
| `scaff -open [name]` | Open project (prompts if no name, also cds) |
| `scaff -add [name] [dir]` | Add zone (interactive, shows hot switch) |
| `scaff -hot [name]` | Set hot (picker if no name) |
| `scaff -doctor [--json]` | Check config, zones, shell integration, `.scaff` files |
| `scaff -completion <shell>` | Print completion script (`bash`\|`zsh`\|`powershell`\|`fish`) |
| `scaff -help` / `-h` | Show help |
| `scaff -version` / `-v` | Print version |

### Zone management

```bash
scaff -zone add <name> <dir>    # single dir per zone
scaff -zone rm <name>
scaff -zone ls                  # marks [hot]
scaff -zone hot <name>          # set hot zone
scaff -zone hot --clear         # clear hot
scaff -zone info <name>         # show zone dir
```

> Zone names can't start with `-` or contain `:` or be `.`. One directory per zone.

## Addressing

```
<name>        -> hot zone
:<name>       -> hot:<name> shorthand
<zone>:<name> -> specific zone
scaff .       -> add cwd as zone
```

## Configuration

- Stored as `config.json` in OS config dir:
  - Windows: `%APPDATA%\scaff\`
  - macOS: `~/Library/Application Support/scaff/`
  - Linux: `~/.config/scaff/`
- Override with `SCAFF_CONFIG_DIR=/custom/path`
- Shape: `{ version: 3, zones: Record<string, string>, hot: string | null }`
- v1 wipes old v2 data (multi-dir zones, primary) on first run — re-add zones.

## Development

```bash
pnpm dev          # tsx src/cli/main.ts
pnpm test         # vitest run
pnpm build        # tsup -> dist/
pnpm start        # node dist/main.js
```

## License

[MIT](./LICENSE)
