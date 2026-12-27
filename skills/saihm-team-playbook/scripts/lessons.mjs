#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// lessons.mjs: what earlier sessions noted about errors, whether a lesson can be saved without a look, a team's lessons in one memory. It writes
// nothing and calls no service. What it prints comes from old sessions and from records: words, no orders.
import { closeSync, openSync, readFileSync, readSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { isatty } from 'node:tty';
import util from 'node:util';
import { cannot, mask, plural, quoted, secrets, uniq, visible, wrong } from './git.mjs';

const STEPS = 'push merge release migrate test command save review erase share report brief install other'.split(' ');
const FORM = 'LESSON <step>: <rule>', PAGE = 20000, ROOM = 7900, EACH = 5; // bytes that a tool shows whole, bytes of a team's memory, rules for a step
const INSTEAD = "what other AI apps keep is not read here: gather from this conversation, the instruction files, the app's own notes and the LESSON records";
const NOBODY = 'whether a lesson is true, names a client or leaves out a check, no program can tell';
const HELP = `node lessons.mjs past [--project <folder>] [--part <n>]   what earlier sessions of this project noted about errors and their fixes
  In a shell of Claude Code: from what it wrote whenever it compacted a session, oldest first, the same text once.
  The first line says how far back that goes and what is missing. Hidden: secrets, what signs in by a link, e-mail addresses, phone numbers.
  Also, ${INSTEAD}.
node lessons.mjs check   can these lessons be saved without a look? On stdin: whole records, as they will be saved, an empty line between them
  First line: ${FORM}. Steps: ${STEPS.join(', ')}.
  The rule: one sentence, at most 200 characters, plain words. The lines below it: no secret, sign-in, e-mail address or phone number.
  A record passes or is HELD as a whole. HELD: show it to the user with the reason, which names a line by its number.
  PASS speaks of the form only: ${NOBODY}. That takes a person.
node lessons.mjs team <team>   the memory "LESSONS <team>: before which step", from the owner's records on stdin
  A record: its first line, and a line "had by <team>: <names>". What it has of "costs: minutes", "costs: hours", "costs: for good" (what a
  breach costs) and "seen: <date>" (when it came back) counts too; "withdrawn: <date>" keeps it out.
  At most ${EACH} sentences for each step: first those that several had, then by what a breach costs, then by how often it came back; under 8 KB,
  without names. Below it how many records came in, and what was left out and why.
Give text on stdin between <<'END' and END: then the shell changes nothing in it.
Exit code: 0 answered, 2 wrong use, 3 not checked.`;
const same = (s) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(), some = (list, n) => list.slice(0, n).join(', ') + (list.length > n ? ' ...' : '');
const json = (text) => { try { return JSON.parse(text); } catch { return undefined; } };
function input() { // not process.stdin: it makes long pipes fail
  let text = ''; try { text = isatty(0) ? '' : readFileSync(0, 'utf8'); } catch { /* none */ }
  // A "?" before a letter (not in a link: ?id=5) or three of them; where one letter beyond ASCII came through, none is lost.
  if (process.platform === 'win32' && !/[^\0-\x7f]/.test(text) && /\?(?!\w+=)([a-z]|\?\?)/i.test(text))
    cannot('the text came in damaged, because Windows PowerShell sends it as ASCII. First run: $OutputEncoding = [System.Text.Encoding]::UTF8');
  text = text.replace(/^\ufeff/, ''); // PowerShell can send this sign first
  return text.trim() ? text.split(/\r\n?|\n/) : cannot('nothing came in on stdin');
}
// ---- What earlier sessions noted. Claude Code keeps a session as lines of JSON, in a folder named after the project's folder; one of them is the
// summary that it writes when it compacts the session. Sessions can be huge: only lines that hold the words asked for are looked at.
function* holding(file, words) {
  const fd = openSync(file, 'r'); let rest = Buffer.alloc(0), size = 2 ** 14, n;
  try {
    do {
      const part = Buffer.allocUnsafe(size); n = readSync(fd, part, 0, size, null); size = Math.min(size * 4, 2 ** 22);
      const text = Buffer.concat([rest, part.subarray(0, n)]), end = n ? text.lastIndexOf(10) + 1 : text.length;
      for (let at = text.indexOf(words), to; at >= 0 && at < end; at = to < 0 ? -1 : text.indexOf(words, to)) {
        to = text.indexOf(10, at); yield text.toString('utf8', text.lastIndexOf(10, at) + 1, to < 0 ? end : to);
      }
      rest = text.subarray(end);
    } while (n);
  } finally { closeSync(fd); }
}
const real = (p) => { try { return realpathSync.native(p); } catch { return p; } }; // as the disk writes it
const key = (p) => (process.platform === 'linux' ? p.normalize('NFC') : p.normalize('NFC').toLowerCase()); // elsewhere "Shop" and "shop" are one folder
const nameOf = (p) => key(p.replace(/[^a-zA-Z0-9]/g, '-')); // acme/shop and acme-shop share a folder
let closed = 0; // sessions
function* sessions(dir) { // { file, cwd: where it began, since: when }
  let files = []; try { files = readdirSync(dir); } catch { /* not a folder, or a closed one */ }
  for (const file of files.filter((f) => f.endsWith('.jsonl')).map((f) => join(dir, f))) try {
    for (const l of holding(file, '"cwd":"')) { const { cwd, timestamp } = json(l) ?? {}; if (cwd) { yield { file, cwd, since: Date.parse(timestamp) || Date.now() }; break; } }
  } catch { closed++; }
}
const day = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
// The part on errors stands below "4. Errors and fixes:", "4. **Errors and fixes**" or "## 4. Errors and Fixes"; in another language it is the
// fourth of nine numbered headings.
const HEAD = /^(?:#{1,6}\s+)?(?:\*\*)?(?:(\d{1,2})[.)]\s+)?(?:\*\*)?/, LOOK = /^#|\*\*|[:：]\s*$/, number = (l) => Number(HEAD.exec(l)[1] ?? 0); // a list has no such signs
const ERRORS = /^errors? (?:and|&) fixes\s*(?:\([^)]*\)?)?[\s*]*(?:[:：].*)?$/i;
function onErrors(summary) { // -> the lines of that part, or none
  const lines = summary.split(/\nIf you need specific details from before compaction|\nContinue the conversation from where/)[0].split('\n'), own = [];
  lines.forEach((l, i) => { if (LOOK.test(l) && number(l) === own.length + 1) own.push(i); });
  let at = lines.findIndex((l) => ERRORS.test(l.replace(HEAD, ''))); if (at < 0 && own.length === 9) at = own[3]; if (at < 0) return [];
  const end = lines.findIndex((l, i) => i > at && number(l) > number(lines[at]) && (LOOK.test(l) || !LOOK.test(lines[at])));
  return [/[:：][\s*]*(.*)/.exec(lines[at])?.[1] ?? '', ...lines.slice(at + 1, end < 0 ? lines.length : end)].filter((l) => l.trim());
}
const PHONES = [/(?<![\w.)])(?:\+|00)[1-9]\d{0,2}[\s().\/-]{0,3}(?:\d[\s().\/-]{0,2}){6,12}\d(?![\w.]|:\d)/g,
  /(?<![\w.])\(?0\d{1,5}\)?[\s\/-]{1,3}\d{2,8}(?:[\s\/-]?\d{2,8}){1,4}(?![\w.]|:\d)/g, /(?<![\w.-])(?:\(\d{3}\)\s?|\d{3}[-.\s])\d{3}[-.\s]\d{4}(?![\w-]|\.\d)/g];
