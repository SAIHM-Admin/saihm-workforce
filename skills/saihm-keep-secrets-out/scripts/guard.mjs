#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// guard.mjs asks outgoing.mjs before each push, by itself. Two ways, each works alone: an entry in the settings of Claude Code and Codex, which starts it
// before each command of the agent; and git's own pre-push hook in one repository, for every app, every script and the terminal.
// It never answers "allow", changes no command, and prints no value that it takes for a secret.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve, isAbsolute } from 'node:path';
import { hooks } from './hooks.mjs';

const HELP = `node guard.mjs on [claude | codex]   check each push that an agent makes there: one entry in the app's settings file
node guard.mjs on here   check each push from this repository: git's own hook
node guard.mjs off [claude | codex | here]   take exactly that out again
node guard.mjs show | status   the entry and its file | what is on, tried with a made-up push
node guard.mjs allow <commit>... <server>   let a stopped push through once, after the user's yes to its lines
An agent pushes after the commit, as a command of its own: git [-C <folder>] push [-u] <server> <branch or tag>...
Another line that names git and push is stopped only while a secret waits here that no server has yet.
Not seen: a push in a script, in another program or by a short name (git alias), what a push deletes, submodules, uploads.
"on here" sees scripts and short names, but not git push --no-verify. It needs Node.js 24 or later: without it no push is checked, and it says so.
Exit code: 0 done, 1 not working, 2 wrong use, 3 not done.`;

const WIN = process.platform === 'win32', MINE = '.saihm-workforce/push-check/run.sh', G = await import('./git.mjs').catch(() => undefined);
const LIMIT = 100, APP_LIMIT = 120; // seconds: the app waits longer
const stop = (code) => (why) => { throw Object.assign(new Error(why), { code }); }, wrong = stop(2), cannot = stop(3);
const rows = (text) => text.split('\n').filter(Boolean), say = (line) => console.log(line);
const modern = (node = process.versions.node) => { if (parseInt(node) < 24) cannot(`this needs Node.js 24 or later, and this is Node ${node}`); };
const quoted = (path) => (/^[\w./:@+=-]+$/.test(path) ? path : `'${path.replace(/'/g, "'\\''")}'`); // for sh, on Windows too
const UNSET = ['NODE_OPTIONS', 'NODE_PATH', 'NODE_COMPILE_CACHE', 'NODE_V8_COVERAGE', 'NODE_DEBUG', 'NODE_EXTRA_CA_CERTS', 'OPENSSL_CONF'];
const RUN = `# Written by guard.mjs. The app or git starts this, $1 says which. Only what can hold a push goes on.
unset ${UNSET.join(' ')} # a project or a shell can set them: Node would run other code first, or not start
i=; if [ "$1" != here ]; then
  while IFS= read -r l || [ -n "$l" ]; do i=$i$l; done
  case \${i#*'"command":"'} in *push*|*glab*|*guard.mjs*) ;; *) exit 0 ;; esac
fi
why='Push check: it is not running, because Node.js is not where it was. No push is checked until guard.mjs on was started once more.'
n=${quoted(process.execPath)}; [ -x "$n" ] || n=$(command -v node) || { if [ "$1" = here ]; then echo "$why" >&2; else echo "{\\"systemMessage\\":\\"$why\\"}"; fi; exit 0; }
g=\${0%/*}/guard.mjs; if [ "$1" = here ]; then exec "$n" "$g" "$@"; fi
printf %s "$i" | "$n" "$g" hook "$1"; c=$?; case $c in 0|2) exit $c ;; esac
echo "Nothing was run. The push check is on, but it broke off (exit code $c), so nobody knows what this push sends. Show this to the user: guard.mjs status says more, guard.mjs off turns the check off." >&2; exit 2
`;
function start(app, folder) { // what the app starts. Without the folder it ends with 0, so that no command is held up
  const guard = join(folder, 'guard.mjs'), node = process.execPath, line = `test ! -f "$HOME/${MINE}" || sh "$HOME/${MINE}" ${app}`;
  if (!WIN) return app === 'claude' ? { command: line, onFailure: 'block' } : line; // killed or out of time, it refuses (Claude Code 2.1.295). Codex trusts an entry only as it stands, and on Windows a new place of Node.js would stop every command
  if (app === 'claude') return { command: node, args: [guard, 'hook', app] };
  const text = (path) => `'${path.replace(/['\u2018-\u201b]/g, '$&$&')}'`; // Codex starts it in PowerShell, where these signs too end a text. Without the exit, a Codex before 0.175 gets 1 instead of 2
  return `${UNSET.map((v) => `$env:${v} = `).join('')}$null; $LASTEXITCODE = 1; & ${text(node)} ${text(guard)} hook ${app}; exit $LASTEXITCODE`;
}
const H = hooks({ name: 'push-check', event: 'PreToolUse', matcher: 'Bash|PowerShell', timeout: APP_LIMIT, command: start,
  programs: ['guard.mjs', 'hooks.mjs', 'outgoing.mjs', 'git.mjs'], more: { 'run.sh': RUN }, project: true }), OWN = H.folder;
const slashes = (path) => (WIN ? path.replaceAll('\\', '/') : path); // $HOME of Windows PowerShell can be a company's drive, so it stands only where the path has no form
const ME = `node ${G?.typed(slashes(join(OWN, 'guard.mjs'))) || `"$HOME/${dirname(MINE)}/guard.mjs"`}`;

