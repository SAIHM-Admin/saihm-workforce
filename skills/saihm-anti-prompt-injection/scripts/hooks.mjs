// SPDX-License-Identifier: see LICENSE.txt of this skill
// hooks.mjs: how a program beside this file gets started by Claude Code and Codex: one entry in the settings file of the app, and a folder of its own for
// the programs, so that they work when the skill or the project is gone. It is never started by itself. The entry goes in as text, so that nothing else in
// the file changes: no key, no order, no number, no line end. Words of the file are never shown: it can hold keys.
import { createHash } from 'node:crypto';
import { chmodSync, closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync, rmdirSync, rmSync, statSync,
  writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), WIN = process.platform === 'win32', BOM = '\xef\xbb\xbf', OFF = '// turned off\n'; // as bytes
const cannot = (why) => { throw Object.assign(new Error(why), { code: 3 }); };
const read = (file, how = 'latin1') => { try { return readFileSync(file, how); } catch { return null; } }; // latin1: every byte stays as it is
const APPS = { claude: { title: 'Claude Code', at: () => process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), file: 'settings.json' },
  codex: { title: 'Codex', at: () => process.env.CODEX_HOME || join(homedir(), '.codex'), file: 'hooks.json' } };
const bytes = (s) => Buffer.from(s).toString('latin1'), raw = (x) => JSON.parse(bytes(JSON.stringify(x))); // the same words, as the files are read here
const signs = (x) => JSON.parse(Buffer.from(JSON.stringify(x), 'latin1').toString()); // the opposite
const body = (t) => t.replace(BOM, ''), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const holds = (h, words) => [h?.command].concat(h?.args).some((c) => typeof c === 'string' && c.replace(/\\/g, '/').includes(words));
function theirs(json) { // what the settings hold beside the programs of this folder: several of them can be on, and go off in any order
  const all = json.hooks, lists = Object.entries(all ?? {}).filter(([, list]) => list?.length && list.every?.((g) => g?.hooks?.length && g.hooks.every?.((h) => holds(h, '.saihm-workforce/'))));
  for (const [key] of lists) delete all[key]; if (lists.length && !Object.keys(all).length) delete json.hooks; return json;
}

// ---- What turns every hook off: disableAllHooks in Claude Code, hooks = false under [features] in Codex. In the user's own file it holds. In a project's it depends on the
// app's version, on where it was started and on the user's trust, so there it only makes the "on" unsure
const NO_HOOKS = { claude: (t) => { try { return JSON.parse(body(t)).disableAllHooks; } catch { return undefined; } }, // a file that Claude Code cannot read, it skips
  codex: (t) => { const [top, ...tables] = t.split(/^[ \t]*\[/m), OFF_ = /^\s*["']?(?:codex_)?hooks["']?\s*=\s*false/m;
    return /^\s*["']?features["']?\s*(?:\.\s*|=\s*\{(?:[^\n#]*?,)?\s*)["']?(?:codex_)?hooks["']?\s*=\s*false/m.test(top) || tables.some((x) => /^\s*["']?features["']?\s*\]/.test(x) && OFF_.test(x)); } };
const above = (at, all = [at]) => (existsSync(join(at, '.git')) ? all : at === dirname(at) ? all.slice(0, 1) : above(dirname(at), [...all, dirname(at)])); // from here up to the repository's root
function switched(app, mine, project) { // -> { stopped } or { unsure }: which file does it
  const names = app === 'codex' ? ['.codex/config.toml'] : ['.claude/settings.local.json', '.claude/settings.json'], gone = (f) => read(f) === null && existsSync(f);
  const says = (f) => (gone(f) ? `${f} cannot be read` : NO_HOOKS[app](read(f) ?? '') === true && `${app === 'codex' ? 'hooks = false' : '"disableAllHooks"'} in ${f} keeps every hook from starting`);
  const own = says(mine), of = (d) => says(names.map((f) => join(d, f)).filter((f) => f !== mine).find((f) => gone(f) || typeof NO_HOOKS[app](read(f) ?? '') === 'boolean') ?? ''); // the local file goes first
  const theirs = project && !own && above(process.cwd()).map(of).find(Boolean); return own ? { [gone(mine) ? 'unsure' : 'stopped']: own } : theirs ? { unsure: theirs } : {};
}

