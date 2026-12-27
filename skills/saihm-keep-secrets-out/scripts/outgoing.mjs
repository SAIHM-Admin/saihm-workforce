#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// outgoing.mjs: what would a commit, a push or a pull request send, and is there a secret in it? It reads every stored file and
// every message that would go out, also files that a later commit deletes again: the history keeps them. It sends nothing.
import { lstatSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { bare, byCommit, commitOf, contents, diff, emptyTree, git, groups, howMuch, isIn, keysIn, lacking, lined, live, openIn, peel, plural, privacy, pushedTo, quoted, read, remotes, root,
  rows, run, say, secrets, shell, short, start, status, textOf, toPush, typed, uniq, wrong } from './git.mjs';

const { look } = await import('./changes.mjs').catch(() => ({})); // not every skill has it, nor the folder of the push check
const HELP = `node outgoing.mjs --staged   before a commit: the files that are staged now
node outgoing.mjs --push <server> <branch or tag>...   before a push: all that the server lacks. HEAD: the branch checked out here
node outgoing.mjs --pr <server> <base> [--from <another server, where its branch is pushed>]   before a pull request: all that the base branch there lacks
The first line says "nothing found in 4 commits (12 files)", or how much is FOUND and is to ASK about, and what was not checked.
FOUND: a secret, by a file's name or the text's shape. ASK: data, a dump, a log, an archive, or a file or message that the server had before and has no more.
After --push: push with the printed command. It sends exactly what was checked; a commit made later stays here. --push takes its <id>:<name there> too.
  "no push yet: ..." in the first line: the branch here and the one on the server each have commits that the other lacks, or a name is in the way.
  Show the user what stands where, and run one of the ways that it names only when the user says which: no program can know whose work it is.
Last, for --staged and --push without --all: the changed lines, secrets hidden, up to "end of patch". When they are many: the command that shows them.
It knows common kinds of keys, tokens and passwords. It is a check, not a guarantee: short passwords and private facts pass.
<server> is a name from "git remote", such as origin. Many files of one kind in a folder have one line: --all shows each.
Exit code: 0 nothing found, 1 show the user each FOUND and ASK line, or what stands where, before you go on, 2 wrong use, 3 not checked.`;

const MOST = 5e7; // bytes of one file or message: it takes 4 seconds, and GitHub takes no file above 100 MB
// Both of these, and toPush, return { entries, commits, tags: [[name, id]], pushed: commits that are on a server already }, or { none: why nothing goes out }.
function toCommit() {
  const entries = diff(['diff-index', '--cached', '--ita-invisible-in-index', '-M', peel('HEAD') || emptyTree()]);
  return entries.length ? { entries, commits: [], tags: [] } : { none: 'nothing is staged' };
}
// --unsent, for guard.mjs: what a line on stdin could send that names git and push, though nobody can say whether it pushes. No server is asked: the newest 200 commits that no branch of a server has, here and on
// the branches and tags that it names, and when it can commit, the files that it can take along
function toLeave(line) {
  const has = (word) => new RegExp(`\\b${word}\\b`, 'i').test(line), words = new Set(line.split(/[\s;&|()<>:=,]+/).map((w) => w.replace(/^\+?(?:refs\/(?:heads|tags)\/)?/, '')));
  const all = /--(?:all|branches|mirror|tags)\b/.test(line), known = remotes(), to = known.filter((x) => words.has(x)), refs = rows(git(['for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/tags'])).filter((x) => words.has(x.replace(/^refs\/\w+\//, '')));
  if (!known.length && !/\bremote\s+(?:add|set-url)\b|\b(?:https?|ssh|git|file):\/\/|(?<![<\w.])[\w.-]+@[\w.-]+:[\w~\/]/.test(line)) return { none: 'no server is known here' }; // nothing can go out
  const from = [...(peel('HEAD') ? ['HEAD'] : []), ...(all ? ['--branches', '--tags'] : refs)], commits = from.length ? rows(git(['rev-list', '-n', '200', ...from, '--not', ...(to.length ? to.map((x) => `--remotes=${x}`) : ['--remotes'])])).reverse() : [];
  return { commits, tags: [], entries: has('commit') ? toCommit().entries ?? [] : [], open: has('commit') ? newest(status().filter((e) => e.status !== 'D' && (e.status !== '?' || has('add')))) : [] };
}
function newest(list) { // of a folder full of results nobody waits for more than this: the 300 files that were changed last
  const at = (e) => lstatSync(join(root, e.path), { throwIfNoEntry: false })?.mtimeMs ?? 0; return list.length > 300 ? list.map((e) => [at(e), e]).sort(([a], [b]) => b - a).slice(0, 300).map(([, e]) => e) : list;
}
function checkOpen(list) { // files as they lie here, with what is not staged yet -> how many secrets
  let found = 0; const tell = (subject, kind, path) => { found++; say('FOUND', subject, [kind, 'not committed yet'], path); };
  for (const e of list) {
    const file = join(root, e.path), own = privacy(e); if (own?.secret && e.status === '?') { tell(e.path, own.kind, e.path); continue; } // what is staged or in a commit is told there; what was changed since then, below
    let text = null; try { const s = lstatSync(file); if (s.isFile() && s.size <= 5e6) text = textOf(readFileSync(file), true); } catch { /* gone, or not to be read: git cannot take it either */ }
    const hits = secrets(text ?? ''), before = hits.length ? textOf(run(['cat-file', '-p', `:${e.path}`], { bytes: true }).out ?? Buffer.alloc(0), true) ?? '' : '';
    for (const h of hits) if (!before.includes(h.value)) tell(`${e.path}:${h.line}`, h.kind, e.path);
  }
  return found;
}
function toPullRequest(server, base, other) {
  if (!base) wrong('--pr needs a server and its base branch');
  const old = live(server, bare(base, server), ['refs/heads/*']), head = commitOf('HEAD');
  const { home, there } = pushedTo(server, other); // it can hold more than this clone
  const from = there ? `and from ${home} ${short(there)}` : 'this branch is not pushed yet';
  say('pull request to', `${bare(base, server)} on ${server}`, [`from here ${short(head)}`, from]);
  const main = bare(base, server), ends = uniq([head, there].filter(Boolean)), commits = lacking(ends, [old]), pushed = there ? lacking([there], [old]) : [];
  // what comes back goes by the base alone: the branch itself can stand there already
  const back = (entries) => returning(entries, ends, remembered(server, main), [old], `${server}'s ${main}`, 'has it no more');
  return { entries: [], commits, tags: [], pushed, back };
}
// Commits that a branch there gets and other ones there have already, after git merge --ff-only or with a merge commit on top: none of them goes out, so what
// counts is its last state against the one there. With a merge commit only the default branch of the server is looked at, and nothing that comes from it: work
// on a branch takes that one in every day, with everybody's files. -> { files, olds: for each such branch { name, n: how many commits, what: the words for them } }
function forward({ refs, server, has, commits, one }) {
  const sent = new Set(commits), had = (x) => x.mine.filter((id) => !sent.has(id)), moved = refs.filter((x) => x.was && x.goes && !x.lost.length && had(x).length);
  if (!moved.length) return {};
  const own = `refs/remotes/${server}/`, top = has.main || (one ? run(['symbolic-ref', '-q', `${own}HEAD`]).out.trim().replace(own, 'refs/heads/') : '');
  const there = [...has], files = [], olds = [], walk = (how, ids) => rows(git(['rev-list', how, '--ignore-missing', '--stdin'], { input: lined(ids) }));
  for (const x of moved) {
    const old = new Set(had(x)), all = old.size === x.mine.length; if (!all && x.to !== top) continue;
    const home = x.to !== top && has.has(top) && isIn(x.tip, has.get(top)); // it comes from the default branch
    // the last of these commits: where the branch stands now, or where the new ones begin
    const ends = all ? [x.tip] : walk('--boundary', [x.tip, ...there.map(([, id]) => `^${id}`)]).map((l) => l.slice(1)).filter((id) => old.has(id));
    const from = ends.map((end) => {
      const at = home ? [top, has.get(top)] : there.find(([, id]) => id === end), later = new Set(at ? [] : walk('--ancestry-path', [...has.values(), `^${end}`]));
      const [ref, tip] = at ?? there.find(([, id]) => later.has(id)), on = ref.startsWith('refs/tags/') ? `tag ${ref.slice(10).replace('^{}', '')}` : `${server}/${ref.slice(11)}`;
      const other = new Map(diff(['diff-tree', '--no-renames', x.tip, end]).map((e) => [e.path, e]));
      return { on, note: `on ${tip === end ? '' : 'an older commit of '}${on} already`, as: (e) => other.get(e.path) ?? e };
    }), names = uniq(from.map((f) => f.on)); let same = 0; // how many files stand on such a branch as they are
    for (const e of home ? [] : diff(['diff-tree', '-M', x.was, x.tip])) if (e.status !== 'D') {
      const its = from.map((f) => ({ mode: f.as(e).mode, id: f.as(e).id, note: f.note })); if (its.some((f) => f.id === e.id)) same++;
      files.push({ ...e, to: x.name, from: its });
    }
    const what = `${plural(old.size, 'commit')}${same ? ` with ${plural(same, 'file')}` : ''} that ${names.join(' and ')} ${names.length > 1 ? 'have' : 'has'} already`;
    olds.push({ name: x.name, n: old.size, what });
  }
  return olds[0] ? { files, olds } : {};
}
function whatGoes({ refs, server, commits, tags }, files, olds) { // for the first line of such an answer: what is new to the server, then what it has already
  const n = commits.length, merges = n && rows(git(['rev-list', '--no-walk', '--merges', '--stdin'], { input: lined(commits) })).length, go = (k) => (k === 1 ? 'goes' : 'go');
  const what = [merges && (n > 1 ? plural(merges, 'merge') : 'a merge'), (files || !merges) && plural(files, 'file')].filter(Boolean).join(', ');
  const fresh = [n && `${plural(n, 'new commit')} (${what})`, tags.length && plural(tags.length, 'tag message')].filter(Boolean).join(' and ');
  if (refs.filter((x) => x.goes).length === 1) return `To ${olds[0].name} on ${server} ${fresh ? `go ${fresh} and` : 'goes no new commit, only'} ${olds[0].what}`;
  return [`To ${server} ${go(n + tags.length || 1)} ${fresh || 'no new commit'}`, ...olds.map((x) => `to ${x.name} there ${go(x.n)} ${x.what}`)].join('; ');
}
const up = (path) => path.slice(0, path.lastIndexOf('/', path.length - 2) + 1); // the folder above, with a / at its end
function between(path, was) { // the folders of a file now and before, without what both end with: of lib-1.1/src/ and lib-1.0/src/ stay lib-1.1/ and lib-1.0/
  let [a, b] = [up(path), up(was)]; while (a && b && a !== b && a.slice(up(a).length) === b.slice(up(b).length)) [a, b] = [up(a), up(b)]; return [a, b];
}
// Files to ask about: { path, was: where it stood, top: the folder that counts, sort: what is said of it, tell: (files, the folder where they stood) => the words }.
// From five of one sort in one folder on, one line tells of them all; when more than ten stay alone, also of those that only have a folder above in common. What
// stands alone comes first: one private file among many has to be seen. all: each file has its line. -> tells of the many
function tellFiles(list, all) {
  const sets = []; let alone = list;
  const take = (place) => {
    const by = new Map(); for (const x of alone) { const p = place(x), k = JSON.stringify([x.sort, p]); if (p) by.set(k, by.get(k) ?? { p, files: [] }).get(k).files.push(x); }
    const many = [...by.values()].filter((s) => s.files.length > 4), told = new Set(many.flatMap((s) => s.files)); sets.push(...many); alone = alone.filter((x) => !told.has(x));
  };
  if (!all) take(({ path, was = path, top }) => (top ? [top, top] : between(path, was)));
  if (!all && alone.length > 10) for (let depth = 9; depth; depth--) take(({ path }) => { const p = path.split('/'); return p.length > depth && [`${p.slice(0, depth).join('/')}/`]; });
  for (const x of alone) say('ASK', x.path, x.tell([x]), x.path);
  return () => sets.forEach(({ p: [a, b], files }, i) => {
    const more = sets.slice(0, i).some((s) => s.p[0].startsWith(a)) ? ' more' : '', where = b === undefined ? `${more} files below ${a}` : ` files in ${a || 'the top folder'}`;
    say('ASK', `${files.length}${where}`, [...files[0].tell(files, b), '--all shows each']);
  });
}
const inCommits = (commits) => commits[0] && `commit ${short(commits[0])}${commits.length > 1 ? ` and ${commits.length - 1} more` : ''}`;
// Says what is found by name and by content, then what is to ask about, with what comes back: one file, one line
// -> how many of each, and what tells of many files at once
function checkFiles({ entries, pushed = [] }, more = [], back = [], whole = false) {
  const stored = (x) => !/^0+$/.test(x.id) && x.mode !== '160000', content = new Map(); // id -> the secrets in it, or why it was not read
  const all = [...entries, ...more]; read(uniq(all.flatMap((e) => [e, ...e.old, ...(e.from ?? [])]).filter(stored).map((x) => x.id)), (id, text, why) => {
    const pointer = text?.startsWith('version https://git-lfs.github.com/spec/') && 'a Git LFS pointer: the file itself was not read';
    content.set(id, { why: why || pointer, hits: secrets(text ?? '') });
  }, MOST, true);
  const last = new Map(), named = new Map(), old = new Map(), unread = new Map(), hits = [], again = new Map(back.map((x) => [x.path, x]));
  for (const e of entries) { last.set(e.path, e.status); if (e.status === 'R') last.set(e.old[0].path, 'D'); }
  for (const e of all) {
    if (e.status === 'D') continue;
    const values = (x) => (content.get(x.id)?.hits ?? []).map((h) => h.value), file = content.get(e.id) ?? {}, before = e.old.flatMap(values);
    const own = privacy(e), stood = e.from && e.old.some((x) => stored(x) && privacy({ ...x, old: [] })?.secret === own?.secret);
    const name = stood ? undefined : own; // such a file stood there before: only a new key in it is news
    const on = (value) => e.from?.find((f) => f.id === e.id || values(f).includes(value))?.note; // what no such commit has came with a new one, and is told there
    const joins = (x, note) => { if (note && x.on === note) x.to.push(e.to); }; // the same branch of the server gives it to another one too
    if (name && !named.has(e.path)) named.set(e.path, { ...name, commits: [], older: e.old.some(stored), on: on(), to: [] });
    if (name) { const n = named.get(e.path); if (e.from) joins(n, on()); else n.commits.push(e.commit); }
    else if (e.status === 'U') unread.set(e.path, 'in conflict: not solved yet');
    else if (e.mode === '160000' || file.why) unread.set(e.path, file.why ?? 'a submodule: run this inside it');
    for (const h of name?.secret && !e.was && e.status !== 'R' ? [] : file.hits ?? []) { // under a new name, such as .env.example, a new key counts by itself, too
      if (before.includes(h.value)) old.set(`${e.path}\0${h.value}`, { ...h, e }); // the file had it before: not new
      else {
        const same = e.from && hits.find((x) => x.e.path === e.path && x.value === h.value); if (same) joins(same, on(h.value));
        else if (!e.from || on(h.value)) hits.push({ ...h, e, on: on(h.value), to: [e.to] });
      }
    }
  }
  const notes = (commits, path, older, many) => [inCommits(commits), last.get(path) === 'D' && `deleted again later, but the history keeps ${many ? 'them' : 'it'}`,
    older && (many ? 'older versions were there before' : 'an older version was there before'), commits.some((c) => pushed.includes(c)) && 'already pushed'];
  const into = (x) => uniq(x.to).join(' and '), news = (x) => x.on && `${x.on} and new on ${into(x)}`;
  const comes = (path, n) => { const b = again.get(path); if (b) Object.assign(b, { kind: n.kind, more: (many) => notes(n.commits, path, n.older, many).slice(2) }); return b; }; // told with it
  let found = 0; const byName = (secret) => [...named].filter(([, n]) => n.secret === secret);
  for (const [path, n] of byName(true)) {
    found++; const b = comes(path, n); again.delete(path); say('FOUND', path, b ? cameBack([b]) : [n.kind, ...notes(n.commits, path, n.older), news(n)], path);
  }
  for (const h of hits) { found++; say('FOUND', `${h.e.path}:${h.line}`, [h.kind, ...notes([h.e.commit], h.e.path), news(h)], h.e.path); }
  const asks = (list) => { // the words for a file with data or the like, or for many of one sort
    const [{ path, n }] = list, many = list.length > 1, belong = many ? 'do they belong' : 'does it belong', said = notes(uniq(list.flatMap((x) => x.n.commits)), path, n.older, many);
    return n.on ? [n.kind, ...said, `${news(n)}: ${belong} on ${into(n)}?`] : [`${n.kind}: ${belong} ${many ? 'in the repository' : 'there'}?`, ...said];
  };
  const data = byName(false).filter(([path, n]) => !comes(path, n)).map(([path, n]) => ({ path, n, tell: asks, sort: [n.kind, news(n), ...notes(n.commits, path, n.older).slice(1)] }));
  const backs = [...again.values()].map((x) => ({ ...x, tell: cameBack, sort: [x.kind, x.how, x.left, x.by, x.more?.()] })), later = tellFiles([...data, ...backs], whole); // after all that is found
  const fresh = new Set(hits.map((h) => h.value)), known = [...old.values()].filter((h) => !fresh.has(h.value));
  for (const h of known) say('not new', `${h.e.path}:${h.line}`, [h.kind, 'the version before has it too'], h.e.path);
  for (const [path, why] of unread) say('not checked', path, [why], path);
  return { found, asked: data.length, back: backs.length, unread: unread.size, files: last.size, later };
}
function checkNames({ entries, refs = [] }, more = []) { // names go out, too -> how many keys are in the new ones: files, branches, tags
  const hits = keysIn(uniq([...[...entries, ...more].filter((e) => 'ARC'.includes(e.status)).map((e) => e.path), ...refs.filter((x) => x.goes && !x.was).map((x) => x.name)]));
  for (const [, kind, name] of hits) say('FOUND', name, [`${kind} in this name`]);
  return hits.length;
}
function checkMessages({ commits, tags, pushed = [] }) { // -> how many secrets are in the messages of commits and tags
  const names = new Map([...commits.map((c) => [c, `commit ${short(c)}`]), ...tags.map(([name, id]) => [id, `tag ${name}`])]);
  let found = 0;
  read([...names.keys()], (id, raw, why) => {
    const text = raw ?? '', head = rows(text.slice(0, text.indexOf('\n\n') + 1)).length + 1; // the lines above the message; a merged tag stands there
    if (raw === null) say('not checked', `the message of ${names.get(id)}`, [why]);
    for (const h of secrets(text)) {
      const place = h.line > head ? `line ${h.line - head} of its message` : 'above its message';
      found++; say('FOUND', `${names.get(id)}, ${place}`, [h.kind, pushed.includes(id) && 'already pushed']);
    }
  }, MOST);
  return found;
}
// ---- What the server has, or had: facts, and a question. Whose work it is and what was meant, the user knows.
const ten = (list) => [...list.slice(0, 10), ...(list.length > 10 ? [`and ${list.length - 10} more`] : [])];
function cards(ids) { // -> { id, made, work, words }
  const how = ['--no-walk=unsorted', '--stdin', '--no-show-signature', '--no-color', '--no-patch', '--date=format-local:%Y-%m-%d %H:%M',
    '--format=%H%x00%ct%x00%ae %at %s%x00%s%x00%an%x00%ae%x00%ad%x00%cn%x00%ce%x00%cd'];
  return rows(git(['log', ...how], { input: lined(ids) })).map((l) => l.split('\0'))
    .map(([id, made, work, title, who, mail, day, by, from, then]) => ({ id, made: Number(made), work, words: [`${short(id)} ${quoted(title)}`,
      [`by ${quoted(who)}`, day, ...(who === by && mail === from ? [] : [`committed by ${quoted(by)}`, then])]] }));
}
function remembered(server, only = '') { // every commit on which a branch of this server stood, as this clone remembers
  const own = `refs/remotes/${server}/`, all = rows(git(['for-each-ref', '--format=%(refname) %(objectname) %(symref)', own])).map((l) => l.split(' '));
  const refs = all.filter(([ref, , link]) => !link && (!only || ref === `${own}${only}`)), names = only ? refs.map(([ref]) => ref) : ['--exclude=*/HEAD', `--remotes=${server}`];
  const how = ['-g', '--no-show-signature', '--no-color', '--no-patch', '--format=%H', ...names];
  const tips = [...refs.map(([, id]) => id), ...(names.length ? rows(run(['log', ...how]).out) : [])];
  // What a name stood on before the first line of its list, such as after a clone, stands in that line; git does not tell it.
  const lists = resolve(root, git(['rev-parse', '--git-path', `logs/${own}`]).trim());
  for (const [ref] of refs) try { tips.push(/^\w+/.exec(readFileSync(join(lists, ref.slice(own.length)), 'latin1'))[0]); } catch { /* it has no list */ }
  return uniq(tips);
}
const key = (e) => `${e.id} ${e.path}`;
// What comes back: a file that these branches had before and have no more. A rebase, a pick or a squash gives an old text a new commit, so it goes by names and
// texts. entries: what goes out, the oldest first; ends: the last commits of it; tips: where the branches stood before; now: where they stand
// -> [{ path, commit, how, was: where the text stood there, by: the commit that took it out, top: the highest folder above it that is gone there too,
// left: the last commits do not have it any more, there, end }], each path once
function returning(entries, ends, tips, now, there, end) {
  const out = new Map(), gone = (tips.length ? byCommit(lacking(tips, now)) : []).filter((e) => e.status !== 'D');
  for (const e of entries) if (e.status !== 'D') out.set(e.path, [...(out.get(e.path) ?? []), e]);
  // full: a file with a text, no submodule and no empty file
  const adds = ([e]) => /[ARC]/.test(e.status), names = new Set(gone.map((e) => e.path)), held = new Set(gone.map(key)), last = new Map(gone.map((e) => [e.path, key(e)]));
  const full = (e) => e.mode !== '160000' && !/^(e69de29b|473a0f4c)/.test(e.id), texts = new Map(), took = new Map();
  const named = (id, path) => `${id} ${path.slice(up(path).length)}`; // a text under the name of its file, without the folders
  const text = (e, by) => { if (full(e)) for (const k of [e.id, named(e.id, e.path)]) { const at = texts.get(k) ?? []; if (at.length < 500) texts.set(k, [...at, { was: e.path, by }]); } }; // so many will do
  for (const e of gone) text(e);
  if ([...out.values()].some(adds)) for (const e of byCommit(rows(git(['rev-list', '--reverse', '-n', '1000', '--stdin'], { input: lined(now) })))) {
    if (e.status === 'D' || e.status === 'R') took.set(e.old[0].path, e.commit);
    if (e.status === 'D') text(e.old[0], e.commit); // after a rename the text stands there
  }
  const near = (path, places) => { // where the text stood; of several places the one that is most like this one: the same file in the older version of a package
    const far = ({ was }) => { const [a, b] = between(path, was); let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.length + b.length - 2 * i; };
    return places.reduce((best, x) => (far(x) > far(best) ? best : x));
  };
  const suspect = [...out].map(([path, list]) => { // why it can be one, and the name that must not stand there now
    const text = adds(list) && list.find((e) => texts.has(e.id)), same = list.filter((e) => held.has(key(e)));
    if (adds(list) && took.has(path)) return { path, name: path, commit: list[0].commit, how: 'taken', by: took.get(path) };
    if (adds(list) && names.has(path)) return { path, name: path, same, commit: list[0].commit, how: 'name' };
    if (text) return { path, name: text.id, same, commit: text.commit, how: 'text', ...near(path, texts.get(named(text.id, path)) ?? texts.get(text.id)) };
    return same.length && { path, same };
  }).filter(Boolean);
  if (!suspect.length) return [];
  const standing = (ids, names) => { // those of the names that one of the commits has
    const has = contents(ids.flatMap((id) => names.map((name) => `${id}:${name}`))); return names.filter((_, i) => ids.some((_, n) => has[n * names.length + i]));
  };
  const asked = uniq(suspect.map((x) => x.name).filter(Boolean)), every = ['rev-list', '--objects', '--no-walk', '--missing=allow-any', '--stdin'];
  const stands = new Set(standing(now, asked)); // names, and the ids of all texts there
  if (asked.some((x) => texts.has(x))) for (const l of rows(git(every, { input: lined(now) }))) stands.add(l.split(' ', 1)[0]);
  const paths = suspect.filter((x) => x.same?.length).map((x) => x.path);
  const kept = groups(paths).flatMap((some) => byCommit(rows(git(['rev-list', '--full-history', '--stdin', '--', ...some], { input: lined(now) }))));
  const still = new Set(kept.filter((e) => e.status !== 'D').map(key)); // a squash there has the text too, or a later one of which this is a draft
  const back = suspect.map(({ same = [], ...x }) => {
    if (x.name && !stands.has(x.name)) return x;
    const old = same.find((e) => !still.has(key(e)) && !still.has(last.get(x.path)));
    return old && { path: x.path, commit: old.commit, how: 'same' };
  }).filter(Boolean), stay = new Set(standing(ends, back.map((x) => x.path)));
  const above = ({ path, name }) => (name === path ? path.split('/').slice(0, -1).map((_, i, p) => p.slice(0, i + 1).join('/')) : []); // its folders, the highest first
  const folders = new Set(back.length > 4 ? standing(now, uniq(back.flatMap(above))) : []); // fewer files have a line each
  return back.map((x) => { const top = above(x).find((d) => !folders.has(d)); return { ...x, top: top && `${top}/`, left: !stay.has(x.path), there, end }; });
}
const titles = new Map(), title = (id) => titles.get(id) ?? titles.set(id, cards([id])[0].words[0]).get(id);
function cameBack(list, from) { // the words for a file that comes back, or for many of one sort; from: the folder where all their texts stood, when it is one
  const [{ kind, how, was, by, there, end, left, more }] = list, many = list.length > 1, commits = inCommits(uniq(list.map((x) => x.commit)));
  const now = `and ${many ? end.replace(' it ', ' them ') : end}`, taken = by && `taken out there by ${title(by)}`;
  const why = { taken, name: `${there} had ${many ? 'files of these names' : 'a file of that name'} before, ${now}`, same: `${there} had ${many ? 'these texts of them' : 'this text of it'} before, ${now}`,
    text: many ? `${there} had these texts ${from === undefined ? 'before, under other names' : `in ${from || 'the top folder'} before`}, ${taken || now}` : `${there} had this text before, as ${was}, ${now}` }[how];
  const comes = many ? 'they come back' : 'it comes back';
  return [kind, ...(left ? [`${comes} in ${commits}, deleted again later, but the history keeps ${many ? 'them' : 'it'}: ${why}`] : [`${comes}: ${why}`, commits]), ...(more?.(many) ?? [])];
}
function reworded(server, commits, tips, now) { // messages that go out again, though the server has these commits with another one now
  const read = (ids) => git(['log', '--no-walk=unsorted', '--stdin', '--no-show-signature', '--no-color', '--no-patch', '--format=%x00%H%x00%ae %at%x00%B'], { input: lined(ids) })
    .split(/\0(?=\w+\0)/).slice(1).map((c) => c.split('\0')), gone = lacking(tips, now); if (!gone.length) return [];
  const old = new Set(read(gone).map(([, , text]) => text)), fresh = lacking(now, gone), is = new Map(fresh.length ? read(fresh).map(([, card, text]) => [card, text]) : []);
  return read(commits).filter(([, card, text]) => old.has(text) && is.has(card) && is.get(card) !== text)
    .map(([id]) => ({ what: `the message of ${short(id)}`, why: `${server} has this commit with another message now` }));
}
function keptAs(server, ref) { // the name under which this clone keeps what the server has there
  for (const [from, to = ''] of rows(run(['config', '--get-all', `remote.${server}.fetch`]).out).map((s) => s.replace(/^\+/, '').split(':'))) {
    const start = from.replace(/\*$/, '');
    if (to && (from === ref || (start !== from && ref.startsWith(start)))) return to.replace('*', () => ref.slice(start.length));
  }
  return '';
}
function aside(out) { // what this clone knows of the server beside what stands there now, when it asks and sends at one place, by https or by ssh
  const { refs, server, has } = out, url = (...how) => rows(git(['remote', 'get-url', ...how, '--', server]))[0] ?? '';
  const place = (u) => u.replace(/^\w+:\/\//, '').replace(/^[^@/]*@/, '').replace(':', '/').replace(/(\.git)?\/*$/, '');
  const one = out.one = place(url('--push')) === place(url()), format = '--format=%(upstream) %(push) %(push:remotename)';
  for (const x of refs.filter((r) => r.goes && r.to.startsWith('refs/heads/'))) {
    const kept = x.kept = one ? keptAs(server, x.to) : '', known = kept && peel(kept);
    const [up, goes, home] = git(['for-each-ref', format, x.ref]).split('\n')[0].split(' ');
    const other = x.plain && kept && goes && home === server && goes !== kept ? goes.replace(`refs/remotes/${server}/`, '') : ''; // of a bare git push
    if (other) say('by its settings', `${x.from} goes to ${other} on ${server}, not to ${x.from}`, [shell('to ask for that one: ', [`${x.from}:${other}`])]);
    if (!x.was && up !== kept && kept.startsWith('refs/remotes/') && x.ref.startsWith('refs/heads/')) x.track = kept.slice(13);
    if (!x.was && known) say('not there now', `${x.name}, which stood on ${server} before`);
    if (x.was && !known) say('not known', `whether commits were taken off there, this clone keeps no list for ${x.name}`);
  }
  out.back = (entries) => {
    const tips = one ? remembered(server) : [], now = [...has].filter(([ref]) => ref.startsWith('refs/heads/')).map(([, id]) => id); // a tag can hold what was taken out
    return [...returning(entries, refs.map((x) => x.tip), tips, now, server, 'no branch there has it now'), ...(tips.length ? reworded(server, out.commits, tips, now) : [])];
  };
}
function tell({ refs = [], server, has }) { // -> the first branch of which the server has commits that are not here, if there is one
  const [x, ...others] = refs.filter((r) => r.lost?.length); if (!x) return;
  if (others.length) say('', `what follows is about ${x.from}: ${shell('ask for ', ...others.flatMap((r, i) => [i ? ' and ' : '', [r.byId ? `${r.id}:${r.to}` : r.from]]), ' alone')}`);
  const rest = [...has].filter(([ref]) => ref.startsWith('refs/heads/') && ref !== x.to).map(([, id]) => id), all = { lost: x.lost.length, mine: x.mine.length };
  const lost = lacking([x.was], [x.tip, ...rest]).reverse(), mine = lacking([x.tip], [x.was, ...rest]).reverse(), here = cards(mine); // the newest first
  const tips = rows(run(['rev-list', '-g', x.ref, '--']).out), never = new Set(tips.length ? lacking([x.was], [x.tip, ...tips]) : x.lost);
  const list = (label, ids, n, notes) => {
    for (const c of ids.length ? cards(ids.slice(0, 10)) : []) say(label, c.words[0], [...c.words[1], ...notes(c)]);
    if (ids.length > 10) say(label, `and ${ids.length - 10} more`);
    if (n > ids.length) say(label, `${ids.length ? 'and ' : ''}${plural(n - ids.length, 'commit')} that other branches of ${server} have too`);
  };
  list('only on the server', lost, all.lost, ({ id, made, work }) => {
    const same = here.find((h) => h.work === work), age = same && (same.made > made ? 'later' : same.made < made ? 'earlier' : 'at the same time');
    return [!never.has(id) && 'this branch stood on it before', ...(same ? [`${short(same.id)} here has the same author, moment and title`, `committed ${age}`] : [])];
  });
  list('only here', mine, all.mine, () => []);
  const differ = diff(['diff-tree', '--no-renames', x.tip, x.was]), files = (letters) => differ.filter((e) => letters.includes(e.status)).map((e) => typed(e.path) || e.path);
  const names = (label, paths) => { if (paths.length) say(label, ten(paths).join(', ')); };
  names("files that only the server's version has", files('A')); names('files that only the version here has', files('D')); names('files that differ', files('MT'));
  x.stood = x.lost.some((id) => !never.has(id)); return x;
}
function ways(x, server, replace, bad) { // what the user can have meant: none of them is advised
  const base = x.ref ? x.from : x.name; let n = 2; while (git(['for-each-ref', `refs/heads/${base}-${n}`])) n++; // a name that is free
  const free = `${base}-${n}`, here = x.ref && run(['symbolic-ref', '-q', 'HEAD']).out.trim() === x.ref;
  // git switch refuses a branch that another folder has: the merge is made there, when nothing is open in it, or on a new branch when that folder is not found
  const other = here || !x.ref ? undefined : openIn(x.ref), there = other && !other.gone, own = x.ref && !other?.gone;
  const on = here || there ? [] : [['git', 'switch', ...(own ? [x.from] : ['-c', free, x.id])], ', then '];
  const strange = run(['merge-base', x.was, x.tip]).ok ? [] : ['--allow-unrelated-histories'];
  if (strange.length) say('no commit in common', `${x.from} here and on ${server}`);
  const merge = ['git', ...(there ? ['-C', other.at] : []), 'merge', '--no-edit', ...strange, x.was], more = bad && 'and the user has to accept each FOUND and ASK line above';
  const second = () => say('if this branch was rewritten here on purpose', replace, ['that branch does not have them any more then', 'who knows their ids can still read them', more]);
  if (!x.mine.length) return x.stood && second();
  say('', 'ask the user which it is:');
  const what = other?.why ? ['whoever works in ', [other.at], ` has to merge ${short(x.was)} there`] : [...on, merge]; // a merge there would mix with what is open
  say("if those are new work, somebody's or the user's own from another computer", shell(...what, ', then ask ', ...(own && !x.byId ? ['again'] : ['for ', [own ? x.from : `${free}:${x.name}`]])),
    [other?.why && `${x.from} is open in that folder${other.why}`, 'it brings back what was taken out here',
      other && !other.why && `${x.from} is checked out in ${there ? 'that folder and somebody may be working there: ask them first' : `${other.at}, which is not found here`}`]);
  second();
  say("if the server's branch was rewritten", shell(['git', 'switch', '-c', free, x.was], ', take over only what is new here, then ask for ', [`${free}:${x.name}`]));
}
function command({ refs, server, entries, stop }, bad, apart) { // sends what was checked, by commit id: a branch name would take later commits along
  const modules = entries.some((e) => e.mode === '160000') ? ['--recurse-submodules=check'] : [];
  const push = (list, ...how) => shell(['git', 'push', '--no-follow-tags', ...modules, ...how, server, ...list.map((x) => `${x.id}:${x.to}`)]);
  if (apart) ways(apart, server, push([apart], `--force-with-lease=${apart.to}:${apart.was}`), bad);
  if (stop) return;
  say(bad ? 'push this only when the user accepts each line above' : 'push exactly this', push(refs.filter((x) => x.goes)));
  for (const x of refs.filter((r) => r.track)) say('run after the push', shell(['git', 'branch', `--set-upstream-to=${x.track}`, x.from]));
}

start(HELP, ['staged', 'push', 'pr', 'from=', 'unsent'], (o, [server, ...names]) => {
  if (o.staged && server) wrong('--staged takes no names');
  if (o.pr && names.length > 1) wrong('--pr takes a server and its base branch, no number: run it on the branch of the pull request');
  const out = o.unsent ? toLeave(readFileSync(0, 'utf8')) : o.staged ? toCommit() : o.push ? { entries: [], ...toPush(server, names) } : o.pr ? toPullRequest(server, names[0], o.from)
    : wrong('it needs --staged, --push or --pr');
  if (out.none) { const x = tell(out); if (x) command({ ...out, stop: out.none, entries: [] }, 0, x); return out.none; } // nothing goes out: only the way back, if there is one
  if (o.push) aside(out);
  out.entries = out.entries.concat(byCommit(out.commits)); // push(...) breaks off at about 120,000 of them
  const { files: more, olds } = o.push ? forward(out) : {}, list = out.back?.(out.entries) ?? [], messages = list.filter((x) => !x.path);
  const { found: inFiles, asked, back, unread, files, later } = checkFiles(out, more, list.filter((x) => x.path), o.all), found = inFiles + checkNames(out, more) + checkMessages(out) + checkOpen(out.open ?? []);
  if (o.pr) say('not checked', 'the title and the text of the pull request');
  for (const { what, why } of messages) say('ASK', what, [`it comes back: ${why}`]);
  later(); const { stop = '' } = out, bad = found + asked + back + messages.length, apart = tell(out); if (o.push) command(out, bad, apart);
  const come = (n, word) => n && `${plural(n, word)} that ${n === 1 ? 'comes' : 'come'} back`;
  const what = [found && plural(found, 'secret'), asked && `${plural(asked, 'file')}${olds && asked === bad ? '' : ' to ask about'}`, come(back, 'file'), come(messages.length, 'message')];
  const said = `${found ? 'FOUND: ' : bad ? 'ASK: ' : ''}${what.filter(Boolean).join(', ') || 'nothing found'}`, skipped = unread ? `; not checked: ${plural(unread, 'file')}` : '';
  const first = olds ? `${said}${skipped}. ${whatGoes(out, files, olds)}` : `${said}${bad ? '; checked:' : ' in'} ${o.staged ? plural(files, 'staged file') : howMuch(out.commits, files, out.tags)}${skipped}`;
  return [(found ? [first, stop] : [stop, first]).filter(Boolean).join('; ') + (olds ? '.' : ''), bad || stop ? 1 : 0, look && !o.pr && !o.all ? look(o.staged, out, process.argv.slice(2)) : '']; // guard.mjs asks with --all
});
