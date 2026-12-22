// SPDX-License-Identifier: see LICENSE.txt of this skill
// git.mjs: what the questions beside this file share. It is never started by itself.
// It asks git with the settings off that change an answer, start a program or write something. Two kinds stay on, as with git itself: the
// filters that the settings name (Git LFS), and how a server is reached (an ssh command, a credential helper, insteadOf). It stores only what
// `git fetch` stores, and moves no name but those in refs/remotes. It prints no address of a server, and no value that it takes for a secret.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, delimiter, dirname, isAbsolute, join, posix, relative, resolve } from 'node:path';
import util from 'node:util'; // not { parseArgs }: a Node without it must get as far as saying so, and so no file here uses words newer than Node 14

class Stop extends Error { constructor(code, why) { super(why); this.code = code; } }
export const wrong = (why) => { throw new Stop(2, why); }, cannot = (why) => { throw new Stop(3, why); };
export const rows = (text) => text.split('\n').filter(Boolean), zs = (text) => text.split('\0').filter(Boolean);
export const lined = (list) => list.map((x) => `${x}\n`).join(''), uniq = (list) => [...new Set(list)];
export const short = (id) => id.slice(0, 10), plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export let root; let program, busy = ''; // busy: a merge, a rebase or the like that waits for its end
// ---- Starting git
// Of the GIT_ variables only those stay that say how to reach a server: the others can send git to another repository.
const KEEP = /^GIT_(SSH|SSH_COMMAND|SSH_VARIANT|ASKPASS|SSL_\w+|HTTP_\w+|PROXY_\w+|CONFIG\w*|EXEC_PATH|ALLOW_PROTOCOL)$/;
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') || KEEP.test(k))),
  LC_ALL: 'C', LANGUAGE: 'C', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_LITERAL_PATHSPECS: '1',
  GIT_NO_REPLACE_OBJECTS: '1', GIT_GRAFT_FILE: '/dev/null' }; // git for Windows knows /dev/null too
// Files of a project can be a bare repository with settings of its own: git would take them when it is started in that folder.
const OFF = ['core.hooksPath=/dev/null', 'safe.bareRepository=explicit', 'core.fsmonitor=false', 'core.quotePath=false', 'color.ui=false', 'gc.auto=0',
  'core.precomposeUnicode=true', 'maintenance.auto=false', 'fetch.writeCommitGraph=false', 'i18n.logOutputEncoding=UTF-8', 'diff.renameLimit=1000'];
