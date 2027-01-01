#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// changes.mjs: which files change with a branch, a pull request, a commit, a push, or with what is not committed yet?
// Private files are named only. What a branch did and undid again is named too: it stays in the history.
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SIGNS, WORDS, bare, between, byCommit, byId, cannot, commitOf, deepen, diff, emptyTree, facts, followed, git, groups, howMuch, keysIn, lacking, line, lined, live, mask,
  onServer, ours, peel, plural, privacy, pushedTo, read, root, rows, run, say, secrets, shallow, shell, short, start, status, textOf, toPush, uniq, visible, whole, wrong, zs } from './git.mjs';

const HELP = `node changes.mjs <base> <branch>   the files that change on the base when the branch is merged. Or in place of the names:
  --pr <server> <base> [<branch> or <number>]   a pull request, both ends as the server has them now; without a branch: from this folder
  --push <server> <branch or tag>...   each commit that this push would send, as with --each: also the first push, or a new branch
  --between <old> <new>   two versions or commits, such as an approved commit and the branch: also what the new one lacks
  --commit <c>   one commit; of a merge, what it brought
  --staged, --worktree   what the next commit holds; everything that is not committed yet
--from <server>: the names mean what that server has now, not what this clone remembers
--patch: the changes too, also of files not in git yet (added skills, lock files: names only), up to the line "end of patch"; without it the output was cut
--each: each commit that lands, oldest first, with its whole message, and with --patch its own changes; --after <commit>: go on behind it
The first line says "7 files in 3 commits: 2 new, 5 changed", or "nothing changes: ..." with the reason.
Files with secrets or data (.env, keys, .csv, logs) are named, never shown; other private text in a file is not recognized.
<server> is a name from "git remote", such as origin. --all: every line of a long answer. Exit code: 0 answered, 1 no push yet, 2 wrong use, 3 not checked.`;
const PATCH = ['-r', '-p', '-M', '-U3', '--abbrev=10', '--text', '--no-ext-diff', '--no-textconv', '--no-color', '--submodule=short',
  '--ignore-submodules=none', '--src-prefix=a/', '--dst-prefix=b/'];
const HIDDEN = new RegExp(`(?![\\t\\n]|\\r\\n)${SIGNS.source}`, 'gu'); // in a patch the tabs and the line ends stay
const pathsOf = (e) => uniq([e.path, ...e.old.map((x) => x.path)]);

