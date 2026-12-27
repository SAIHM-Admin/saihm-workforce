#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// where.mjs: does the work of a commit stand in the branch that is checked out here? It compares each file with what the commit left there and gives
// facts, no verdict. When something differs it asks every server too (git fetch).
import { WORDS, byCommit, byId, cannot, clean, commitOf, contents, covers, deepen, diff, edge, emptyTree, fetchAll, git, groups, isIn, keysIn, lined, mask, peel,
  plural, privacy, quoted, read, remotes, rows, run, say, shell, short, start, status, uniq, wrong } from './git.mjs';

const HELP = `node where.mjs <commit> [<path>...]   does the work of that commit stand in the branch checked out here? Paths: only these files of it
"here: all 3 files": each is exactly as the commit left it
"differs: 1 of 3 files is not as the commit left it; ...", then facts and no verdict: is the commit in this branch, who says that they take it back,
  which branches hold it; and of each such file what stands here, who changed it last, and what has it as the commit left it.
  A line counts as often as the commit added it, without the spaces at its ends: an equal line that somebody else added counts too.
  Lines of private files are counted, never shown.
"; not committed: a.js (new)" at its end: the folder differs from the branch there, and no commit has that work
"commit not found", also after asking every server: name the paths of the work too, then it shows which branches have such files.
  It can also be on another machine, or on a branch that was deleted.
--all: every line of a long answer. Exit code: 0 answered, 2 wrong use, 3 not checked.`;
const LOG = ['log', '--no-show-signature', '--no-color', '--no-patch', '--date=short-local'], cards = new Map();
let asked = { failed: [], there: null };
const some = (list) => list.slice(0, 5).join(', ') + (list.length > 5 ? ` and ${list.length - 5} more` : '');
const branch = () => run(['symbolic-ref', '-q', 'HEAD']).out.trim(), stored = (x) => x && !/^0+$/.test(x.id) && x.mode !== '160000';
function about(id) { // a commit: its id, day and title
  if (!cards.has(id)) cards.set(id, git([...LOG, '--no-walk', '--format=%cd %s', id]).trim().replace(/^(\S+) ?(.*)$/, (_, day, title) => `${short(id)} of ${day} ${quoted(title)}`));
  return cards.get(id);
}
function workOf(commit, want) { // the files that the commit changed: as it left them, `old`: before it, `now`: here, when that is not the same
  const all = diff(['diff-tree', '--no-renames', peel(`${commit}^1`) || emptyTree(), commit]), did = all.filter((e) => !want.length || want.some((p) => covers(p, e.path)));
  keysIn(uniq([...want, ...all.map((e) => e.path)])); const moved = all.some((e) => e.status === 'D' && privacy(e)); // one of the others can be the private one that went, under another name
  if (!did.length && want.length) wrong("that commit did not change these paths (paths count from the project's top folder)");
  for (const p of want) if (!all.some((e) => covers(p, e.path))) say('not in this commit', p, [`run this again with the commit that changed it: ${shell(['git', 'log', '-1', '--format=%h', '--', `:(top,literal)${p}`])}`]);
  const now = new Map(diff(['diff-tree', '--no-renames', commit, 'HEAD']).map((e) => [e.path, e]));
  return did.map((e) => ({ ...e, now: now.get(e.path), closed: moved }));
}
function branches(...only) { // [name, commit] of the other branches, here and on the servers, and of the tags
  const current = branch(), gone = (r) => r.startsWith('refs/remotes/') && !asked.there.has(r);
  const name = (r) => `${r.replace(/^refs\/(heads|remotes)\//, '').replace(/^refs\/tags\//, 'tag ')}${gone(r) ? ' (gone from the server)' : ''}`;
  const refs = rows(git(['for-each-ref', '--format=%(refname) %(symref)', ...only, 'refs/heads', 'refs/remotes', 'refs/tags'])).map((l) => l.split(' '))
    .filter(([ref, link]) => !link && ref !== current).map(([ref]) => ref), ids = contents(refs.map((ref) => `${ref}^{commit}`)); // a tag can stand for a tag or a file
  return refs.map((ref, i) => [name(ref), ids[i]]).filter(([, id]) => id);
}

