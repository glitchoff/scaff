<div align="center">

# scaff

**Your projects, one word away.**

Stop `cd`-ing through six folders to find that one repo. `scaff` remembers where your code lives.

[![npm](https://img.shields.io/npm/v/scaff-up?label=scaff-up&color=cb3837)](https://www.npmjs.com/package/scaff-up)
[![CI](https://github.com/glitchoff/scaff/actions/workflows/ci.yml/badge.svg)](https://github.com/glitchoff/scaff/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

</div>

---

`scaff` is a tiny, cross-platform CLI that registers **zones** (workspace roots) and jumps to any project by name — from anywhere.

```bash
scaff .                        # register this folder as a zone
scaff my-api                   # jump to ~/dev/my-api (hot zone)
scaff :my-api                  # same thing, explicit shorthand
scaff work:internal-tool       # jump into a specific zone
scaff new my-app               # scaffold a new project in a zone
```

## Why scaff?

- **One-word jumps.** `scaff <name>` resolves in your hot zone and actually `cd`s your shell.
- **Zones.** Name your workspace roots once; each zone is a single directory full of projects.
- **Hot zone.** Mark one zone as default for bare jumps and the `:name` shorthand.
- **Interactive picker.** `scaff -list` / `scaff -find` lets you fuzzy-pick a project and lands you there.
- **Cross-platform.** Windows, macOS, Linux — PowerShell, bash, zsh, and fish.

## Install

```bash
pnpm add -g scaff-up
# or: npm i -g scaff-up
# or: bun add -g scaff-up
```

Requires **Node.js 18+**.

<details>
<summary>Install from source</summary>

```bash
git clone https://github.com/glitchoff/scaff.git
cd scaff
pnpm install
pnpm build        # -> dist/
pnpm dev -- -help
```

</details>

## Quick start

```bash
# 1. Register a zone (interactive: name it, optionally make it hot)
scaff .

# or add one explicitly
scaff -zone add dev ~/projects
scaff -zone hot dev

# 2. Jump
scaff my-cool-app          # hot zone
scaff :my-cool-app         # same, shorthand
scaff work:internal-tool   # explicit zone

# 3. Pick interactively (fuzzy, shows [hot])
scaff -list
scaff -find api
```

## Shell integration

`cd` can't leave a child process — only your shell can. `scaff` ships small wrappers that run the CLI, read the resolved path, and `cd` for you:

| Shell      | Wrapper              |
|------------|----------------------|
| PowerShell | `shell/scaff.ps1`    |
| bash / zsh | `shell/scaff.sh`     |
| fish       | `shell/scaff.fish`   |

Setup is prompted on first use. To install manually:

```bash
scaff -setup
```

This writes a small sourced block to your profile (`.bashrc`, `.zshrc`, `~/.config/fish/config.fish` honoring `XDG_CONFIG_HOME`, or PowerShell `$PROFILE`). Manual source:

```bash
source /path/to/shell/scaff.sh      # bash / zsh
source /path/to/shell/scaff.fish    # fish
. C:\path\to\shell\scaff.ps1         # PowerShell
```

### Shell completion

```bash
scaff -completion bash        # eval "$(scaff -completion bash)"   -> ~/.bashrc
scaff -completion zsh         # save as _scaff on your $fpath
scaff -completion fish        # scaff -completion fish > ~/.config/fish/completions/scaff.fish
scaff -completion powershell  # scaff -completion powershell | Out-String | Invoke-Expression  -> $PROFILE
```

Completions cover commands, `-zone` subcommands, zone names, `<zone>:` prefixes, and project names in the hot zone.

## Commands

| Command | What it does |
|---|---|
| `scaff <name>` | Resolve `<name>` in the hot zone (and `cd`) |
| `scaff :<name>` | Shorthand for `hot:<name>` |
| `scaff <zone>:<name>` | Resolve in a specific zone |
| `scaff <zone>:` | Jump to the zone folder itself |
| `scaff .` | Register the current directory as a zone (interactive) |
| `scaff new [name]` | Scaffold a new project from a template |
| `scaff list [query]` / `-list` | Interactive picker (shows `[hot]`) — `cd`s to the pick |
| `scaff -find [query]` / `-f` | Fuzzy find (also `cd`s) |
| `scaff -open [name]` | Open a project (`--with vscode\|terminal\|explorer`) |
| `scaff -clone <url>` | Clone a repo into a zone and jump to it |
| `scaff -exec <project> -- <cmd>` | Run a command inside a project |
| `scaff -` / `-back` | Jump back to the previous directory |
| `scaff config [--run]` | Configure per-project `.scaff` auto-run |
| `scaff -doctor [--json]` | Check config, zones, shell integration, `.scaff` files |
| `scaff -export [--file <path>]` | Export zones/hot config as JSON |
| `scaff -import <file\|-> [--merge]` | Import config (merge or replace) |
| `scaff -stats [--json]` | Zone and project counts |
| `scaff -completion <shell>` | Print a completion script (`bash`/`zsh`/`fish`/`powershell`) |
| `scaff -setup` | Install shell integration |
| `scaff -update [--check]` | Update `scaff-up` and refresh shell setup |
| `scaff -help` / `-h` | Show help |
| `scaff -version` / `-v` | Print version |

### Zone management

```bash
scaff -zone add <name> <dir>    # register a zone (first becomes hot)
scaff -zone rm <name>           # remove a zone
scaff -zone edit <name> <dir>   # relink a zone (keeps hot flag)
scaff -zone ls                  # list zones (★ marks hot)
scaff -zone hot <name>          # set the hot zone
scaff -zone hot --clear         # clear the hot zone
scaff -zone info <name>         # show a zone's directory

scaff -add [name] [dir]         # interactive add + hot switch
scaff -hot [name]               # set hot (picker if no name)
```

> Zone names can't start with `-`, contain `:`, or be `.`. Each zone maps to one directory.

## Per-project auto-run (`.scaff`)

Drop a `.scaff` JSON file in a project to run things on jump:

```json
{
  "auto": true,
  "editor": "code",
  "command": "pnpm dev",
  "browser": { "url": "http://localhost:3000" }
}
```

`scaff config` opens a wizard to create/edit it. On a jump, scaff asks before running an `auto` config (press `y` to confirm). Pass `--skip-config` to jump without auto-run.

## Configuration

Config lives in your OS config directory (override with `SCAFF_CONFIG_DIR`):

| Platform | Path |
|----------|------|
| Windows  | `%APPDATA%\scaff\config.json` |
| macOS    | `~/Library/Application Support/scaff/config.json` |
| Linux    | `~/.config/scaff/config.json` |

Shape:

```json
{
  "version": 3,
  "hot": "dev",
  "zones": { "dev": "C:/Users/you/projects", "work": "C:/work" }
}
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md). Security issues: [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © [glitchoff](https://github.com/glitchoff)
