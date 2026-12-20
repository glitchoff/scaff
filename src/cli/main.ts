/** CLI entry: routes argv to commands and handles bare project jumps. */
async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  const [first] = argv;

  // help/version are cheapest — no config load
  if (first === undefined || first === '-h' || first === '-help' || first === '--help' || first === 'help') {
    const { HELP } = await import('./help.js');
    console.log(HELP);
    return 0;
  }
  if (first === '-v' || first === '-version' || first === '--version' || first === 'version') {
    const { version } = await import('./help.js');
    console.log(version());
    return 0;
  }

  const { getConfigPath } = await import('../config.js');
  const configPath = getConfigPath();
  const { parseArgs, flag } = await import('./args.js');

  if (first === '.') {
    const { runZoneAddDot } = await import('../commands/zone.js');
    return runZoneAddDot(configPath);
  }
  if (first === 'new' || first === 'create') {
    const { runNew } = await import('../commands/new.js');
    return runNew(configPath, parseArgs(argv.slice(1)));
  }
  if (first === '-new' || first === '-create') {
    const { runNew } = await import('../commands/new.js');
    return runNew(configPath, parseArgs(argv.slice(1)));
  }
  if (first === 'list' || first === 'ls') {
    const { runList } = await import('../commands/list.js');
    return runList(configPath, parseArgs(argv.slice(1)));
  }
  if (first === 'config' || first === '-config') {
    const { runConfig } = await import('../commands/config.js');
    return runConfig(configPath, parseArgs(argv.slice(1)));
  }

  if (first === '-' || first === '-back') {
    const { runBack } = await import('../commands/back.js');
    return runBack(configPath);
  }

  if (first.startsWith('-')) return dispatchCommand(first, argv.slice(1), configPath);

  // --skip-config / --no-config to jump without running .scaff
  const skipConfig = argv.includes('--skip-config') || argv.includes('--no-config') || argv.includes('--no-auto');
  const raw = skipConfig ? first : first; // first arg only
  const { loadConfig } = await import('../core/registry/store.js');
  const config = loadConfig(configPath);

  // :name shorthand -> hot:name
  let token = raw;
  if (token.startsWith(':')) {
    if (!config.hot) { console.error('scaff: no hot zone set. Use scaff -zone add <name> <dir>'); return 1; }
    token = `${config.hot}:${token.slice(1)}`;
  }

  try {
    const { resolveToken, ResolveError } = await import('../core/resolve/index.js');
    const { pickProject } = await import('../core/pick/index.js');
    const matches = resolveToken(config, token);
    if (matches.length === 0) {
      const addr = token.split(':');
      if (addr.length === 2) throw new ResolveError(`no project "${addr[1]}" in zone "${addr[0]}".`);
      const hot = config.hot ? ` in hot zone "${config.hot}"` : '';
      throw new ResolveError(`project "${token}" not found${hot}. Try \`scaff -find\`, \`scaff -list\`, or \`scaff <zone>:<token>\`.`);
    }
    const project = await pickProject(matches, token, { first: false });
    console.log(project.path);

    if (!skipConfig) {
      try {
        const { loadProjectConfig, runProjectConfig } = await import('../core/projectConfig/index.js');
        const pc = loadProjectConfig(project.path);
        if (pc?.auto) {
          let run = false;
          if (process.stdin.isTTY && process.stdout.isTTY) {
            run = await fastConfirm(`Run .scaff for ${project.name}? [y/N] `);
          }
          if (run) await runProjectConfig(project.path, pc, { emitMarker: true });
        }
      } catch {}
    }
    return 0;
  } catch (err) {
    console.error(`scaff: ${(err as Error).message}`);
    return 1;
  }
}