const some = (list) => list.slice(0, 5).join(', ') + (list.length > 5 ? ` and ${list.length - 5} more` : '');
// Each of these three returns { entries, commits, patch: the git command that prints it, and what it compares, none: why nothing changes,
// same: files that the base has already, more: what the server has besides }.
const fresh = new Map(); // each new folder by its topmost name -> how many files it holds; one of over 100, such as node_modules, is named and not shown
const under = (path, set) => { for (let i = path.length; i > 0; i = path.lastIndexOf('/', i - 1)) if (set.has(path.slice(0, i))) return path.slice(0, i); }; // the file, or the folder above it, that the set has
function notCommitted(staged) {
  const head = peel('HEAD') || emptyTree(), how = staged ? ['--cached', '--ita-invisible-in-index'] : [] /* git add -N puts no text into a commit */, entries = diff(['diff-index', ...how, '-M', head]);
  const from = new Map(entries.map((e) => [e.path, e.old])); // the last commit's version can be binary, and after `git mv` the old name private
  say('compared', staged ? 'what is staged, with the last commit' : 'the folder, staged or not, with the last commit');
  const now = staged ? [] : status(true); if (hiding) {
    for (const x of staged ? [] : zs(git(['status', '--porcelain=v2', '-z', '--untracked-files=normal']))) if (/^\? [^]*\/$/.test(x)) fresh.set(x.slice(2, -1), 0);
    for (const e of now) if (e.status === 'D' && !under(e.path, fresh)) fresh.set(e.path, 0); // a folder can stand where a file was
    for (const e of now) if (e.status === '?') { const at = under(e.path, fresh); if (at) fresh.set(at, fresh.get(at) + 1); }
  }
  return { entries: staged ? entries : now.map((e) => ({ ...e, old: from.get(e.path) ?? [] })), patch: ['diff-index', ...how, head],
    none: staged ? 'nothing is staged' : 'everything is committed' };
}
function oneCommit(name) {
  const commit = commitOf(name), commits = whole(() => (peel(`${commit}^1`) ? between(commit, `${commit}^1`) : [commit]));
  const parent = peel(`${commit}^1`), merge = peel(`${commit}^2`), old = parent || emptyTree();
  say('commit', commit, [merge ? 'a merge, compared with its first parent' : parent ? 'compared with its parent' : 'the first one']);
  return { entries: diff(['diff-tree', '-M', old, commit]), commits,
    patch: ['diff-tree', old, commit], none: 'this commit changes no file' };
}
function twoEnds(o, names) {
  const [base, tip] = ends(o, names); if (shallow()) deepen();
  const from = o.between ? base : run(['merge-base', base, tip]).out.trim()
    || cannot('the two have no common history (was a commit amended in a clone with only a part of the history?)');
  const commits = between(tip, base), entries = diff(['diff-tree', '-M', from, tip]), lost = o.between ? between(base, tip) : [];
  say(o.between ? 'old version' : 'base', base); say(o.between ? 'new version' : 'branch', tip);
  if (lost.length) onlyOld(lost, commits, entries);
  if (o.pr && names[2]) thisFolder(names[2], tip);
  const two = diff(['diff-tree', base, tip]), differ = new Set(two.map((e) => e.path)), paths = entries.map((e) => e.path), same = paths.filter((p) => !o.between && !differ.has(p));
  // Files of a merge that was taken back. Only when the branch was merged once: else the base moved or deleted them, as it does every day.
  const once = o.pr && !rows(git(['rev-list', '--first-parent', base])).includes(from);
  const kept = once ? two.filter((e) => e.status === 'A' && !paths.includes(e.path)).map((e) => e.path) : [];
  if (kept.length) say(`files that the branch has, ${names[1]} has not, and this pull request does not bring`, some(kept));
  const more = o.pr && !names[2] ? ahead(names[0], o.from, [base, tip]) : '';
  const none = base === tip ? 'both are the same commit' : commits.length ? 'its commits leave every file as it was, but the history keeps them: see --each'
    : `already in the base${landed(tip, base)}`;
  return { entries, commits, same: new Set(same), patch: ['diff-tree', from, tip], none, more };
}

