#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// log.mjs: which commits landed on a branch in a period, what did merges bring, and what was written then but had not landed?
// It asks every server first (git fetch); it changes no file and no branch.
import { commitOf, fetchAll, git, lined, mask, peel, plural, remotes, rows, run, say, shell, short, start, wrong } from './git.mjs';

const HELP = `node log.mjs --since <YYYY-MM-DD> --until <YYYY-MM-DD> [<branch>]   what landed on the branch in these days, both included
  <branch>   the branch checked out here, if none is named; origin/main is the one on the server
  --author <mail address>[,<another>]   only this person, as author or co-author; without it, the answer ends with all addresses
  --zone <Area/City>   the days of that place, such as Europe/Berlin; if none is given, those of this computer
The first line says "5 commits landed on main from 2026-08-10 to 2026-08-14; 2 more were written then, but had not landed".
landed: with the day it landed. with it: what a merge brought. not landed then: on another branch, or landed after these days.
A commit that came without a merge shows the day of the commit itself: it can have landed later.
"days not sure": a merge took in a branch of the same name from elsewhere, or from an old address: nothing tells which side was this branch.
A branch merged as one new commit (squash) shows as that commit, and its own commits can show as not landed. An amend, a rebase or a copy counts once.
  Commits that are only on a branch that the server has deleted are left out, and counted.
--all: every line of a long answer. Exit code: 0 answered, 2 wrong use, 3 not checked.`;