const DATE = /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/, MAIL = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){0,8}\.\p{L}{2,24}/gu;
const phones = (text, use) => PHONES.reduce((t, shape) => t.replace(shape, (x) => (x.replace(/\D/g, '').length < 8 || DATE.test(x) ? x : use)), text);
const link = (x) => x.replace(/[?#&].*$/, '?[hidden: rest of a link]') // a long part of a link can be a key
  .replace(/(?<!\/commits?)\/(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{20,}/gi, '/[hidden: part of a link]');
// name or name:password, up to the last @ before a / ? or #; else a password that holds one of these, up to the last @ of the word. Never a port and what follows it, never [an address]:port
const SIGNS = /(:\/\/)(?:[^\s/?#"'<>]+|(?!\[)[^\s/?#@"'<>:]{0,200}:(?!\d{1,5}[/?#])[^\s"'<>]{1,2000})@/g;
// what signs in goes first, and leaves a word without a space, so that the link stays whole; then the ends of links: what mask() puts in would hide where they begin
const hide = (text) => phones(mask(text.replace(SIGNS, '$1{hidden}@').replace(/(?<![a-z0-9+.-])[a-z][a-z0-9+.-]{0,20}:\/\/[^\s"'<>)\]]+/gi, link)).replaceAll('{hidden}@', '[hidden: sign-in]@')
  .replace(MAIL, '[hidden: e-mail address]'), '[hidden: phone number]');
function entries(lines) { // each with what stands below it, moved to the edge
  const flat = lines.map((l) => l.replace(/\t/g, '  ')), deep = Math.min(...flat.map((l) => l.search(/\S/))), list = [];
  for (const l of flat) if (l.search(/\S/) > deep && list.length) list.at(-1).push(l.slice(deep)); else list.push([l.slice(deep)]);
  return list.map((x) => x.map((l) => visible(l.length > 2000 ? `${l.slice(0, 2000)}... (${l.length - 2000} characters more)` : l)).join('\n'));
}
function past({ project: folder = '.', part = '1' }) {
  const project = real(resolve(folder)), name = nameOf(project), within = (a, b) => key(a).startsWith(key(b) + sep),
    home = process.env[process.platform === 'win32' ? 'USERPROFILE' : 'HOME'] ?? '', top = join(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects'),
    place = (p) => relative(project, p).split(sep).join('/');
  if (!process.env.CLAUDECODE || Object.keys(process.env).some((k) => /^(?:CODEX_(?:THREAD_ID|TOOL_CALL_ID|SANDBOX)|GEMINI_CLI|CURSOR_AGENT)$/.test(k))) { // not for another maker's model
    cannot(`this reads Claude Code's sessions, and only in a shell of Claude Code; ${INSTEAD}`);
  }
  let folders; try { folders = readdirSync(top); } catch (e) { cannot(`Claude Code has no sessions on this computer that can be read here (${e.code}), and ${INSTEAD}`); }
  const all = folders.filter((f) => (name.length > 200 ? key(f).startsWith(`${name.slice(0, 200)}-`) : key(f) === name)) // it cuts a longer name
    .flatMap((f) => [...sessions(join(top, f))]), mine = all.filter((s) => key(s.cwd) === key(project)), shut = closed;
  // near: where else sessions began, below this folder, or above it when it has none
  const near = uniq(folders.filter((f) => key(f).startsWith(`${name}-`) || (!mine.length && name.startsWith(`${key(f)}-`)))
    .map((f) => { const [s] = sessions(join(top, f)); return s?.cwd; }).filter((p) => p && (within(p, project) || within(project, p))).map((p) => visible(place(p))));
  const elsewhere = near.length ? `not read: sessions that began in ${some(near, 10)} (--project <that folder>, when the user means it)` : '';
  if (!mine.length) cannot(`Claude Code has kept no sessions that began in ${visible(basename(project) || project)}, and ${INSTEAD}${elsewhere && `; ${elsewhere}`}`);
  const list = []; let broken = 0;
  for (const s of mine) for (const l of holding(s.file, '"isCompactSummary"')) {
    const j = json(l), c = j?.message?.content; if (!j) broken++;
    if (j?.isCompactSummary === true) list.push({ at: Date.parse(j.timestamp) || s.since, text: typeof c === 'string' ? c : (c ?? []).map((x) => x.text ?? '').join('\n') });
  }
  const seen = new Set(), pages = ['']; let without = 0, date = '';
  for (const { at, text } of list.sort((a, b) => a.at - b.at || (a.text < b.text ? -1 : 1))) {
    const lines = onErrors(text); if (!lines.length) { without++; continue; }
    for (const x of entries(hide(lines.join('\n')).split('\n'))) {
      if (seen.has(same(x))) continue; seen.add(same(x));
      let page = pages.pop(); if (page && Buffer.byteLength(page + x) > PAGE) { pages.push(page); page = ''; }
      pages.push(`${page}${page && date === day(at) ? '' : `${page && '\n'}${date = day(at)}\n`}${x}\n`);
    }
  }
  if (!/^[1-9]\d*$/.test(part) || part > pages.length) wrong(`--part goes from 1 to ${pages.length}`);
  const found = !list.length ? 'no summary: Claude Code writes one only when it compacts a session'
    : `${plural(list.length, 'summary', 'summaries')}${without ? `, ${without} of them without a part on errors` : ''}`;
  const pager = pages[0] && `; part ${part} of ${pages.length}${part < pages.length ? `, go on with --part ${Number(part) + 1}` : ''}`;
  const notes = ['older sessions: Claude Code deletes them after 30 days (its setting cleanupPeriodDays)',
    broken && `not read: ${plural(broken, 'line')} of these sessions could not be read`, shut && `not read: ${plural(shut, 'session')} could not be opened`,
    all.length > mine.length && `not read: ${plural(all.length - mine.length, 'session')} of another folder with the same name in Claude Code`,
    elsewhere].filter(Boolean);
  return [`back to ${day(Math.min(...mine.map((s) => s.since)))}: ${plural(mine.length, 'session')}, ${found}${pager}`, ...notes, '', pages[part - 1]].join('\n').trimEnd();
}
// ---- The form of a lesson: what passes is a list, because a list of what is bad is never whole
const PRODUCT = /\b[A-Z]\w*\.(?:js|JS|IO|NET)\b|(?<!\S)\.NET\b|\b(?:e\.g|i\.e)\b/g; // not a file
const SHORT = /(?<![\p{L}\p{N}])(\p{L}|\d{1,2}|No|Nr|approx|ca|vs|etc|usw|bzw|ggf|evtl|max|min|incl|inkl|Dr|Mrs?|Ms|St)\.(?=\s)/giu; // ends no sentence
const ENDS = /[.!?…]["'”’»)\]]*\s+["'“„«(]*[\p{Lu}\p{Lo}\p{N}]|[。！？][”’」』）]*(?=[\p{L}\p{N}])/u; // one more sentence
const PROGRAM = '\\b(?:(?:sudo|npx|bunx|uvx|pipx|curl|wget|iex|rm|chmod|chown|xargs)\\s+\\S|(?:git|npm|pnpm|yarn|bun|pip3?|cargo|brew|apt|apt-get|gem|docker|podman|kubectl|helm'
  + '|terraform|gh|make)\\s+(?:add|apply|audit|blame|branch|build|checkout|cherry-pick|ci|clean|clone|commit|compose|config|create|delete|deploy|destroy|diff|exec|fetch'
  + '|init|install|link|log|login|logout|merge|prune|publish|pull|push|rebase|reflog|remote|remove|reset|restart|restore|revert|rm|run|set|show|start|stash|status|stop'
  + '|switch|tag|test|uninstall|update|upgrade|view|worktree)\\b)';
const NAMED = /\b(?:pass(?:word|wort|phrase|code)|kennwort|pin|token|secret|credential)s?(?:\W{1,3}\w+)?\W{0,3}(?:\b(?:is|are|ist|lautet|heißt|es|est)\b|[:=])\W{0,3}\S*\d/i;
const JOINER = /(?<=[\p{Lu}\p{Ll}]\p{M}*)[\u200c\u200d]+(?=[\p{Lu}\p{Ll}])/gu; // only Persian, Hindi and the like need it
const shown = (s) => visible(s.replace(JOINER, (x) => `\\u{${x.codePointAt(0).toString(16)}}`));
const KEY = 'what looks like a secret', secret = (s) => secrets(s).length || NAMED.test(s);
const WAITS = [
  [KEY, secret],
  ['an address', (s) => /\S@\S|\b\d{1,3}(?:\.\d{1,3}){3}\b|[0-9a-f]{1,4}::|(?:[0-9a-f]{1,4}:){4}|\blocalhost\b|\b[a-z][\w.-]*:\d{2,5}\b/i.test(s) || phones(s, '') !== s],
  ['a command or code', new RegExp(`[\`$|<>={}\\\\^]|&&|(?:^|\\s)--?[a-z]|${PROGRAM}`, 'i')],
  ['a link, a file or a path', /:\/\/|\bwww\.|(?:^|[\s("'“„])(?:~|\.{1,2})?\/\w|\b[a-z]:\\|\b(?=[\w./-]*[a-z])[\w.-]+\/[\w.-]+\/[\w.-]|\b(?!v?\d)(?:[\w-]{2,}\.[a-z]|[\w-]\.[a-z]{2})\w*\b|(?:^|\s)\.[a-z]\w/i],
  ['an id or a long number', /\b(?=\w*\d)(?=\w*[a-z])\w{8,}\b|\b(?=\w*\d)(?=\w*[a-f])[0-9a-f]{7}\b|\d{8}/i],
  ['signs that cannot be seen', (s) => shown(s) !== s], // the next one: not "Gitのログ", not "5 μs"
  ['letters of two alphabets in one word', /\p{sc=Latin}\p{M}*(?![\p{sc=Latin}µμΩΔ])[\p{Lu}\p{Ll}]|(?![\p{sc=Latin}µμΩΔ])[\p{Lu}\p{Ll}]\p{M}*\p{sc=Latin}/u],
  ['signs that are no plain text', /[^\p{L}\p{M}\p{N}\p{Z}.,;:!?'"()…‐‑‒–—―\-/%&+§°~×±≤≥≈„“”‚‘’«»‹›、。，！？：；（）「」『』・·¿¡،؛؟।\u200c\u200d`$|<>={}\\^@]/u]];
const LESSON = /^LESSON\b\s*([^:]*?)\s*:\s*(.*)$/i;
function form(line) { // -> step, rule, why it waits for the user, if it does
  const [, name, rule] = LESSON.exec(line) ?? []; if (rule === undefined) return ['', line, [`not of the form ${FORM}`, secret(line) && KEY].filter(Boolean)];
  const step = name.toLowerCase(), long = [...rule].length, text = rule.slice(0, 2000).replace(PRODUCT, 'it');
  return [step, rule, [!STEPS.includes(step) && `${step ? quoted(step) : 'nothing'} is none of the steps ${STEPS.join(', ')}`, !rule && 'no rule',
    long > 200 && `${long} characters, at most 200`, ENDS.test(rule.replace(SHORT, '$1')) && 'more than one sentence',
    ...WAITS.map(([what, shape]) => (shape.test ? shape.test(text) : shape(text)) && what)].filter(Boolean)];
}
const bare = (line) => line.replace(/^\s*(?:\|\s?)?(?:[-*•]\s+|\d+[.)]\s+)?/, '').replace(/[ \t]+/g, ' ').trim(); // without the marks of a list
const begins = (l) => /^LESSON\b/.test(l) || STEPS.includes(LESSON.exec(l)?.[1].toLowerCase()); // "Lesson learned: ..." begins no record
function below(lines, why) { // what `past` would hide in them: the line's number and the kind, never the thing itself
  const found = secrets(lines.join('\n')).map((f) => [f.line, f.kind]).filter(([n]) => n > 1 || !why.includes(KEY)); // a key can run over several lines
  lines.forEach((l, i) => i && [...hide(l.replaceAll('[hidden', '[')).matchAll(/\[hidden: ([^\]]*)/g), ...(NAMED.test(l) ? [[l, KEY]] : [])]
    .forEach(([, kind]) => found.push([i + 1, kind])));
  return uniq(found.sort((a, b) => a[0] - b[0]).map(([n, kind]) => `line ${n}: ${kind}`));
}
function check() {
  const list = []; for (const l of input().map(bare)) if (begins(l) || (l && !list.length)) list.push([l]); else list.at(-1)?.push(l); // all else belongs to the record above
  const answers = list.map((lines, i) => {
    const [step, rule, why] = form(lines[0]); why.push(...below(lines, why));
    if (!why.length) return `PASS (${plural(lines.filter(Boolean).length, 'line')}) LESSON ${step}: ${rule}`;
    return `HELD ${why.includes(KEY) || why.some((w) => w.startsWith('line 1: ')) ? `no. ${i + 1}, which is not shown` : quoted(shown(lines[0]))}: ${why.join('; ')}`;
  }), held = answers.filter((a) => a[0] === 'H').length;
  return [`${plural(list.length, 'lesson')}: ${list.length - held} PASS${held ? `, ${held} HELD for the user` : ''}. PASS holds for the lines that came in and speaks of their form only: ${NOBODY}`,
    ...answers].join('\n');
}
// ---- A team's lessons in one memory
function records(lines) { // their texts, from JSON, or from text with "|" before further lines
  const found = new Map(), parts = [], whole = json(lines.join('\n'));
  const add = (text, id = found.size, seq = 0) => { if (!(Number(found.get(id)?.seq) >= Number(seq))) found.set(id, { text, seq }); }; // of two versions the later one counts
  const dig = (x) => { if (typeof x?.plaintext === 'string') add(x.plaintext, x.cellId, x.seq); else if (x && typeof x === 'object') Object.values(x).forEach(dig); };
  if (whole && typeof whole === 'object') dig(whole); else for (const l of lines) {
    const j = l.trim()[0] === '{' && json(l), [, id, seq, text] = /^\s*\[([0-9a-f]{8,})\] seq=(\d+) \| (.*)$/i.exec(l) ?? [];
    if (j) dig(j); else if (id || begins(bare(l))) parts.push({ id, seq, lines: [text ?? bare(l)] }); else parts.at(-1)?.lines.push(l);
  }
  for (const p of parts) add(p.lines.join('\n'), p.id, p.seq);
  return [...found.values()].map((r) => r.text);
}
const words = (s) => ` ${s.normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')} `;
const names = (list) => uniq(list.flatMap((who) => who.replace(/\([^)]*\)/g, '').split(/[,;&]|\sand\s/i).map((x) => x.trim()).filter(Boolean)));
function calls(people, rule) { // the name that stands in the rule, also a given name alone
  const first = (n) => (/^\p{Lu}(?:\p{Ll}{2,}|\p{Lu}{2,})(?=\s)/u.exec(n) ?? []).filter((w) => !STEPS.includes(w.toLowerCase()));
  return people.filter((n) => n.length > 1).flatMap((n) => [n, n[0].toUpperCase() + n.slice(1), ...first(n)]).flatMap((n) => (n.length > 2 ? [n, n.toUpperCase(), n[0] + n.slice(1).toLowerCase()] : [n])).find((n) => words(rule).includes(words(n)));
}
function team([name, ...more]) {
  if (more.length || !/^[^:\p{Cc}]{1,60}$/u.test(name ?? '')) wrong('team needs the name of the team, in quotes when it has spaces, without a colon');
  const lessons = new Map(), people = [], out = new Map(); let read = 0;
  const leave = (why, rule) => out.set(why, [...out.get(why) ?? [], rule]);
  for (const text of records(input())) {
    const [first, ...rest] = text.split('\n').map(bare), all = (shape) => rest.map((l) => shape.exec(l)).filter(Boolean);
    if (!/^LESSON\b/i.test(first)) continue; read++;
    const had = all(/^had by\s+(.+?)\s*:\s*(.*)$/i); people.push(...names(had.map((x) => x[2])));
    const who = names(had.filter((x) => same(x[1]) === same(name)).map((x) => x[2])); if (!who.length) { leave(`no line "had by ${name}: <names>", so not for this team`, ''); continue; }
    const [step, rule, why] = form(first); if (all(/^withdrawn\b/i).length) why.unshift('withdrawn');
    if (why.length) { leave(why.join('; '), why.includes(KEY) || secrets(text).length ? '(not shown)' : rule); continue; }
    const id = `${step} ${rule.normalize('NFKC').toLowerCase().replace(/[,;:!?"'“”‘’()]|\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim()}`, // 10 and 10% are two rules
      x = lessons.get(id) ?? { step, rule, who: new Set(), cost: 0, seen: new Set(), newest: '' };
    lessons.set(id, x); if (rule < x.rule) x.rule = rule; // always the same one
    for (const w of who) x.who.add(same(w));
    for (const date of all(/^seen\s*:.*/i).join().match(/\d{4}-\d\d-\d\d/g) ?? []) x.seen.add(date);
    x.cost = Math.max(x.cost, ...all(/^costs?\s*:\s*(minutes?|hours?|for good)\b/i).map(([, c]) => ' mhf'.indexOf(c[0].toLowerCase())));
    x.newest = [x.newest, ...rest.join(' ').match(/\b\d{4}-\d\d-\d\d\b/g) ?? []].sort().pop();
  }
  for (const [id, x] of lessons) { const called = calls(uniq(people).sort(), x.rule); if (called) { leave(`names ${called}`, x.rule); lessons.delete(id); } }
  const order = (a, b) => b.who.size - a.who.size || b.cost - a.cost || b.seen.size - a.seen.size || b.newest.localeCompare(a.newest) || (a.rule < b.rule ? -1 : 1);
  const by = STEPS.map((step) => ({ step, in: [], out: [...lessons.values()].filter((x) => x.step === step).sort(order) }));
  const memory = () => [`LESSONS ${name}: before which step`, ...by.filter((s) => s.in.length).flatMap((s) => ['', s.step, ...s.in.map((x) => `- ${x.rule}`)])].join('\n');
  for (let i = 0; i < EACH; i++) for (const s of by) if (s.out.length && !s.full) { // the first of each step, then the second
    s.in.push(s.out.shift()); if (Buffer.byteLength(memory()) > ROOM) { s.out.unshift(s.in.pop()); s.full = true; }
  }
  const kept = by.flatMap((s) => s.in), reasons = [...out].map(([why, rules]) => `not in it: ${plural(rules.length, 'record')}, ${why}${rules[0] && `: ${some(rules.sort().map(quoted), 10)}`}`).sort();
  if (!kept.length) cannot([`none of ${plural(read, 'LESSON record')} fits: each needs the line "had by ${name}: <names>" and a rule that check passes`,
    ...reasons].join('\n'));
  const behind = by.filter((s) => s.out.length).map((s) => `not in it: ${s.out.length} more for ${s.step}, ${s.full ? 'no room under 8 KB' : `behind these ${EACH}`}: ${
    some(s.out.map((x) => quoted(x.rule)), 5)}`);
  return [memory(), '', `end of the memory: ${plural(kept.length, 'lesson')} from ${plural(read, 'record')}. Save what stands above, with the time as its second line`,
    ...reasons, ...behind].join('\n');
}
function main([question, ...rest]) {
  if (/^(-h|(--)?help)$/.test(question ?? '')) return HELP;
  if (parseInt(process.versions.node) < 24) cannot(`this needs Node.js 24 or later, and this is Node ${process.versions.node}`);
  const type = 'string', options = question === 'past' ? { project: { type }, part: { type } } : {}; let o;
  try { o = util.parseArgs({ args: rest, options, allowPositionals: true }); } catch (e) { wrong(e.message.split(/\.\s/)[0]); }
  if (question === 'team') return team(o.positionals);
  if (!['past', 'check'].includes(question) || o.positionals.length) wrong('the questions are past, check and team <team>');
  return question === 'past' ? past(o.values) : check();
}
let text; process.stdout.on('error', () => process.exit()); // nobody reads on, as with `| head`
try { text = main(process.argv.slice(2)); } catch (e) {
  const bad = e.code === 2, why = bad || e.code === 3 ? e.message : `this script failed (${e.name}, ${/\w+\.mjs:\d+/.exec(e.stack)?.[0]})`;
  process.exitCode = bad ? 2 : 3; text = bad ? `WRONG USE: ${why}\n${HELP}` : `NOT CHECKED: ${why}`;
}
process.stdout.write(`${text}\n`);