function onCommit(commit, hold) { // says what is so of the commit itself; it looks at the last 20,000 commits here
  const fact = (text) => say('commit', text), inside = isIn(commit, 'HEAD'), how = ['-n', '20000', '--format=%x00%H%x00%at %ae %an %s%x00%B'];
  const list = (...range) => git([...LOG, ...how, ...range]).split(/\0(?=\w+\0)/).slice(1).map((x) => x.split('\0')), [[, own]] = list('--no-walk', commit);
  const since = list('HEAD', `^${commit}`), chain = [commit, ...since.filter(([, card]) => card === own).map(([id]) => id)];
  const stood = inside ? [] : rows(run(['rev-list', '-g', branch(), '--']).out), not = lined(stood.map((id) => `^${id}`)); // each commit that the branch stood on
  fact(inside ? 'in this branch' : 'not in this branch');
  if (stood.length && !git(['rev-list', '-1', '--ignore-missing', commit, '--stdin'], { input: not })) fact('this branch had it before');
  for (const id of chain.slice(1)) fact(`${short(id)} here has the same author, moment and title`);
  for (const c of chain) for (const [id, , text] of since) { // also who takes back such a one, or the one that takes it back
    if (chain.includes(id) || ![...text.matchAll(/This reverts commit ([0-9a-f]{7,64})/g)].some(([, x]) => c.startsWith(x))) continue;
    chain.push(id); fact(`${about(id)} says that it takes ${c === commit ? 'this commit' : short(c)} back`);
  }
  if (hold.length || !inside) fact(hold.length ? `branches that hold it: ${some(hold)}` : 'on no branch that this clone knows');
}
function lastOf(files) { // Map: path -> the commit that gave the file its text here, or that took it away
  const want = new Map(files.map((e) => [e.path, e.now])), last = new Map();
  for (const part of groups(rows(git(['rev-list', '--topo-order', '-n', '20000', 'HEAD'])), 1000, () => 1)) { // no paths: with 40 of them git needs far longer
    if (last.size < want.size) for (const x of byCommit(part)) for (const path of [x.path, ...x.old.map((o) => o.path)]) {
      const now = want.get(path), gave = now && (path === x.path ? x.id === now.id && x.mode === now.mode : now.status === 'D');
      if (gave && !last.has(path)) last.set(path, x.commit);
    }
  }
  return last;
}
const count = (text) => { const m = new Map(); for (const l of text.split('\n').map((x) => x.trim()).filter(Boolean)) m.set(l, (m.get(l) ?? 0) + 1); return m; };
const over = (a, b) => new Map([...a].map(([l, n]) => [l, n - (b.get(l) ?? 0)]).filter(([, n]) => n > 0)); // the lines that a has more often than b
const both = (a, b) => [...a].reduce((sum, [l, n]) => sum + Math.min(n, b.get(l) ?? 0), 0);
const told = (part, all, did, one, many) => all && `${part} of the ${plural(all, 'line')} that it ${did} ${part === 1 ? one : many}`;
function compare(e, text) { // e.sum: how many of the lines that the commit added stand here, and how many it added; the same of those that it took out
  const { now, old: [was], spot } = e, texts = [e, was, spot ?? now].map((x) => (stored(x) ? text.get(x.id) : ['', ''])); e.why = texts.map(([, w]) => w).find(Boolean);
  const [left, before, here] = texts.map(([t]) => count(e.why ? '' : t)), added = over(left, before), out = over(before, left), have = over(here, before);
  e.sum = [both(added, have), both(added, added), both(out, over(before, here)), both(out, out)]; e.empty = !left.size; e.lacks = over(added, have); // the missing lines
  const some = privacy(e) || e.closed ? [] : [...e.lacks.keys()].sort((a, b) => before.has(a) - before.has(b)).slice(0, 3), safe = some.length && count(mask(texts[0][0]));
  e.not = uniq(some.map((l) => (safe.has(l) ? quoted(l) : '"[hidden]"'))).join(', '); // no part of a key
}
const utf8 = (t) => { const u = Buffer.from(t, 'latin1').toString(); return u.includes('\ufffd') ? t : u; };
function elsewhere(commit, files) { // lines that a file lacks can stand in another one, such as a function that has a file of its own now -> e.other: [its path, how many]
  const most = Math.max(1, Math.min(5, Math.floor(200 / files.length))); // of each file only the longest lines are looked for: short ones stand everywhere
  for (const e of files) { const l = [...e.lacks.keys()].filter((x) => x.length > 7 && /\p{L}/u.test(x)).sort((a, b) => b.length - a.length); e.long = l.slice(0, Math.min(most, Math.ceil(l.length / 3))); }
  const sample = uniq(files.flatMap((e) => e.long)); if (!sample.length) return;
  const hits = new Set(run(['grep', '-z', '-F', '-a', '-l', '--no-color', '--full-name', '--no-recurse-submodules', '-f', '-', 'HEAD'], { input: lined(sample) }).out.split('\0'));
  const text = new Map(), got = diff(['diff-tree', '--no-renames', commit, 'HEAD']).filter((x) => x.status !== 'D' && hits.has(`HEAD:${x.path}`)).slice(0, 500);
  read(uniq(got.flatMap((x) => [x, x.old[0]]).filter(stored).map((x) => x.id)), (id, t) => text.set(id, count(utf8(t ?? ''))));
  const none = new Map(), gain = got.map((x) => [x.path, over(text.get(x.id) ?? none, text.get(x.old[0].id) ?? none)]); // what each has more often now than then
  for (const e of files) for (const [path, more] of gain) {
    const n = e.long.some((l) => more.has(l)) ? both(e.lacks, more) : 0; if (n > (e.other?.[1] ?? 0)) e.other = [path, n];
  }
}
function onFile({ now, old: [was], id, spot, sum, why, not, other, empty, same }, e) { // -> what stands here in place of the file
  const at = spot ? 'there' : 'here', moved = other && `${other[1]} of the missing lines ${other[1] === 1 ? 'stands' : 'stand'} in ${other[0]}`;
  const lines = sum[1] + sum[3] ? [told(sum[0], sum[1], 'added', `stands ${at}`, `stand ${at}`), not && `not: ${not}`, moved, told(sum[2], sum[3], 'took out', 'is out', 'are out')]
    : [`${why ? `${why}, ` : ''}no line to compare`];
  if (now.status === 'D') return ['no such file here', ...(!spot || empty ? [moved] : spot === e ? [`the same text stands in ${some(same)}`]
    : [`git sees it moved to ${spot.path}`, ...lines])];
  if (now.id === was.id && now.mode === was.mode) return ['as before the commit', moved];
  if (now.mode === '160000') return ['a submodule', `now at ${short(now.id)}`];
  return now.id === id ? ['the same text, another kind of file'] : ['other text', ...lines];
}
function differs(commit, away, tips) { // says the facts -> how many lines of the work stand here
  const hold = branches('--contains', commit).map(([name]) => name), lost = away.filter((e) => e.now.status === 'D'), text = new Map();
  onCommit(commit, hold);
  const files = lost.length ? diff(['diff-tree', emptyTree(), 'HEAD']) : [], moves = lost.length ? diff(['diff-tree', '-M', commit, 'HEAD']) : [];
  for (const e of lost) {
    e.same = files.filter((x) => x.id === e.id).map((x) => x.path);
    e.spot = e.same.length ? e : moves.find((x) => x.status === 'R' && x.old[0].path === e.path);
  }
  read(uniq(away.flatMap((e) => [e, e.old[0], e.now, e.spot]).filter(stored).map((x) => x.id)), (id, t, why) => text.set(id, [utf8(t ?? ''), why]));
  for (const e of away) compare(e, text);
  elsewhere(commit, away.filter((e) => !e.spot && e.lacks.size)); // what stands in another file does not stand here
  const sums = [0, 1, 2, 3].map((i) => away.reduce((n, e) => n + (i || !e.spot ? e.sum[i] : 0), 0)), far = away.map((e) => (e.spot ? e.sum[0] : e.other?.[1] ?? 0)).filter(Boolean);
  const last = lastOf(away), pairs = lined(tips.map(([, id]) => `${id} ${commit}`)); // each branch, compared with the commit
  const other = new Set(groups(away.map((e) => e.path)).flatMap((paths) => diff(['diff-tree', '--stdin', '--no-renames', '--', ...paths], pairs))
    .map((x) => `${x.commit} ${x.path}`));
  for (const e of away) {
    const [label, ...notes] = onFile(e, e), by = last.get(e.path);
    const on = tips.filter(([name, id]) => !other.has(`${id} ${e.path}`) && (e.status !== 'D' || hold.includes(name))).map(([name]) => name);
    say(label, e.path, [...notes, by && `last changed by ${about(by)}`, on.length && `as the commit left it on: ${some(on)}`], e.path);
  }
  const all = told(sums[0], sums[1], 'added there', 'stands here', 'stand here') || told(sums[2], sums[3], 'took out there', 'is out', 'are out');
  return all ? `; ${all}${far.length ? `, ${far.reduce((n, x) => n + x)} in ${far.length > 1 ? 'other files' : 'another file'}` : ''}` : '';
}
function byName(path, now, tips) { // the commit is not known: which branches have a file of that name? -> the label
  const ids = contents(tips.map(([, id]) => `${id}:${path}`)), on = tips.filter((_, i) => ids[i] && ids[i] !== now);
  const last = (tip) => about(git(['rev-list', '-1', tip, '--', path]).trim()), label = now ? 'a file of that name is here' : on.length ? 'not here'
    : asked.failed.length ? 'cannot tell' : 'not found';
  say(label, path, [now && `last changed by ${last('HEAD')}`, ...(on.length ? [`${now ? 'with other text on' : 'on'} ${some(on.map(([name]) => name))}`,
    `last changed there by ${last(on[0][1])}`] : [])], path);
  return label;
}

