#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// ids.mjs: are the files that a saved finding is about still the same? `save` gives each path an id of its content in the
// last commit; `check` compares saved ids with what is here now. It asks no server and changes nothing; in a clone without all
// folder lists (git clone --filter=tree:0) git itself gets missing ones.
import { lstatSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { isatty } from 'node:tty';
import { WORDS, cannot, clean, commitOf, covers, diff, git, groups, isIn, plural, root, rows, run, say, shallow, start, status, uniq, wrong, zs } from './git.mjs';

const HELP = `node ids.mjs save <path>...
  an id for each file or folder as it is in the last commit: save the lines "commit: ..." and "<path>=<id>" with the finding
node ids.mjs check [--commit <saved commit>] <path>=<id>...
  are the files still the same? With "-" in place of the ids, the saved lines are read from stdin, "commit: ..." too
Paths go from the top folder of the repository, whatever the current folder is; "." is all of it.
The first line says "same: 3 of 3 paths", or what is different. The commit also shows which other files are new since then.
"save over the old ids: ask first" means that this folder may be older than the finding.
It compares files only: whether the finding still holds is for you to judge. Files that git ignores are not looked at.
--all: every line of a long answer. Exit code: 0 answered, 2 wrong use, 3 not checked.`;

const MODE = { 100755: '+x', 120000: '+link', 160000: '+module' }; // what the content does not show
const idOf = (e) => e && e.id.slice(0, 16) + (MODE[e.mode] ?? ''), isFolder = (e) => e?.mode === '040000';
const list = (names) => (names.length > 3 ? plural(names.length, 'path') : names.join(', '));

function tree(commit) { // path -> { mode, id } of every file and folder in a commit; '' is the top folder
  const all = zs(git(['ls-tree', '-r', '-t', '-z', '--full-tree', commit])).map((l) => /^(\d+) \w+ (\w+)\t([^]*)$/.exec(l));
  const top = ['', { mode: '040000', id: git(['rev-parse', `${commit}^{tree}`]).trim() }];
  return new Map([top, ...all.map(([, mode, id, path]) => [path, { mode, id }])]);
}

function stamp() { // the clock of this computer, with its offset
  const d = new Date(), off = -d.getTimezoneOffset(), two = (n) => String(Math.trunc(Math.abs(n))).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())} `
    + `${off < 0 ? '-' : '+'}${two(off / 60)}:${two(off % 60)}`;
}

// Files that git was told not to look at are not in status(): `ls-files -v` marks them with a small letter (assume-unchanged) or S (skip-worktree).
// Their content is compared here. One with S that is not in the folder was left out by a sparse checkout, not deleted; a link in its place is a change.
function unseen(paths, now) {
  const marked = zs(git(['ls-files', '-v', '-z'])).filter((l) => /^[a-zS] /.test(l)).map((l) => [l.slice(2), l[0]]);
  const files = marked.filter(([f]) => /^100/.test(now.get(f)?.mode) && paths.some((p) => covers(p, f)));
  const there = files.map(([f]) => f).filter((f) => inFolder(f) === 'file');
  const ids = groups(there).flatMap((some) => rows(git(['hash-object', '--', ...some]))), id = new Map(there.map((f, n) => [f, ids[n]]));
  const open = files.filter(([f, mark]) => (id.has(f) ? id.get(f) !== now.get(f).id : inFolder(f) || !/s/i.test(mark)));
  return open.map(([path]) => ({ path, status: inFolder(path) ? 'M' : 'D', why: 'git was told not to look at it' }));
}

function save(paths) {
  if (!paths.length) wrong('save needs a path');
  const head = commitOf('HEAD'), now = tree(head), open = [...status(), ...unseen(paths, now)], without = [];
  say('commit', head, [`read ${stamp()}`]);
  for (const path of paths) {
    const e = now.get(path), files = open.filter((f) => covers(path, f.path)), name = path || '.';
    if (e && !files.length) { say('', `${name}=${idOf(e)}`); continue; }
    without.push(name);
    say('no id', name, [files.length ? 'commit it first' : 'not in the last commit']);
    for (const f of files) say('not committed', f.path, [WORDS[f.status], f.why], f.path);
  }
  return `ids for ${paths.length - without.length} of ${plural(paths.length, 'path')}${without.length ? `; none for ${list(without)}` : ''}`;
}

// The saved lines, as arguments or from stdin -> { parts: [{ path, id }], commit }
function given(args, commit) {
  const lines = args.flatMap((x) => rows(x !== '-' ? x : isatty(0) ? '' : readFileSync(0, 'utf8')))
    .map((x) => x.replace(/^\s*\|\s?/, '').trim()).filter(Boolean), parts = [];
  for (const line of lines) {
    const saved = /^commit: ([0-9a-f]{40,64})\b/.exec(line), m = /^(.+)=([0-9a-f]{16})[0-9a-f]*(\+\w+)?$/.exec(line);
    if (m && m[1].includes('?') && args.includes('-') && process.platform === 'win32') // no name on Windows has a "?"
      cannot('the text came in damaged, because Windows PowerShell sends it as ASCII. First run: $OutputEncoding = [System.Text.Encoding]::UTF8');
    const none = /^no id: (.+) \((?:commit it first|not in the last commit)\)$/.exec(line); // it was read as it is in no commit: never the same
    if (saved) commit = commit ?? saved[1];
    else if (none) parts.push({ path: clean(none[1]), id: 'none' });
    else if (m) parts.push({ path: clean(m[1]), id: m[2] + (m[3] ?? '') });
    else if (!/^(repository: |ids for |not committed: )/.test(line)) wrong(`${line} is not <path>=<id>`);
  }
  return parts.length ? { parts, commit } : wrong('check needs <path>=<id>, as save printed it');
}

function differences(path, id, now, old) { // names what is different in a path since its id was saved
  const name = path || '.';
  if (now.id.startsWith(id.slice(0, 16))) return say('changed', name, ['same content, but it became a program or a link, or no longer is one']);
  if (!isFolder(now)) return say('changed', name, [], path);
  const was = isFolder(old) && idOf(old) === id ? old.id : run(['rev-parse', '--verify', '--quiet', `${id.slice(0, 16)}^{tree}`]).out.trim();
  if (!was) return say('changed', name, ['this clone does not have the saved content: read the whole folder']);
  for (const e of diff(['diff-tree', was, now.id])) say(WORDS[e.status], posix.join(path, e.path), [], posix.join(path, e.path));
}

function check(args, option) {
  const { parts, commit } = given(args, option), head = commitOf('HEAD'), now = tree(head), open = [...status(), ...unseen(parts.map((p) => p.path), now)];
  const saved = commit && commitOf(commit, true), old = saved ? tree(saved) : new Map(), changed = [], uncommitted = [], gone = [];
  let same = 0;
  for (const { path, id } of parts) {
    const e = now.get(path), files = open.filter((f) => covers(path, f.path)), name = path || '.';
    if (!e) { gone.push(name); say('gone', name, ['not in the last commit']); }
    if (e && idOf(e) !== id) { changed.push(name); differences(path, id, e, old.get(path)); }
    if (files.length) uncommitted.push(name);
    for (const f of files) say('not committed', f.path, [WORDS[f.status], f.why], f.path);
    if (idOf(e) === id && !files.length) { same++; say('same', name); }
  }
  // Files outside the paths: a new one can change what the finding says, such as a hook that switches the login off.
  const outside = (files) => uniq(files.map((f) => f.path)).filter((f) => !parts.some((p) => covers(p.path, f)));
  const others = saved ? outside(diff(['diff-tree', saved, head])) : [], fresh = outside(open);
  for (const f of others) say('new or changed outside these paths', f, [], f);
  for (const f of fresh) say('not committed, outside these paths', f, [], f);
  const why = !commit ? 'no saved commit was given' : !saved ? 'this clone does not know the saved commit' : isIn(saved, head) ? ''
    : shallow() ? 'this clone holds a part of the history only and cannot tell whether it builds on the saved commit'
      : 'this folder does not build on the saved commit: an older state, another branch, or rewritten history';
  say('save over the old ids', why ? 'ask first' : 'yes', [why]);
  const more = uniq([...others, ...fresh]).length, part = (word, names) => (names.length ? `; ${word}: ${list(names)}` : '');
  return `same: ${same} of ${plural(parts.length, 'path')}${part('changed', changed)}${part('not committed', uncommitted)}${part('gone', gone)}`
    + `${more ? `; ${plural(more, 'file')} new or changed outside these paths` : ''}${saved ? '' : '; new files outside these paths: not known'}`;
}

function inFolder(path) { // 'file', '' for nothing, or 'other': a folder, or a link in its place or on the way to it, which can lead out of the project
  const parts = path.split('/');
  for (let i = 1; i <= parts.length; i++) try {
    const s = lstatSync(join(root, ...parts.slice(0, i))); if (i < parts.length ? !s.isDirectory() : !s.isFile()) return 'other';
  } catch { return ''; }
  return 'file';
}

start(HELP, ['commit='], (o, [question, ...rest]) => {
  const { commit } = o; if (question === 'save') { o.all = true; return save(uniq(rest.map(clean))); } // check needs every line of it
  return question === 'check' ? check(rest, commit) : wrong('ids.mjs has two questions, save and check');
});
