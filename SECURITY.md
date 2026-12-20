# Security Policy

## Supported versions

Only the latest published `scaff-up` release on npm receives security
fixes. Please upgrade to the newest version before reporting (check with
`scaff -version`, update with `scaff -update`).

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report privately through GitHub:

- Preferred: [Private vulnerability reporting](https://github.com/glitchoff/scaff/security/advisories/new)
  (Security → Advisories → "Report a vulnerability") on this repository, or
- Otherwise, contact the maintainer directly via
  [@glitchoff](https://github.com/glitchoff) on GitHub.

Include what you found, how to reproduce it, the affected version/platform/
shell, and the impact as you understand it. If possible, keep proof-of-concept
material free of other people's data (your own temp directories are ideal).

You should expect:

- An acknowledgement within a few days.
- A fix or a mitigation plan, and a coordinated disclosure once a patched
  release is available. Credit in the release notes unless you prefer
  otherwise.

## Scope notes — things worth knowing

scaff is a local CLI; these behaviors are by design, but anything that
escapes them is a vulnerability:

- **`.scaff` auto-run.** A project directory containing a `.scaff` file with
  `auto: true` causes scaff to offer to run its `command` (and open its
  `editor`/`browser.url`) when you jump into that project. The
  command runs in your shell via the wrapper's `__SCAFF_RUN__` marker.
  Never jump into an untrusted directory you cloned with a `.scaff` file
  without eyeballing it first — and report any path where auto-run executes
  *without* the interactive confirmation.
- **Shell profiles.** `scaff -setup` and `scaff -alias` append fenced blocks
  to your shell profile (`.bashrc`, `.zshrc`, `~/.config/fish/config.fish`,
  or PowerShell `$PROFILE`).
  Anything that writes outside those fenced blocks, or follows a profile
  path supplied by untrusted input, is a problem — report it.
- **Config file.** Zone directories come from the scaff config file
  (`%APPDATA%\scaff\config.json`, `~/.config/scaff/config.json`, or
  `$SCAFF_CONFIG_DIR`). A malicious project/zone name or path that breaks
  out of path handling (e.g. `:`/`..` injection into jump tokens like
  `<zone>:<name>`) is in scope.
- **Updater.** `scaff -update` fetches the latest version from the npm
  registry and reinstalls globally. Anything that makes it execute
  arbitrary remote code beyond the package manager install of `scaff-up`
  is in scope.
- **No network by design.** Other than the update check/install, scaff
  reads only your local filesystem and config. Unexpected network activity,
  telemetry, or data exfiltration is a vulnerability.

Out of scope: vulnerabilities in Node.js, the shell itself, or tools scaff
delegates to (editors, `git clone` remotes, scaffolding CLIs run by
`scaff new`) — report those upstream; still happy to hear if scaff's use of
them is the problem.

## Hardening tips for users

- Review any `.scaff` file (in projects you clone) before first jump;
  `scaff config` shows/edits it, and `--skip-config` jumps without auto-run.
- Keep `scaff` updated (`scaff -update`) so you pick up fixes.
- Run `scaff -doctor` if jumps behave strangely — it validates config,
  zone directories, shell integration, and `.scaff` files.
