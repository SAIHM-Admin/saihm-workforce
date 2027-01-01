#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
import fs from 'node:fs';
import { posix } from 'node:path';
import { columns, privacy, run, secrets, textOf, visible } from './git.mjs';
const HELP = `node show.mjs <file>...   the files as they are now, secrets hidden, also without git
  --at <commit> <file>...   as that commit, branch or tag has them
  --asked <file>...   logs, tables and other data files too, and up to 10 MB: only when the user asked for this very file (before --at)
Without a last line "end of <file>" the output was cut.
Private kinds (.env, keys; logs and data without --asked), binary files, those over 1 MB (10 with --asked) and folders are only named.
It knows common kinds of keys, tokens and passwords; other private text is not recognized.
Exit code: 0 all shown, 2 wrong use, 3 some named`;
const files = process.argv.slice(2), asked = files[0] === '--asked' && !!files.shift(), at = files[0] === '--at' && files.splice(0, 2)[1], all = new Map(), top = at ? run(['rev-parse', '--show-prefix']).out.trim() : '', say = (text, code) => { console.log(text); if (code) process.exitCode = code; };
function look(f) {
  try {
  const r = at && run(['cat-file', 'blob', `${at}:./${f.replaceAll('\\', '/')}`], { bytes: true }), s = at || fs.statSync(f), kind = [f, at ? posix.join(top, f.replaceAll('\\', '/')) : fs.realpathSync.native(f)].map((p) => privacy({ path: p.replaceAll('\\', '/'), old: [] })).filter(Boolean).sort((a, b) => b.secret - a.secret)[0]; // a link called app.log can lead to .env
  if (at ? !r.ok : !s.isFile()) return [at ? 'no such file there' : s.isDirectory() ? 'a folder: name its files' : 'no file'];
  const size = at ? r.out.length : s.size, over = size > (asked ? 1e7 : 1e6), text = over ? null : textOf(at ? r.out : fs.readFileSync(f), true)?.replace(/\r\n?/g, '\n');
  const T = (text ?? '').replace(/^\xef\xbb\xbf/, ''), rows = T.split('\n'); // a spreadsheet writes that sign before the head of its table
  for (const h of secrets(T)) all.set(h.value, h.kind);
  for (let i = 501; i < rows.length; i += 500) for (const [v] of columns([rows[0], ...rows.slice(i, i + 500)].join('\n'))) all.set(v, 'password in a table'); // one search goes through 500 rows
  return [kind && (kind.secret || !asked) ? `private: ${kind.kind}${kind.secret ? '' : `${over ? ', over 1 MB' : ''}, see the end`}` : over ? asked ? 'over 10 MB: cut it into parts at line ends first' : 'over 1 MB, see the end' : text == null && 'binary; if the user asked for it, open it with your own tool', text];
  } catch (e) { return [e.code === 'ENOENT' ? 'not there' : 'not readable']; }
}
if (/^(-h|(--)?help)$/.test(files)) say(HELP);
else if (parseInt(process.versions.node) < 24) say(`NOT SHOWN: this needs Node.js 24 or later, not ${process.version}`, 3);
else if (!files[0] || at !== false && !/^\w[^:\s]*$/.test(at)) say(`WRONG USE: name files\n${HELP}`, 2);
else { const seen = files.map((f) => [visible(f), ...look(f)]), left = seen.filter(([, why]) => why).length;
  for (let [f, why, text, n = 0] of seen) say(why ? `NOT SHOWN: ${f} (${why})` : `${f}\n${[...all].sort(([a], [b]) => b.length - a.length)
  .reduce((t, [v, k]) => t.replaceAll(v, v.replace(/.+/g, `[hidden: ${k}]`)), text).replace(/[^\n]$/, '$&\n').replace(/[^\t\n]+/g, (l) => { const u = `${Buffer.from(l, 'latin1')}`; return visible(u.includes('\ufffd') ? l : u); }).replace(/(?<=^|\n)(?=[^])/g, () => `${++n}\t`)}end of ${f}`, why && 3);
  if (left && seen[1]) say(`${left} of ${seen.length} files not shown, see above`);
  if (seen.some(([, why]) => /see the end$/.test(why))) say(`Did the user ask for that very file? Then: show.mjs --asked${at ? ` --at ${at}` : ''} <file>${seen.some(([, why]) => /1 MB, see the end$/.test(why)) ? ', and one over 1 MB with a filter behind it each time (| grep ..., | sed -n 1,300p)' : ''}`); // once, however many there are
}
