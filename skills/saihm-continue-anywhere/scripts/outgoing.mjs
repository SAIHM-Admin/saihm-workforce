#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// outgoing.mjs: what would a commit, a push or a pull request send, and is there a secret in it? It reads every stored file and
// every message that would go out, also files that a later commit deletes again: the history keeps them. It sends nothing.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { bare, byCommit, commitOf, contents, diff, emptyTree, git, groups, howMuch, lacking, lined, live, peel, plural, privacy, pushedTo, quoted, read, root, rows, run,
  say, secrets, short, start, toPush, typed, uniq, wrong } from './git.mjs';

const HELP = `node outgoing.mjs --staged   before a commit: the files that are staged now
node outgoing.mjs --push <server> <branch or tag>...   before a push: all that the server lacks. HEAD: the branch checked out here
node outgoing.mjs --pr <server> <base>   before a pull request: all that the base branch on that server lacks
  --from <server>   where the branch of the pull request is pushed, if that is another server
The first line says "nothing found in 4 commits (12 files)", or how many FOUND and ASK lines follow, and what was not checked.
FOUND: a secret, by a file's name or the text's shape. ASK: data, a dump, a log, an archive, or a file or message that the server had before and has no more.
After --push: push with the printed command. It sends exactly what was checked; a commit made later stays here.
  "no push yet: ..." in the first line: the branch here and the one on the server each have commits that the other lacks, or a tag has the name.
  Show the user what stands where, and run one of the three ways only when the user has said which it is: no program can know whose work it is.
It knows common kinds of keys, tokens and passwords. It is a check, not a guarantee: short passwords and private facts pass.
<server> is a name from "git remote", such as origin. --all: every line of a long answer.
Exit code: 0 nothing found, 1 show the user each FOUND and ASK line, or what stands where, before you go on, 2 wrong use, 3 not checked.`;