function open(want, work) { // -> the end of the first line: files of the work that are not in the folder as the branch has them
  const paths = [...want, ...work.map((e) => e.path)], files = status(true).filter((f) => !paths.length || paths.some((p) => covers(p, f.path)));
  for (const f of files) say('not committed', f.path, [WORDS[f.status]], f.path);
  const list = files.length > 3 ? plural(files.length, 'file') : files.map((f) => `${f.path} (${WORDS[f.status]})`).join(', ');
  return list && `; not committed: ${list}`;
}
function answer(o, [name, ...paths]) {
  if (!name) wrong('where.mjs needs a commit');
  const want = paths.map(clean); commitOf('HEAD');
  let commit = commitOf(name, true); if (commit && edge().includes(commit)) deepen();
  let work = commit ? workOf(commit, want) : [];
  if (!commit || work.some((e) => e.now)) asked = fetchAll();
  if (!commit) for (const r of remotes()) commit = commit || commitOf(name, true) || byId(r, name);
  if (commit && !work.length) work = workOf(commit, want);
  const end = (first) => { for (const f of asked.failed) say('not asked', f); return `${first}${open(want, work)}`; }, away = work.filter((e) => e.now), n = away.length;
  if (commit && !work.length) return end(`${isIn(commit, 'HEAD') ? 'here' : 'not here'}: the commit itself, which changes no file`);
  if (commit && !n) return end(`here: ${work.length === 1 ? 'the file' : `all ${work.length} files`}`);
  const stash = rows(run(['rev-list', '-g', 'refs/stash']).out), third = contents(stash.map((id) => `${id}^3`)), failed = asked.failed.length; // its new files
  const tips = [...branches(), ...stash.flatMap((id, i) => [id, third[i]].filter(Boolean).map((x) => [`stash@{${i}}`, x]))];
  if (commit) return end(`differs: ${n} of ${plural(work.length, 'file')} ${n === 1 ? 'is not as the commit left it' : 'are not as the commit left them'}${
    differs(commit, away, tips)}${failed ? `; ${plural(failed, 'server')} could not be asked` : ''}`);
  const labels = contents(want.map((p) => `HEAD:${p}`)).map((now, i) => byName(want[i], now, tips)), servers = remotes().filter((r) => !asked.failed.some((f) => f.startsWith(`${r}: `))).join(', ');
  if (failed && (!want.length || labels.includes('cannot tell'))) cannot(asked.failed.join('; '));
  return end(`commit not found: this clone does not know it${servers ? `, nor does ${servers}` : failed ? '' : ', and no server is set up'}${failed ? `; ${plural(failed, 'server')} could not be asked` : ''}`);
}
start(HELP, [], answer);