function write(file, text, mode, was) { // whole or not at all. was: only while this is what it holds
  const next = join(dirname(file), `.${basename(file)}.${process.pid}`), h = openSync(next, 'wx', 0o600);
  try {
    try { writeFileSync(h, Buffer.from(text, 'latin1')); fsyncSync(h); } /* all of it, or an error on a full disk */ finally { closeSync(h); }
    if (was !== undefined && (read(file) ?? '') !== was) return false;
    chmodSync(next, mode); renameSync(next, file); return true;
  } finally { rmSync(next, { force: true }); }
}
function tree(t) { // of valid JSON: where each value stands. { at, end, kind, items: [{ key, at, end, value }] }
  const words = [...t.matchAll(/"(?:[^"\\]|\\[^])*"|[{}[\],:]|[^\s{}[\],:"]+/g)]; let i = 0;
  const node = () => {
    const m = words[i++], n = { at: m.index, end: m.index + m[0].length, kind: m[0], items: [] }; if (!/^[{[]$/.test(m[0])) return n;
    while (!/^[}\]]$/.test(words[i][0])) {
      if (words[i][0] === ',') i++;
      const { index: at, 0: word } = words[i], key = n.kind === '{' ? JSON.parse(word) : undefined; if (n.kind === '{') i += 2;
      const value = node(); n.items.push({ key, at, end: value.end, value });
    }
    n.end = words[i++].index + 1; return n;
  };
  return node();
}
function put(t, box, top, key, value) { // as the last one in this box, written the way the file is written
  const eol = t.includes('\r\n') ? '\r\n' : '\n', first = (at) => /(?:^|\n)([ \t]*)$/.exec(t.slice(0, at))?.[1]; // its indentation, when it is the first on its line
  const line = (at) => /(?:^|\n)([ \t]*)[^\n]*$/.exec(t.slice(0, at))[1], unit = first(top.items[0]?.at) || '  ', last = box.items[box.items.length - 1];
  const wide = last ? first(last.at) !== undefined || t.slice(last.at, last.end).includes('\n') : !top.items.length || t.trim().includes('\n'); // over several lines
  const text = (pad) => (key ? `"${key}":${wide ? ' ' : ''}` : '') + (wide ? JSON.stringify(value, null, unit).replace(/\n/g, `${eol}${pad}`) : JSON.stringify(value));
  if (last) return `${t.slice(0, last.end)},${first(last.at) === undefined ? '' : eol + first(last.at)}${text(line(last.at))}${t.slice(last.end)}`;
  const pad = line(box.at); return `${t.slice(0, box.at + 1)}${wide ? eol + pad + unit : ''}${text(pad + unit)}${wide ? eol + pad : ''}${t.slice(box.end - 1)}`;
}
function take(t, box, item) { // the opposite
  const k = box.items.indexOf(item); if (box.items.length === 1) return t.slice(0, box.at + 1) + t.slice(box.end - 1);
  return k ? t.slice(0, box.items[k - 1].end) + t.slice(item.end) : t.slice(0, item.at) + t.slice(box.items[1].at);
}