/** Dispatches dashed commands (-zone, -update, etc.) to their handlers. */
async function dispatchCommand(command: string, rest: string[], configPath: string): Promise<number> {
  const { parseArgs, flag } = await import('./args.js');
  const args = parseArgs(rest);
  switch (command) {
    case '-setup': {
      const m = await import('../commands/setup.js'); return m.runSetup(args);
    }
    case '-add': {
      const m = await import('../commands/zone.js'); return m.runZoneAddInteractive(configPath, args);
    }
    case '-list':
    case '-ls': {
      const { runList } = await import('../commands/list.js'); return runList(configPath, args);
    }
    case '-find':
    case '-f': {
      const m = await import('../commands/find.js'); return m.runFind(configPath, args);
    }
    case '-open': {
      const { runOpen } = await import('../commands/open.js'); return runOpen(configPath, args);
    }
    case '-zone': {
      const { runZone } = await import('../commands/zone.js'); return runZone(configPath, args);
    }
    case '-alias': {
      const { runAlias } = await import('../commands/alias.js'); return runAlias(args);
    }
    case '-hot': {
      const m = await import('../commands/zone.js'); return m.runZoneHotSet(configPath, args);
    }
    case '-clone':
    case '-c': {
      const m = await import('../commands/clone.js'); return m.runClone(configPath, args);
    }
    case '-stats': {
      const m = await import('../commands/stats.js'); return m.runStats(configPath, args);
    }
    case '-doctor': {
      const m = await import('../commands/doctor.js'); return m.runDoctor(configPath, args);
    }
    case '-export': {
      const m = await import('../commands/sync.js'); return m.runExport(configPath, args);
    }
    case '-import': {
      const m = await import('../commands/sync.js'); return m.runImport(configPath, args);
    }
    case '-exec': {
      const m = await import('../commands/exec.js'); return m.runExec(configPath, rest);
    }
    case '-back': {
      const m = await import('../commands/back.js'); return m.runBack(configPath);
    }
    case '-stack-push': {
      const m = await import('../commands/back.js'); return m.runStackPush(configPath, args);
    }
    case '-completion': {
      const m = await import('../commands/completion.js'); return m.runCompletion(args);
    }
    case '-complete': {
      const m = await import('../commands/completion.js'); return m.runCompleteNames(configPath, args);
    }
    case '-update': {
      const m = await import('../core/update/index.js'); return m.runUpdate(flag(args.options, 'check'));
    }
    default: {
      const { HELP } = await import('./help.js');
      console.error(`scaff: unknown command "${command}".`);
      console.log(HELP);
      return 1;
    }
  }
}

function fastConfirm(msg: string): Promise<boolean> {
  return new Promise((resolve) => {
    process.stdout.write(msg);
    const stdin = process.stdin;
    const wasRaw = (stdin as unknown as { isRaw?: boolean }).isRaw;
    try { (stdin as unknown as { setRawMode?: (v: boolean) => void }).setRawMode?.(true); } catch {}
    stdin.resume();
    const onData = (d: Buffer) => {
      const c = d.toString().toLowerCase()[0];
      cleanup();
      process.stdout.write(c === 'y' ? 'y\n' : c === '\n' || c === '\r' ? '\n' : 'n\n');
      resolve(c === 'y');
    };
    const onEnd = () => { cleanup(); resolve(false); };
    function cleanup() {
      stdin.off('data', onData);
      stdin.off('end', onEnd);
      try { (stdin as unknown as { setRawMode?: (v: boolean) => void }).setRawMode?.(!!wasRaw); } catch {}
      stdin.pause();
    }
    stdin.once('data', onData);
    stdin.once('end', onEnd);
  });
}

/** One-time TTY prompt to install shell integration. */
async function maybePromptSetup(configPath: string): Promise<void> {
  if (!process.stdout.isTTY || !process.stdin.isTTY) return;
  const { loadConfig } = await import('../core/registry/store.js');
  const cfg = loadConfig(configPath) as unknown as Record<string, unknown>;
  if (cfg['_setupPrompted']) return;
  try {
    const { detectShell, hasSetupBlock, profilePath } = await import('../core/shells/index.js');
    const shell = detectShell();
    const profile = profilePath(shell);
    if (hasSetupBlock(profile)) { (cfg['_setupPrompted']=true); try{ const {saveConfig}=await import('../core/registry/store.js'); saveConfig(configPath, cfg as never);}catch{} return; }
    const Enquirer = (await import('enquirer')).default as unknown as { Confirm: new(o:unknown)=>{run():Promise<boolean>} };
    const confirm = new Enquirer.Confirm({ name:'setup', message:'Run scaff anywhere — add shell integration? [Y/n]', initial:true });
    const yes = await confirm.run().catch(()=>false);
    (cfg['_setupPrompted']=true);
    try{ const {saveConfig}=await import('../core/registry/store.js'); saveConfig(configPath, cfg as never);}catch{}
    if (yes) {
      const { installSetup } = await import('../core/shells/index.js');
      installSetup(shell, profile);
      console.log(`✔ Shell integration added to ${profile} — restart your shell.`);
    }
  } catch {}
}

main().then(async c=>{
  if(c===0){
    try{
      const { getConfigPath } = await import('../config.js');
      await maybePromptSetup(getConfigPath());
    }catch{}
  }
  process.exitCode=c;
}).catch(async (err:unknown)=>{
  console.error('scaff: unexpected error —',(err as Error).message??err);
  process.exitCode=1;
});