// Both of these, and toPush, return { entries, commits, tags: [[name, id]], pushed: commits that are on a server already }, or { none: why nothing goes out }.
function toCommit() {
  const entries = diff(['diff-index', '--cached', '-M', peel('HEAD') || emptyTree()]);
  return entries.length ? { entries, commits: [], tags: [] } : { none: 'nothing is staged' };
}
function toPullRequest(server, base, other) {
  if (!base) wrong('--pr needs a server and its base branch');
  const old = live(server, bare(base, server), ['refs/heads/*']), head = commitOf('HEAD');
  const { home, there } = pushedTo(server, other); // it can hold more than this clone
  const from = there ? `and from ${home} ${short(there)}` : 'this branch is not pushed yet';
  say('pull request to', `${bare(base, server)} on ${server}`, [`from here ${short(head)}`, from]);
  const commits = lacking(uniq([head, there].filter(Boolean)), [old]), pushed = there ? lacking([there], [old]) : [];
  const main = bare(base, server), back = (entries) => returning(entries, remembered(server, main), [old], `${server}'s ${main}`, 'has it no more'); // by the base alone: the
  // branch itself can stand there already
  return { entries: [], commits, tags: [], pushed, back };
}
function checkFiles({ entries, pushed = [] }) { // says what is found by name and by content -> how many of each
  const stored = (x) => !/^0+$/.test(x.id) && x.mode !== '160000', content = new Map(); // id -> the secrets in it, or why it was not read
  read(uniq(entries.flatMap((e) => [e, ...e.old]).filter(stored).map((x) => x.id)), (id, text, why) => {
    const pointer = text?.startsWith('version https://git-lfs.github.com/spec/') && 'a Git LFS pointer: the file itself was not read';
    content.set(id, { why: why || pointer, hits: secrets(text ?? '') });
  });
  const last = new Map(), named = new Map(), old = new Map(), unread = new Map(), hits = [], count = { found: 0, asked: 0 };
  for (const e of entries) {
    last.set(e.path, e.status); if (e.status === 'D') continue;
    if (e.status === 'R') last.set(e.old[0].path, 'D');
    const name = privacy(e), file = content.get(e.id) ?? {}, before = e.old.flatMap((x) => content.get(x.id)?.hits ?? []).map((h) => h.value);
    if (name && !named.has(e.path)) named.set(e.path, { ...name, commits: [], older: e.old.some(stored) });
    if (name) named.get(e.path).commits.push(e.commit);
    else if (e.status === 'U') unread.set(e.path, 'in conflict: not solved yet');
    else if (e.mode === '160000' || file.why) unread.set(e.path, file.why ?? 'a submodule: run this inside it');
    for (const h of name?.secret ? [] : file.hits ?? []) {
      if (!before.includes(h.value)) hits.push({ ...h, e }); else old.set(`${e.path}\0${h.value}`, { ...h, e }); // the file had it before: not new
    }
  }
  const notes = (commits, path, older) => [commits[0] && `commit ${short(commits[0])}${commits.length > 1 ? ` and ${commits.length - 1} more` : ''}`,
    last.get(path) === 'D' && 'deleted again later, but the history keeps it', older && 'an older version was there before',
    commits.some((c) => pushed.includes(c)) && 'already pushed'];
  const byName = (secret) => [...named].filter(([, n]) => n.secret === secret);
  for (const [path, n] of byName(true)) { count.found++; say('FOUND', path, [n.kind, ...notes(n.commits, path, n.older)], path); }
  for (const h of hits) { count.found++; say('FOUND', `${h.e.path}:${h.line}`, [h.kind, ...notes([h.e.commit], h.e.path)], h.e.path); }
  for (const [path, n] of byName(false)) { // after all that is found
    count.asked++; say('ASK', path, [`${n.kind}: does it belong there?`, ...notes(n.commits, path, n.older)], path);
  }
  const fresh = new Set(hits.map((h) => h.value)), known = [...old.values()].filter((h) => !fresh.has(h.value));
  for (const h of known) say('not new', `${h.e.path}:${h.line}`, [h.kind, 'the version before has it too'], h.e.path);
  for (const [path, why] of unread) say('not checked', path, [why], path);
  return { ...count, unread: unread.size, files: last.size };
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
  });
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
// texts. entries: what goes out, the oldest first; tips: where the branches stood before; now: where they stand -> [{ path, commit, why }], each path once
function returning(entries, tips, now, there, end) {
  const out = new Map(), gone = (tips.length ? byCommit(lacking(tips, now)) : []).filter((e) => e.status !== 'D');
  for (const e of entries) if (e.status !== 'D') out.set(e.path, [...(out.get(e.path) ?? []), e]);
  const adds = ([e]) => /[ARC]/.test(e.status), names = new Set(gone.map((e) => e.path)), held = new Set(gone.map(key)), last = new Map(gone.map((e) => [e.path, key(e)]));
  const texts = new Map(gone.filter((e) => !/^(e69de29b|473a0f4c)/.test(e.id)).map((e) => [e.id, e.path])), took = new Map(); // not of an empty file
  if ([...out.values()].some(adds)) for (const e of byCommit(rows(git(['rev-list', '--reverse', '-n', '1000', '--stdin'], { input: lined(now) })))) {
    if (e.status === 'D' || e.status === 'R') took.set(e.old[0].path, e.commit);
  }
  const suspect = [...out].map(([path, list]) => { // why it can be one, and the name that must not stand there now
    const other = adds(list) && list.map((e) => texts.get(e.id)).find(Boolean), same = list.filter((e) => held.has(key(e)));
    if (adds(list) && took.has(path)) return { path, name: path, commit: list[0].commit, why: () => `taken out there by ${cards([took.get(path)])[0].words[0]}` };
    if (adds(list) && names.has(path)) return { path, name: path, same, commit: list[0].commit, why: () => `${there} had a file of that name before, and ${end}` };
    if (other) return { path, name: other, same, commit: list[0].commit, why: () => `${there} had this text before, as ${other}, and ${end}` };
    return same.length && { path, same };
  }).filter(Boolean);
  if (!suspect.length) return [];
  const asked = uniq(suspect.map((x) => x.name).filter(Boolean)), found = contents(now.flatMap((id) => asked.map((name) => `${id}:${name}`)));
  const stands = new Set(asked.filter((_, i) => now.some((_, n) => found[n * asked.length + i]))), paths = suspect.filter((x) => x.same?.length).map((x) => x.path);
  const kept = groups(paths).flatMap((some) => byCommit(rows(git(['rev-list', '--full-history', '--stdin', '--', ...some], { input: lined(now) }))));
  const still = new Set(kept.filter((e) => e.status !== 'D').map(key)); // a squash there has the text too, or a later one of which this is a draft
  return suspect.map(({ path, name, same = [], commit, why }) => {
    if (name && !stands.has(name)) return { path, commit, why: why() };
    const old = same.find((e) => !still.has(key(e)) && !still.has(last.get(path)));
    return old && { path, commit: old.commit, why: `${there} had this text of it before, and ${end}` };
  }).filter(Boolean);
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
  const one = place(url('--push')) === place(url()), format = '--format=%(upstream) %(push) %(push:remotename)';
  for (const x of refs.filter((r) => r.goes && r.to.startsWith('refs/heads/'))) {
    const kept = x.kept = one ? keptAs(server, x.to) : '', known = kept && peel(kept);
    const [up, goes, home] = git(['for-each-ref', format, x.ref]).split('\n')[0].split(' ');
    const other = x.plain && kept && goes && home === server && goes !== kept ? goes.replace(`refs/remotes/${server}/`, '') : ''; // of a bare git push
    if (other) say('by its settings', `${x.from} goes to ${other} on ${server}, not to ${x.from}`, [`to ask for that one: ${typed(`${x.from}:${other}`)}`]);
    if (!x.was && up !== kept && kept.startsWith('refs/remotes/') && x.ref.startsWith('refs/heads/')) x.track = kept.slice(13);
    if (!x.was && known) say('not there now', `${x.name}, which stood on ${server} before`);
    if (x.was && !known) say('not known', `whether commits were taken off there, this clone keeps no list for ${x.name}`);
  }
  out.back = (entries) => {
    const tips = one ? remembered(server) : [], now = [...has].filter(([ref]) => ref.startsWith('refs/heads/')).map(([, id]) => id); // a tag can hold what was taken out
    return [...returning(entries, tips, now, server, 'no branch there has it now'), ...(tips.length ? reworded(server, out.commits, tips, now) : [])];
  };
}
function tell({ refs = [], server, has }) { // -> the first branch of which the server has commits that are not here, if there is one
  const [x, ...others] = refs.filter((r) => r.lost?.length); if (!x) return;
  if (others.length) say('', `what follows is about ${x.from}: ask for ${others.map((r) => r.from).join(' and ')} alone`);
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
  const differ = diff(['diff-tree', '--no-renames', x.tip, x.was]), files = (letters) => differ.filter((e) => letters.includes(e.status)).map((e) => typed(e.path));
  const names = (label, paths) => { if (paths.length) say(label, ten(paths).join(', ')); };
  names("files that only the server's version has", files('A')); names('files that only the version here has', files('D')); names('files that differ', files('MT'));
  x.stood = x.lost.some((id) => !never.has(id)); return x;
}
function ways(x, server, replace, bad) { // what the user can have meant: none of them is advised
  const on = run(['symbolic-ref', '-q', 'HEAD']).out.trim() === x.ref ? '' : `${shell('git', 'switch', x.from)}, then `;
  const strange = run(['merge-base', x.was, x.tip]).ok ? [] : ['--allow-unrelated-histories'];
  if (strange.length) say('no commit in common', `${x.from} here and on ${server}`);
  let n = 2; while (git(['for-each-ref', `refs/heads/${x.from}-${n}`])) n++; // a name that is free
  const merge = shell('git', 'merge', '--no-edit', ...strange, x.was), more = bad && 'and the user has to accept each FOUND and ASK line above';
  const second = () => say('if this branch was rewritten here on purpose', replace, ['that branch does not have them any more then', 'who knows their ids can still read them', more]);
  if (!x.mine.length) return x.stood && second();
  say('', 'ask the user which it is:');
  say("if those are new work, somebody's or the user's own from another computer", `${on}${merge}, then ask again`, ['it brings back what was taken out here']);
  second();
  say("if the server's branch was rewritten", `${shell('git', 'switch', '-c', `${x.from}-${n}`, x.was)}, take over only what is new here, then ask for ${
    typed(`${x.from}-${n}:${x.name}`)}`);
}
const shell = (...words) => words.map(typed).join(' ');
function command({ refs, server, entries, stop }, bad, apart) { // sends what was checked, by commit id: a branch name would take later commits along
  const modules = entries.some((e) => e.mode === '160000') ? ['--recurse-submodules=check'] : [];
  const push = (list, ...how) => shell('git', 'push', '--no-follow-tags', ...modules, ...how, server, ...list.map((x) => `${x.id}:${x.to}`));
  if (apart) ways(apart, server, push([apart], `--force-with-lease=${apart.to}:${apart.was}`), bad);
  if (stop) return;
  say(bad ? 'push this only when the user accepts each line above' : 'push exactly this', push(refs.filter((x) => x.goes)));
  for (const x of refs.filter((r) => r.track)) say('run after the push', shell('git', 'branch', `--set-upstream-to=${x.track}`, x.from));
}

