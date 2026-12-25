#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
// shares.mjs writes the lines of a log of shares, and reads from the log who can still open which memory. Text in, text out: it calls no
// service and stores nothing. SAIHM holds one share for each memory and agent: a new one replaces the one before. But a line is saved before
// its call, and a session can end in between: so of several lines the latest end counts, until SAIHM has confirmed a revoke.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isatty } from 'node:tty';
import util from 'node:util';
const HELP = `node shares.mjs line share <cell id> <agent id> --name <who> --expires <expiryEpoch> --purpose <text> --via <skill>
  the line to save in the log before the share call: from then on it counts as shared
node shares.mjs line not-made <attempt id> --answer <SAIHM's answer>   takes that share back, after a refusal. No answer is no refusal
node shares.mjs line revoke <cell id> <agent id> --revoked true|false   after a revoke: the line with SAIHM's answer
node shares.mjs state [<cell id>] [<agent id>]   who can still read what. The log comes on stdin, all its parts in their order
  "can read until ...", "ended ...", or "unclear ..." where the log contradicts itself. A share without a line is not known
  Of several shares of one memory with one agent the latest end counts, until a revoke with "true": to end one sooner, revoke it first
node shares.mjs expiry <number> hours|days, or expiry <YYYY-MM-DD>[THH:MM]   expiryEpoch for the share call, and the same in words
  hours and days are rounded up to a whole hour; a date ends when that day ends, or at the whole hour before the time given
The attempt id is the part after "#" in the SHARE line. The agent id has 64 characters. "line" prints the line itself, nothing else.
--zone <Area/City>: times of that place. Exit code: 0 answered, 2 wrong use, 3 not checked.`;
class Stop extends Error { constructor(code, why) { super(why); this.code = code; } }
const wrong = (why) => { throw new Stop(2, why); }, plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const HOUR = 3600000, LONGEST = 10 * 366 * 24 * HOUR, CELL = '([0-9a-f]{16,64})', AGENT = '([0-9a-f]{64})';
const like = (pattern) => new RegExp(`^${pattern}`, 'i');
const oneLine = (text) => String(text ?? '').replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim().slice(0, 200);
// ---- Times. SAIHM counts whole hours since 1970 (expiryEpoch).
function words(ms) { // a moment in the user's zone: 2026-12-24 10:00 EST
  const parts = new Intl.DateTimeFormat('en-US', { hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    timeZoneName: 'short' }).formatToParts(ms), p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute} ${p.timeZoneName}`;
}
function stamp() { // now, with the offset of the zone: 2026-12-22 10:30 -05:00
  const off = -new Date().getTimezoneOffset(), two = (n) => String(Math.trunc(Math.abs(n))).padStart(2, '0');
  return `${words(Date.now()).slice(0, 16)} ${off < 0 ? '-' : '+'}${two(off / 60)}:${two(off % 60)}`;
}
function inFuture(epoch) {
  if (epoch * HOUR <= Date.now()) wrong('that moment has passed');
  return epoch * HOUR <= Date.now() + LONGEST ? epoch : wrong('that is more than ten years away');
}
function expiry(a = '', b = '') { // "7 days", "2026-12-24", "2026-12-24T17:00" or "2026-12-24 17:00" -> expiryEpoch
  if (/^[1-9]\d*$/.test(a) && /^(hour|day)s?$/.test(b)) return inFuture(Math.ceil(Date.now() / HOUR + a * (b[0] === 'd' ? 24 : 1)));
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?$/.exec(`${a} ${b}`.trim());
  if (!m) wrong('expiry needs a number and hours or days, or a date such as 2026-08-10 or 2026-08-10T17:00');
  const [year, month, day, hour = 24, minute = 0] = m.slice(1).filter(Boolean).map(Number);
  if (new Date(year, month - 1, day).getMonth() !== month - 1 || (m[4] && hour > 23) || minute > 59) wrong(`${a} ${b}`.trim() + ' is no date');
  return inFuture(Math.floor(new Date(year, month - 1, day, hour, minute) / HOUR));
}
// ---- The log
function read(log) { // -> { pairs: [{ cell, agent, name, events, clash }], bad: lines that cannot be read, notes, lines: how many }
  const pairs = new Map(), attempts = new Map(), bad = [], notes = []; let lines = 0, top = false;
  const pair = (cell, agent) => {
    const key = `${cell.slice(0, 16)} ${agent}`.toLowerCase(); // a short id of a memory has 16 characters
    if (!pairs.has(key)) pairs.set(key, { cell, agent, name: '', events: [] });
    return pairs.get(key);
  };
  function add(date, id, [, cell, name, agent, end]) { // a SHARE line
    const p = pair(cell, agent), share = { kind: 'SHARE', date, end: end * HOUR, pair: p };
    if (id && attempts.has(id)) p.clash = attempts.get(id).pair.clash = `#${id} stands on two SHARE lines`;
    attempts.set(id, share); p.name = name || p.name; p.events.push(share);
  }
  function refuse(id, other) { // NOT MADE names the attempt; written by hand it can name memory and agent: then it is their last share
    const share = id ? attempts.get(id) : other && pair(other[1], other[2]).events.filter((e) => e.kind === 'SHARE' && !e.refused).at(-1);
    if (share) share.refused = true; return share;
  }
  log.split(/\r\n?|\n/).forEach((raw, i) => {
    const line = raw.replace(/^\s*\|\s?/, '').trim(); if (!line) return; // SAIHM shows further lines of a memory with "|" in front
    const second = top, plain = !/\b(SHARE|MADE|REVOKE|REISSUE)\b/.test(line); lines++;
    top = plain && /\bSHARES [0-9a-f]{8}\b/i.test(line); if (top) return; // the first line of the log, and of each part
    // The line below it can say when and in which tool the log was saved. A line with an id or with one of the four words is never that line.
    if (second && plain && /\b\d{4}-\d\d-\d\d\b/.test(line) && !/[0-9a-f]{16}/i.test(line)) return;
    if (/^part \d+\b/i.test(line)) { notes.push(`the log goes on, read this part too: ${oneLine(line)}`); return; }
    const [, date, kind, id, rest] = /^(.{0,40}?)\s*\b(SHARE|NOT MADE|REVOKE|REISSUE)\b\s*(?:#(\w+)\b:?)?\s*(.*)$/.exec(line) ?? [];
    const end = `\\(${AGENT}\\) scope read expires (\\d{1,7})\\b`, twice = new RegExp(`${end}.*${end}`, 'i').test(rest); // a name can be made to look like it
    const share = !twice && like(`${CELL} to (.*?) ?${end}`).exec(rest);
    const other = like(`${CELL} (?:to|from) ${AGENT}(?: revoked=(true|false))?`).exec(rest);
    if (kind === 'SHARE' && share) add(date, id, share);
    else if (kind === 'REVOKE' && other?.[3]) pair(other[1], other[2]).events.push({ kind, date, done: other[3].toLowerCase() === 'true' });
    else if (kind === 'NOT MADE' && refuse(id, other)) return;
    else if (kind !== 'REISSUE') bad.push(`line ${i + 1}, ${oneLine(line).slice(0, 60)}`); // REISSUE: an update went to the readers, nobody is new
  });
  return { pairs: [...pairs.values()], bad, notes, lines };
}
function judge({ events, clash }) { // -> [can read, unclear or ended, the words]
  const revoked = events.filter((e) => e.kind === 'REVOKE' && e.done).at(-1), since = events.slice(events.indexOf(revoked) + 1);
  const shares = since.filter((e) => e.kind === 'SHARE' && !e.refused), last = shares.at(-1), share = shares.reduce((a, b) => (b.end >= a.end ? b : a), last);
  const until = share && words(share.end) + (last.end < share.end ? ` (the last SHARE line ends sooner, ${words(last.end)})` : '');
  if (clash) return ['unclear', `unclear: ${clash}`];
  if (!share && revoked) return ['ended', `ended ${revoked.date}, revoked`];
  if (!share && events[0].kind === 'REVOKE') return ['unclear', 'unclear: SAIHM did not confirm a revoke, and the log has no share before it'];
  if (!share) return ['ended', 'ended, SAIHM refused the share'];
  if (share.end <= Date.now()) return ['ended', `ended ${until}, expired`];
  const doubt = since.slice(since.indexOf(share)).find((e) => e.kind === 'REVOKE'); // SAIHM answered revoked=false
  if (doubt) return ['unclear', `unclear, may read until ${until}: SAIHM did not confirm the revoke of ${doubt.date}`];
  return ['can read', `can read until ${until}`];
}
function state(only) {
  if (only.some((x) => !/^[0-9a-f]{8,64}$/i.test(x))) wrong('state takes the id of a memory, of an agent or both, no names: 8 characters or more of each');
  const text = isatty(0) ? '' : readFileSync(0, 'utf8'), { pairs, bad, notes, lines } = read(text); // not process.stdin: it makes long pipes fail
  // A "?" in a name, before a letter (not in a link: ?id=5) or three of them; where one letter beyond ASCII came through, none is lost.
  if (process.platform === 'win32' && !/[^\0-\x7f]/.test(text) && (/\?(?!\w+=)([a-z]|\?\?)/i.test(text) || pairs.some((p) => p.name.includes('?'))))
    throw new Stop(3, 'the text came in damaged, because Windows PowerShell sends it as ASCII. First run: $OutputEncoding = [System.Text.Encoding]::UTF8');
  if (!lines) throw new Stop(3, 'no log came in on stdin');
  const fits = (id, x) => id.startsWith(x) || x.startsWith(id); // a line written by hand can have a short id
  const asked = pairs.filter((p) => only.every((x) => [p.cell, p.agent].some((id) => fits(id.toLowerCase(), x.toLowerCase()))));
  const found = { 'can read': [], unclear: [], ended: [] };
  for (const p of asked) { const [kind, text] = judge(p); found[kind].push(`${text}: ${p.name || '(no name)'}, agent ${p.agent}, memory ${p.cell}`); }
  const first = !asked.length ? 'this log has no such share' : `by this log, ${found['can read'].length} of ${plural(asked.length, 'share')} can still be read`
    + ['unclear', 'ended'].map((k) => (found[k].length ? `, ${found[k].length} ${k}` : '')).join(''), all = [...Object.values(found).flat(), ...notes];
  const gap = `NOT CHECKED: ${plural(bad.length, 'line')} of the log cannot be read, and each can be a share: ${bad.join('; ')}`;
  return [bad.length ? 3 : 0, [bad.length ? gap : first, ...all].join('\n')];
}
const isJson = (text) => { try { JSON.parse(text); return true; } catch { return false; } };
function line(what, given, o) {
  if (what === 'not-made') {
    const id = /^#?(\w+)$/.exec(given[0] ?? '')?.[1], text = o.answer ?? '';
    const answer = oneLine(isJson(text) ? text : text.replace(/[{}"\p{DI}]|(?<!\p{L})'|'(?!\p{L})/gu, '')); // else words, or JSON that lost its quotes
    return id && answer && !given[1] ? `${stamp()} NOT MADE #${id}: ${answer}` : wrong('line not-made needs the attempt id and --answer');
  }
  if (what !== 'share' && what !== 'revoke') wrong('line is share, not-made or revoke');
  const [cell = '', agent = '', more] = given;
  if (!like(`${CELL}$`).test(cell) || !like(`${AGENT}$`).test(agent) || more) wrong(`line ${what} needs a cell id and the full agent id of 64 characters`);
  if (what === 'revoke' && !/^(true|false)$/.test(o.revoked)) wrong('--revoked is true or false, as SAIHM answered');
  if (what === 'revoke') return `${stamp()} REVOKE ${cell} from ${agent} revoked=${o.revoked}`;
  const [name, purpose, via] = ['name', 'purpose', 'via'].map((k) => oneLine(o[k]) || wrong(`line share needs --${k}`));
  if (/[0-9a-f]{16}/i.test(name)) wrong('--name is the name of a person or an agent: no id in it');
  if (!/^\d{1,7}$/.test(o.expires ?? '')) wrong('--expires is the expiryEpoch that "expiry" printed: whole hours since 1970');
  const end = inFuture(Number(o.expires)), id = randomBytes(3).toString('hex');
  return `${stamp()} SHARE #${id} ${cell} to ${name} (${agent}) scope read expires ${end} (${words(end * HOUR)}) purpose: ${purpose} via ${via}`;
}
function main() {
  const options = Object.fromEntries(['name', 'expires', 'purpose', 'via', 'answer', 'revoked', 'zone'].map((k) => [k, { type: 'string' }])); let o;
  if (parseInt(process.versions.node, 10) < 24) throw new Stop(3, `this needs Node.js 24 or later, and this is Node ${process.versions.node}`);
  // Windows PowerShell 5.1 takes the quotes out of JSON: then SAIHM's answer comes in several parts, and one can look like an option.
  const args = process.argv.slice(2), find = (name, from = 0) => args.findIndex((x, i) => i >= from && x.split('=')[0] === name);
  const id = find('not-made') + 1, at = find('--answer'), end = find('--zone', at);
  if (id && at > id) args.splice(at, (end < 0 ? args.length : end) - at, `--answer=${args.slice(at, end < 0 ? args.length : end).join(' ').slice(9)}`);
  try { o = util.parseArgs({ args, options, allowPositionals: true }); } catch (e) { wrong(e.message.split(/\.\s/)[0]); }
  const { values, positionals: [question, ...rest] } = o, zone = values.zone;
  const known = () => { try { return !/^[+-]/.test(zone) && Intl.DateTimeFormat('en', { timeZone: zone }); } catch { return false; } };
  if (zone && !known()) wrong(`${zone} is no time zone such as Europe/Berlin`); // an offset would count for the words, not for the hours
  if (zone) process.env.TZ = zone;
  if (question === 'expiry') { const e = expiry(...rest); return [0, `expiryEpoch ${e} = ${words(e * HOUR)}`]; }
  if (question === 'state') return state(rest);
  return question === 'line' ? [0, line(rest[0], rest.slice(1), values)] : wrong('shares.mjs has three questions: line, state and expiry');
}
let code, text; try { [code, text] = /^(-h|(--)?help)$/.test(process.argv[2]) ? [0, HELP] : main(); } catch (e) {
  code = e instanceof Stop ? e.code : 3;
  text = code === 2 ? `WRONG USE: ${e.message}\n${HELP}` : `NOT CHECKED: ${e instanceof Stop ? e.message : `this script failed (${e.name})`}`;
}
process.stdout.write(`${text}\n`); process.exitCode = code;