function onlyOld(lost, commits, entries) { // the commits and the files that the new version lacks
  const how = ['--no-walk=unsorted', '--stdin', '--no-show-signature', '--no-color', '--no-patch', '--format=%H %at %ae %an %s'];
  const cards = rows(git(['log', ...how], { input: lined([...lost, ...commits]) })).map((l) => [l.slice(0, l.indexOf(' ')), l.slice(l.indexOf(' '))]), card = new Map(cards);
  const twin = new Map(lost.map((id) => [id, commits.find((c) => card.get(c) === card.get(id))])), list = [...lost].sort((a, b) => !!twin.get(a) - !!twin.get(b));
  const notes = list.slice(0, 5).map((id) => short(id) + (twin.get(id) ? `: ${short(twin.get(id))} there has the same author, moment and title` : ''));
  say('only in the old version', plural(lost.length, 'commit'), [...notes, lost.length > 5 && `${lost.length - 5} more`]);
  say('files that only the old version has', some(entries.filter((e) => e.status === 'D').map((e) => e.path)) || 'none');
}
function ends(o, [x, y, z, ...rest]) { // the two commits to compare
  if (!x || !y || rest.length || (z && !o.pr)) wrong(o.pr ? '--pr needs a server and its base branch' : 'it needs two names, or one of the options');
  const byNumber = ['refs/pull/*/head', 'refs/merge-requests/*/head', 'refs/pull-requests/*/from'];
  const there = (server, n, kinds) => live(server, n, n.startsWith('refs/') ? ['*'] : kinds);
  if (o.pr) return [live(x, bare(y, x), ['refs/heads/*']), z ? there(o.from ?? x, z, /^\d+$/.test(z) ? byNumber : ['refs/heads/*']) : commitOf('HEAD')];
  const kinds = ['refs/heads/*', 'refs/tags/*'], isId = (n) => /^[0-9a-f]{40,64}$/.test(n)
    || (/^[0-9a-f]{7,39}$/.test(n) && !onServer(o.from, n, kinds)); // a branch can be named 12345678: when the server has it, that one is meant
  return [x, y].map((n) => (!o.from ? commitOf(n) : !isId(n) ? there(o.from, bare(n, o.from), kinds)
    : byId(o.from, n) || cannot(`this clone does not know ${n}, and ${o.from} does not give it${n.length < 40 ? ': ask with the full id' : ''}`)));
}
function ahead(server, from, have) { // the pull request is read from this folder: does its branch hold more where it is pushed?
  const { home, name, there } = pushedTo(server, from), n = there ? lacking([there], have).length : 0, branch = name.replace('refs/heads/', '');
  // digits alone are the number of a pull request
  const again = shell('ask again with ', [/^\d+$/.test(branch) ? name : branch, ...(home === server ? [] : ['--from', home])]);
  return n ? `; ${home} has ${plural(n, 'commit')} more on ${branch}: ${again}` : '';
}
function landed(tip, base) { // how a branch came into the base: read off the base's own line of commits, never guessed from a later merge
  const after = new Set(rows(git(['rev-list', '--ancestry-path', `${tip}..${base}`]))).add(tip);
  const first = rows(git(['rev-list', '--first-parent', base])).filter((c) => after.has(c)).at(-1);
  return first === tip ? `, without a merge commit (a fast-forward, or pushed there)${undone(tip, base)}`
    : first ? `: it came in with ${short(first)}; --commit ${short(first)} shows what that brought${undone(first, base)}` : '';
}
function undone(commit, base) { // a merge that was reverted, or taken out by hand: its files are on the base as they were before it
  const now = new Map(diff(['diff-tree', '--no-renames', commit, base]).map((e) => [e.path, e.id]));
  const did = diff(['diff-tree', '--no-renames', peel(`${commit}^1`) || emptyTree(), commit]), back = did.filter((e) => now.get(e.path) === e.old[0].id);
  return back.length ? `; but ${back.length} of the ${plural(did.length, 'file')} that ${short(commit)} changed are there as before it: taken out again?` : '';
}
function thisFolder(branch, tip) { // the pull request is read from the server: does the user's folder hold the same?
  const head = peel('HEAD'); if (branch !== run(['symbolic-ref', '-q', '--short', 'HEAD']).out.trim() || head === tip) return;
  const count = (a, b) => plural(between(a, b).length, 'commit');
  say('this folder is not the same', `${count(head, tip)} only here, ${count(tip, head)} only on the server`);
}

const unread = new Map(); // the id of a stored file -> why its text is not shown
// A patch can show some lines of a private key without the mark above them: these are the lines of each key in the files, and their first 80 signs: git can name one above a change.
const RUN = /[\w/][\w+/]{19,}={0,2}/g, keyLines = new Set(), known = new Map(); // known: each secret of the files, and its kind: a patch may not show what it is known by, such as the head of a table, or its name in the line above
let hiding = false; // only for a patch
const hidden = (shown) => [...known].sort(([a], [b]) => b.length - a.length).reduce((t, [value, kind]) => t.replaceAll(value, `[hidden: ${kind}]`), shown.replace(RUN, (l) => (keyLines.has(l) ? '[hidden: private key]' : l))); // the longest first: a short one can be a part of it
const utf8 = (bytes) => Buffer.from(bytes, 'latin1').toString(), BYTES = /^(?=[^]*[\x80-\xff])[\0-\xff]*$/; // git() gives the patch in UTF-8, the files come by the byte
function learn(text) { // also in UTF-8: by the byte, a value would break at a letter such as à, whose second byte is a blank
  for (const [t, whole] of BYTES.test(text) ? [[text, utf8], [utf8(text), String]] : [[text, utf8]]) for (const f of secrets(t)) {
    if (!f.value.includes('\n')) known.set(whole(f.value).replace(/\ufffd$/, ''), f.kind);
    const all = (f.kind === 'private key' && f.value.split('-----END')[0].match(RUN)) || []; // the name of a variable between two marks is no key
    if (all.some((l) => /\d/.test(l) && /[a-z]/.test(l) && /[A-Z]/.test(l))) for (const l of all) keyLines.add(l).add(l.slice(0, 80));
  }
}
const folder = new Set(); let size = 0; // what the patch can take from the folder, and how much of it is new: after 300 KB nobody reads on
const asNew = (path) => { const text = `${readFileSync(join(root, path))}`, end = text.endsWith('\n'), name = visible(path); // as git shows a new file
  return `diff --git a/${name} b/${name}\nnew file\n${text && `--- /dev/null\n+++ b/${name}\n@@ -0,0 +1,${text.split('\n').length - end} @@\n+${text.replace(/\n(?!$)/g, '\n+')}${end ? '' : '\n\\ No newline at end of file\n'}`}`; };