// ---- Reading a command, once, from left to right. What is only text goes: a comment, a here-document, a quoted word that is more than a name (\0 stands for
// it). What a shell gets as text (sh -c "...", eval, a here-document) is a command too, and so is "$(...)".
const DOC = (n) => `<<-?[ \\t]*(?:(['"])((?:(?!\\${n}).)+)\\${n}|(\\\\?)([^\\s;&|<>()]+)(?=[\\s;&|<>()]))(.*)(?!.)([^]*?)\\n\\${n + 1}\\${n + 3}(?=[\\n)]|$)`; // n: its first group
const SLOT = '\\$\\{[^{}"\'`\\\\]*\\}'; // ${X%% #*}
const TEXT = new RegExp([DOC(1), `"(?:\\\\[^]|${DOC(7)}(?=(?:\\\\[^]|[^"\\\\])*")|[^"\\\\])*"`, "\\$'(?:\\\\[^]|[^'\\\\])*'", "'[^']*'", '\\\\[^]', SLOT, '(?<![^\\s;&|()])#[^\\n]*'].join('|'), 'g');
const READS = /(?:^|[\s/])(?:ba|z|da|k)?sh(?:\s.*)?$/, GETS = /(?:^|[\s/])(?:(?:ba|z|da|k)?sh\s(?:.*\s)?-\w*c|eval)\s*$/; // a shell, before a here-document or a text
const TELLS = /^\s*(?:echo|printf|e?grep|rg|man|alias|for|ssh|docker|jj|[Ww]rite-(?:[Hh]ost|[Oo]utput))\s/; // they print the words, look for them, or push elsewhere
const PUSH = /(?:^|[\s/])(?:gh\s+repo\s+create\s.*--push|git(?:\.exe)?(?:\s+(?:-[cC]|--(?:git-dir|work-tree|namespace|config-env|attr-source))\s+[^\s-]\S*|\s+(?!-[cC]\s|--(?:git-dir|work-tree|namespace|config-env|attr-source)\s)-[\w-]+(?:=\S+)?|\s+[\0$]\S*)*\s+(?:subtree\s+)?push)((?:\s[^]*)?)$/;
const HARMLESS = /\s(?:-[uqvf]*[ndh]|--(?:dry-run|delete|help))(?=\s|$)|^(?:\s+(?!--ta)-\S+)*\s+[^\s-]\S*(?:\s+:\S+)+\s*$/, UNDONE = /\s(?:--no-d|--rep|--pu|-[a-z]*o)/; // a trial, a delete, a question for help; and what takes that back, or takes it for its value
const pushOf = (c) => !TELLS.test(c) && PUSH.exec(c), isPush = (c) => { const m = pushOf(c); return !!m && (!HARMLESS.test(m[1]) || UNDONE.test(m[1])); };
// What stands in "$(...)", "`...`" or "${...}" has quotes of its own, so a second reading puts each on a line of its own: echo "$(echo "it's")" && git push
const WHOLE = new RegExp([`[^"'\\\\$\`<#(){}]+`, DOC(1), "\\$'(?:\\\\[^]|[^'\\\\])*'", "'[^']*'", '\\\\[^]', SLOT, '(?<![^\\s;&|()])#[^\\n]*'].join('|'), 'y');
const CASE = /(?:^|[\s;&|(])case\s+(?:\$\([^()]*\)|`[^`]*`|[^\s$`]|\$(?!\()|`(?![^`]*`))*\s+in\s(?![^]*\besac\b)/; // in it a ) ends only a pattern
function apart(line, text) { // text: of a here-document, where " is no quote -> only the code in it
  const own = []; let i = 0;
  const code = (open, end) => { // as far as the sign that ends it
    let t = '', bare = '', deep = 0, m; // bare: without its texts
    while (i < line.length && (line[i] !== end || deep || (end === ')' && CASE.test(bare)))) {
      if (end === '}' && inner()) continue; const c = line[i]; WHOLE.lastIndex = i;
      if (c === '"') t += words('"'); else if ((end !== '}' || !/['#<]/.test(c)) && (m = WHOLE.exec(line))) { t += m[0]; if (!/['\\$<#]/.test(c)) bare += m[0]; i += m[0].length; } else { deep += c === open ? 1 : c === end && deep ? -1 : 0; t += c; bare += c; i++; }
    }
    i++; return t;
  };
  const inner = () => { // the code in a text -> was there some?
    const c = line[i], two = line.slice(i, i + 2);
    if (c === '`') { i++; own.push(code('', c)); } else if (two === '$(') { i += 2; own.push(code('(', ')')); } else if (two === '${') { i += 2; code('', '}'); } else return false;
    return true;
  };
  const words = (end) => { // a text, without the code in it
    let t = '"'; i++;
    while (i < line.length && line[i] !== end) if (line[i] === '\\') { t += line.slice(i, i + 2); i += 2; } else if (!inner()) t += line[i++];
    i++; return `${t}"`;
  };
  if (text) { i = -1; words(''); return own; }
  const rest = code('', ''); return [rest, ...own].join('\n');
}
const pushes = (list) => list.filter(isPush).length;
function commands(line) { // the simple commands in it, in the reading that shows more pushes
  if (line.includes('<<-')) line = line.replace(/\n\t+/g, '\n'); const once = read(line), again = line.includes('"') && /\$[({]|`/.test(line) ? read(apart(line)) : []; return pushes(again) > pushes(once) ? again : once;
}
// PowerShell: a text over several lines in @'...'@ or @"..."@, a backtick before a sign, <# a comment #>
const LINES = /@(['"])[ \t]*\r?\n([^]*?)\r?\n\1@/, POWER = new RegExp(`<#[^]*?(?:#>|$)|(?<![^\\s;&|(){}])#[^\\n]*|${LINES.source}|'[^']*'|"(?:\`[^]|[^"\`])*"|\`(\\r?\\n|[^])`, 'g');
const power = (line) => line.replaceAll('\\', '/').replace(POWER, (t, sign, lines, next) => (sign ? `${sign}${lines.replace(/["'`]/g, '')}${sign}` : t[0] === '"' ? t.replace(/`[^]/g, '') : t[0] === '#' ? '' : t[0] === '<' || next?.includes('\n') ? ' ' : next ? next.replace(/\W/, '') : t));
const PARTS = /\$?'([^']*)'|"((?:\\[^]|[^"\\])*)"|\\([^])|([^\s;&|()<>'"\\]+)/y; // 'a'\''b' and 'a'"$b"'c' are one text
function whole(all, at) { let w = '', m; PARTS.lastIndex = at; while ((m = PARTS.exec(all))) w += m[1] ?? m[2]?.replace(/\\(["$`\\])/g, '$1') ?? m[3] ?? m[4]; return w; }
function read(line) {
  const more = [], runs = (s) => { for (const m of s.matchAll(/\$\(([^]*)\)|\$\(([^]*)"|(?<!\\)`([^`]*)`/g)) more.push(m[1] ?? m[2] ?? m[3]); }; // what stands in $(...) or `...`
  const goes = (before, shell) => { const c = before.slice(-200).replace(/\\\n/g, '').split(/[;&|(\n]/).pop(); return shell.test(c) && !TELLS.test(c); };
  let text = line.replace(TEXT, (t, ...m) => {
    const [at, all] = m.slice(-2), before = all.slice(0, at), inside = t.slice(t[0] === '$' ? 2 : 1, -1);
    if (t[0] === '#') return ''; if (t.startsWith('${')) return t;
    if (t[0] === '\\') return t[1] === '\n' ? '' : /[\w./:@%+=,`;-]/.test(t[1]) ? t[1] : '\0'; // git -C my\ dir
    if (t[0] === '<') { more.push(m[4]); if (goes(before, READS)) more.push(m[5]); else if (!(m[0] || m[2])) more.push(...apart(m[5], true)); return ''; } // the rest of its line, and its text
    if (goes(before, GETS)) more.push(whole(all, at));
    return /^[\w./:@%+=,-]+$/.test(inside) ? inside : /[\\/]git(?:\.exe)?$/.test(inside) ? 'git' : '\0'; // "C:\Program Files\Git\cmd\git.exe"
  });
  while (text !== (text = text.replace(/\$[({][^(){}]*[)}]|`[^`]*`/g, (t) => { runs(t); return '\0'; }))); // outside quotes, the inner ones first
  return [...text.replace(/[\d&]?>>?(?:&\d|[ \t]*[^\s;&|()]+)/g, '').replaceAll('{}', '\0').split(/[;\n|&(){}`]|(?:^|\s)(?:if|then|elif|else|do|while|until|!)(?=\s)/), ...more.flatMap(commands)];
}
const LOOKS = '(?:tail|head|cat|tee|grep|wc|sed|echo|ls)(?:\\s|$)', WORD = `(?:'[^'\\n]*'|"[^"$\`\\\\\\n]*"|[\\p{L}\\p{N}_./:@%+-][\\p{L}\\p{N}_./:@%+=,#-]*)`;
const FORM = new RegExp(`^(?:\\s*#.*\\n)*\\s*(?:& *)?(?:git|"[^"$\`\\n]*[\\\\/]git(?:\\.exe)?"|'[^'\\n]*[\\\\/]git(?:\\.exe)?')(?:[ \\t]+--no-pager)?(?:[ \\t]+-C[ \\t]+(~?${WORD}))?[ \\t]+push((?:[ \\t]+${WORD})+)`
  + `(?:[ \\t]+2>&1)?\\s*(?:$|&&|\\|\\||[;\\n]|\\|\\s*${LOOKS})`, 'u'); // what follows runs later, or reads what git prints
const YES = new RegExp(`\\bnode\\b.*?\\s((allow|off)\\b(?:\\s+${WORD}(?!\\S))*)`, 'u'); // words of guard.mjs itself, as a refusal shows them
const PATH = /(?<=\bnode\s+)(?:'[^'\n]*guard\.mjs'|\\?"[^"\n]*guard\.mjs\\?")/g; // a home folder can be named Tom & Co
const OPTION = /^(?:-[uqvf]+|--(?:set-upstream|quiet|porcelain|no-verify|no-follow-tags|recurse-submodules=check|force(?:-if-includes|-with-lease(?:=.+)?)?))$/;
function oneForm(line) { // -> { folder, server, names, forced }, or null for any other push
  const [, at = '', rest] = FORM.exec(line) ?? []; if (!rest || commands(line).filter(isPush).length !== 1) return null;
  const bare = (w) => w.replace(/^(['"])(.*)\1$/, '$2'), words = rest.match(new RegExp(WORD, 'gu')).map(bare), options = words.filter((w) => w.startsWith('-'));
  const [server, ...names] = words.filter((w) => !w.startsWith('-')); if (!names.length || names.some((n) => /^([+:]|tag$|$)|\*/.test(n)) || !options.every((o) => OPTION.test(o))) return null;
  return { folder: bare(at).replace(/^~(?=\/|$)/, homedir), server, names, forced: options.some((o) => /^(-\w*f|--force)/.test(o)), alone: options.includes('--no-follow-tags') };
}
const STAYS = new RegExp(`^\\s*(?:$|git\\s+(?:add|commit|status|diff|log|fetch|pull|tag|rm|mv)(?:\\s|$)|${LOOKS})`); // they change neither folder nor branch
function inForm(line) { // the refused push in that form, with names where nothing else can be meant
  const all = commands(line), push = all.find(isPush), any = `git ${/\bcd\s|\s-C\s/.test(line) ? '-C <folder> ' : ''}push <server> <branch or tag>`;
  if (!all.every((c) => c === push || STAYS.test(c))) return any;
  const [, branch, home] = /^\*(\S+) (.*)$/m.exec(run('for-each-ref', '--format=%(HEAD)%(refname:short) %(push:remotename)', 'refs/heads').out) ?? [], known = servers();
  const here = branch ? ` ${G.typed(branch)}` : '', own = push.trim().replace(/(?<=\s)[\w./:%+=,#@-]+(?=\s|$)/g, (w) => G.typed(w)); // PowerShell reads @x and a,b in its own way
  return ['', here, ` ${G.typed(home || (known[1] ? 'origin' : known[0]))}${here}`].map((x) => own + x).find((c) => { const s = oneForm(c)?.server; return known.includes(s) && !git('config', `remote.${s}.push`)[0]; }) ?? any; // that setting can send it elsewhere
}

// ---- What a push would send. Thrown: code 2, the names have no clear meaning; code 3, there was no answer
const run = (...how) => G.run(how, { wait: 9000 }), git = (...how) => rows(run(...how).out), servers = () => { const r = run('remote'); return r.ok ? rows(r.out) : cannot(r.why); };
const ALONE = !WIN && process.argv[2] === 'hook', outgoing = (args, end, more) => { // under an app it gets a group of its own, and what is left of that (a git or ssh that hangs) ends with it. In a terminal ssh can ask for a password, so there it stays
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'outgoing.mjs'), '--all', ...args], { encoding: 'utf8', timeout: Math.max(1, Math.ceil(end - Date.now())), maxBuffer: 2 ** 28, windowsHide: true, detached: ALONE, ...more });
  if (ALONE) try { process.kill(-r.pid, 'SIGKILL'); } catch { /* nothing is left */ } return r;
};
const mark = (address) => createHash('sha256').update(address).digest('hex').slice(0, 16); // stands for an address, which can hold a password
const markOf = (server) => mark(git('remote', 'get-url', '--push', server)[0] ?? server);
function check(server, names, forced) { // -> the lines of outgoing.mjs that the user has to see
  modern(); const r = outgoing(['--push', server, ...names], Date.now() + (LIMIT - process.uptime()) * 1000);
  const [first = '', ...facts] = rows(r.stdout ?? ''), [, use, why] = /^(?:(WRONG USE)|NOT CHECKED): (.*)$/.exec(first) ?? [];
  if (why || !first || r.status > 1 || r.error) (use ? wrong : cannot)(why ?? (r.error?.code === 'ETIMEDOUT' ? `no answer within ${LIMIT} seconds` : 'outgoing.mjs did not run to its end'));
  const by = facts.find((l) => l.startsWith('by its settings: ')); if (by) wrong(by.slice(17));
  return [...((forced && /\S+ is another tag there/.exec(first)) || []), ...facts.filter((l) => /^(FOUND|ASK): |^not checked: .* \(over \d+ MB\)$/.test(l) || (forced && /^(only on the server: |what follows is about )/.test(l)))];
}
const clean = (text) => { const t = G ? text.split('\n').map(G.visible).join('\n') : text; return G && parseInt(process.versions.node) > 23 ? G.mask(t) : t; }; // no secret, and no sign that turns the text around. An older Node cannot build the patterns, and has read nothing yet
const reason = (e) => (e.code > 1 ? e.message : 'an error of its own');
const list = (lines, why, n = lines[9] ? 8 : 9) => [...lines.slice(0, n), ...(lines[n] ? [`and ${lines.length - n} more lines`] : []), ...(why ? [`NOT CHECKED: ${why}`] : [])].join('\n');

// ---- The second net, under the reading: a line that names git and push, but no push that the reading sees. A shell knows more ways to write one than any list of them.
// So what counts here is not the line, but whether something waits that must not go out: in this folder's repository, and in each one that the line names
const NET = 20, WORDS = /'([^']*)'|"([^"]*)"|((?:\\.|[^\s;&|()<>'"`=])+)/g; // seconds; the words of a line, more or less
// A line without odd signs, in which every command is known to push nothing, needs no second look: git commit -m "Add push notifications", grep -rn "git push" docs
const PLAIN = /^(?:[^'"\\$`#<(){}]|'[^']*'|"[^"\\$`]*")*$/, CALM = new RegExp('^\\s*(?:$|(?:git(?:\\s+--no-pager|\\s+-C\\s+\\S+)*\\s+(?:add|blame|branch|cat-file|check-attr|check-ignore|checkout|cherry-pick|commit|config|describe|diff|fetch|grep|help|log|ls-files|ls-tree|merge|mv|pull|reflog|remote|reset|restore|rev-list|rev-parse|rm|shortlog|show|stash|status|switch|tag)(?![^]*\\s(?:-O|--op|--upl))'
  + '|gh\\s+(?:pr\\s+(?:view|list|checks|comment|diff|status)|issue|run|workflow|search)|docker\\s+(?:push|pull|tag|images|ps|logs)|sed\\s+-n\\s+\\d+(?:,\\d+)?p|find(?![^]*\\s-(?:exec|ok))|cat|cd|cut|echo|[ef]?grep|head|jq|ls|mkdir|printf|pwd|rg|sort|tail|tee|touch|true|uniq|wc|[Ww]rite-(?:[Hh]ost|[Oo]utput))(?:\\s|$))');
const texts = (line) => line.replace(/<<'(\w+)'([^\n]*)\n(?:[^]*?\n)?\1(?=\n|$)/g, '$2').replace(/"\$\(cat\s*\)"/g, '""'); // nothing in <<'EOF' runs: git commit -m "$(cat <<'EOF' ...
const calm = (line, all) => PLAIN.test(texts(line)) && all.every((c) => CALM.test(c) || pushOf(c)); // a push that the reading sees here sends nothing: a trial, a delete, a question for help
const top = (folder) => (is(join(folder, '.git')) ? folder : folder === dirname(folder) ? '' : top(dirname(folder)));
function unsent(line, cwd) { // -> the lines FOUND
  const bare = line.replace(/\\[nrt]/g, ' ').replace(/['"\\$`^]/g, ''); if (!/\b(?:git|gh|glab|hub)\b/i.test(bare) || !/\bpush\b|\bglab\s+mr\s+(?:create|new)\b/i.test(bare)) return []; // glab mr create --fill pushes, too
  const path = (w) => (WIN ? w.replace(/^\/([a-z])(?=\/)/i, '$1:') : w.replace(/\\(.)/g, '$1')).replace(/^(?:~|\$HOME|\$\{HOME\})(?=[\\/]|$)/, homedir);
  const place = (w) => { if (/^[\\/]{2}/.test(w)) return ''; /* \\server\share: Windows would sign in there */ try { const at = top(resolve(cwd, path(w))); return at && fs.realpathSync.native(at); } catch { return ''; } }, own = place('.'), end = Date.now() + NET * 1000; // a word can be too long for a path
  const places = [...new Set([own, ...[...line.matchAll(WORDS)].slice(0, 500).map((m) => place(m[1] ?? m[2] ?? m[3]))])].filter(Boolean).slice(0, 5);
  return places.flatMap((at) => {
    const r = outgoing(['--unsent'], end, { cwd: at, input: bare });
    return rows(r.stdout ?? '').slice(1).filter((l) => l.startsWith('FOUND: ')).map((l) => (at === own ? l : `${l} in ${slashes(at)}`));
  });
}

// ---- What the user said yes to: a line for each yes, and one for each use. A yes counts once for the agent's app and once for git
const ALLOWED = join(OWN, 'allowed.txt'), STOPPED = join(OWN, 'stopped.txt'); // STOPPED: the last push that was refused, and its lines
const text = (file) => H.read(file, 'utf8') ?? '', count = (what, id, to) => text(ALLOWED).split(`${what} ${id} ${to}\n`).length - 1;
const note = (what, ids, to) => fs.appendFileSync(ALLOWED, ids.map((id) => `${what} ${id} ${to}\n`).join(''), { mode: 0o600 });
function letThrough(way, ids, to) {
  const yes = ids.length && ids.every((id) => count('yes', id, to) > count(way, id, to));
  if (yes) try { note(way, ids, to); } catch { /* a sandbox: the yes holds for this commit alone, all the same */ } return yes;
}
const NOBODY = 'Nobody is asked in this mode, so only the user can run this, in a terminal: ', THERE = 'Run this now, the app shows the user each line below and asks there: ',
  CHAT = ' A user who can only answer in the chat, with nothing to click, runs this in a terminal: ';
function refusal(lines, why, ids, server, folder, who) { // the lines come last: an agent that reads only the end (| tail) sees them too
  const found = lines.length, last = clean(list(lines, why)); // ids: only with git.mjs
  const way = ids.length ? G.shell(...(folder ? [['cd', slashes(folder)], ', then '] : []), `${ME} allow ${ids.join(' ')} `, [server]) : '', then = way && `${way} and then the same push again.`;
  try { fs.writeFileSync(STOPPED, `${way}\n${last}`, { mode: 0o600 }); } catch { if (who === THERE) who = ''; /* the question before allow has no lines then */ }
  if (who === CHAT) return `The push check ${found ? `found in this push:\n${last}\n` : `could not check this push. Not checked: ${why}. `}Nothing has been sent yet. Yes sends it ${found ? 'as it is. No stops it, and the agent can change it first' : 'unchecked. No stops it'}.${then && who + then}`;
  return `The push check ${found ? 'stopped' : 'could not check'} this push, nothing has been sent. ${way && who === THERE ? who : `Show the user ${found ? 'each line below' : 'why, below, and try the same push again later'}. ${
    way ? who || `Only after the user's yes to ${found ? 'all of them' : 'send it unchecked'}: ` : 'The user can run it in a terminal.'}`}${then}${found ? ' Without that yes, change the push first:' : ''}\n${last}`;
}

// ---- Way one: the entry of Claude Code and Codex
function hook(app) { // before each command of the agent: silent when it holds no push
  let j; try { j = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return; }
  let line = j?.tool_input?.command; if (typeof line !== 'string' || j.tool_target_is_remote) return; const typedLine = line; // Codex: it runs on another computer
  const unasked = /^(bypassPermissions|dontAsk)$/.test(j.permission_mode); let asks = app === 'claude' && !unasked, ids = [], server = '', folder = '', to = '', lines = [], why = '';
  const answer = (permissionDecision, said) => { // Codex knows no "ask", and takes a refusal from stderr
    if (app === 'codex') { console.error(clean(said)); process.exitCode = 2; }
    else say(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason: clean(said) } }));
  }, no = (said) => answer('deny', `Nothing was run. ${said}`);
  try {
    const n = (l) => pushes(commands(l)), joined = line.replace(/(\\\\|(?<![^\s;&|()])#.*)|\\\r?\n|\r/g, '$1'), asIs = line.replace(/\r/g, ''); // a comment ends with its line
    const posix = line.includes('<<') && n(asIs) > n(joined) ? asIs : joined; // a line of a here-document can end with a backslash
    // Codex gives PowerShell no name of its own: no other shell has texts in @'...'@, but it has no <<EOF, and on Windows the reading with more pushes counts
    line = j.tool_name === 'PowerShell' || (app === 'codex' && ((LINES.test(line) && !/<<-?[ \t]*['"\\]?\w/.test(line)) || (WIN && n(power(line)) > n(posix)))) ? power(line) : posix;
    if (!commands(line).some(isPush)) { // allow or off?
      const [, typed, what] = (/guard\.mjs/.test(line) && line.replace(PATH, 'guard.mjs').split(/[;&|(\n]/).map((c) => !TELLS.test(c) && YES.exec(c)).find(Boolean)) || [];
      const [way, ...known] = text(STOPPED).split('\n'), whole = way.slice(way.indexOf(`${ME} allow `)); // a server named 'a;b' is cut above
      const own = typed && whole.startsWith(`${ME} ${typed} `) && line.trim().endsWith(whole) ? whole.slice(ME.length + 1) : typed, it = `${ME} ${own}`, same = way.endsWith(it); if (!own) {
        if (calm(typedLine, commands(line))) return; const found = unsent(typedLine, resolve(j.cwd ?? '.')), what = 'The push check cannot tell whether this line pushes: it names git and push', way = 'a command of its own: git push <server> <branch or tag>'; if (!found.length) return;
        if (asks) answer('ask', `${what}. A secret is here that has not been pushed yet:\n${list(found)}\nNothing has been run yet. Yes runs the line as it is. No stops it; to push, the agent then writes ${way}`);
        else no(`${what}, and a secret is here that has not been pushed yet. Show the user each line below. To push, write ${way}. If this line pushes nothing, run its commands one at a time, each written out in full; what is stopped even then, the user can run in a terminal.\n${list(found)}`);
        return;
      }
      if (app === 'codex' && !unasked) return;
      const there = same && /^cd /.test(way) ? way : G.shell(['cd', slashes(j.cwd ?? '.')], `, then ${it}`); // for a terminal, which stands elsewhere
      if (unasked) no(NOBODY + there); else answer('ask', (what === 'off' ? 'This turns the push check off. Is that what you want?' : `This lets a push through that the push check stopped: ${own}. Its lines${
        same ? `:\n${known.join('\n')}\n` : ' are not known any more. '}Say yes only when you have seen them and accept each.`) + CHAT + there);
      return;
    }
    const form = oneForm(line); const steps = [j.cwd || '.', form?.folder || '.']; try { for (const f of isAbsolute(steps[1]) ? steps.slice(1) : steps) process.chdir(f); } catch { wrong('its folder is not there'); } // step by step, as git goes: behind a link, .. is another folder
    const typedAt = resolve(...steps), here = process.cwd(); let at = here; try { if (fs.realpathSync(typedAt) === fs.realpathSync(here)) at = typedAt; } catch { /* only git's way leads there */ }
    if (!form) { no(`The push check reads a push in one form only, after the commit, as a command of its own: ${inForm(line)}`); return; }
    if (!form.alone && git('config', '--type=bool', 'push.followTags')[0] === 'true') wrong('by the setting push.followTags, tags go along that it does not name. Say --no-follow-tags, and push a tag by its name');
    const { file, used } = hookOf(); if (used && isOurs(file)) asks = false; // git's own hook stops it too: one question is enough
    server = form.server; if (unasked || asks || form.folder) folder = at; to = markOf(server); ids = [...new Set(git('rev-parse', ...form.names.map((n) => n.split(':')[0]), '--').filter((x) => ID.test(x)))];
    lines = check(server, form.names, form.forced);
  } catch (e) {
    if (e.code === 2 || /in no git repository/.test(e.message)) { no(`The push check cannot tell what this push sends: ${e.message}.`); return; }
    why = reason(e);
  }
  if (!(lines.length || why) || letThrough('agent', ids, to)) return;
  answer(asks ? 'ask' : 'deny', refusal(lines, why, ids, server, folder, asks ? CHAT : unasked ? NOBODY : app === 'claude' && THERE));
}

// ---- Way two: git's own hook in one repository. git names each branch and commit itself
const HOOK = `#!/bin/sh
# The push check of the skill saihm-keep-secrets-out, written by its guard.mjs. To take it out: guard.mjs off here
# A hook that stood here before is now pre-push.next, and runs after the check.
list=$(cat; echo .); list=\${list%.}; run=${quoted(slashes(join(OWN, 'run.sh')))}; [ -f "$run" ] || run="$HOME/${MINE}"
if [ -f "$run" ]; then printf %s "$list" | sh "$run" here "$@"; [ $? -ne 9 ] || exit 1
else echo "The push check is not on this computer any more, so this push was not checked. Its hook: $0" >&2; fi
next=$(dirname "$0")/pre-push.next
[ ! -x "$next" ] || printf %s "$list" | "$next" "$@"
`;
const isOurs = (file) => text(file).includes(MINE), is = (path) => fs.lstatSync(path, { throwIfNoEntry: false }), ID = /^[0-9a-f]{40,64}$/;
function hookOf(at) { // where the pre-push hook belongs, and does git look there? The last line of the answer is git.mjs, which turns hooks off for its own calls
  const how = at ? ['--git-dir', at] : [], r = run(...how, 'rev-parse', '--git-common-dir'), folder = join(resolve(r.ok ? r.out.trim() : cannot(r.why)), 'hooks'), set = run(...how, 'config', '--type=path', '--get-all', 'core.hooksPath').out.split('\n').slice(0, -2).pop(); // at: the git folder itself, where git 2.43 answers only when it is named
  return { file: join(folder, 'pre-push'), used: set === undefined /* '' is set too, and starts no hook */ || resolve(git(...how, 'rev-parse', '--show-toplevel')[0] ?? '', set) === folder };
}
function here(name, address) { // started by git for one server, with a line for each name. Exit code 9 stops the push. A delete sends nothing
  const all = rows(fs.readFileSync(0, 'utf8')).map((l) => l.split(' ')).filter(([, id]) => !/^0+$/.test(id)); if (!all.length) return; if (!G) cannot('git.mjs is not there');
  const to = mark(address), ids = [...new Set(all.map(([, id]) => id))]; let server = '', lines = [], why = '';
  try {
    const known = servers(); server = known.includes(name) ? name : known.find((r) => git('remote', 'get-url', '--push', '--all', r).includes(address)) ?? '';
    if (!server) cannot('it goes to an address that no server in git remote has');
    lines = check(server, all.map(([, id, there]) => `${id}:${there}`), true); // what needs force and has none, git has refused already
  } catch (e) { why = reason(e); }
  if (!(lines.length || why) || letThrough('git', ids, to)) return;
  console.error(refusal(lines, why, ids, server || to)); process.exitCode = 9;
}

// ---- on, off, show, status, allow. "on" is said only after a made-up push with a made-up key was stopped
function proof(app, file) { // through the entry as the app starts it, or by git's hook as it stands in this file -> '' when it was stopped, or why not
  let box; try {
    box = fs.mkdtempSync(join(tmpdir(), 'push check ')); const key = `gh${'p'}_${mark(box).repeat(3).slice(0, 36)}`; fs.writeFileSync(join(box, 'made-up.txt'), `token = "${key}"\n`);
    for (const how of ['init -q --template= .', 'init -q --bare --template= server', 'remote add origin ./server', 'add made-up.txt', '-c user.name=x -c user.email=x@example.com -c commit.gpgsign=false commit -q -m x']) G.git(['-C', box, ...how.split(' ')]);
    if (!app) { fs.mkdirSync(join(box, '.git/hooks')); fs.writeFileSync(join(box, '.git/hooks/pre-push'), fs.readFileSync(file), { mode: 0o755 }); }
    const { command, args } = app ? H.see(app).there : { command: 'git -c core.hooksPath=.git/hooks push -q origin HEAD' }, input = JSON.stringify({ cwd: box, tool_input: { command: 'git push origin HEAD' } });
    const o = { cwd: box, encoding: 'utf8', timeout: APP_LIMIT * 1000, input }, r = args ? spawnSync(command, args, o) : app === 'codex' ? spawnSync(...(WIN ? [`${process.env.SystemRoot}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`, ['-NoProfile', '-Command', command]] : [process.env.SHELL || '/bin/sh', ['-lc', command]]), o) : spawnSync(command, { ...o, shell: true });
    const said = `${r.stdout}${r.stderr}`, stopped = app === 'claude' ? /"(ask|deny)"/.test(r.stdout) : r.status === (app ? 2 : 1);
    if (stopped && /FOUND: made-up\.txt/.test(said) && !said.includes(key)) return '';
    return /not checked: [^"\n]*/i.exec(said)?.[0] ?? `the made-up push was not stopped (${r.error?.code ?? `exit code ${r.status}`})`;
  } catch (e) { return `the made-up push could not be made: ${e.message}`; } finally { try { if (box) fs.rmSync(box, { recursive: true, force: true, maxRetries: 3 }); } catch { /* on Windows a program can still be in it */ } }
}
const tell = (bad, line) => { if (bad) process.exitCode = 1; say(line); };
const state = (why, not, waits, word = 'RUNNING') => (why ? `NOT WORKING: ${why}` : not ? `NOT ${word}: ${not}` : waits ? 'Waiting for your yes in Codex: type /hooks there and trust this entry' : 'on. A made-up push with a made-up key was stopped just now');
const see = (which) => (which ? [which] : ['claude', 'codex']).map((app) => ({ app, ...H.see(app) })), ELSEWHERE = 'core.hooksPath sends git to other hooks here';
const shown = (x) => `${x.title}: ${x.setUp ? `into ${x.file}, "hooks", "PreToolUse":\n${JSON.stringify(x.entry, null, 2)}` : `not set up here, there is no folder ${x.folder}`}`;
function told(app) {
  const { title, file, link, there, broken, stopped, unsure, waits } = H.see(app); if (!there) { tell(broken, `${title}: ${broken ? `${file} cannot be read: ${broken}` : 'off'}`); return; }
  const why = stopped ? '' : proof(app), not = (stopped || unsure) && `${stopped || unsure}, so the app ${stopped ? 'checks no push' : 'may check no push from this folder'}. What still works, in each repository: ${ME} on here`;
  tell(why || not, `${title}: ${state(why, not, waits, stopped ? 'RUNNING' : 'SURE')}. The entry is in ${file}${link && `, a link to ${link}`}`);
}
function on(which) {
  modern(); if (process.env.SUDO_UID) cannot('run it without sudo: the files would belong to root'); if (which === 'here') { onHere(); return; }
  const all = see(which).filter((x) => x.setUp || say(shown(x))); if (!all.length) { process.exitCode = 1; return; } H.install();
  for (const x of all) try { if (!noted().includes(resolve(x.file))) fs.appendFileSync(FILES, `${resolve(x.file)}\n`, { mode: 0o600 }); if (!H.on(x.app)) say(`${x.title}: the entry was there already`); told(x.app); } catch (e) {
    if (e.code !== 3) throw e; tell(true, `${x.title}: ${x.file} stays as it is: ${e.message}. To put the entry in by hand: ${shown(x)}`);
  }
  say(`To turn it off: ${ME} off`);
}
function off(which) {
  if (which === 'here') offHere(); else for (const { app, title, file, lines } of see(which)) {
    let gone, why = ''; try { gone = H.off(app); } catch (e) { if (e.code !== 3) throw e; if (lines.length) why = `${e.message}. The entry stands in line ${lines.join(', ')}: take it out by hand`; }
    tell(why, `${title}: ${why ? `${file} stays as it is: ${why}` : gone ? `off. The entry is out of ${file}` : 'it is off already'}`);
  }
  const users = [...see().filter((x) => x.there || x.lines.length).map((x) => x.title), ...others(), ...heres().filter((f) => isOurs(slotOf(f)) || behind(f)).map(folderOf)];
  if (users.length) say(`The programs in ${OWN} stay, they are used by: ${users.join(', ')}`); else try { H.remove(); } catch { say(`The programs in ${OWN} stay: this folder may not be changed here`); }
}
const HERES = join(OWN, 'here.txt'), heres = () => rows(text(HERES)); // where git looks for the hook, in each repository that got ours
const FILES = join(OWN, 'apps.txt'), noted = () => rows(text(FILES)); // each settings file that got the entry: CLAUDE_CONFIG_DIR and CODEX_HOME can name others
const others = () => noted().filter((f) => !see().some((x) => resolve(x.file) === f) && text(f).replace(/\\+/g, '/').includes(`${dirname(MINE)}/`));
const folderOf = (file) => { const own = dirname(dirname(file)); return basename(own) === '.git' ? dirname(own) : own; }; // a submodule has no .git of that name
const what = (f) => { const s = is(f); return s && (s.isSymbolicLink() ? `-> ${fs.readlinkSync(f)}` : `${s.mode} ${text(f)}`); }, same = (a, b) => !!is(b) && what(a) === what(b); // a link and a copy of its text are two things
const bare = (t) => t.replace(/ run=.*?; \[/, ' run=; ['), added = (file) => (isOurs(file) && bare(text(file)) !== bare(HOOK) ? 'somebody added lines to the pre-push hook here, and they would be lost (put them into an executable file pre-push.next beside it, chmod +x: it runs after the check)' : ''); // the path in it can be another one. A later version has to know this text as well
// The name under which a hook was started: sh, bash and Ruby, Python, Node. What only asks for the folder goes first, and so does awk, where $0 is a line
const SELF = String.raw`(?:\$\{?(?:0|BASH_SOURCE)|\$PROGRAM_NAME\b|__(?:file__|FILE__|filename)\b|\bargv\[0\]|\bprocess\.argv\[1\])`;
const FOLDER = new RegExp(String.raw`\b[gmn]?awk\b[^'\n]*'[^']*'|\bdirname\b[\s("'$-]*(?:(?:readlink|realpath|os\.path\.\w+)\b[\s("'$f-]*)?${SELF}(?:\[0\])?|\$\{(?:0|BASH_SOURCE(?:\[0\])?)%\/\*\}|${SELF}\)(?:\.\w+\(\))*\.parent`, 'g');
const byName = (t) => new RegExp(`husky|${SELF}`).test(t.replace(FOLDER, '')) || (/^#!.*\bnode\b/.test(t) && !/\brequire\(/.test(t)); // Node reads a module by the end of its name, and knows no .next
const ofPreCommit = (file) => /^# File generated by pre-commit/m.test(text(file)), mayRun = (file) => WIN || !!(is(file).mode & 0o100);
// The place of our hook: where git looks, but behind pre-commit where that stands. It starts pre-push.legacy first, and moves any other hook there when it is installed again
const slotOf = (first) => (ofPreCommit(first) ? `${first}.legacy` : first);
// Another program has put its hook in front of ours since, and does not start it: lefthook names ours pre-push.old
const behind = (first) => (is(dirname(first)) ? fs.readdirSync(dirname(first)).filter((f) => /^pre-push\.(?!next$)/.test(f)).map((f) => join(dirname(first), f)).find((f) => f !== slotOf(first) && isOurs(f) && !added(f)) : undefined);
const TAKEN = 'there is another file pre-push.next in the hooks folder already';
function keep(file, next) { // the user's hook gets a second name, and stands in its place until ours does. Nothing is overwritten, also when two of these runs start at once -> was it made now?
  if (same(file, next)) return false; // from a run that was cut off here
  try { if (is(file).isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(file), next); else try { fs.linkSync(file, next); } catch (e) { if (e.code === 'EEXIST') throw e; fs.copyFileSync(file, next, fs.constants.COPYFILE_EXCL); /* a disk without links */ } } catch (e) { if (e.code === 'EEXIST') cannot(`${TAKEN}: nothing was changed`); throw e; }
  return true;
}
function onHere() {
  const { file: first, used } = hookOf(), file = slotOf(first), folder = dirname(first), next = `${first}.next`, hook = Buffer.from(HOOK).toString('latin1'), was = H.read(file) ?? '', theirs = !isOurs(file) && is(file), b = !isOurs(file) && behind(first);
  const no = added(file) || (b ? `another program has put its hook in front of ours, which is ${basename(b)} now. Run guard.mjs off here first, then on here` : !used ? `${ELSEWHERE} (husky does this)` : is(folder)?.isSymbolicLink() ? 'the hooks folder here is a link to another one' : !isOurs(file) && is(next) && !(theirs && same(file, next)) ? TAKEN
    : theirs && byName(text(file)) && 'the pre-push hook here goes by its own name, so it cannot be moved');
  if (no) cannot(`${no}: nothing was changed`); H.install(); fs.mkdirSync(folder, { recursive: true }); const made = theirs && keep(file, next);
  try { if (!heres().includes(first)) fs.appendFileSync(HERES, `${first}\n`, { mode: 0o600 }); } catch (e) { if (made) fs.rmSync(next); throw e; }
  if (was !== hook || !mayRun(file)) { // the same one again: nothing to write, and so nothing that off here puts back at this moment is written over
    let put; try { put = H.write(file, hook, 0o755, was); } finally { if (!put && made && !isOurs(file)) fs.rmSync(next, { force: true }); }
    if (!put && !isOurs(file)) cannot('the hook here was changed at the same moment: run this again');
  }
  const not = !mayRun(first) && MAY, why = not ? '' : proof('', file);
  tell(why || not, `This repository: ${state(why, not)}. The hook is ${file}${file === first ? '' : ': pre-commit starts it'}${is(next) ? '. The one that was there runs after it' : ''}\nTo turn it off, in this repository: ${ME} off here`);
}
function offHere() {
  const { file: first } = hookOf(), next = `${first}.next`, back = is(next) && text(next) !== text(first) /* lefthook over itself */, file = isOurs(slotOf(first)) ? slotOf(first) : behind(first), forget = () => { try { if (is(HERES)) fs.writeFileSync(HERES, heres().filter((f) => f !== first).map((f) => `${f}\n`).join(''), { mode: 0o600 }); } catch { /* a sandbox: status says then that the hook is gone */ } };
  if (!file) { forget(); say('This repository: it is off already'); return; } if (added(file)) cannot(`${added(file)}: nothing was changed`);
  if (back) fs.renameSync(next, file); else { fs.rmSync(file); fs.rmSync(next, { force: true }); } forget(); say(`This repository: off. ${back ? `The hook that was there before is back${file === first ? '' : `, as ${basename(file)}`}` : 'The hook is gone'}`);
}
const MAY = 'the hook may not be started (chmod +x)';
function status() {
  told('claude'); told('codex'); const tried = new Map(); // one made-up push for all hooks with the same text
  for (const first of heres().filter((f) => is(dirname(dirname(f))))) {
    const name = `Repository ${folderOf(first)}`, file = slotOf(first), b = !isOurs(file) && behind(first);
    if (!isOurs(file)) { tell(true, `${name}: ${b ? `NOT SURE: another program has put its hook in front of ours, which is ${basename(b)} now, and may not start it. guard.mjs off here, then on here puts ours first` : `NOT RUNNING: ${is(file) ? 'another pre-push hook has taken its place' : 'its pre-push hook is gone'}. guard.mjs on here puts it back, off here takes it off this list`}`); continue; }
    let not; try { process.chdir(folderOf(first)); not = !hookOf(dirname(dirname(first))).used ? ELSEWHERE : !(mayRun(first) && mayRun(file)) && MAY; } catch (e) { tell(true, `${name}: NOT CHECKED: ${reason(e)}`); continue; }
    if (!not && !tried.has(text(file))) tried.set(text(file), proof('', file)); const why = not ? '' : tried.get(text(file)); tell(why || not, `${name}: ${state(why, not)}${file === first || why || not ? '' : '. pre-commit starts it'}`);
  }
  if (H.older() || (H.read(join(OWN, 'run.sh')) ?? RUN) !== RUN || see().some((x) => x.there && x.there.onFailure !== x.entry.hooks[0].onFailure)) say(`The entry, the programs in ${OWN}, or the Node.js that they start with, are not the ones here: guard.mjs on takes these`);
}
function allow(...ids) { // the last word is the server: its name, or what stands for an address without one
  const server = ids.pop(), address = /^[0-9a-f]{16}$/.test(server);
  if (!ids.length || !(address || servers().includes(server)) || !ids.every((id) => ID.test(id) && run('cat-file', '-e', id).ok)) wrong('allow needs the full id of each commit, and then the server');
  if (!is(OWN)) cannot('the push check is not on'); note('yes', ids, address ? server : markOf(server));
  say(`Let through once: ${ids.join(' ')} to ${server}. Now the same push again.`);
}
const show = () => see().forEach((x) => say(shown(x))), DO = { on, off, show, status, allow, hook, here };
try {
  const words = process.argv.slice(2); if (!/^((on|off)( (claude|codex|here))?|show|status|(allow|hook|here) .+|-h|(--)?help)$/.test(words.join(' '))) wrong('it takes one of these words');
  (DO[words[0]] ?? (() => say(HELP)))(...words.slice(1));
} catch (e) {
  process.exitCode = e.code === 2 ? 2 : 3;
  say(e.code === 2 ? `WRONG USE: ${e.message}\n${HELP}` : `NOT DONE: ${e.code === 3 ? e.message : /EACCES|EPERM|EROFS/.test(e.code) ? `${e.path} may not be written here (a sandbox?)` : `this script failed (${e.name}, ${/\w+\.mjs:\d+/.exec(e.stack)?.[0]})`}`);
}
