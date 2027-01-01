#!/usr/bin/env node
// SPDX-License-Identifier: see LICENSE.txt of this skill
import fs from 'node:fs';
import { posix } from 'node:path';
import { privacy, run, secrets, textOf, visible } from './git.mjs';
const HELP = `node show.mjs <file>...   the files as they are now, secrets hidden, also without git
  --at <commit> <file>...   as that commit, branch or tag has them
Without a last line "end of <file>" the output was cut.
Private kinds (.env, keys, .csv, logs), binary files, those over 1 MB and folders are only named.
It knows common kinds of keys, tokens and passwords; other private text is not recognized.
Exit code: 0 all shown, 2 wrong use, 3 some named`;
const files = process.argv.slice(2), at = files[0] === '--at' && files.splice(0, 2)[1], all = new Map(), top = at ? run(['rev-parse', '--show-prefix']).out.trim() : '', say = (text, code) => { console.log(text); if (code) process.exitCode = code; };
function look(f) {
  try {
  const r = at && run(['cat-file', 'blob', `${at}:./${f.replaceAll('\\', '/')}`], { bytes: true }), s = at || fs.statSync(f), kind = [f, at ? posix.join(top, f.replaceAll('\\', '/')) : fs.realpathSync.native(f)].map((p) => privacy({ path: p.replaceAll('\\', '/'), old: [] })?.kind).find(Boolean);
  if (at ? !r.ok || r.out.length > 1e6 : !s.isFile() || s.size > 1e6) return [at ? r.ok ? 'over 1 MB' : 'no such file there' : s.isDirectory() ? 'a folder: name its files' : 'over 1 MB, or no file'];
  const text = textOf(at ? r.out : fs.readFileSync(f), true)?.replace(/\r\n?/g, '\n');
  for (const h of secrets(text ?? '')) all.set(h.value, h.kind);
  return [kind ? `private: ${kind}` : text == null && 'binary', text];
  } catch (e) { return [e.code === 'ENOENT' ? 'not there' : 'not readable']; }
}
if (/^(-h|(--)?help)$/.test(files)) say(HELP);
else if (parseInt(process.versions.node) < 24) say(`NOT SHOWN: this needs Node.js 24 or later, not ${process.version}`, 3);
else if (!files[0] || at !== false && !/^\w[^:\s]*$/.test(at)) say(`WRONG USE: name files\n${HELP}`, 2);
else { const seen = files.map((f) => [visible(f), ...look(f)]), left = seen.filter(([, why]) => why).length;
  for (let [f, why, text, n = 0] of seen) say(why ? `NOT SHOWN: ${f} (${why})` : `${f}\n${[...all].sort(([a], [b]) => b.length - a.length)
  .reduce((t, [v, k]) => t.replaceAll(v, v.replace(/.+/g, `[hidden: ${k}]`)), text).replace(/[^\n]$/, '$&\n').replace(/[^\t\n]+/g, (l) => { const u = `${Buffer.from(l, 'latin1')}`; return visible(u.includes('\ufffd') ? l : u); }).replace(/(?<=^|\n)(?=[^])/g, () => `${++n}\t`)}end of ${f}`, why && 3);
  if (left && seen[1]) say(`${left} of ${seen.length} files not shown, see above`);
}