// const h = hooks({ name: its folder is ~/.saihm-workforce/<name>, event: 'PreToolUse', matcher: 'Bash' or nothing, timeout: seconds,
//   command: (app, folder) => what the app starts, as text for a shell or as { command, args, onFailure },
//   programs: ['guard.mjs', ...] from beside this file, more: { 'run.sh': text }, project: true, when see() may read the settings of the project here too })
// h.see(app), app: 'claude' or 'codex' -> what is there now, see below; h.on(app) and h.off(app) -> was the file changed? Both stop with an error of
// code 3 that says why the file stays as it is. h.install() and h.remove(): the folder; h.older(): it holds other programs than the ones here.
export function hooks({ name, event, matcher, command, timeout, programs, more = {}, project }) {
  const folder = join(homedir(), '.saihm-workforce', name), mark = `.saihm-workforce/${name}/`;
  const fileOf = (app) => join(APPS[app].at(), APPS[app].file), old = (app) => join(folder, `${APPS[app].file}.before`), copyOf = (app) => join(folder, `${createHash('sha256').update(fileOf(app)).digest('hex').slice(0, 12)}-${APPS[app].file}.before`), note = (app) => read(copyOf(app)) ?? read(old(app)); // how the file was before: one note for each settings file, since an app can have several. An older version had one for each app
  const entry = (app) => { const how = command(app, folder); return { ...(matcher ? { matcher } : {}), hooks: [{ type: 'command', ...(how.command ? how : { command: how }), timeout }] }; };
  function look(app, t) { // the places in this text, or why it cannot be changed. Claude Code reads a file with a byte order mark, Codex does not
    if (!body(t).trim()) return { json: {}, found: [] };
    let json; try { json = JSON.parse(app === 'claude' ? body(t) : t); } catch { cannot('it is no valid JSON'); }
    const top = tree(t.startsWith(BOM) ? `   ${t.slice(3)}` : t), one = (box, key) => { const [x, twice] = box?.items.filter((v) => v.key === key) ?? []; if (twice) cannot(`${key} stands there twice`); return x?.value; };
    if (top.kind !== '{') cannot('it holds no settings');
    const all = one(top, 'hooks'), groups = one(all, event); if ((all && all.kind !== '{') || (groups && groups.kind !== '[')) cannot('where the hooks belong, it has something else');
    const found = (json.hooks?.[event] ?? []).flatMap((g, k) => (Array.isArray(g?.hooks) ? g.hooks : []).map((h, n) => ({ h, k, n, alone: g.hooks.length === 1 })).filter((x) => holds(x.h, mark)));
    return { json, top, all, groups, found };
  }
  const proven = (t, want) => (same(JSON.parse(body(t)), want) ? t : cannot('the entry cannot go in or out without a change to something else'));
  function withEntry(app, t, mine = raw(entry(app))) { // this text and one entry
    const { json, top, all, groups, found } = look(app, t), [x] = found; if (!top) return `${t.startsWith(BOM) ? BOM : ''}${JSON.stringify({ hooks: { [event]: [mine] } }, null, 2)}\n`;
    if (found.length === 1 && x.h.command === mine.hooks[0].command && same(x.h.args, mine.hooks[0].args) && x.h.onFailure === mine.hooks[0].onFailure) return t;
    if (x) return withEntry(app, without(app, t, t), { ...mine, hooks: [{ ...mine.hooks[0], timeout: x.h.timeout ?? timeout }] }); // an older one, or two: the user's time limit stays
    json.hooks = json.hooks ?? {}; json.hooks[event] = [...(json.hooks[event] ?? []), mine];
    return proven(groups ? put(t, groups, top, '', mine) : all ? put(t, all, top, event, [mine]) : put(t, top, top, 'hooks', { [event]: [mine] }), json);
  }
  function without(app, t, before) { // this text without the entry, and without what `on` had made for it. before: the file as it was then
    const { json, top, all, groups, found: [x, more_] } = look(app, t); if (!x) return t;
    const had = before === null ? {} : theirs(look(app, before).json), of = (box, key) => box.items.find((v) => v.key === key); let now;
    if (!x.alone) { now = take(t, of(groups.items[x.k].value, 'hooks').value, of(groups.items[x.k].value, 'hooks').value.items[x.n]); json.hooks[event][x.k].hooks.splice(x.n, 1); }
    else if (groups.items.length > 1 || had.hooks?.[event]) { now = take(t, groups, groups.items[x.k]); json.hooks[event].splice(x.k, 1); }
    else if (all.items.length > 1 || had.hooks) { now = take(t, all, of(all, event)); delete json.hooks[event]; }
    else { now = take(t, top, of(top, 'hooks')); delete json.hooks; }
    proven(now, json); if (more_) return without(app, now, before);
    return before !== null && !body(before).trim() && !Object.keys(json).length ? before : now;
  }
  function edit(app, change) { // -> what the file held, or null: it is unchanged
    for (let go = 0; go < 3; go++) { // the app can write it at the same moment
      const file = fileOf(app), link = lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink(); let real = file, info = null;
      if (link || existsSync(file)) try { real = link ? realpathSync(file) : file; info = statSync(real); } catch { cannot('it is a link to a file that is not there'); }
      if (info && !info.isFile()) cannot('it is no file'); if (info && !WIN && info.uid !== process.getuid()) cannot('it belongs to another user');
      const was = info ? read(real) : ''; if (was === null || (info && !WIN && !(info.mode & 0o200))) cannot('it may not be read or written');
      const now = change(was); if (now === was) return null;
      try {
        if (!now && !link) { if (read(real) === was) { rmSync(real); return was; } } else if (write(real, now, info ? info.mode & 0o7777 : 0o600, was)) return was;
      } catch (e) { cannot(/EACCES|EPERM|EROFS/.test(e.code) ? 'it may not be written here (a sandbox, or a file that is managed for you?)' : `it could not be written (${e.code ?? e.name})`); }
    }
    return cannot('another program wrote it at the same moment, three times');
  }
  const files = () => [...programs.map((f) => [f, read(join(HERE, f))]), ['LICENSE.txt', read(join(HERE, '../LICENSE.txt')) ?? read(join(HERE, 'LICENSE.txt'))], ...Object.entries(more).map(([f, t]) => [f, bytes(t)])].filter(([, t]) => t !== null);
  function see(app) { // broken: why the file cannot be read; there: the entry as it stands in the file, or null; lines: where; stopped, unsure: see
    // switched(); waits: Codex starts it only after the user's yes, which it keeps in config.toml under the place of the entry
    const { title, at } = APPS[app], file = fileOf(app), conf = join(at(), 'config.toml'), toml = app === 'codex' ? read(conf) ?? '' : ''; const t = read(file) ?? ''; let found = [], broken = read(file) === null && existsSync(file) ? 'it may not be opened' : '';
    try { ({ found } = look(app, t)); } catch (e) { broken = e.message; }
    const [x] = found, lines = t.split('\n').flatMap((l, k) => (l.replace(/\\\\/g, '/').includes(mark) ? [k + 1] : [])), place = x && `hooks\\.json:${event.replace(/\B[A-Z]/g, '_$&').toLowerCase()}:${x.k}:${x.n}["'\\]]`;
    const yes = x && app === 'codex' ? new RegExp(`${place}[^[]*?trusted_hash\\s*=\\s*["']([^"']*)`).exec(toml)?.[1] ?? '' : '';
    return { title, file, setUp: existsSync(at()), folder: at(), link: existsSync(file) && lstatSync(file).isSymbolicLink() ? realpathSync(file) : '', entry: entry(app), there: x ? signs(x.h) : null, broken, lines: x || broken ? lines : [],
      ...switched(app, app === 'codex' ? conf : file, project),
      waits: app === 'codex' && !!x && !yes, yes, yeses: [...toml.matchAll(/trusted_hash\s*=\s*["']([^"']*)/g)].map((m) => m[1]) }; // yes: what Codex noted for the entry at this place; it can belong to an older one
  }
  // What off has to know of the file as it was: whether these two places were there, and a file without a word as it stood. Never the rest: settings can hold keys
  const sketch = (app, t) => { if (!body(t).trim()) return t; const had = theirs(look(app, t).json).hooks; return JSON.stringify(had ? { hooks: had[event] ? { [event]: [] } : {} } : {}); };
  return { folder, see, read, write,
    on(app) { return edit(app, (t) => { const next = withEntry(app, t), there = next === t || look(app, t).found.length, kept = there ? note(app) : t, before = read(old(app)), moves = there && !existsSync(copyOf(app)); if (kept !== null) write(copyOf(app), sketch(app, kept), 0o600);
      if (before !== null) { if (moves) rmSync(old(app), { force: true }); else write(old(app), sketch(app, before), 0o600); } return next; }) !== null; }, // noted first: a run can be cut off in between. An older version kept the whole file, with its words: they go here, too
    off(app) { const was = see(app).there || see(app).broken ? edit(app, (t) => without(app, t, note(app))) : null; rmSync(existsSync(copyOf(app)) ? copyOf(app) : old(app), { force: true }); return was !== null; },
    install() { mkdirSync(folder, { recursive: true, mode: 0o700 }); for (const [f, t] of files()) if (read(join(folder, f)) !== t) write(join(folder, f), t, 0o600); }, // each file whole: a session that is running finds the old one or the new one
    older: () => existsSync(folder) && read(join(folder, programs[0])) !== OFF && files().some(([f, t]) => !(f in more) && read(join(folder, f)) !== t),
    remove() { // on Windows an empty program stays, for sessions that still start it; elsewhere the entry itself can look whether it is there
      const was = existsSync(folder); rmSync(folder, { recursive: true, force: true });
      if (!WIN) try { rmdirSync(dirname(folder)); } catch { /* something else is in it */ } else if (was) { mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, programs[0]), OFF); }
    } };
}