const WHY = [ // why git failed, in plain words: git's own can hold an address
  [/FETCH_HEAD|not permitted|read-only file system|insufficient permission/i, 'git may not write here (a sandbox?): run this where it may, if the user agrees'],
  [/exists; cannot create/, 'an old branch name here is in the way of a new one there: with the user\'s yes, git remote prune clears it; then run this again'],
  [/dubious ownership/, 'git does not trust the owner of this folder (its safe.directory setting)'],
  [/not a git repository \(or/, 'this folder is in no git repository'], [/work tree/, 'this repository has no working folder'],
  [/use bare repository/, 'this folder is a repository without a working folder: run this from the top folder of the project'],
  [/promisor remote/, 'this clone holds only a part of the files, and the server did not send what is missing'],
  [/not found|no such|does not (exist|appear)/i, 'there is no such repository, or this user may not see it'],
  [/authentication|could not read (user|pass)|denied|\b40[13]\b/i, 'the server refused the sign-in'],
  [/resolve|timed out|connect|unreachable/i, 'the server cannot be reached, or there is no network here']];
const isFile = (f) => { try { return statSync(f).isFile(); } catch { return false; } };
const project = (d) => (existsSync(join(d, '.git')) ? d : d === dirname(d) ? '' : project(dirname(d))); // the folder with .git, here or above
function findGit() { // by its full path, and never from a folder of the project: a program named git or ssh in it is not the user's
  const name = process.platform === 'win32' ? 'git.exe' : 'git', top = project(process.cwd()), key = Object.keys(env).find((k) => /^path$/i.test(k)) ?? 'PATH';
  const away = (d) => { let p = d; try { p = realpathSync(d); } catch { /* no */ } p = relative(top, p); return !top || p.startsWith('..') || isAbsolute(p); };
  const folders = (env[key] ?? '').split(delimiter).map((d) => d.replace(/^"(.*)"$/, '$1')).filter((d) => isAbsolute(d) && away(d));
  const git = folders.map((d) => join(d, name)).find(isFile);
  env[key] = folders.join(delimiter); // git looks for ssh and the like there too
  if (process.platform !== 'darwin' || git !== '/usr/bin/git') return git ?? cannot('git is not installed, or not in PATH');
  // On a Mac this is a launcher that needs seconds for each start inside an agent's sandbox: take the git behind it.
  const behind = join(String(spawnSync('/usr/bin/xcode-select', ['-p'], { env }).stdout).trim(), 'usr/bin/git');
  return isAbsolute(behind) && isFile(behind) ? behind : git;
}
export function run(args, { input, wait, bytes } = {}) { // -> { ok, out, why it failed }
  program = program ?? findGit();
  const r = spawnSync(program, [...OFF.flatMap((s) => ['-c', s]), ...args],
    { cwd: root, env, input, timeout: wait, maxBuffer: 2 ** 28, windowsHide: true });
  let why = WHY.find(([words]) => words.test(String(r.stderr)))?.[1] ?? `git ${args[0]} failed`;
  if (r.error) why = r.error.code === 'ETIMEDOUT' ? `no answer within ${wait / 1000} seconds` : `git ${args[0]} was stopped (${r.error.code})`;
  return { ok: r.status === 0 && !r.error, out: bytes ? r.stdout : String(r.stdout ?? ''), why };
}
export const git = (args, options) => { const r = run(args, options); return r.ok ? r.out : cannot(r.why); };
export function groups(list, limit = 20000, weight = (x) => x.length + 3) { // a command line must not get too long
  const out = []; let sum = Infinity;
  for (const x of list) { if ((sum += weight(x)) > limit) { out.push([]); sum = weight(x); } out.at(-1).push(x); }
  return out;
}
// ---- What is a secret, by its shape. The last kind counts only when its value looks random (`loose`).
// Of a private key only its lines are hidden: code between two such marks stays in sight. GAP: what stands between two lines. SHORT: a last line.
const PEM = '[A-Z ]{0,30}PRIVATE KEY(?: BLOCK)?-----', GAP = '(?:[\\s+"\'`,#*>|;/.-]|\\\\[nrt]?){0,60}', K = '[A-Za-z0-9+/]';
const HEADER = `${GAP}[A-Za-z][\\w-]{1,30}: [^\\r\\n\\\\"]{0,200}`, SHORT = `=?${K}{1,19}={0,2}(?![\\w+/=])(?=${GAP}(?:-----END|${K}{40}))`;
const KEYLINE = `${GAP}(?:${K}{20,}={0,2}(?![\\w+/=])|${SHORT}|-----END ${PEM}|No newline at end of file)`;
const NAMED = '(?:secret|(?<!publickey)token|passw(?:or)?d|pass(?:code|key)?(?![a-z])|pwd|passphrase|credential|bearer|authorization\\W{1,8}basic'
  + '|saihm_identity|(?:api|access|private|signing|encryption|account|app|auth|client|master)[_-]?key)[\\w.-]{0,40}[\\\\"\'\\]]{0,4}';
const IS = '(?:\\s{0,5}(?::=|=>|[:=]|(?<!-)>|,(?=\\s{0,5}["\'`]))\\s{0,5}|[ \\t]|[\\s,]{1,40}["\']?value["\']?\\s{0,3}[:=]\\s{0,3})\\\\{0,3}["\'`]?';
const KINDS = [
  ['private key', new RegExp(`(-----BEGIN ${PEM})(?:${HEADER})*((?:${KEYLINE})*)`, 'g')],
  ['private key', /\bLS0tLS1CRUdJTi(?!BDRVJU|BQVUJ)[A-Za-z0-9+/]{60,}/g], // the same in base64, not a certificate and not a public key
  ['AWS key id', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g], ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_\w{50,255})/g],
  ['GitLab token', /\bglpat-[\w-]{20,255}/g], ['Slack token', /\bxox[abeoprs]-[\w-]{10,255}|hooks\.slack\.com\/services\/[\w/]{20,255}/g],
  ['Stripe key', /\b(?:[sr]k_(?:live|test)|whsec)_[A-Za-z0-9]{16,255}/g], ['AI service key', /\bsk-(?:[a-z]{2,10}-)?[\w-]{24,255}/g],
  ['Google key', /\bAIza[\w-]{35}|\bGOCSPX-[\w-]{20,255}/g], ['npm token', /\bnpm_[A-Za-z0-9]{36}/g], ['PyPI token', /\bpypi-[\w-]{50,255}/g],
  ['SendGrid key', /\bSG\.[\w-]{16,64}\.[\w-]{32,64}/g], ['signed token (JWT)', /\beyJ(?:(?!-eyJ)[\w-]){10,2000}\.eyJ[\w-]{10,4000}\.[\w-]{10,1000}/g],
  ['service token', new RegExp('\\b(?:\\d{8,10}:AA[\\w-]{33}|hf_[A-Za-z0-9]{30,50}|xapp-[\\w-]{20,255}|shp(?:at|ss|ca|pa)_[0-9a-f]{32}|dckr_pat_[\\w-]{20,64}'
    + '|dop_v1_[0-9a-f]{64}|glsa_\\w{32,60})|discord(?:app)?\\.com/api/webhooks/\\d{5,30}/[\\w-]{30,100}', 'g')],
  ['password in an address', // not a place for one, such as ${DB_PASS}, and not on this computer
    /:\/\/(?:[^\s/:@'"<>]{0,100}:(?![$*{[]|%\(|%\w+%@|#\{)[^\s/@'"<>]{3,200}|[^\s/:@'"<>$*{}]{20,200})@(?!localhost|127\.|\[?::1|[\w.-]*example\.)/g],
  ['random value named secret, token, password or key',
    new RegExp(`${NAMED}${IS}(?<loose>[^\\s"'\`,;(){}<>[\\]]{16,4000})`, 'gi')]];