start(HELP, ['staged', 'push', 'pr', 'from='], (o, [server, ...names]) => {
  if (o.staged && server) wrong('--staged takes no names');
  const out = o.staged ? toCommit() : o.push ? { entries: [], ...toPush(server, names) } : o.pr ? toPullRequest(server, names[0], o.from)
    : wrong('it needs --staged, --push or --pr');
  if (out.none) { const x = tell(out); if (x) command({ ...out, stop: out.none, entries: [] }, 0, x); return out.none; } // nothing goes out: only the way back, if there is one
  if (o.push) aside(out);
  out.entries = out.entries.concat(byCommit(out.commits)); // push(...) breaks off at about 120,000 of them
  const { found: inFiles, asked, unread, files } = checkFiles(out), found = inFiles + checkMessages(out);
  if (o.pr) say('not checked', 'the title and the text of the pull request');
  const { stop = '' } = out, back = out.back?.(out.entries) ?? [], many = (list, word) => list.length && `${plural(list.length, word)} that ${list.length === 1 ? 'comes' : 'come'} back`;
  for (const { path, what: subject = path, commit, why } of back) say('ASK', subject, [`it comes back: ${why}`, commit && `commit ${short(commit)}`], path);
  const apart = tell(out); if (o.push) command(out, found + asked + back.length, apart);
  const all = o.staged ? plural(files, 'staged file') : howMuch(out.commits, files, out.tags);
  const what = [found && plural(found, 'secret'), asked && `${plural(asked, 'file')} to ask about`, many(back.filter((x) => x.path), 'file'),
    many(back.filter((x) => !x.path), 'message')];
  const first = `${found ? 'FOUND: ' : asked || back.length ? 'ASK: ' : ''}${what.filter(Boolean).join(', ') || 'nothing found'} in ${all}${
    unread ? `; not checked: ${plural(unread, 'file')}` : ''}`;
  return [(found ? [first, stop] : [stop, first]).filter(Boolean).join('; '), found || asked || back.length || stop ? 1 : 0];
});
