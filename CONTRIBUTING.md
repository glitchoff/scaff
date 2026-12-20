# Contributing to scaff

Thanks for helping make one-word jumps better. Contributions of all sizes are
welcome — bug reports, docs, tests, and code.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
All contributions are released under the [MIT License](LICENSE).

## Getting set up

Requires Node.js 18+ and [pnpm](https://pnpm.io/) (the repo pins
`pnpm@10.30.3` via `packageManager`).

```bash
git clone https://github.com/glitchoff/scaff.git
cd scaff
pnpm install
pnpm dev -- -help     # run from source with tsx
pnpm test             # vitest
pnpm exec tsc --noEmit
pnpm build            # tsup -> dist/
```

Useful scripts: `pnpm dev`, `pnpm test`, `pnpm test:watch`, `pnpm build`,
`pnpm start` (run the built `dist/main.js`).

For isolated runs, point `SCAFF_CONFIG_DIR` at a temp directory so you don't
touch your real zones:

```bash
# PowerShell
$env:SCAFF_CONFIG_DIR = "$env:TEMP\scaff-test"
# bash/zsh
export SCAFF_CONFIG_DIR=/tmp/scaff-test
```

## Project layout

```
src/
  cli/         argv routing (main.ts), arg parsing, -help/-version, locate
  commands/    one file per command (zone, list, find, new, open, clone,
               doctor, completion, config, setup, alias, stats, ...)
  core/        registry (config store), resolve (address + matching),
               pick, launch, projectConfig (.scaff), shells, update
  __tests__/   vitest suites (store, resolve, pick, args, cli, doctor, completion)
shell/         scaff.ps1 / scaff.sh / scaff.fish — wrappers that make the jump cd you
```

Key invariants — please don't break these:

1. **The output contract.** The CLI prints the resolved absolute path as a
   line and errors/logs elsewhere; the shell wrapper finds the last line
   that is an existing directory and `cd`s into it. Auto-run commands are
   handed back via a `__SCAFF_RUN__<command>` marker line. If you change
   this protocol, change `shell/scaff.ps1`, `shell/scaff.sh`, and `shell/scaff.fish` in the same
   PR, on all shells.
2. **The filesystem is the index.** Projects are discovered by scanning zone
   directories live (`src/core/resolve/`), not from a maintained database.
   New folders dropped into a zone should be jumpable with no registration.
3. **Cheap paths stay cheap.** `-help`/`-version` short-circuit before any
   config load, and heavy commands are lazy-imported in `src/cli/main.ts`.
4. **One file per command/feature.** Commands live in `src/commands/<name>.ts`
   and are wired into the dispatch switch in `src/cli/main.ts`; keep shared
   logic in `src/core/`, not duplicated between commands.

## Making a change

1. Branch from `main`: `feat/<short-name>`, `fix/<short-name>`, or
   `docs/<short-name>`.
2. Keep the change focused — one feature or fix per PR. Small PRs get
   reviewed and merged faster.
3. Add or update tests in `src/__tests__/` for behavior changes
   (temp `SCAFF_CONFIG_DIR` / temp dirs; never touch the real user config or
   shell profiles in tests).
4. Update docs in the same PR when behavior changes: `README.md` and the
   `-help` text in `src/cli/help.ts` (command lists should come from the
   shared `COMMANDS` table where possible, so help and completion can't drift).
5. If you touch the shell wrappers or setup logic, verify on your shell and
   say so in the PR (CI also runs on Windows/macOS/Linux).

## Before opening the PR

```bash
pnpm test
pnpm exec tsc --noEmit
pnpm build
```

CI (`.github/workflows/ci.yml`) runs typecheck + tests + build on Ubuntu,
Windows, and macOS, and verifies the packed tarball contains
`dist/main.js` and all three shell wrappers. All must pass.

In the PR description: what changed, why, how you tested it, and
`Fixes #<issue>` if it closes an issue.

## Reporting bugs

Open an issue with:

- `scaff -version`, your OS and shell, and how scaff was installed
  (npm/pnpm/bun/source)
- `scaff -doctor --json` output (it redacts nothing — check it for paths
  you'd rather not share first)
- The exact command you ran and what happened vs. what you expected

Please don't attach your full `config.json` if it contains paths you
consider private; zone names + `scaff -zone ls` output are usually enough.

## Security issues

Don't open a public issue — see [SECURITY.md](SECURITY.md).

## Releases

Maintainer-only: bump `version` in `package.json`, then merge to `main`;
`.github/workflows/publish.yml` publishes `scaff-up` to npm.