const LOCKS = /(?:^|\/)(?:(?:yarn|bun|deno|Cargo|poetry|uv|pdm|Pipfile|composer|Gemfile|pubspec|Podfile|mix|flake)\.lock|(?:package|skills)-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|packages\.lock\.json|conda-lock\.ya?ml|\.terraform\.lock\.hcl|gradle\.lockfile|Package\.resolved|go\.sum)$/, added = new Map(); // folder -> the skills that its skills-lock.json names
function namesIn(file) { try { const s = lstatSync(file), { skills } = s.isFile() && s.size < 1e6 ? JSON.parse(readFileSync(file, 'utf8')) : {}; return skills && typeof skills === 'object' && !Array.isArray(skills) ? Object.keys(skills) : []; } catch { return []; } } // a link or a pipe is no such list
function byOthers(path) { // a new file that a tool put there: whole, these would cost more than the change itself
  const [, at, name] = /^((?:[^]*?\/)??)\.(?:agents|claude)\/skills\/([^/]+)\//.exec(path) ?? []; if (LOCKS.test(path)) return 'a lock file, its text is not shown'; if (!name) return;
  if (!added.has(at)) added.set(at, new Set(namesIn(join(root, at, 'skills-lock.json')))); return added.get(at).has(name) && 'part of an added skill, its text is not shown';
}
function unseen({ path, status }, kind) { // a file as it lies in the folder, which git has not stored: why its text is not shown
  const own = status === '?'; try {
    const file = join(root, path), s = lstatSync(file); if (!s.isFile()) return own && (s.isDirectory() ? 'a repository of its own' : 'a link'); if (s.size > (own ? 1e5 : 5e6)) return own ? 'over 100 KB' : 'over 5 MB';
    const raw = textOf(readFileSync(file)); if (raw === null) return 'binary'; if (!hiding) return; learn(raw); const made = own && !kind && byOthers(path); if (made) return made; // behind learn(): a value in such a file stays hidden in all others
    if (own && !kind && (size += s.size) > 3e5) return size -= s.size, 'over 300 KB with the new files before it'; folder.add(path);
  } catch { return own && 'could not be read'; }
}
function list(entries, tell, same) { // one line for each file -> the entries whose text can be shown
  keysIn(uniq(entries.flatMap(pathsOf))); const stored = entries.flatMap((e) => [e, ...e.old]).filter((x) => x.id && !/^0+$/.test(x.id) && x.mode !== '160000').map((x) => x.id);
  read(uniq(stored), (id, text, why) => { if (text === null) unread.set(id, why); else if (hiding) learn(text); });
  return entries.filter((e) => {
    const from = pathsOf(e).at(-1), name = from === e.path ? e.path : `${from} -> ${e.path}`, word = WORDS[e.status], kind = privacy(e)?.kind;
    const why = e.mode === '160000' ? 'a submodule: a repository of its own' : e.status === '?' ? hiding && (fresh.get(under(e.path, fresh)) > 100 ? 'in a new folder of over 100 files' : unseen(e, kind))
      : [e, ...e.old].map((x) => unread.get(x.id)).find(Boolean) ?? (e.id ? undefined : unseen(e, kind));
    if (kind) tell('private, named only', name, [kind, e.was && e.was !== from && `${e.was} before`, word], e.path);
    else tell(word, name, [e.status === '?' ? `not in git yet${why ? `, ${why}` : ''}` : why, same?.has(e.path) && 'the base has it already'], e.path);
    return !kind && !why;
  });
}
function answer(o, names) {
  hiding = Boolean(o.patch);
  if (names.length && (o.staged || o.worktree || o.commit)) wrong('--staged, --worktree and --commit take no other names');
  o.each = o.each || o.push; if ((o.each && (o.staged || o.worktree)) || (o.after && !o.each)) wrong('--each needs commits, and --after needs --each');
  if (o.push) return aPush(o, names);
  const c = o.staged || o.worktree ? notCommitted(o.staged) : o.commit ? oneCommit(o.commit) : twoEnds(o, names), { entries, commits = [] } = c;
  const all = byCommit(commits), shown = (followed(all, entries), list(entries, say, c.same)), secret = entries.filter(privacy).length, count = {};
  for (const { status: s } of entries) count[WORDS[s]] = (count[WORDS[s]] ?? 0) + 1;
  const named = new Set(entries.flatMap(pathsOf)), seen = new Set(), passed = []; // the first change of such a path added it, and it is no change of the whole
  for (const e of all) { if (/[ACR]/.test(e.status) && !seen.has(e.path) && !named.has(e.path)) passed.push(e); seen.add(e.path); }
  keysIn(passed.map((e) => e.path)); const now = new Set(passed.length ? zs(git(['ls-tree', '-r', '-z', '--name-only', c.patch[c.patch.length - 1]])) : []); // what the new version has: a rebased file
  for (const e of passed) if (!now.has(e.path)) say('added and removed again, still in the history', e.path, [privacy(e)?.kind, `commit ${short(e.commit)}`], e.path);
  const files = plural(entries.length, 'file'), first = (!entries.length ? `nothing changes: ${c.none}`
    : c.same?.size === entries.length ? `nothing new: the base has the ${files} of the branch already, just as they are (a squash or rebase merge?)`
      : `${files}${c.commits ? ` in ${plural(commits.length, 'commit')}` : ''}: ${Object.entries(count).map(([w, n]) => `${n} ${w}`).join(', ')}`
        + `${c.same?.size ? `; the base has ${c.same.size} of them already` : ''}${secret ? `; ${secret} private, named only` : ''}`) + (c.more ?? '');
  if (o.each) return [first, 0, sent(commits, [], all, o)];
  const patch = o.patch ? patchOf(c.patch, entries, shown, say) : '';
  if (o.patch) say('patch', `${plural(rows(patch).length, 'line')} below, up to "end of patch"`);
  return [first, 0, patch];
}
function aPush(o, [server, ...names]) { // the commits that outgoing.mjs --push checks, here to be read; the files are named with each of them
  const { none, commits, tags, refs, stop } = toPush(server, names); if (none) return none;
  keysIn(uniq(refs.flatMap((x) => [x.from, x.to]))); const all = byCommit(commits), files = uniq(all.flatMap(pathsOf)).length, secret = uniq(all.filter(privacy).map((e) => e.path)).length;
  const apart = refs.filter((x) => x.stops && x.was);
  for (const x of apart) say('gone apart', `${x.from}: ${plural(x.lost.length, 'commit')} only on ${server}, ${x.mine.length} only here`);
  const twice = (n) => rows(git(['for-each-ref', '--format=%(refname)', `refs/heads/${n}`, `refs/tags/${n}`])).length > 1; // a branch and a tag of one name: the full one
  const same = refs.map((x) => `${x.byId ? x.id : twice(x.from) ? x.ref : x.from}${x.plain ? '' : `:${x.to}`}`);
  const check = ours('outgoing.mjs'); if (check) say('before a push', shell(['node', check, '--push', server, ...same]), ['secrets, what stands where, and the command']);
  const first = `${stop && `${stop}; `}${howMuch(commits, files, tags)} would go out${secret ? `; ${secret} private, named only` : ''}`;
  return [first, stop ? 1 : 0, sent(commits, tags, all, o)];
}
function sent(commits, tags, all, o) {
  hiding = true; list(all, () => {}); hiding = false; // a later commit can name what an earlier one brought, and so can a message
  for (const [name, id] of tags) for (const l of rows(hidden(mask(git(['cat-file', 'tag', id]))))) say(`tag ${name}`, l); // goes out too
  return each(commits, all, o);
}
let most = Infinity; const few = (text) => (text.length > most ? cannot('too long') : text); // look() hides no secrets in what is far too long to be shown: that would take as long as the check itself
// For outgoing.mjs: the changes that it has checked, as this program prints them, while its whole answer has 80 lines and 6,000 characters at most: an app can cut
// a longer one. Else the command that shows them. When git cannot show them, what the check found stands all the same.
export function look(staged, { commits, tags, entries }, args) {
  const was = facts.length, n = commits.length + entries.filter((e) => !privacy(e)).length; let text; most = 60000; // each of them has two lines or more: over 40 are not tried
  try { if (n <= 40) text = staged ? answer({ staged, patch: true }, [])[2] : sent(commits, tags, entries, { patch: true }); } catch { /* as above */ }
  const shown = (list) => mask(lined(uniq(list.map((f) => visible(line(f.label, f.subject, f.notes))))), false), own = shown(facts.splice(was)), all = shown(facts) + own + text;
  if (text !== undefined && rows(all).length <= 80 && all.length <= 6000) return own + text;
  say('read the changes with', shell(['node', ours('changes.mjs'), ...args, '--patch'])); return '';
}
function each(commits, all, o) { // the history keeps every message, and what a later commit takes out again
  const own = new Map(commits.map((id) => [id, []])); for (const e of all) own.get(e.commit).push(e);
  const from = o.after ? commits.findIndex((id) => id.startsWith(o.after.toLowerCase())) + 1 : 0, left = commits.slice(from); let text = '', n = 0;
  if (o.after && !from) wrong(`${o.after} is none of these commits`);
  const how = ['--no-walk=unsorted', '--stdin', '--no-show-signature', '--no-color', '--no-patch', '--date=short-local',
    '--format=%an <%ae>%x00%cn <%ce>%x00%cd%x00%B%x00'];
  const words = left.length ? few(git(['log', ...how], { input: lined(left) })).split('\0') : [];
  const long = (part) => n && !o.all && (o.patch ? (text + part).length > 20000 : rows(text + part).length > 90); // so much is shown at once
  for (const id of left) {
    const [author, sender, day, message] = words.slice(4 * n, 4 * n + 4).map((x) => x.trim()); // the committer goes out too
    const who = `${author}${sender === author ? '' : `, committed by ${sender}`}`;
    const head = `commit ${id} (${from + n + 1} of ${commits.length}, ${who}, ${day})`;
    const told = [], tell = (...fact) => told.push(line(...fact)), shown = list(own.get(id), tell);
    const patch = o.patch ? patchOf(['diff-tree', peel(`${id}^1`) || emptyTree(), id], own.get(id), shown, tell) : ''; // a merge: what no parent had
    if (told.length > 20 && !o.all) told.splice(20, told.length, `${told.length - 20} more files: --commit ${short(id)} names them`);
    const part = hidden(mask(lined([head, ...message.split('\n').map((l) => `    ${l}`), ...told].map(visible)))) + patch;
    if (long(part)) break; text += part; n++;
  }
  const more = n < left.length && `go on with --after ${short(left[n - 1])}`;
  if (n) say('commits', `${from + 1} to ${from + n} of ${commits.length} below, up to "end of patch"`, [more]);
  return text;
}
function patchOf([command, ...ends], entries, shown, tell) { // a file that became a folder would take the private files in it along
  const seen = new Set(shown), closed = new Set(entries.filter((e) => e.status === '?' || !seen.has(e)).flatMap(pathsOf)); // both names: under the old one, too, git would show what a private file held
  const held = new Set([...closed].flatMap((c) => c.split('/').map((_, i, all) => all.slice(0, i + 1).join('/')))), open = uniq(shown.flatMap(pathsOf)).filter((p) => !held.has(p)); // a closed file, or a folder that holds one
  const ask = (how) => groups(open).map((paths) => git([command, ...how, ...ends, '--', ...paths])); let text = few(ask(PATCH).join(''));
  const named = new Set(ask(['-r', '-z', '-M', '--name-only', '--ignore-submodules=none']).flatMap(zs)); // git takes some names in another form
  for (const { path, status } of shown) if (!named.has(path)) try { if (status === 'D' || !folder.has(path)) throw status; text += asNew(path); } catch { tell('not in the patch', path, [status === 'D' ? 'deleted' : 'git did not show it: count it as not checked'], path); }
  return hidden(mask(text)).replace(HIDDEN, visible);
}

if (/changes\.mjs$/.test(process.argv[1])) start(HELP, ['pr', 'push', 'between', 'staged', 'worktree', 'patch', 'each', 'after=', 'commit=', 'from='], answer);