function random(value) { // letters and digits, well mixed; not an address, a path, a variable or plain words
  if (/^([a-z]+:\/\/|\.{0,2}\/|~\/|[$%]\w|[a-z]:\\)/i.test(value) || /^(([a-z]+\d?|\d{1,4})[-_.:/])*[a-z]*[-_.]?v?\d{0,4}$/i.test(value)) return false;
  const times = {}; for (const c of value) times[c] = (times[c] ?? 0) + 1;
  const bits = -Object.values(times).reduce((sum, n) => sum + (n / value.length) * Math.log2(n / value.length), 0);
  return /[a-z]/i.test(value) && /\d/.test(value) && bits >= 2.8;
}
export function secrets(text) { // -> [{ kind, value, line, loose }]
  const found = [], sure = [], call = (end, value) => /^\([^\n]{0,200}\)/.test(text.slice(end, end + 210)) && !/["'`]/.test(text[end - value.length - 1]);
  for (const [kind, shape] of KINDS) for (const m of text.matchAll(shape)) {
    const value = m[0] === m[1] + m[2] ? m[0] : m[2] || m[1] || m[0], at = m.index, end = at + m[0].length; // of a key with headers: the lines below them
    if (m.groups && (!random(value) || call(end, value) || sure.some((f) => f.at < end && f.end > at))) continue; // found already, by its shape
    const f = { kind, value, loose: !!m.groups, at, end }; found.push(f); if (!f.loose) sure.push(f);
  }
  let line = 1, from = 0;
  for (const f of found.sort((a, b) => a.at - b.at)) { line += text.slice(from, f.at).split('\n').length - 1; from = f.at; f.line = line; }
  return found;
}
export const mask = (text, loose = true) => secrets(text).filter((f) => loose || !f.loose).sort((a, b) => b.value.length - a.value.length)
  .reduce((t, f) => t.replaceAll(f.value, `[hidden: ${f.kind}]`), text);
export const quoted = (text) => { // it cannot end its own quotes
  const words = mask(text).replaceAll('"', "'"); return `"${words.length > 72 ? `${words.slice(0, 70)}...` : words}"`;
};
// ---- Files that are private by their name: a secret one is a finding, the others are a question. An example file is neither.
const COPY = /( - copy| copy)( \d+| \(\d+\))?| ?\(\d+\)|~|[._-](bak|backup|old|orig|save|copy|tmp|sw[op])([._-]?\d[\d._-]*)?$/gi; // a copy
const SECRET = [['environment file', /^(\.env(\d+|[^a-z0-9].*)?|.+\.env|\.envrc|env\.(local|live|(prod|dev|stag)\w*))$/i],
  ['environment file', /(^|\/)\.envs\//], ['credentials file', /(^|\/)\.(aws|docker|kube)\/config(\.json)?$/],
  ['key file', /^(id_(rsa|dsa|ecdsa|ed25519)(_sk)?|.+\.(pem|key|p8|p12|pfx|jks|keystore|kdbx?|ppk|ovpn))$/i],
  ['credentials file', /^(\.(npmrc|pypirc|netrc|pgpass|my\.cnf|htpasswd|dockercfg|git-credentials|s3cfg|boto|dev\.vars)|_netrc|kubeconfig(\.\w+)?)$/i],
  ['credentials file', /^(.+\.tfvars(\.json)?|.+\.tfstate(\..+)?|\.?vault[._-]?(pass\w*|token)(\.txt)?|passwords?\.(txt|docx?|xlsx?|csv))$/i],
  ['credentials file', /^(credentials|secrets?\.\w+|.*(credential|client.?secret|service.?account).*\.(json|ya?ml|toml|ini|csv|txt|cfg|conf))$/i]];
const ASK = [['data', /\.(csv|tsv|xlsx?|ods|parquet|avro|jsonl|ndjson|sqlite3?|db3?|mdb|accdb|rdb|mbox|pst|eml|vcf)$/i],
  ['dump', /(dump|backup).*\.sql$|\.(du?mp|bak|hprof|sql\.\w+)$/i], ['log', /\.(log(\.\d+)?|har)$/i], ['archive', /\.(zip|tar|t?gz|t?bz2?|xz|zst|7z|rar)$/i]];
export function privacy(e) { // -> { kind, secret } or undefined; of a renamed file both names count
  for (const path of [e.path, ...e.old.map((x) => x.path)]) {
    const name = basename(path), names = [name, name.replace(COPY, ''), path], kind = (list) => list.find(([, x]) => names.some((n) => x.test(n)))?.[0];
    const secret = kind(SECRET);
    if (!/(^|[._-])(example|sample|template|dist)([._-]|$)/i.test(name) && (secret ?? kind(ASK))) return { kind: secret ?? kind(ASK), secret: !!secret };
  }
}
// ---- Reading the repository
export const covers = (path, file) => path === '' || file === path || file.startsWith(`${path}/`);
export function clean(path) { // -> from the repository's top folder, as git writes it; '' is the whole repository
  // Windows writes backslashes; on a Mac git keeps letters such as "ö" in one part, while other programs write them in two.
  const same = (p) => (process.platform === 'win32' ? p.replaceAll('\\', '/') : process.platform === 'darwin' ? p.normalize('NFC') : p);
  let p = same(path); if (isAbsolute(p)) try { p = same(relative(same(realpathSync(root)), same(realpathSync(p)))); } catch { p = '..'; }
  p = posix.normalize(p || '.').replace(/\/$/, '');
  if (/^\.\.(\/|$)|[\0-\x1f]/.test(p) || isAbsolute(p)) wrong(`${path} is no path from the top folder of this repository`);
  return p === '.' ? '' : p;
}
export const peel = (name) => { const r = run(['rev-parse', '--verify', '--quiet', `${name}^{commit}`]); return r.ok ? r.out.trim() : ''; };
export function commitOf(name, quiet) { // a branch, a tag or an id: never a guess between two
  if (name.startsWith('-')) wrong(`${name} is no commit, branch or tag`);
  const none = () => (quiet ? '' : cannot(`${name} is no commit, branch or tag that this clone knows`));
  if (/^[0-9a-f]{40}([0-9a-f]{24})?$/i.test(name)) { // a full id is never a name: a tag can be called like the id of another commit
    const id = contents([name])[0]; return (id?.startsWith(name.toLowerCase()) && peel(id)) || none();
  }
  const refs = ['heads', 'tags', 'remotes'].map((k) => `refs/${k}/${name}`).map((r) => [r, peel(r)]).filter(([, id]) => id);
  if (uniq(refs.map(([, id]) => id)).length > 1) wrong(`${name} can mean ${refs.map(([r]) => r).join(' or ')}: give the full name`);
  const like = refs.length && /^[0-9a-f]{7,39}$/i.test(name) ? rows(git(['rev-parse', `--disambiguate=${name}`])).map(peel).filter(Boolean) : []; // short ids
  if (like.some((id) => id !== refs[0][1])) wrong(`${name} can mean ${refs[0][0]} or a commit whose id begins like that: give the full name or the full id`);
  return refs[0]?.[1] || peel(name) || none();
}
export const between = (from, not) => rows(git(['rev-list', '--reverse', '--topo-order', from, `^${not}`])); // the commits that `not` lacks
export const isIn = (commit, tip) => run(['merge-base', '--is-ancestor', commit, tip]).ok;
export const emptyTree = () => git(['hash-object', '-t', 'tree', '--stdin'], { input: '' }).trim();
export function diff([command, ...args], input) { // -> [{ commit, status, mode, id, path, old }]: `old` holds { mode, id, path } for each parent
  const t = git([command, '-r', '-z', '--raw', '--no-abbrev', '--ignore-submodules=none', ...args], { input }).split('\0'), list = [];
  for (let i = 0, commit; i < t.length; i++) {
    const n = /^:*/.exec(t[i])[0].length; // as many colons as parents
    if (!n) { commit = t[i].trim() || commit; continue; }
    const f = t[i].slice(n).split(' '), letters = f[2 * n + 2]; // the modes of the parents and of the file, the ids in that order, the letters
    const paths = t.slice(i + 1, i + 1 + (n > 1 ? n + 1 : /[RC]/.test(letters) ? 2 : 1)), path = paths.at(-1);
    const old = Array.from({ length: n }, (_, k) => ({ mode: f[k], id: f[n + 1 + k], path: paths.length > 1 ? paths[k] : path }));
    list.push({ commit, status: letters !== 'U' && f[n] === '000000' ? 'D' : letters[0], mode: f[n], id: f[2 * n + 1], path, old });
    i += paths.length;
  }
  return list;
}
const EACH = ['diff-tree', '--stdin', '--root', '-c', '-M', '--combined-all-paths']; // of a merge: what no parent had
export const byCommit = (commits) => (commits.length ? diff(EACH, lined(commits)) : []);
export function contents(specs) { // the id of each `<commit>:<path>`, or null
  if (specs.some((s) => s.includes('\n'))) cannot('a file has a line break in its name');
  return rows(git(['cat-file', '--batch-check'], { input: lined(specs) })).map((l) => (/ (missing|ambiguous)$/.test(l) ? null : l.split(' ')[0]));
}
export function status() { // -> [{ status, path }] of the files that are not as in the last commit; files that git ignores stay out
  return zs(git(['status', '--porcelain=v2', '-z', '--untracked-files=all', '--no-renames', '--ignore-submodules=none'])).map((x) => {
    if (x[0] === '?') return { status: '?', path: x.slice(2), old: [] };
    const conflict = x[0] === 'u', letters = x.slice(2, 4), path = x.split(' ').slice(conflict ? 10 : 8).join(' ');
    return { status: conflict ? 'U' : /D/.test(letters) ? 'D' : /A/.test(letters) ? 'A' : 'M', path, old: [] };
  });
}
export function read(ids, use) { // calls use(id, its text, or null and why it was not read) for each stored file or message
  const sizes = ids.length ? rows(git(['cat-file', '--batch-check=%(objectsize)'], { input: lined(ids) })).map(Number) : [];
  const size = new Map(ids.map((id, i) => [id, sizes[i]])), fits = (id) => size.get(id) <= 5e6; // NaN: not in this clone
  for (const id of ids) if (!fits(id)) use(id, null, size.get(id) ? 'over 5 MB' : 'not in this clone');
  for (const group of groups(ids.filter(fits), 5e7, (id) => size.get(id))) {
    const out = git(['cat-file', '--batch'], { input: lined(group), bytes: true });
    for (let at = 0; at < out.length;) { // `<id> <type> <size>`, a new line, the bytes, a new line
      const start = out.indexOf(10, at) + 1, [id, , n] = out.toString('latin1', at, start - 1).split(' '), body = out.subarray(start, start + Number(n));
      const binary = body.subarray(0, 8000).includes(0); use(id, binary ? null : body.toString('latin1'), binary ? 'binary' : '');
      at = start + Number(n) + 1;
    }
  }
}
// ---- Asking a server: only the name that it has here is ever printed
const WAIT = 100000, FETCH = ['fetch', '--quiet', '--no-tags', '--no-prune', '--no-recurse-submodules'], ONLY = [...FETCH, '--refmap='];
const net = (args, name) => { const r = run(args, { wait: WAIT }); return r.ok ? r.out : cannot(`${name}: ${r.why}`); };
export const remotes = () => rows(git(['remote']));
const known = (name) => (remotes().includes(name) ? name : wrong('name the server as `git remote` lists it, never by its address'));
export const bare = (branch, remote) => (branch.startsWith(`${remote}/`) ? branch.slice(remote.length + 1) : branch);
const refsOf = (at, name, only = []) => new Map( // what the server has now: name -> id
  rows(net(['ls-remote', ...(only.length ? [] : ['--heads', '--tags']), '--', at, ...only], name)).map((l) => l.split('\t').reverse())
    .filter(([ref]) => !ref.includes(':'))); // no name: `git fetch` would read it as "take this and store it there"
export const fetch = (at, name, refs) => net([...ONLY, '--', at, ...refs], name); // gets the commits, moves no branch name here
export const shallow = () => git(['rev-parse', '--is-shallow-repository']).trim() === 'true'; // a clone with a part of the history
export const edge = () => (shallow() ? rows(readFileSync(resolve(root, git(['rev-parse', '--git-path', 'shallow']).trim()), 'utf8')) : []);
export function deepen() { // gets the rest of the history. The settings can send the branches of a server to the names of branches here: never those
  for (const r of remotes()) {
    const own = rows(run(['config', '--get-all', `remote.${r}.fetch`]).out).filter((s) => s.includes(':refs/remotes/'));
    for (const refs of [own, [`+refs/heads/*:refs/remotes/${r}/*`]]) // the second: the branch of this clone is gone from the server
      if (refs.length && shallow()) run([...ONLY, '--unshallow', '--', r, ...refs], { wait: WAIT });
  }
  if (shallow()) cannot('this clone is shallow, and the rest of its history could not be fetched');
}
export function whole(list) { // commits, none of them cut off from its parents: such a one looks as if it brought every file
  const commits = list(), ends = edge(); if (commits.some((c) => ends.includes(c))) { deepen(); return list(); } return commits;
}
const asRefs = (kinds, name) => kinds.map((k) => k.replace('*', () => name)); // a function: `$$` and `$&` in a name would be read as signs of replace
export const onServer = (remote, name, kinds) => refsOf(known(remote), remote, asRefs(kinds, name)).size > 0;
export function live(remote, name, kinds) { // the commit that a name stands for on the server now
  const refs = asRefs(kinds, name), has = refsOf(known(remote), remote, refs), hit = refs.filter((r) => has.has(r));
  if (hit.length !== 1) (hit.length ? wrong : cannot)(`${remote} has ${hit.join(' and ') || `no ${name}`}${hit.length ? ': give the full name' : ''}`);
  fetch(remote, remote, [hit[0]]);
  return peel(has.get(hit[0])) || cannot(`${name} moved on ${remote} while it was read: run this again`);
}
export function byId(remote, id) { // a commit that this clone may lack: some servers also give those of deleted branches, or from before a forced push
  known(remote); if (!commitOf(id, true) && /^[0-9a-f]{40,64}$/.test(id)) try { fetch(remote, remote, [id]); } catch { /* this one does not */ }
  return commitOf(id, true);
}
export function fetchAll() { // every branch of every server -> what could not be asked, and the branches that exist there now
  const failed = [], there = new Set();
  for (const r of remotes()) try {
    for (const ref of refsOf(r, r).keys()) there.add(ref.replace('refs/heads/', () => `refs/remotes/${r}/`));
    fetch(r, r, [`+refs/heads/*:refs/remotes/${r}/*`]);
  } catch (e) { if (!(e instanceof Stop)) throw e; failed.push(e.message); // not asked: the names that this clone remembers still count
    rows(git(['for-each-ref', '--format=%(refname)', `refs/remotes/${r}`])).forEach((ref) => there.add(ref)); }
  if (!failed.length && shallow()) deepen();
  return { failed, there };
}
// -> { commits, tags: [[name, id]], server, has: what the server has now, refs: [{ ref, from, to, name, id, tip, goes, stops }], stop: why no push can be made
// yet }, or { none: why }. A branch that the server has gets only facts: was, its commit there, and lost and mine, what only the one side has.
// Whose work a commit is and what was meant, the user knows, and no program can.
export function toPush(server, names) {
  known(server); if (!names.length) wrong('name each branch or tag that goes out');
  const refs = names.map(target), at = rows(git(['remote', 'get-url', '--push', '--all', '--', server]));
  if (at.length > 1) cannot(`${server} sends to ${at.length} servers at once: give each a name of its own (git remote add) and ask for each`);
  const has = standing(exactly(at[0]), server), there = [...has.values()], tags = [];
  for (const x of refs) {
    const was = has.get(x.to), name = x.name = x.to.replace(/^refs\/(heads|tags)\//, '');
    if (was === x.id) continue; // already there
    if (!was) {
      const beside = [...has.keys()].find((ref) => ref.startsWith(`${x.to}/`) || x.to.startsWith(`${ref}/`))?.replace(/^refs\/\w+\//, '');
      x.goes = beside ? 'refused there, choose another name' : 'new there'; if (beside) x.stops = `${server} has ${beside}, and ${name} cannot stand beside it`;
    }
    else if (x.to.startsWith('refs/tags/')) {
      Object.assign(x, { goes: 'another tag has this name there: a plain push is refused, choose another name', stops: `${name} is another tag there` });
    } else {
      whole(() => rows(git(['rev-list', `${was}...${x.tip}`]))); // in a cut history each side would look longer
      const lost = lacking([was], [x.tip]), mine = lacking([x.tip], [was]); Object.assign(x, { was, lost, mine });
      if (!mine.length) continue; // nothing stands only here
      x.goes = `${lost.length ? 'gone apart from' : 'follows'} ${short(was)}`;
      if (lost.length) x.stops = `${x.from} here and ${name === x.from ? '' : `${name} `}on ${server} have gone apart`;
    }
    for (let id = x.id; git(['cat-file', '-t', id]).trim() === 'tag';) { // the message of a tag goes out too, and it can name another tag
      if (!there.includes(id)) tags.push([x.from, id]);
      id = /^object (\w+)/.exec(git(['cat-file', 'tag', id]))[1];
    }
  }
  const more = refs.flatMap((x) => x.lost ?? []).length, stops = refs.map((x) => x.stops).filter(Boolean).join('; ');
  if (!refs.some((x) => x.goes)) return { none: `nothing goes out: ${server} has all of it already${more ? `, and ${plural(more, 'commit')} more` : ''}`, refs, server, has };
  say('goes to', server, refs.map((x) => `${x.from} ${short(x.id)}: ${x.goes ?? 'already there'}`));
  return { commits: lacking(uniq(refs.map((x) => x.tip)), there), tags, refs, server, has, stop: stops && `no push yet: ${stops}` };
}
export function standing(at, name) { // the branches and tags of a server now, name -> id, with the commits of its branches
  const has = refsOf(at, name), heads = [...has].filter(([ref]) => ref.startsWith('refs/heads/')), ids = lined(heads.map(([, id]) => id));
  const absent = rows(git(['cat-file', '--batch-check'], { input: ids })).filter((l) => l.endsWith(' missing')).map((l) => l.split(' ')[0]);
  for (const some of groups(heads.filter(([, id]) => absent.includes(id)).map(([ref]) => ref))) fetch(at, name, some); // what others pushed
  return has;
}
function exactly(address) { // git changes an address by the insteadOf settings each time: a name that stands for the changed one is changed into it, once
  if (!run(['config', '--get-regexp', '^url\\..*insteadof$']).ok) return address;
  OFF.push(`url.${address}.insteadOf=exactly://`); return 'exactly://';
}
const noBranch = () => (busy ? cannot(`${busy} is not finished: end it (git ${busy.slice(2)} --continue) or give it up (--abort) first`)
  : wrong('HEAD is on no branch: make one for it (git switch -c <name>), or name the branch that you mean'));
function target(name) { // a branch or tag, and where it goes: `feat`, `HEAD`, `v1`, or `feat:another-name-there`
  const [src, dst] = name.split(':'), full = src === 'HEAD' ? run(['symbolic-ref', '-q', 'HEAD']).out.trim() || noBranch() : src;
  const refs = (full.startsWith('refs/') ? [full] : [`refs/heads/${full}`, `refs/tags/${full}`]).filter((r) => run(['show-ref', '--verify', '--quiet', r]).ok);
  if (refs.length !== 1) wrong(refs.length ? `${src} can mean ${refs.join(' or ')}: give the full name` : `there is no branch or tag ${src} here`);
  const id = git(['rev-parse', '--verify', refs[0]]).trim(), tip = peel(id) || cannot(`${src} is a tag of a file or folder: only commits are read here`);
  const [kind] = /^refs\/(heads|tags)\//.exec(refs[0]); // a tag goes to a tag
  return { ref: refs[0], plain: !dst, from: refs[0].slice(kind.length), id, tip, to: !dst ? refs[0] : dst.startsWith('refs/') ? dst : `${kind}${dst}` };
}
export function lacking(from, not) { // the commits that `from` has and `not` lacks; ids that this clone does not know take nothing away
  const input = lined([...from, ...not.map((id) => `^${id}`)]);
  return whole(() => rows(git(['rev-list', '--reverse', '--topo-order', '--ignore-missing', '--stdin'], { input })));
}
export function pushedTo(server, other) { // the branch checked out here -> { home: where it is pushed, name: its name there, there: its commit there }
  const branch = run(['symbolic-ref', '-q', 'HEAD']).out.trim();
  const [to, ref] = branch ? git(['for-each-ref', '--format=%(push:remotename) %(push:remoteref)', branch]).split(/[ \n]/) : []; // the first can be empty
  const home = other ? known(other) : remotes().includes(to) ? to : server, name = ref || branch;
  return { home, name, there: branch && refsOf(home, home, [name]).has(name) ? live(home, name, ['*']) : '' };
}
export const typed = (x) => (/^[\w./:@+=-]+$/.test(x) ? x : `'${x.replaceAll("'", "'\\''")}'`); // for a shell: a branch can be named x$(command)
export const howMuch = (commits, files, tags) => `${plural(commits.length, 'commit')} (${plural(files, 'file')})${
  tags.length ? ` and ${plural(tags.length, 'tag message')}` : ''}`;
// ---- The answer: a first line with the result, then one fact on each line, `label: subject (note, note)`
export const WORDS = { A: 'new', '?': 'new', C: 'new', D: 'deleted', M: 'changed', T: 'changed', R: 'renamed', U: 'in conflict' };
const facts = [], MAX = 100;
export const say = (label, subject, notes = [], file = '') => { facts.push({ label, subject, notes: notes.filter(Boolean), file }); };
function shorten() { // a long list: files of one kind by folder, as deep as it fits; if that is not enough, the first lines of each kind
  let list = facts;
  for (let depth = 9; list.length > MAX && depth; depth--) {
    const by = new Map(), folder = (f) => { const p = f.file.split('/'); return p.length > depth ? `${p.slice(0, depth).join('/')}/` : ''; };
    facts.forEach((f, i) => { const k = folder(f) ? [f.label, f.notes[0], folder(f)].join('\0') : i; if (by.has(k)) by.get(k).push(f); else by.set(k, [f]); });
    list = [...by.values()].map((l) => (l.length > 1 ? { ...l[0], subject: folder(l[0]), notes: [`${l.length} files`, ...l[0].notes.slice(0, 1)] } : l[0]));
  }
  const each = Math.max(5, Math.floor(MAX / new Set(list.map((f) => f.label)).size)), seen = {};
  if (list.length > MAX) list = list.filter((f) => (seen[f.label] = (seen[f.label] ?? 0) + 1) <= each);
  return list === facts ? facts : [{ label: 'shortened', subject: `${facts.length} lines to ${list.length}: --all shows each`, notes: [] }, ...list];
}
// No name starts a line, turns the text around or hides a part of itself.
export const visible = (s) => s.replace(/[\p{Cc}\xad\u180e\u200b\u2028-\u202e\u2060-\u2069\ufeff\u{e0000}-\u{e007f}]/gu,
  (c) => `\\u{${c.codePointAt(0).toString(16)}}`);
export const line = (label, subject, notes) => `${label && `${label}: `}${subject}${notes.some(Boolean) ? ` (${notes.filter(Boolean).join(', ')})` : ''}`;
function takeIndex(name) { // in a hook of `git commit -a` this names what the commit will hold; the index of another repository is none of ours
  const index = name && resolve(root, name); if (!index || !isFile(index)) return;
  if (realpathSync(dirname(index)) === realpathSync(gitDir())) env.GIT_INDEX_FILE = index;
}
const gitDir = () => git(['rev-parse', '--absolute-git-dir']).replace(/\r?\n$/, '');
function unfinished() {
  const dir = gitDir(), marks = { 'rebase-merge': 'a rebase', 'rebase-apply': 'a rebase', MERGE_HEAD: 'a merge',
    CHERRY_PICK_HEAD: 'a cherry-pick', REVERT_HEAD: 'a revert' };
  return marks[Object.keys(marks).find((f) => existsSync(join(dir, f)))] ?? '';
}
export function start(help, options, answer) { // runs one question; `answer` gives the first line, an exit code and a patch
  let first, code = 0, patch = '', o = {};
  process.stdout.on('error', () => process.exit()); // nobody reads on, as with `| head`
  try {
    if (/^(-h|(--)?help)$/.test(process.argv.slice(2).join(' '))) { process.stdout.write(`${help}\n`); return; }
    if (!util.parseArgs) cannot(`this needs Node 18.3 or later, and this is Node ${process.versions.node}`);
    const types = Object.fromEntries(['all', ...options].map((k) => [k.replace('=', ''), { type: k.endsWith('=') ? 'string' : 'boolean' }]));
    try { o = util.parseArgs({ options: types, allowPositionals: true }); } catch (e) { wrong(e.message.split(/\.\s/)[0]); }
    // Started where .git is: in a folder of the project that is laid out as a repository, a git before 2.38 would take the settings that lie there.
    root = project(process.cwd()) || cannot('this folder is in no git repository'); root = git(['rev-parse', '--show-toplevel']).replace(/\r?\n$/, '');
    takeIndex(process.env.GIT_INDEX_FILE);
    const branch = run(['symbolic-ref', '-q', '--short', 'HEAD']); busy = unfinished();
    say('repository', basename(root), [branch.ok ? `branch ${branch.out.trim()}` : 'on no branch', busy && `${busy} is not finished`]);
    [first, code = 0, patch = ''] = [answer(o.values, o.positionals)].flat();
  } catch (e) {
    const why = e instanceof Stop ? e.message : `this script failed (${e.name}, ${/\w+\.mjs:\d+/.exec(e.stack)?.[0]})`;
    code = e.code === 2 ? 2 : 3; first = `${code === 2 ? 'WRONG USE' : 'NOT CHECKED'}: ${why}`;
  }
  const lines = [first, ...(code === 2 ? [] : (o.values?.all ? facts : shorten()).map((f) => line(f.label, f.subject, f.notes)))].map(visible);
  const end = patch || (o.values?.patch && code < 2) ? `${patch}end of patch\n` : ''; // also when no file can be shown
  process.stdout.write(`${mask(uniq(lines).join('\n'), false)}\n${code === 2 ? `${help}\n` : ''}${end}`);
  process.exitCode = code;
}