function day(text, plus) { // the first second of a day in the zone, in seconds since 1970
  const [, y, m, d] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text ?? '') ?? wrong('log.mjs needs --since and --until, each a date such as 2026-08-10');
  if (new Date(y, m - 1, d).getMonth() !== m - 1) wrong(`${text} is no date`);
  return new Date(y, m - 1, Number(d) + plus) / 1000;
}
function date(time) {
  const d = new Date(time * 1000), two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
function commits(...range) { // -> [{ id, parents, time, name, mail, text, tree, at: when it was first written, on: a branch that has it }]
  const format = '--format=%H%x00%P%x00%ct%x00%an%x00%ae%x00%S%x00%T %at%x00%B%x00', list = [];
  const t = git(['log', '--topo-order', '--source', '--no-show-signature', '--no-color', '--no-patch', format, ...range]).split('\0');
  for (let i = 0; i + 8 <= t.length; i += 8) {
    const [id, parents, time, name, mail, ref, made, text] = t.slice(i, i + 8), [tree, at] = made.split(' ');
    const on = ref.replace(/^refs\/(heads|remotes)\//, '');
    list.push({ id: id.trim(), parents: parents.split(' ').filter(Boolean), time: Number(time), name, mail, text, tree, at: `${at} ${mail}`, on });
  }
  return list;
}
// The line of commits that a branch stood on, newest first: along the first parent. But a merge can say that it merged this very branch (git pull; or main
// was set forward to a branch that had merged it): then the branch was its second parent, and the first side came in with it.
const MERGED = /^Merge (remote-tracking )?branch '([^']+)'(?: of (.+?))?(?: into '?(.+?)'?)?$/, NAMES = ["--grep=Merge branch '", "--grep=Merge remote-tracking branch '"];
const place = (url) => url.replace(/^\w+:\/\//, '').replace(/^[^@/]*@/, '').replace(':', '/').replace(/(\.git)?\/*$/, ''); // by https or by ssh
function lineOf(tip, full) { // full: origin/main, or '' on no branch -> [{ id, time, parents, way: 'this', 'other' or 'unsure' }]
  const servers = remotes(), server = servers.find((r) => full.startsWith(`${r}/`)) ?? full.split('/')[0], name = full.slice(server.length + 1), all = new Map(), line = [];
  for (const [time, id, ...parents] of rows(git(['rev-list', '--parents', '--timestamp', tip])).map((l) => l.split(' '))) all.set(id, { id, time: Number(time), parents });
  const said = new Map(rows(git(['log', '--merges', '-F', ...NAMES, '--no-show-signature', '--no-color', '--no-patch', '--format=%H %s', tip]))
    .map((l) => [l.split(' ')[0], MERGED.exec(l.slice(l.indexOf(' ') + 1, 500))])); // a longer title is not git's own, and could be made to be slow
  const urls = (r) => [['config', '--get-all', `remote.${r}.url`], ['remote', 'get-url', '--all', '--', r]].flatMap((q) => rows(run(q).out)).map(place);
  const way = (c) => {
    const [, far, merged, url, into] = said.get(c.id) ?? []; if (!merged || c.parents.length !== 2 || (!far && !url && (!full || into === name))) return 'other';
    const from = far ? servers.find((r) => merged.startsWith(`${r}/`)) : url ? servers.find((r) => urls(r).includes(place(url))) : server;
    if (full && (far ? merged.slice((from ?? merged.split('/')[0]).length + 1) : merged) !== name) return 'other';
    return !full || !from ? 'unsure' : from === server ? 'this' : 'other';
  };
  for (let c = all.get(tip); c; c = all.get(c.parents[c.way === 'this' ? 1 : 0])) { c.way = way(c); line.push(c); }
  return line;
}
const copies = (list) => { // -> (c) => another commit of the list that is the same work: an amend, a rebase and a cherry-pick keep the author and the moment
  const by = new Map(); for (const c of list) by.set(c.at, [...(by.get(c.at) ?? []), c]);
  const alike = (x, c) => x.id !== c.id && (x.tree === c.tree || x.text.split('\n')[0] === c.text.split('\n')[0]);
  // two of which one stands on the other are two: an agent can make both in one second
  return (c) => (by.get(c.at) ?? []).find((x) => alike(x, c) && rows(run(['merge-base', '--independent', x.id, c.id]).out).length > 1);
};
const helpers = (c) => [...c.text.matchAll(/^co-authored-by:([^<\n]*)<([^>\n]+)>/gim)].map(([, name, mail]) => ({ name: name.trim(), mail }));
const title = (c) => { const t = mask(c.text.split('\n')[0]); return `${short(c.id)} ${t.length > 120 ? `${t.slice(0, 117)}...` : t}`; };

start(HELP, ['since=', 'until=', 'author=', 'zone='], (o, [branch, ...more]) => {
  if (more.length) wrong('log.mjs takes one branch'); if (o.author?.split(',').some((x) => !x.trim())) wrong('--author has an empty place: give the mail address, several with a comma between them'); // git config user.email can be empty
  const known = (zone) => { try { return !/^[+-]/.test(zone) && Intl.DateTimeFormat('en', { timeZone: zone }); } catch { return false; } };
  if (o.zone && !known(o.zone)) wrong(`${o.zone} is no time zone such as Europe/Berlin`); // an offset would count for the words, not for the days
  if (o.zone) process.env.TZ = o.zone;
  const from = day(o.since, 0), to = day(o.until, 1), who = o.author?.toLowerCase().split(',').map((x) => x.trim()), { failed, there } = fetchAll(), tip = commitOf(branch ?? 'HEAD');
  const name = (...how) => run(['rev-parse', ...how, `${branch ?? 'HEAD'}@{upstream}`]), remote = name('--abbrev-ref'), up = remote.ok ? remote.out.trim() : '';
  const here = run(['rev-parse', '--symbolic-full-name', branch ?? 'HEAD']).out.trim(), [, kind, own1] = /^refs\/(heads|remotes)\/(.*)$/.exec(here) ?? [];
  const full = !kind ? '' : kind === 'remotes' ? own1 : up || `origin/${own1}`; // the branch as a server has it
  const line = lineOf(tip, full); // a commit of a merged branch landed on the day of its merge, not on its own
  const inside = (c) => c.time >= from && c.time < to, newest = line.findIndex(inside), end = newest < 0 ? line.findIndex((c) => c.time < to) : newest;
  // The clock of one computer can be wrong: the list ends only where none of the next 20 commits is of these days.
  const before = end < 0 ? -1 : line.findIndex((c, i) => i >= end && !line.slice(i, i + 20).some(inside));
  const period = end < 0 ? [] : line.slice(end, before < 0 ? undefined : before).reverse(), own = new Set(line.map((c) => c.id));
  const all = new Map((end < 0 ? [] : commits(tip, ...(before < 0 ? [] : [`^${line[before].id}`]))).map((c) => [c.id, c]));
  const mine = (c) => !who || [c.mail, ...helpers(c).map((h) => h.mail)].some((m) => who.includes(m.toLowerCase()));
  const undone = (c) => { const by = [...all.values()].find((x) => x.text.includes(`This reverts commit ${c.id}`)); return by && `undone by ${short(by.id)}`; };
  const people = new Map(), seen = new Set(); let landed = 0, open = 0, late = 0;
  const show = (label, c, when, ...notes) => {
    for (const person of new Set([c, ...helpers(c)].map((p) => `${p.name} <${p.mail}>`))) people.set(person, (people.get(person) ?? 0) + 1);
    say(label, `${when}${title(c)}`, [c.name, ...helpers(c).map((h) => `with ${h.name}`), ...notes, undone(c)]);
  };
  for (const { time, id } of period) {
    const c = all.get(id), brought = [], todo = c.parents.filter((p) => !own.has(p)); // the commits that came with this merge, and with none before it
    while (todo.length) {
      const x = all.get(todo.pop()); if (!x || seen.has(x.id) || own.has(x.id)) continue;
      seen.add(x.id); todo.push(...x.parents); if (x.parents.length < 2) brought.push(x);
    }
    if (time >= to) { late++; continue; }
    const list = brought.filter(mine), merge = c.parents.length > 1, odd = time < from && 'between commits of these days: a wrong clock?';
    if (!merge && mine(c)) { landed++; show('landed', c, `${date(time)} `, odd); }
    const what = `a merge that brought ${plural(brought.length, 'commit')}`;
    if (merge && (list.length || !who)) say('landed', `${date(time)} ${title(c)}`, [what, odd, undone(c)]);
    for (const x of list) { landed++; show('with it', x, '', `written ${date(x.time)}`); }
  }
  const some = (list) => list.slice(0, 5).join(', ') + (list.length > 5 ? ` and ${list.length - 5} more` : '');
  const merges = (way) => some(line.slice(0, before < 0 ? undefined : before).filter((c) => c.way === way).map((c) => short(c.id))), followed = merges('this'), unsure = merges('unsure');
  if (followed) say('days', `${followed} merged ${full} into other work: from there on the days are those of ${full}, its second parent`);
  if (unsure) say('days not sure', `${unsure} merged a branch${full && ` ${full.slice(full.indexOf('/') + 1)}`} from elsewhere, or from an old address: which of its two sides was this branch cannot be told`);
  if (late) say('left out', `${plural(late, 'commit')} between them with a later date`, ['landed after these days, or a wrong clock']);
  // what the branch got after the period
  const old = end < 0 ? [] : [`^${line[end].id}`], after = commits(tip, ...old), later = new Set(after.map((c) => c.id));
  // A branch that the server has deleted was mostly merged as one new commit: its own commits would look as if they were still open.
  const names = rows(git(['for-each-ref', '--format=%(refname) %(symref)', 'refs/remotes'])).map((l) => l.split(' '));
  const gone = names.filter(([ref, link]) => !link && !there.has(ref)).map(([ref]) => ref), without = gone.map((ref) => `--exclude=${ref.slice(13)}`);
  const written = (...refs) => commits(...refs, ...old).filter((c) => c.time >= from && c.time < to && c.parents.length < 2 && mine(c));
  const landedAs = copies([...all.values()].filter((c) => !later.has(c.id))), landsAs = copies(after);
  const written1 = written('--branches', 'HEAD', ...without, '--exclude=*/HEAD', '--remotes'), newer = copies(written1);
  const others = written1.filter((c) => !landedAs(c) && !(newer(c)?.time > c.time)), shown = new Set([...written1.map((c) => c.id), ...later]);
  const dropped = gone.length ? written(...gone).filter((c) => !shown.has(c.id)) : [];
  if (dropped.length) say('left out', `${plural(dropped.length, 'commit')} on branches that the server has deleted`, ['merged as one new commit, or given up']);
  for (const c of others) {
    open++; show('not landed then', c, `${date(c.time)} `, later.has(c.id) || landsAs(c) ? 'landed after these days' : `on ${c.on}`);
  }
  if (!who) for (const [person, n] of people) say('author', person, [plural(n, 'commit')]);
  for (const f of failed) say('not asked', f, ['this list ends at the last fetch']);
  const zone = o.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const rest = open ? `; ${open} more ${open === 1 ? 'was' : 'were'} written then, but had not landed`
    : who && !landed ? `; no commit of these days has ${who[1] ? 'one of these addresses' : 'this address'}` : '';
  const gap = failed.length ? `; ${plural(failed.length, 'server')} could not be asked` : '';
  const stood = lined([tip, ...rows(run(['rev-list', '-g', here, '--']).out)].map((id) => `^${id}`)); // an earlier version that the server still has is not more
  const ahead = up && peel(up) ? rows(git(['rev-list', '--ignore-missing', peel(up), '--stdin'], { input: stood })).length : 0;
  const behind = ahead ? `; ${up} has ${plural(ahead, 'commit')} more: ${shell('ask again with ', [up])}` : '';
  const where = `${branch ?? (here === 'HEAD' ? 'the commit checked out here (on no branch)'
    : 'the branch checked out here')} from ${o.since} to ${o.until} (${zone})`;
  return `${plural(landed, 'commit')}${who ? ` of ${o.author}` : ''} landed on ${where}${rest}${unsure ? '; days not sure' : ''}${gap}${behind}`;
});
